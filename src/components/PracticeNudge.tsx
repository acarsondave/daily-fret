import { motion } from 'framer-motion';
import { HourglassIcon, PlayIcon } from './icons';
import { usePracticeReminder } from '../hooks/usePracticeReminder';
import { nudgeMessage } from '../lib/reminders';
import './PracticeNudge.css';

interface Props {
  /** Something else is asking first. Only the words wait: the reminder's own timer runs on. */
  held?: boolean;
  onStart: () => void;
}

/**
 * What the app says when it is opened after the day has slipped. A web page can't wake a sleeping
 * phone, so this is the reminder that always works. It names the gap plainly, offers the smallest
 * way back in, and can be dismissed for the day.
 */
export function PracticeNudge({ onStart, held = false }: Props) {
  const { show, missed, dismiss } = usePracticeReminder();
  if (!show || held) return null;

  return (
    <motion.div
      className="nudge"
      role="status"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
    >
      <HourglassIcon size={18} className="nudge-icon" />
      <p className="nudge-text">{nudgeMessage(missed)}</p>
      <div className="nudge-actions">
        <button type="button" className="nudge-dismiss" onClick={dismiss}>
          Not today
        </button>
        <button
          type="button"
          className="nudge-start"
          onClick={() => {
            dismiss();
            onStart();
          }}
        >
          <PlayIcon size={15} /> Start
        </button>
      </div>
    </motion.div>
  );
}
