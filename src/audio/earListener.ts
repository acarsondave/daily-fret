// The microphone side of the ear drill: which note is being held, and by whom. Deaf while the app itself is sounding.

import { HeldNotes, type HeldNote } from '../vendor/ear-engine/pitch/held';
import type { Ears } from '../ear/stages';
import { getPreferredMicId } from './micDevice';
import { MicStream, type MicRouteState } from './micStream';

/** The room goes on ringing for a moment after the speaker stops, seconds. */
const ROOM_SEC = 0.3;
/** A picked note is believed after this long as a string, or a little longer when it can't be told. */
const PICKED_SEC = 0.2, UNSURE_SEC = 0.35;

export class EarListener {
  /** Input level, read by the meter without a render. */
  level = 0;
  private mic: MicStream | null = null;
  private held: HeldNotes | null = null;
  private ears: Ears = {};
  private deafUntil = 0;
  private wasDeaf = false;
  private last: HeldNote | null = null;
  private told = false;

  async open(onRoute: (state: MicRouteState) => void): Promise<void> {
    if (this.mic) return;
    const mic = new MicStream();
    this.mic = mic;
    try {
      await mic.start({
        deviceId: getPreferredMicId() ?? undefined,
        onReady: ({ sampleRate }) => { this.held = new HeldNotes({ sampleRate }); },
        onFrame: (frame) => this.take(frame),
        onRouteChange: (state) => { if (this.mic === mic) onRoute(state); },
      });
    } catch (error) {
      if (this.mic === mic) this.mic = null;
      throw error;
    }
  }
  close(): void {
    const { mic } = this;
    this.mic = null;
    this.held = null;
    this.level = 0;
    void mic?.stop();
  }

  hear(ears: Ears): () => void {
    this.ears = ears;
    return () => { if (this.ears === ears) this.ears = {}; };
  }
  /** Pass nothing on until the app's own sound is over and the room is quiet. */
  deafFor(sec: number): void {
    this.deafUntil = performance.now() + (sec + ROOM_SEC) * 1000;
  }
  get deaf(): boolean {
    return performance.now() < this.deafUntil;
  }

  private take(frame: Float32Array): void {
    if (this.deaf) {
      this.wasDeaf = true;
      this.level = 0;
      return;
    }
    if (this.wasDeaf) {
      this.wasDeaf = false;
      this.last = null;
      this.held?.reset();
    }
    this.held?.push(frame, ({ note, rms }) => {
      this.level = rms;
      this.pick(note);
      this.ears.held?.(note);
    });
  }

  private pick(note: HeldNote | null): void {
    if (note !== this.last) {
      // Too short to be sure about, and over: it was still a note.
      if (this.last && !this.told && this.last.by === 'unsure' && this.last.sec >= PICKED_SEC) this.ears.picked?.(Math.round(this.last.midi));
      this.last = note;
      this.told = false;
    }
    if (!note || this.told) return;
    if ((note.by === 'string' && note.sec >= PICKED_SEC) || (note.by === 'unsure' && note.sec >= UNSURE_SEC)) {
      this.told = true;
      this.ears.picked?.(Math.round(note.midi));
    }
  }
}
