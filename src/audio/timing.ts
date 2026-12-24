// Strum timing: when a strum landed and when the click did, both read from the microphone so they
// share one clock.
// The microphone hears the metronome too, so the signal is split into two bands with an attack
// detector each. A strum's energy is almost all under 800 Hz, and the app's click (metronome.ts)
// sits between 2 and 5 kHz. The loudest click leaks 0.0066 into the guitar band, against a
// detection bar of 0.027.
// The click is read from the microphone because that is the click the player hears, after every
// output and input delay. The price is that this drill can't be done on headphones.
// Onsets come from the amplitude envelope. Spectral flux does not work here: the partials of a
// ringing chord beat against each other as strongly as a real attack.

/** Input frame size, matching the worklet's fixed block (src/audio/capture.ts). */
export const TIMING_FRAME_SIZE = 1024;

// The two bands, in Hz. 800 is above the fundamental of every note a beginner plays (the open high
// E is 330 Hz) and costs under half a per cent of a strum's level compared with 1200. It takes 8
// dB more off the downbeat bell's 1570 Hz partial, the hardest part of the click to keep out. The
// gap up to 2100 is there because the filters' skirts are steep but not walls.
const PLAY_HI_HZ = 800;
const PLAY_LO_HZ = 60;
const CLICK_LO_HZ = 2100;
const CLICK_HI_HZ = 7000;

/**
 * Envelope smoothing, as a one-pole time constant, chosen by measurement on synthesised takes. At
 * 2 to 3 ms the ripple of a low string is as big as a re-strum, and one strum in thirty was found
 * at 120 BPM. At 20 ms and up the crossing point wanders. 14 found every strum with no false ones.
 * The lag is the same in both bands, so it cancels in the difference.
 */
const ENVELOPE_TAU_MS = 14;
// The envelope is only sampled this often for onset picking. 0.73 ms at 44.1 kHz
// is an order of magnitude finer than the tolerance this drill reports in, and
// it keeps the picker's ring buffers small.
const ENVELOPE_STEP = 32;

/**
 * How far back an attack is measured against, and how much the level must climb over that span. A
 * click is at full level within a millisecond, so it needs a large jump over a short span. A strum
 * is six strings struck over tens of milliseconds, so it gets a longer span and a gentler climb,
 * and a bright pick attack fails the click test on shape.
 * The strum ratio is low because strumming a chord that is still ringing adds only about 40% to
 * the level, and a missed strum is shown to the player as a beat they didn't play.
 */
const PLAY_RISE_SPAN_MS = 30;
const PLAY_RISE_RATIO = 1.35;
const CLICK_RISE_SPAN_MS = 12;
const CLICK_RISE_RATIO = 2.6;

/**
 * How long the click detector keeps looking after its first candidate, to take the biggest jump
 * rather than the first. An early strum puts some energy above 2 kHz and would otherwise be taken
 * for the click, which makes the player's timing look perfect. A click is four times louder in its
 * band than the loudest strum leaking in.
 * The window must be wider than the largest offset the drill measures: with a shorter one, a
 * player 70 ms early had every strum taken for a click. The play band uses zero, the first
 * crossing, because a strum keeps climbing for tens of milliseconds.
 */
const CLICK_HOLD_MS = 130;

/**
 * Where on the attack the onset is timed, as a fraction of the climb. The peak comes well after
 * the pick meets the first string, and the foot is buried in whatever was still ringing.
 */
const CROSS_FRACTION = 0.3;

/**
 * Absolute envelope floors, as amplitude. Below them a relative rise means nothing. They also
 * finish the separation: the loudest click puts 0.0066 into the guitar's band against a bar of
 * 0.02 x 1.35, and the loudest strum puts 0.030 into the click band against 0.012 x 2.6. That is
 * how the drill can say it can't hear the click.
 */
const PLAY_LEVEL_FLOOR = 0.02;
const CLICK_LEVEL_FLOOR = 0.012;

/**
 * How long a detector stays quiet after firing. After that it also has to see the rise fall back
 * before it fires again, or one long attack would fire twice.
 * 200 ms covers a strum's ring-out and is under half a beat at the fastest tempo. It means two
 * strums closer than that are not told apart; the drill measures one down strum per beat. The
 * click's is short because it adds to the hold window above, and the two together must stay under
 * a beat at the fastest tempo.
 */
const PLAY_REFRACTORY_MS = 200;
const CLICK_REFRACTORY_MS = 100;
const RE_ARM_RATIO = 1.12;

