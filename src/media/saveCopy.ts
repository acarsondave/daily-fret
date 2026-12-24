import { viewName } from './library';
import { extensionFor } from './quality';
import type { Recording } from './types';

// Getting a clip out of the app.
//
// Footage lives in this browser's own storage and nowhere else, so this is the
// only way a player can keep one if they change phone, clear the browser or
// just want to send it to a teacher.

export type SaveOutcome = 'shared' | 'cancelled' | 'downloaded' | 'failed';

/** "Daily Fret 2026-12-24 18.05 Spider walk.mp4": sorts by day, says what it is. */
export function copyName(clip: Recording): string {
  const at = new Date(clip.startedAt);
  const time = [at.getHours(), at.getMinutes()].map((n) => String(n).padStart(2, '0')).join('.');
  // A one-block task is filed as "Spider walk · Spider walk". Once is enough.
  const label = [...new Set((clip.view ? viewName(clip.view) : clip.label).split(' · '))]
    .join(' ')
    // What Windows, macOS and Android refuse in a file name, control characters included.
    .replace(/[\\/:*?"<>|\p{Cc}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const short = Array.from(label).slice(0, 60).join('').replace(/[. ]+$/, '');
  return `${['Daily Fret', clip.date, time, short].filter(Boolean).join(' ')}.${extensionFor(clip.mimeType)}`;
}

/**
 * iPhone and iPad only. There the share sheet is where "Save Video" and "Save to
 * Files" live, and a home-screen app has no downloads list to put a file in.
 * Android's sheet offers other apps and no dependable save, so it downloads like
 * a computer does. An iPad calls itself a Mac; the touch points give it away.
 */
function savesThroughShareSheet(): boolean {
  const { userAgent, maxTouchPoints } = navigator;
  return /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
}

/**
 * Call straight from the tap: the share sheet only opens inside one, so nothing
 * may be awaited before it.
 */
export async function saveCopy(clip: Recording, blob: Blob): Promise<SaveOutcome> {
  const name = copyName(clip);
  // The codec list MediaRecorder reports is noise to whatever opens the file.
  const file = new File([blob], name, { type: clip.mimeType.split(';')[0] });

  if (savesThroughShareSheet() && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (error) {
      return error instanceof DOMException && error.name === 'AbortError' ? 'cancelled' : 'failed';
    }
  }

  try {
    // A download that cannot be read fails where the page never hears of it, so
    // find out here whether the bytes are still on the disk.
    if (file.size === 0) return 'failed';
    await file.slice(0, 1).arrayBuffer();
  } catch {
    return 'failed';
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Not at once: Safari reads the file after the click returns.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return 'downloaded';
}
