// The video's size read from the finished file, not from `MediaStreamTrack.getSettings()`. On
// Chromium's capture device a portrait request reports 720x1280 while the file is 1216x2160; phones
// can do the same. The library sizes its player from these numbers. Costs one metadata decode,
// about 100ms for a 7 MB clip, after the drill ends.

export interface VideoSize {
  width: number;
  height: number;
}

/**
 * The encoded frame size of a finished clip, or null if it cannot be read.
 *
 * Null is a real answer and the caller must decide what to do about it: this
 * runs after a recording has been safely written, and failing a save because a
 * measurement did not come back would trade the footage for the label on it.
 */
export function measureVideoSize(blob: Blob, timeoutMs = 5000): Promise<VideoSize | null> {
  if (typeof document === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const video = document.createElement('video');
    let settled = false;

    const finish = (size: VideoSize | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      video.onloadedmetadata = null;
      video.onerror = null;
      // Both, and in this order. Dropping the source before revoking stops the
      // element holding a decoder open on bytes that no longer have a URL.
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(url);
      resolve(size);
    };

    const timer = setTimeout(() => finish(null), timeoutMs);

    video.onloadedmetadata = () => {
      const { videoWidth, videoHeight } = video;
      finish(videoWidth > 0 && videoHeight > 0 ? { width: videoWidth, height: videoHeight } : null);
    };
    video.onerror = () => finish(null);

    // Only the header is needed, so the whole clip is never pulled into memory.
    video.preload = 'metadata';
    video.muted = true;
    video.src = url;
  });
}
