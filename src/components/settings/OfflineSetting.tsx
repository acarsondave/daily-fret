import { CheckIcon, DownloadIcon } from '../icons';
import { useOfflineReady } from '../../lib/offlineReady';

/**
 * Whether the app is fully on this device. One line, because there is nothing
 * to choose: the whole app, including the coach's voice, is kept for offline use
 * automatically after one visit.
 */
export function OfflineSetting() {
  const state = useOfflineReady();
  if (state === 'unsupported') return null;
  const ready = state === 'ready';

  return (
    <div className="setting-block">
      <h3 className="setting-head" id="offline-setting-label">
        {ready ? (
          <CheckIcon size={18} className="setting-head-icon" />
        ) : (
          <DownloadIcon size={18} className="setting-head-icon" />
        )}
        <span data-testid="offline-status" role="status">
          {ready ? 'Offline ready ✓' : 'Downloading for offline…'}
        </span>
      </h3>
      <p className="setting-note">
        {ready
          ? 'The whole app and the coach\u2019s voice are saved on this device. Only YouTube and cloud sync need a connection.'
          : 'Saving the app and the coach\u2019s voice so it works with no signal. Keep this open until it says ready.'}
      </p>
    </div>
  );
}
