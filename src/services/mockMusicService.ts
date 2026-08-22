/* ============================================================================
   JARVIS — MockMusicService
   A transport that actually advances, so the progress ring is honest.
   ========================================================================== */

import type { Track } from '../core/types';
import type { MusicService, MusicState } from './types';
import { TRACKS } from './mockData';

class MockMusic implements MusicService {
  private index = 0;
  private playing = false;
  private position = 62;
  private volume = 0.62;
  private subs = new Set<(s: MusicState) => void>();
  private timer = 0 as unknown as ReturnType<typeof setInterval>;

  getQueue(): Track[] {
    return TRACKS.map((t) => ({ ...t }));
  }

  subscribe(fn: (s: MusicState) => void): () => void {
    this.subs.add(fn);
    fn(this.state());
    return () => {
      this.subs.delete(fn);
    };
  }

  private state(): MusicState {
    return {
      track: TRACKS[this.index],
      index: this.index,
      playing: this.playing,
      positionSec: this.position,
      volume: this.volume,
    };
  }

  private publish(): void {
    const s = this.state();
    for (const fn of this.subs) fn(s);
  }

  private ensureTimer(): void {
    if (this.timer) return;
    this.timer = setInterval(() => {
      if (!this.playing) return;
      this.position += 0.25;
      if (this.position >= TRACKS[this.index].durationSec) {
        this.position = 0;
        this.index = (this.index + 1) % TRACKS.length;
      }
      this.publish();
    }, 250);
  }

  play(): void {
    this.playing = true;
    this.ensureTimer();
    this.publish();
  }

  pause(): void {
    this.playing = false;
    this.publish();
  }

  toggle(): void {
    this.playing ? this.pause() : this.play();
  }

  next(): void {
    this.index = (this.index + 1) % TRACKS.length;
    this.position = 0;
    this.publish();
  }

  prev(): void {
    // Standard transport behaviour: restart before stepping back.
    if (this.position > 3) {
      this.position = 0;
    } else {
      this.index = (this.index - 1 + TRACKS.length) % TRACKS.length;
      this.position = 0;
    }
    this.publish();
  }

  seek(ratio: number): void {
    this.position = Math.max(0, Math.min(1, ratio)) * TRACKS[this.index].durationSec;
    this.publish();
  }

  setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    this.publish();
  }
}

export const mockMusicService: MusicService = new MockMusic();
