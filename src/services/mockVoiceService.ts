/* ============================================================================
   JARVIS — MockVoiceService
   Simulates capture and synthesis. Emits the same events a real ASR/TTS pair
   would: partial transcripts, an amplitude envelope, then a final result.

   The envelope is the important part — the orb, waveform and captions all read
   `frame.mic` / `frame.tts` rather than talking to this service directly.
   ========================================================================== */

import { emit } from '../core/bus';
import { frame } from '../core/renderBus';
import type { VoiceService } from './types';

const SAMPLE_UTTERANCES = [
  'What is the weather today?',
  "What's on my calendar?",
  'Show memory',
  'Activate vision',
  'Open system control',
  'Play some music',
  'Run diagnostic',
];

/** Cheap 1-D value noise — smooth, cheap, no allocation in the loop. */
function noise(x: number): number {
  const i = Math.floor(x);
  const f = x - i;
  const a = Math.sin(i * 127.1) * 43758.5453;
  const b = Math.sin((i + 1) * 127.1) * 43758.5453;
  const fa = a - Math.floor(a);
  const fb = b - Math.floor(b);
  const u = f * f * (3 - 2 * f);
  return fa * (1 - u) + fb * u;
}

class MockVoice implements VoiceService {
  isListening = false;
  isSpeaking = false;

  private micTimer = 0 as unknown as ReturnType<typeof setInterval>;
  private partialTimer = 0 as unknown as ReturnType<typeof setTimeout>;
  private endTimer = 0 as unknown as ReturnType<typeof setTimeout>;
  private ttsRaf = 0;
  private micRaf = 0;
  private phase = 0;
  private target = '';

  listen(opts?: { utterance?: string }): void {
    if (this.isListening) return;
    this.cancelTimers();
    this.isListening = true;
    this.target = opts?.utterance ?? SAMPLE_UTTERANCES[Math.floor(Math.random() * SAMPLE_UTTERANCES.length)];
    emit('voice:start');

    // Amplitude envelope: breathy baseline with speech-shaped bursts.
    this.phase = 0;
    const tick = () => {
      this.micRaf = requestAnimationFrame(tick);
      this.phase += 0.055;
      const burst = Math.max(0, noise(this.phase * 1.7) - 0.24) * 1.9;
      const flutter = noise(this.phase * 7.3) * 0.22;
      const level = Math.min(1, burst + flutter + 0.06);
      frame.mic += (level - frame.mic) * 0.28;
      this.writeSpectrum(frame.mic, this.phase);
      emit('voice:level', { level: frame.mic });
    };
    this.micRaf = requestAnimationFrame(tick);

    // Partial transcript, word by word.
    const words = this.target.split(' ');
    let i = 0;
    const emitPartial = () => {
      if (!this.isListening) return;
      i++;
      emit('voice:partial', { text: words.slice(0, i).join(' ') });
      if (i < words.length) {
        this.partialTimer = setTimeout(emitPartial, 110 + Math.random() * 130);
      } else {
        this.endTimer = setTimeout(() => this.finish(), 480);
      }
    };
    this.partialTimer = setTimeout(emitPartial, 420);
  }

  /** Complete capture early — used when the user releases push-to-talk. */
  stop(): void {
    if (!this.isListening) return;
    this.finish();
  }

  cancel(): void {
    if (!this.isListening) return;
    this.cancelTimers();
    this.isListening = false;
    this.decayMic();
    emit('voice:cancel');
  }

  private finish(): void {
    const text = this.target;
    this.cancelTimers();
    this.isListening = false;
    this.decayMic();
    emit('voice:final', { text });
  }

  speak(text: string, onEnd?: () => void): void {
    this.shutUp();
    this.isSpeaking = true;
    emit('tts:start', { text });

    // Duration derived from length, as a real synthesiser would.
    const durationMs = Math.max(1400, Math.min(9000, text.length * 52));
    const start = performance.now();
    let p = 0;

    const tick = () => {
      const now = performance.now();
      const progress = (now - start) / durationMs;
      if (progress >= 1) {
        this.isSpeaking = false;
        this.decayTts();
        emit('tts:end');
        onEnd?.();
        return;
      }
      this.ttsRaf = requestAnimationFrame(tick);
      p += 0.075;
      // Syllabic rhythm: fast carrier gated by a slower prosody envelope.
      const syll = Math.abs(Math.sin(p * 3.1)) * 0.55 + noise(p * 2.2) * 0.5;
      const prosody = 0.55 + noise(p * 0.34) * 0.62;
      // Fade in/out at the utterance boundaries.
      const edge = Math.min(1, progress * 12, (1 - progress) * 9);
      const level = Math.min(1, syll * prosody * edge);
      frame.tts += (level - frame.tts) * 0.32;
      this.writeSpectrum(frame.tts, p);
    };
    this.ttsRaf = requestAnimationFrame(tick);
  }

  shutUp(): void {
    if (this.ttsRaf) cancelAnimationFrame(this.ttsRaf);
    this.ttsRaf = 0;
    if (this.isSpeaking) {
      this.isSpeaking = false;
      emit('tts:end');
    }
    this.decayTts();
  }

  /** Paint a plausible spectrum: energy concentrated in the low-mid bins. */
  private writeSpectrum(level: number, phase: number): void {
    const s = frame.spectrum;
    for (let i = 0; i < s.length; i++) {
      const tilt = Math.pow(1 - i / s.length, 1.45);
      const wob = noise(phase * 2.1 + i * 0.42) * 0.85 + 0.15;
      const target = level * tilt * wob * 1.5;
      s[i] += (Math.min(1, target) - s[i]) * 0.35;
    }
  }

  private decayMic(): void {
    if (this.micRaf) cancelAnimationFrame(this.micRaf);
    this.micRaf = 0;
    const fade = () => {
      frame.mic *= 0.84;
      for (let i = 0; i < frame.spectrum.length; i++) frame.spectrum[i] *= 0.86;
      if (frame.mic > 0.002) requestAnimationFrame(fade);
      else frame.mic = 0;
    };
    requestAnimationFrame(fade);
  }

  private decayTts(): void {
    const fade = () => {
      frame.tts *= 0.82;
      for (let i = 0; i < frame.spectrum.length; i++) frame.spectrum[i] *= 0.84;
      if (frame.tts > 0.002) requestAnimationFrame(fade);
      else frame.tts = 0;
    };
    requestAnimationFrame(fade);
  }

  private cancelTimers(): void {
    clearTimeout(this.partialTimer);
    clearTimeout(this.endTimer);
    clearInterval(this.micTimer);
  }
}

export const mockVoiceService: VoiceService = new MockVoice();
