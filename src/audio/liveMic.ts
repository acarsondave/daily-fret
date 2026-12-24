// The open mic track, if any. The recorder clones it instead of calling getUserMedia again: a second
// audio session can make the drill's capture drop out on iOS, and it would go through the browser's
// speech processing (echo cancellation, noise suppression, AGC), which the drill turns off.
// Stopping a clone does not stop the drill. A module-level registry works because one MicStream is
// live at a time; registering another replaces it.

let liveTrack: MediaStreamTrack | null = null;

/**
 * Resolvers waiting for a mic that is still opening. A coached session starts a drill and a recording
 * in the same commit, so the recorder must wait for getUserMedia rather than open a second session.
 * Only waits while an open is in flight, so a surface with no mic is answered at once.
 */
let opening = 0;
let waiters: Array<() => void> = [];

const settle = (): void => {
  const pending = waiters;
  waiters = [];
  for (const resume of pending) resume();
};

/** A microphone is being opened. Must be paired with `endMicOpen`. */
export function beginMicOpen(): void {
  opening += 1;
}

/**
 * That open has finished, one way or the other.
 *
 * Called on every exit path including failure and teardown, because a recorder
 * waiting on a microphone that is never coming is worse than one that opened
 * its own: it delays the footage and then produces silent footage anyway.
 */
export function endMicOpen(): void {
  opening = Math.max(0, opening - 1);
  if (opening === 0) settle();
}

export function registerLiveMic(track: MediaStreamTrack | null): void {
  liveTrack = track;
  // Anything waiting wanted this exact moment, and waiting for the rest of the
  // graph to finish would hand back a track the caller could already have used.
  if (track) settle();
}

export function clearLiveMic(track: MediaStreamTrack | null): void {
  // By identity: a stream torn down after another one opened must not clear the
  // newer one's registration.
  if (track === null || liveTrack === track) liveTrack = null;
}

/**
 * A clonable, live guitar audio track, or null.
 *
 * Checks readyState rather than trusting the registration: a track can end
 * without its owner tearing down (device unplugged), and cloning an ended track
 * produces a silent recording that looks like it worked.
 */
export function liveMicTrack(): MediaStreamTrack | null {
  if (!liveTrack) return null;
  if (liveTrack.readyState !== 'live') return null;
  return liveTrack;
}

/**
 * The same answer, but willing to wait for a microphone that is already opening.
 *
 * Returns immediately in both of the cases that are not a race: a track is
 * already live, or nothing is opening at all. Only the genuine overlap waits,
 * and it waits for the open to finish rather than for a fixed delay, so the
 * common case costs nothing and the timeout is only a backstop against a
 * getUserMedia that never settles.
 */
export function awaitLiveMicTrack(timeoutMs: number): Promise<MediaStreamTrack | null> {
  const ready = liveMicTrack();
  if (ready) return Promise.resolve(ready);
  if (opening === 0) return Promise.resolve(null);

  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      waiters = waiters.filter((w) => w !== finish);
      resolve(liveMicTrack());
    };
    const timer = setTimeout(finish, timeoutMs);
    waiters.push(finish);
  });
}
