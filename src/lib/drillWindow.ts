// How long a count was counted over, written on its key. A count means nothing without that
// window, and `drillResults` maps keys to numbers with no room for a second value. Readers fold
// every window of a drill onto one base key and compare rates.
// This file is only the string handling, so lib/pairs.ts can use it without an import cycle. Which
// keys are counts is decided in lib/drillKeys.ts.

/**
 * Separates a drill key from the seconds it was measured over.
 *
 * Not a character any chord name, pool separator or ring arrow uses, so an
 * existing key can never be mistaken for one that carries a window.
 */
export const WINDOW_SEP = '@';

/**
 * What a key without a window was measured over: sixty seconds, the length of the changes,
 * rotation and strum blocks at the time. It is wrong for old Chord Perfect blocks, which ran
 * ninety seconds or more, so those scores read high. They are not rescaled, because that would
 * guess at results the player earned.
 */
export const ASSUMED_WINDOW_SEC = 60;

/**
 * The drill a key names, with any window stripped off.
 *
 * A separator with nothing readable after it is left where it is rather than
 * trimmed away, so a corrupt key stays visibly corrupt instead of quietly
 * resolving to a real drill and collecting somebody else's runs.
 */
export function baseKey(key: string): string {
  const at = key.lastIndexOf(WINDOW_SEP);
  if (at < 0 || keyWindow(key) === null) return key;
  return key.slice(0, at);
}

/** The seconds a key records, or null when it records none. */
export function keyWindow(key: string): number | null {
  const at = key.lastIndexOf(WINDOW_SEP);
  if (at < 0) return null;
  const seconds = Number(key.slice(at + 1));
  return Number.isFinite(seconds) && seconds > 0 ? seconds : null;
}

/**
 * The same key, stating the seconds the run was counted over.
 *
 * Throws rather than shrugging on either way of getting it wrong. A window of
 * zero would divide by zero downstream, and a key that already carries one means
 * a caller has run this twice and is about to file the run under a drill that
 * does not exist.
 */
export function withWindow(key: string, durationSec: number): string {
  if (!Number.isFinite(durationSec) || durationSec <= 0) {
    throw new Error(`A drill run cannot have been measured over ${durationSec} seconds.`);
  }
  if (key.includes(WINDOW_SEP)) {
    throw new Error(`The key "${key}" already states the window it was measured over.`);
  }
  return `${key}${WINDOW_SEP}${Math.round(durationSec)}`;
}

/** A count, as the per-minute rate it works out to. */
export function perMinute(value: number, windowSec: number): number {
  if (!Number.isFinite(windowSec) || windowSec <= 0) {
    throw new Error(`A rate cannot be read from a window of ${windowSec} seconds.`);
  }
  return windowSec === 60 ? value : (value * 60) / windowSec;
}
