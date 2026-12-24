// Browser engine for a suite, chosen by BROWSER (chromium by default, or webkit).
// WebKit stands in for Safari without a Mac or iPhone, but has no iOS audio session or home-screen
// install. It lacks Chromium's fake mic and autoplay switches, so a suite needing a captured signal
// must stub getUserMedia (see tests/browser/tuner.mjs).

import { chromium, webkit, devices } from 'playwright';

export const ENGINE = (process.env.BROWSER ?? 'chromium').toLowerCase();
if (!['chromium', 'webkit'].includes(ENGINE)) {
  throw new Error(`BROWSER must be chromium or webkit, not ${ENGINE}`);
}
export const isWebKit = ENGINE === 'webkit';

const CHROMIUM_MEDIA_ARGS = [
  '--use-fake-ui-for-media-stream',
  '--use-fake-device-for-media-stream',
  '--autoplay-policy=no-user-gesture-required',
];

/** Launch the chosen engine; `media` adds Chromium's fake mic and autoplay. */
export function launch({ media = false } = {}) {
  if (isWebKit) return webkit.launch();
  return chromium.launch(media ? { args: CHROMIUM_MEDIA_ARGS } : {});
}

/**
 * Context options for a viewport. A phone-sized viewport in WebKit becomes an
 * iPhone (touch, device scale, Safari's user agent) at the size asked for, so
 * the layout under test is the one the suite meant.
 */
export function contextOptions(viewport, { microphone = false } = {}) {
  const phone = viewport.width < 600;
  const base = isWebKit && phone
    ? { ...devices['iPhone 15'], viewport }
    : { viewport };
  if (microphone && !isWebKit) base.permissions = ['microphone'];
  return base;
}