// What the play refractory and the re-arm together mean for anything asking a
// player for two strokes is stated as a positive number, in the pure layer that
// judges runs: MIN_STRUM_GAP_MS in src/lib/strumTiming.ts. It is deliberately
// not exported from here, so nothing needs the filters and the pickers in scope
// to find out how close two strums may be.


// Noise floor tracking for the signal meter, mirroring the chord detector's.
const SILENCE_RMS = 0.005;
const NOISE_FLOOR_MAX = 0.03;

/**
 * Snapshot of every tuning constant, embedded in a diagnostic session so an
 * export stays interpretable after these change. Mirrors DETECTOR_CONSTANTS.
 */
export const TIMING_CONSTANTS: Record<string, number> = {
  PLAY_LO_HZ,
  PLAY_HI_HZ,
  CLICK_LO_HZ,
  CLICK_HI_HZ,
  ENVELOPE_TAU_MS,
  ENVELOPE_STEP,
  PLAY_RISE_SPAN_MS,
  PLAY_RISE_RATIO,
  CLICK_RISE_SPAN_MS,
  CLICK_RISE_RATIO,
  CLICK_HOLD_MS,
  CROSS_FRACTION,
  PLAY_LEVEL_FLOOR,
  CLICK_LEVEL_FLOOR,
  PLAY_REFRACTORY_MS,
  CLICK_REFRACTORY_MS,
  RE_ARM_RATIO,
};

/** One thing the analyser heard, timed in seconds since the analyser started. */
export interface TimingOnset {
  at: number;
  /** How far the level jumped, as a multiple of the bar it had to clear. */
  strength: number;
}

export interface TimingLevel {
  rms: number;
  noiseFloor: number;
  /**
   * Analyser time at the end of this frame, in seconds: the same clock as every
   * onset. Paired with the moment the frame reached the page, it is what ties
   * the analyser's clock to the page's without going through a detection.
   */
  at: number;
}

export interface TimingHandlers {
  /** A strum, heard in the low band. */
  onStrum?: (onset: TimingOnset) => void;
  /** A metronome click, heard in the high band. */
  onClick?: (onset: TimingOnset) => void;
  /** Per input frame, for the signal meter. */
  onLevel?: (level: TimingLevel) => void;
}

export interface TimingOptions extends TimingHandlers {
  sampleRate: number;
}

// ---------------------------------------------------------------------------
// Filtering
// ---------------------------------------------------------------------------

/** One direct-form-II transposed biquad section. */
class Biquad {
  private readonly b0: number;
  private readonly b1: number;
  private readonly b2: number;
  private readonly a1: number;
  private readonly a2: number;
  private z1 = 0;
  private z2 = 0;

  private constructor(b0: number, b1: number, b2: number, a1: number, a2: number) {
    this.b0 = b0;
    this.b1 = b1;
    this.b2 = b2;
    this.a1 = a1;
    this.a2 = a2;
  }

  // Audio EQ cookbook forms. Written out rather than pulled in, because two
  // shapes at three Q values is less code than a dependency and the whole
  // filter has to be readable next to the band edges it enforces.
  static lowpass(frequency: number, sampleRate: number, q: number): Biquad {
    const w = (2 * Math.PI * frequency) / sampleRate;
    const cos = Math.cos(w);
    const alpha = Math.sin(w) / (2 * q);
    const a0 = 1 + alpha;
    return new Biquad(
      ((1 - cos) / 2) / a0,
      (1 - cos) / a0,
      ((1 - cos) / 2) / a0,
      (-2 * cos) / a0,
      (1 - alpha) / a0,
    );
  }

  static highpass(frequency: number, sampleRate: number, q: number): Biquad {
    const w = (2 * Math.PI * frequency) / sampleRate;
    const cos = Math.cos(w);
    const alpha = Math.sin(w) / (2 * q);
    const a0 = 1 + alpha;
    return new Biquad(
      ((1 + cos) / 2) / a0,
      (-(1 + cos)) / a0,
      ((1 + cos) / 2) / a0,
      (-2 * cos) / a0,
      (1 - alpha) / a0,
    );
  }

  process(x: number): number {
    const y = this.b0 * x + this.z1;
    this.z1 = this.b1 * x - this.a1 * y + this.z2;
    this.z2 = this.b2 * x - this.a2 * y;
    return y;
  }

  reset(): void {
    this.z1 = 0;
    this.z2 = 0;
  }
}

/** Section Q values for a sixth-order Butterworth response, in cascade. */
const BUTTERWORTH_6 = [0.51764, 0.70711, 1.93185];

/**
 * A band, followed by its amplitude envelope.
 *
 * The envelope is a one-pole smoother over the squared signal, square-rooted, so
 * it reads as an amplitude and a rise ratio means what it looks like it means.
 */
