// The second-note test shared by both pitch detectors (the YIN one in pitch.ts and the ear-engine adapter in enginePitch.ts).
// Moved out of pitch.ts unchanged so the two cannot drift apart.

/**
 * Two strings an octave or two apart, ringing together, are one periodic signal.
 *
 * A guitar's two E strings are exactly 4:1. Sound them both and the waveform
 * repeats at the low E's period, so YIN reports the low E at full confidence and
 * is not wrong: that is genuinely the period. It is the musical question it
 * cannot answer, because "low E alone" and "low E plus high E" have the same
 * fundamental. The same trap exists at 3:1 (low E and B, within two cents) and
 * at 2:1 (the two Ds of drop D and open G).
 *
 * What separates them is where the energy sits. A second note at m times the
 * fundamental lifts only the partials that are multiples of m, and leaves the
 * rest of the series alone, so measuring one group against the other finds it.
 * The partials are weighed from the second up: a wound low string can present
 * almost no fundamental at all, and using it as a reference would make every
 * low E look like two notes.
 */
const PARTIAL_FIRST = 2;
const PARTIAL_LAST = 8;
/** Multiples a second string can hide at. Beyond a double octave the partials
    are too weak to judge, and no six-string tuning puts a pair up there. */
const SECOND_NOTE_MULTIPLES = [2, 3, 4] as const;
/** How the series falls away on its own. Only the shape matters, not the fit:
    the test is a ratio against this, and it is thresholded at three. */
const SERIES_DECAY = 1.2;
/** Measured: one string sits near 1, two strings together sit above 3.8. */
const SECOND_NOTE_RATIO = 3;

/** Bins either side of a partial's centre to search. The block is not windowed
    (the autocorrelation needs it raw), so a partial spreads over a few bins. */
const PARTIAL_BINS = 2;

/**
 * What the multiple-of-m partials measure against the rest for one plain note,
 * so a real reading can be expressed as a ratio against it rather than as a raw
 * number that would have to be re-tuned for every string.
 */
function naturalBalance(multiple: number): number {
  let onGroup = 0;
  let onCount = 0;
  let offGroup = 0;
  let offCount = 0;
  for (let h = PARTIAL_FIRST; h <= PARTIAL_LAST; h++) {
    const amplitude = 1 / Math.pow(h, SERIES_DECAY);
    if (h % multiple === 0) {
      onGroup += amplitude;
      onCount++;
    } else {
      offGroup += amplitude;
      offCount++;
    }
  }
  return onGroup / onCount / (offGroup / offCount);
}

const NATURAL_BALANCE: number[] = SECOND_NOTE_MULTIPLES.map(naturalBalance);

/**
 * Whether a second note is sounding at a whole multiple of `f0`, and which.
 *
 * Measures the partials that such a note would lift against the partials it
 * would leave alone, as a ratio to what one plain string measures. One string
 * comes out near 1 whatever its own tone; a string with its octave, twelfth or
 * double octave ringing alongside comes out at four and up.
 */
export function findSecondNote(power: Float32Array, sampleRate: number, fftSize: number, f0: number): number | null {
  const nyquistBin = power.length;
  const perBin = sampleRate / fftSize;

  const amplitude: number[] = [];
  for (let h = PARTIAL_FIRST; h <= PARTIAL_LAST; h++) {
    const centre = (f0 * h) / perBin;
    const from = Math.max(1, Math.floor(centre) - PARTIAL_BINS);
    const to = Math.min(nyquistBin - 1, Math.ceil(centre) + PARTIAL_BINS);
    let peak = 0;
    for (let k = from; k <= to; k++) peak = Math.max(peak, power[k]);
    // Power to amplitude: the natural series this is compared against is an
    // amplitude series, and squaring one side of a ratio would double it.
    amplitude.push(Math.sqrt(peak));
  }

  for (let i = 0; i < SECOND_NOTE_MULTIPLES.length; i++) {
    const multiple = SECOND_NOTE_MULTIPLES[i];
    let onGroup = 0;
    let onCount = 0;
    let offGroup = 0;
    let offCount = 0;
    for (let h = PARTIAL_FIRST; h <= PARTIAL_LAST; h++) {
      const a = amplitude[h - PARTIAL_FIRST];
      if (h % multiple === 0) {
        onGroup += a;
        onCount++;
      } else {
        offGroup += a;
        offCount++;
      }
    }
    if (offGroup <= 0) continue;
    const balance = onGroup / onCount / (offGroup / offCount);
    if (balance / NATURAL_BALANCE[i] >= SECOND_NOTE_RATIO) return multiple;
  }
  return null;
}


/**
 * The multiple most of a window of readings agrees on, or null if it does not agree.
 *
 * `needed` is a share of the readings the window holds *now*, capped by the window size: a note that has only
 * produced 6 readings cannot be asked for the 8 that a full 13-reading window would need, or the check is blind for
 * the whole start of every note, which is exactly when a second string is plucked.
 */
export function agreedSecondNote(
  window: readonly (number | null)[],
  share: number,
  windowSize: number,
  /** Fewer readings than this is too little evidence to judge (the detector's firm-reading count). */
  minReadings = 2,
): number | null {
  if (window.length < Math.max(2, minReadings)) return null;
  const needed = Math.ceil(share * Math.min(windowSize, window.length));
  const counts = new Map<number, number>();
  let flagged = 0;
  for (const multiple of window) {
    if (multiple === null) continue;
    flagged++;
    counts.set(multiple, (counts.get(multiple) ?? 0) + 1);
  }
  if (flagged < needed) return null;
  let best: number | null = null;
  let bestCount = 0;
  for (const [multiple, count] of counts) {
    if (count > bestCount) {
      best = multiple;
      bestCount = count;
    }
  }
  return bestCount >= needed ? best : null;
}
