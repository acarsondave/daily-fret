import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Modal } from '../Modal';
import { CalibrationFlow } from '../practice/CalibrationFlow';
import { CapoIcon, HourglassIcon, SlidersIcon } from '../icons';
import { MicSetting } from './MicSetting';
import { CalibrationSetting } from './CalibrationSetting';
import { CapoSetting } from './CapoSetting';
import { HandednessSetting } from './HandednessSetting';
import { RecordingSetting } from './RecordingSetting';
import { ReminderSetting } from './ReminderSetting';
import { SongWarmupSetting } from './SongWarmupSetting';
import { PatternManager } from './PatternManager';
import { AccountSection } from './AccountSection';
import { OfflineSetting } from './OfflineSetting';
import type { IconProps } from '../icons';
import './settings.css';
import './SettingsModal.css';

/**
 * Settings: a full-height surface with three named groups, one on screen at a time. It is an
 * overlay and not a route, because a coached session, a half-typed task or a running drill lives
 * in component state and would be lost.
 */

interface SettingsModalProps {
  /** The page it opens on. */
  openOn?: GroupId;
  isOpen: boolean;
  onClose: () => void;
}

type GroupId = 'setup' | 'practice' | 'account';

const GROUPS: ReadonlyArray<{
  id: GroupId;
  label: string;
  blurb: string;
  Icon: (props: IconProps) => React.ReactElement;
}> = [
  {
    id: 'setup',
    label: 'Your setup',
    blurb: 'What the app listens to',
    Icon: CapoIcon,
  },
  {
    id: 'practice',
    label: 'Practice',
    blurb: 'Reminders and patterns',
    Icon: HourglassIcon,
  },
  {
    id: 'account',
    label: 'Account',
    blurb: 'Sign in, and your data',
    Icon: SlidersIcon,
  },
];

export function SettingsModal({ openOn = 'setup', isOpen, onClose }: SettingsModalProps) {
  // Opens on the setup group every time. Remembering the last group would mean
  // the panel opens on whatever you were doing a week ago, and the setup group
  // is the one with a reason to be checked before playing.
  const [group, setGroup] = useState<GroupId>(openOn);
  const paneRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const baseId = useId();

  // Calibration is owned here rather than by the row that offers it, so changing group or closing
  // settings can't end it mid-capture. Settings steps aside while it runs, which leaves one
  // screen, one close button and one Escape.
  const [calibrating, setCalibrating] = useState(false);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const openCalibration = useCallback(() => {
    returnFocusRef.current = document.activeElement as HTMLElement | null;
    setCalibrating(true);
  }, []);

  const closeCalibration = useCallback(() => setCalibrating(false), []);

  // Back exactly where they were: same group, same scroll, keyboard on the
  // button that opened it. In an effect rather than in the handler because the
  // settings surface is still hidden until that commit paints, and focus given
  // to a hidden element is focus dropped on the floor.
  useEffect(() => {
    if (calibrating) return;
    const previous = returnFocusRef.current;
    returnFocusRef.current = null;
    if (previous?.isConnected) previous.focus();
  }, [calibrating]);

  const tabId = (id: GroupId) => `${baseId}-tab-${id}`;
  const paneId = (id: GroupId) => `${baseId}-pane-${id}`;

  // A new group starts at its own top. Carrying the previous scroll offset over
  // opens the next group halfway down itself.
  useEffect(() => {
    paneRef.current?.scrollTo({ top: 0 });
  }, [group]);

  const onRailKeyDown = (e: React.KeyboardEvent) => {
    const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const index = GROUPS.findIndex((g) => g.id === group);
    const next = GROUPS[(index + step + GROUPS.length) % GROUPS.length];
    setGroup(next.id);
    railRef.current?.querySelector<HTMLButtonElement>(`#${CSS.escape(tabId(next.id))}`)?.focus();
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        position="full"
        title="Settings"
        suspended={calibrating}
      >
        <div className="settings-surface">
          <div
            className="settings-rail"
            role="tablist"
            aria-label="Settings groups"
            ref={railRef}
            onKeyDown={onRailKeyDown}
          >
            {GROUPS.map(({ id, label, blurb, Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={tabId(id)}
                aria-selected={group === id}
                aria-controls={paneId(id)}
                className={group === id ? 'settings-rail-btn is-on' : 'settings-rail-btn'}
                onClick={() => setGroup(id)}
              >
                <Icon size={18} className="settings-rail-icon" />
                <span className="settings-rail-text">
                  <span className="settings-rail-label">{label}</span>
                  <span className="settings-rail-blurb">{blurb}</span>
                </span>
              </button>
            ))}
          </div>

          <div
            className="settings-pane"
            role="tabpanel"
            id={paneId(group)}
            aria-labelledby={tabId(group)}
            tabIndex={-1}
            ref={paneRef}
          >
            {group === 'setup' && (
              <>
                {/* Capo first: it is the only one of these that changes from one
                    session to the next, and getting it wrong stops every drill
                    counting with nothing on screen to say why. */}
                <CapoSetting />
                <MicSetting />
                <CalibrationSetting onCalibrate={openCalibration} />
                <HandednessSetting />
                {/* Last in the group, and deliberately below everything the app
                    listens with. This is the only setting here that points a
                    camera at the room, and putting it above the microphone
                    would have it read as part of the standard setup rather
                    than as the deliberate opt-in it is. */}
                <RecordingSetting />
              </>
            )}

            {group === 'practice' && (
              <>
                <ReminderSetting />
                <SongWarmupSetting />
                <PatternManager />
                <OfflineSetting />
              </>
            )}

            {group === 'account' && <AccountSection onClose={onClose} />}
          </div>
        </div>
      </Modal>

      {isOpen && calibrating && <CalibrationFlow onClose={closeCalibration} />}
    </>
  );
}