class BandEnvelope {
  private readonly sections: Biquad[];
  private readonly smoothing: number;
  private power = 0;

  constructor(sections: Biquad[], sampleRate: number) {
    this.sections = sections;
    this.smoothing = Math.exp(-1 / ((ENVELOPE_TAU_MS / 1000) * sampleRate));
  }

  process(sample: number): number {
    let x = sample;
    for (const section of this.sections) x = section.process(x);
    this.power = this.power * this.smoothing + x * x * (1 - this.smoothing);
    return Math.sqrt(this.power);
  }

  reset(): void {
    for (const section of this.sections) section.reset();
    this.power = 0;
  }
}

// ---------------------------------------------------------------------------
// Onset picking
// ---------------------------------------------------------------------------

interface AttackShape {
  spanMs: number;
  ratio: number;
  floor: number;
  /** How long to keep looking for a bigger jump before reporting. 0 fires at once. */
  holdMs: number;
  refractoryMs: number;
}

interface Attack {
  /** Fractional step index of the crossing. */
  at: number;
  /** How far above its bar the level went, as a multiple. */
  strength: number;
  /** The climb over the rise span, which is what a hold compares candidates on. */
  rise: number;
}

/**
 * Finds when a band's level jumped, timed at the crossing rather than the peak. On synthesised
 * takes a click reads 0.3 ms late, and a chord with all strings struck at once 0.4 ms late. A real
 * strum reads about 9 ms after the first string for a brisk downstroke and 18 ms for an ordinary
 * one. That is not corrected: it is when the sound arrives, which is also what a listener hears.
 */
class AttackPicker {
  /** The last `span` + 1 envelope samples, oldest at `head`. */
  private readonly ring: Float32Array;
  private readonly span: number;
  private readonly ratio: number;
  private readonly floor: number;
  private readonly holdSteps: number;
  private readonly minSteps: number;
  private head = 0;
  private filled = 0;
  private step = 0;
  private candidate: Attack | null = null;
  private holdLeft = 0;
  private refractoryLeft = 0;
  private armed = true;

  constructor(shape: AttackShape, stepSeconds: number) {
    this.span = Math.max(1, Math.round(shape.spanMs / 1000 / stepSeconds));
    this.ratio = shape.ratio;
    this.floor = shape.floor;
    this.holdSteps = Math.round(shape.holdMs / 1000 / stepSeconds);
    this.ring = new Float32Array(this.span + 1);
    this.minSteps = Math.max(1, Math.round(shape.refractoryMs / 1000 / stepSeconds));
  }

  /** Feed one envelope sample. Returns a confirmed attack, or null. */
  push(level: number): Attack | null {
    const size = this.ring.length;
    this.ring[this.head] = level;
    const before = this.ring[(this.head + 1) % size];
    this.head = (this.head + 1) % size;
    this.filled += 1;
    const step = this.step;
    this.step += 1;

    if (this.filled <= this.span) return null;

    if (this.refractoryLeft > 0) {
      this.refractoryLeft -= 1;
      return null;
    }
    const reference = Math.max(before, this.floor);
    if (!this.armed) {
      // A single attack climbs for tens of milliseconds. Re-arming only once the
      // level has fallen back toward what it rose from is what stops the tail of
      // one strum being read as the head of another.
      if (level < reference * RE_ARM_RATIO) this.armed = true;
      return null;
    }

    const bar = reference * this.ratio;
    if (level > bar) {
      const rise = level - before;
      if (this.candidate === null) {
        this.candidate = { at: this.crossingAt(before, level, step), strength: level / bar, rise };
        this.holdLeft = this.holdSteps;
      } else if (rise > this.candidate.rise) {
        this.candidate = { at: this.crossingAt(before, level, step), strength: level / bar, rise };
      }
    }
    if (this.candidate === null) return null;
    if (this.holdLeft > 0) {
      this.holdLeft -= 1;
      return null;
    }

    const attack = this.candidate;
    this.candidate = null;
    this.armed = false;
    this.refractoryLeft = this.minSteps;
    return attack;
  }

  /**
   * Where in the last `span` steps the level passed CROSS_FRACTION of the climb
   * that has just qualified. Linear interpolation between two 0.73 ms steps is
   * as exact as this needs to be.
   */
  private crossingAt(before: number, level: number, step: number): number {
    const threshold = before + CROSS_FRACTION * (level - before);
    const size = this.ring.length;
    // The ring now ends at `step`; walk it forward in time from step - span.
    const oldest = this.head;
    let previous = this.ring[oldest];
    for (let i = 1; i < size; i++) {
      const value = this.ring[(oldest + i) % size];
      if (value >= threshold) {
        const climb = value - previous;
        const fraction = climb > 0 ? Math.min(1, Math.max(0, (threshold - previous) / climb)) : 0;
        return step - this.span + i - 1 + fraction;
      }
      previous = value;
    }
    return step;
  }

