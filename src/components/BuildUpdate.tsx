import { useRegisterSW } from 'virtual:pwa-register/react';
import { RetryIcon } from './icons';

// Tells the player that a newer build is waiting. The app is cached to open offline, so an old
// build can keep running after a deploy. It never swaps by itself, because a reload mid-drill
// would lose the run: tapping this control is the only way a new build takes over.
export function BuildUpdate() {
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW();
  if (!needRefresh) return null;
  return (
    <button className="build-update" onClick={() => void updateServiceWorker(true)}>
      <RetryIcon size={16} />
      <span>Update</span>
    </button>
  );
}
