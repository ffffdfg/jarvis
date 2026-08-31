import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatMessage } from '../data/chat';
import { speakAloud, stopSpeech, voiceCannedLines, responseToMessages, core } from '../lib/jarvisCore';
import { sfx } from '../lib/sfx';
import { uid } from '../lib/utils';
import { useInterval } from './useInterval';

export type VoicePhase = 'idle' | 'listening' | 'processing' | 'speaking';

export interface VoiceCompletion {
  userMessage: ChatMessage;
  assistantMessages: ChatMessage[];
  spoken: string;
}

interface VoiceOptions {
  ttsEnabled: boolean;
  soundEnabled: boolean;
  autoStart?: boolean;
  onComplete?: (completion: VoiceCompletion) => void;
}

interface WordToken {
  word: string;
  at: number; // ms after listen start
}

function transcriptPlan(): { full: string; tokens: WordToken[] } {
  const lines = voiceCannedLines();
  const full = lines[Math.floor(Math.random() * lines.length)];
  const words = full.split(' ');
  let t = 700;
  const tokens = words.map((word) => {
    const token = { word, at: t };
    t += 260 + word.length * 42 + Math.random() * 220;
    return token;
  });
  return { full, tokens };
}

const MAX_LISTEN_MS = 6400;
const PROCESS_MS = 2300;

export type VoiceResult = ReturnType<typeof useVoice>;

/**
 * Simulated voice pipeline: LISTENING → PROCESSING → SPEAKING → idle.
 * No real audio capture — transcription and synthesis are staged locally.
 */
export function useVoice(opts: VoiceOptions) {
  const [phase, setPhase] = useState<VoicePhase>('idle');
  const [transcript, setTranscript] = useState('');
  const [meter, setMeter] = useState(0);
  const timers = useRef<number[]>([]);
  const plan = useRef<{ full: string; tokens: WordToken[] } | null>(null);
  const startedAt = useRef(0);
  const speechTimer = useRef<number | null>(null);
  const optsRef = useRef(opts);
  optsRef.current = opts;

  const clearTimers = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  }, []);

  const stopSpeaking = useCallback(() => {
    stopSpeech();
    if (speechTimer.current !== null) {
      window.clearTimeout(speechTimer.current);
      speechTimer.current = null;
    }
  }, []);

  const finishSpeaking = useCallback(() => {
    stopSpeaking();
    setPhase('idle');
    setTranscript('');
  }, [stopSpeaking]);

  const respond = useCallback(
    (userText: string) => {
      setPhase('processing');
      setTranscript(userText);
      const handle = window.setTimeout(async () => {
        try {
          const res = await core.respondVoice();
          if (optsRef.current.soundEnabled) sfx.notify();
          const assistantMessages = responseToMessages(res);
          const userMessage: ChatMessage = {
            id: uid(),
            role: 'user',
            type: 'text',
            text: userText,
            timestamp: Date.now() - 2400,
            tokens: `${Math.max(1, Math.round(userText.length / 42) / 10)}k`,
          };
          optsRef.current.onComplete?.({ userMessage, assistantMessages, spoken: res.spoken });
          setPhase('speaking');
          if (optsRef.current.ttsEnabled) speakAloud(res.spoken);
          const estMs = Math.min(11_000, 1800 + res.spoken.length * 58);
          speechTimer.current = window.setTimeout(() => {
            finishSpeaking();
          }, estMs);
        } catch {
          finishSpeaking();
        }
      }, PROCESS_MS);
      timers.current.push(handle);
    },
    [finishSpeaking],
  );

  const stopListening = useCallback(() => {
    const full = plan.current?.full ?? 'Quick request.';
    clearTimers();
    if (optsRef.current.soundEnabled) sfx.listenOff();
    respond(full);
  }, [clearTimers, respond]);

  const startListening = useCallback(() => {
    clearTimers();
    stopSpeaking();
    plan.current = transcriptPlan();
    startedAt.current = performance.now();
    setPhase('listening');
    setTranscript('');
    if (optsRef.current.soundEnabled) sfx.listenOn();
    for (const token of plan.current.tokens) {
      const handle = window.setTimeout(() => {
        setTranscript((prev) => (prev ? `${prev} ${token.word}` : token.word));
      }, token.at);
      timers.current.push(handle);
    }
    timers.current.push(window.setTimeout(() => stopListening(), MAX_LISTEN_MS));
  }, [clearTimers, stopListening, stopSpeaking]);

  const cancel = useCallback(() => {
    clearTimers();
    stopSpeaking();
    setPhase('idle');
    setTranscript('');
    plan.current = null;
  }, [clearTimers, stopSpeaking]);

  const skipToIdle = useCallback(() => {
    if (phase === 'speaking' || phase === 'processing') finishSpeaking();
    else if (phase === 'listening') cancel();
  }, [phase, finishSpeaking, cancel]);

  const toggle = useCallback(() => {
    if (phase === 'idle') startListening();
    else skipToIdle();
  }, [phase, startListening, skipToIdle]);

  // Ambient meter simulation per phase
  useInterval(() => {
    const t = performance.now() / 1000;
    if (phase === 'listening') {
      const since = performance.now() - startedAt.current;
      const current = plan.current?.tokens.filter((tk) => tk.at < since).length ?? 0;
      const burst = Math.max(0, Math.sin(since / 130) * 0.55) * (current > 0 ? 0.7 : 0.25);
      setMeter(Math.min(1, 0.22 + burst * (0.5 + Math.random() * 0.5)));
    } else if (phase === 'speaking') {
      setMeter(0.3 + Math.abs(Math.sin(t * 2.6)) * 0.42 + Math.sin(t * 7.3) * 0.08);
    } else if (phase === 'processing') {
      setMeter(0.1 + Math.abs(Math.sin(t * 5)) * 0.08);
    } else {
      setMeter(0);
    }
  }, 80);

  // Optional auto-start (used for "Start voice mode" command)
  useEffect(() => {
    if (opts.autoStart) {
      const h = window.setTimeout(() => startListening(), 900);
      return () => window.clearTimeout(h);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cleanup on unmount
  useEffect(
    () => () => {
      clearTimers();
      stopSpeaking();
    },
    [clearTimers, stopSpeaking],
  );

  return { phase, transcript, meter, startListening, stopListening, cancel, toggle, skipToIdle };
}