  reset(): void {
    this.ring.fill(0);
    this.head = 0;
    this.filled = 0;
    this.step = 0;
    this.candidate = null;
    this.holdLeft = 0;
    this.refractoryLeft = 0;
    this.armed = true;
  }
}

// ---------------------------------------------------------------------------

export class TimingAnalyser {
  private readonly play: BandEnvelope;
  private readonly click: BandEnvelope;
  private readonly playPicker: AttackPicker;
  private readonly clickPicker: AttackPicker;
  private readonly handlers: TimingHandlers;
  private readonly stepSeconds: number;
  private readonly sampleRate: number;
  private sampleInStep = 0;
  private steps = 0;
  private noiseFloor = SILENCE_RMS;

  constructor(options: TimingOptions) {
    const { sampleRate } = options;
    this.handlers = options;
    this.sampleRate = sampleRate;
    this.stepSeconds = ENVELOPE_STEP / sampleRate;

    this.play = new BandEnvelope(
      [
        Biquad.highpass(PLAY_LO_HZ, sampleRate, Math.SQRT1_2),
        ...BUTTERWORTH_6.map((q) => Biquad.lowpass(PLAY_HI_HZ, sampleRate, q)),
      ],
      sampleRate,
    );
    this.click = new BandEnvelope(
      [
        ...BUTTERWORTH_6.map((q) => Biquad.highpass(CLICK_LO_HZ, sampleRate, q)),
        Biquad.lowpass(CLICK_HI_HZ, sampleRate, Math.SQRT1_2),
      ],
      sampleRate,
    );

    this.playPicker = new AttackPicker(
      {
        spanMs: PLAY_RISE_SPAN_MS,
        ratio: PLAY_RISE_RATIO,
        floor: PLAY_LEVEL_FLOOR,
        holdMs: 0,
        refractoryMs: PLAY_REFRACTORY_MS,
      },
      this.stepSeconds,
    );
    this.clickPicker = new AttackPicker(
      {
        spanMs: CLICK_RISE_SPAN_MS,
        ratio: CLICK_RISE_RATIO,
        floor: CLICK_LEVEL_FLOOR,
        holdMs: CLICK_HOLD_MS,
        refractoryMs: CLICK_REFRACTORY_MS,
      },
      this.stepSeconds,
    );
  }

  /** Seconds of audio the analyser has consumed. The drill's clock. */
  get elapsed(): number {
    return this.steps * this.stepSeconds;
  }

  /** Feed exactly one TIMING_FRAME_SIZE block of mono samples. */
  processFrame(frame: Float32Array): void {
    if (frame.length !== TIMING_FRAME_SIZE) return;

    let sumSquares = 0;
    for (let i = 0; i < frame.length; i++) {
      const sample = frame[i];
      sumSquares += sample * sample;
      const playLevel = this.play.process(sample);
      const clickLevel = this.click.process(sample);
      this.sampleInStep += 1;
      if (this.sampleInStep < ENVELOPE_STEP) continue;
      this.sampleInStep = 0;
      this.steps += 1;

      const strum = this.playPicker.push(playLevel);
      if (strum) this.handlers.onStrum?.({ at: this.stepTime(strum.at), strength: strum.strength });
      const click = this.clickPicker.push(clickLevel);
      if (click) this.handlers.onClick?.({ at: this.stepTime(click.at), strength: click.strength });
    }

    const rms = Math.sqrt(sumSquares / frame.length);
    if (rms < Math.max(this.noiseFloor * 2, SILENCE_RMS)) {
      this.noiseFloor = Math.min(this.noiseFloor * 0.98 + rms * 0.02, NOISE_FLOOR_MAX);
    }
    this.handlers.onLevel?.({ rms, noiseFloor: this.noiseFloor, at: this.elapsed });
  }

  reset(): void {
    this.play.reset();
    this.click.reset();
    this.playPicker.reset();
    this.clickPicker.reset();
    this.sampleInStep = 0;
    this.steps = 0;
    this.noiseFloor = SILENCE_RMS;
  }

  /**
   * A step index as a time. The one-pole smoother lags by about its own time constant. The lag is
   * the same in both bands and cancels in the difference, so it is not subtracted.
   */
  private stepTime(fractionalStep: number): number {
    return (fractionalStep * ENVELOPE_STEP) / this.sampleRate;
  }
}
