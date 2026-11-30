import { CheckIcon, DownloadIcon } from '../icons';
import { useOfflineReady } from '../../lib/offlineReady';

const HEADLINE = {
  ready: 'Offline ready',
  downloading: 'Downloading for offline\u2026',
  'pending-update': 'Update ready \u2014 tap Update to finish saving it',
  failed: 'Offline download failed \u2014 reopen online',
} as const;

const NOTE = {
  ready: 'The whole app and the coach\u2019s voice are saved on this device. Only YouTube and cloud sync need a connection.',
  downloading: 'Saving the app and the coach\u2019s voice so it works with no signal. This carries on in the background, so you can close Settings.',
  'pending-update': 'A new version has been downloaded. Until you update, the older saved version is what works offline.',
  failed: 'The download did not finish. Open the app with a connection and it will try again.',
} as const;

/**
 * Whether the app is fully on this device. One line, because there is nothing
 * to choose: the whole app, including the coach's voice, is kept for offline use
 * automatically after one visit.
 */
export function OfflineSetting() {
  const state = useOfflineReady();
  if (state === 'unsupported') return null;

  return (
    <div className="setting-block">
      <h3 className="setting-head" id="offline-setting-label">
        {state === 'ready' ? (
          <CheckIcon size={18} className="setting-head-icon" />
        ) : (
          <DownloadIcon size={18} className="setting-head-icon" />
        )}
        <span data-testid="offline-status" role="status">{HEADLINE[state]}</span>
      </h3>
      <p className="setting-note">{NOTE[state]}</p>
      <p className="setting-note">
        On iPhone, tap Share \u2192 Add to Home Screen as well: Safari may clear a website\u2019s
        saved data after a week unused, but not an app on the Home Screen.
      </p>
    </div>
  );
}
