import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useAuthStore } from '../lib/auth';
import { useOnline } from '../lib/offline';
import { ARPELY_URL } from '../lib/arpely';
import { useStore, useUserData } from '../store';
import { useRecordingStore } from '../media/recordingStore';
import './ArpelyBanner.css';

/** Long enough for the list to be seen first, short enough to belong to opening. */
const SETTLE_MS = 700;
/** An installed app is resumed far more often than it is loaded. Coming back after this is opening it. */
const AWAY_MS = 30 * 60 * 1000;
/** For this long after the card goes, the second half of a double press on Stay lands on nothing. */
const ROOM_MS = 500;

type Phase = 'waiting' | 'open' | 'done';

/**
 * Once per opening. Starting anything (`blocked`) answers it as surely as the
 * button does, so it is never waiting behind a drill for the drill to end.
 */
function useOncePerOpening(blocked: boolean): [Phase, () => void] {
  const [phase, setPhase] = useState<Phase>('waiting');
  if (blocked && phase !== 'done') setPhase('done');

  useEffect(() => {
    if (phase !== 'waiting') return;
    const timer = setTimeout(() => setPhase((p) => (p === 'waiting' ? 'open' : p)), SETTLE_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    let leftAt: number | null = null;
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        leftAt = Date.now();
      } else if (leftAt !== null && Date.now() - leftAt >= AWAY_MS) {
        setPhase((p) => (p === 'done' ? 'waiting' : p));
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  return [phase, useCallback(() => setPhase('done'), [])];
}

interface Props {
  /** Something is open over the list, or being typed into it. */
  busy: boolean;
  onOpenAccount: () => void;
  /** True until this opening has been answered, so the list's own notices can wait their turn. */
  onAsking: (asking: boolean) => void;
  /** Where the keyboard goes when the card it was in disappears. */
  onReturnFocus: () => void;
}

/**
 * Introduces Arpely, and gets out of the way.
 *
 * A card and not a dialog: the list behind it stays live, nothing is dimmed and
 * focus is not taken, because the reader came here to practise.
 *
 * What it says about carrying practice over depends on who is reading. Only an
 * account travels, and signing in to an existing account does not merge what
 * this device holds (firebaseSync), so a signed-out reader is told to create
 * one rather than to sign in. Someone with nothing recorded yet is not told
 * about practice they do not have.
 */
/**
 * Takes the card's room back out of the page, but not from under someone who has
 * scrolled into it: that would pull the list down just as they reach for a task.
 * They keep it until they scroll away. Returns a way to call it off.
 */
function giveBackRoom(page: HTMLElement): () => void {
  const room = parseFloat(page.style.getPropertyValue('--arpely-height')) || 0;
  const standingInIt = (el: Element | null) =>
    !!el && el.scrollTop > Math.max(0, el.scrollHeight - el.clientHeight - room);
  const tryIt = () => {
    if (standingInIt(page) || standingInIt(page.querySelector('.task-list-scrollable'))) return;
    page.style.removeProperty('--arpely-height');
    stop();
  };
  const timer = setTimeout(() => {
    page.addEventListener('scroll', tryIt, { capture: true, passive: true }); // the list's own scrolling does not bubble
    tryIt();
  }, ROOM_MS);
  const stop = () => {
    clearTimeout(timer);
    page.removeEventListener('scroll', tryIt, { capture: true });
  };
  return stop;
}

/**
 * The list is right behind the card, so a second tap on Stay would start whatever
 * task had been under it. Swallows presses where the card was, and only there.
 */
function absorbSecondPress(card: HTMLElement) {
  const { left, right, top, bottom } = card.getBoundingClientRect();
  const absorb = (event: MouseEvent) => {
    // Enter and Space also arrive as clicks; those were aimed at what has focus.
    if (event.detail === 0) return;
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) return;
    event.preventDefault();
    event.stopPropagation();
  };
  window.addEventListener('click', absorb, true);
  setTimeout(() => window.removeEventListener('click', absorb, true), ROOM_MS);
}

export function ArpelyBanner({ busy, onOpenAccount, onAsking, onReturnFocus }: Props) {
  const online = useOnline();
  // `syncing` before the user is known means a returning account, so the wording
  // does not swap under the reader when the cloud answers.
  const hasAccount = useAuthStore((s) => !!s.user || s.syncing);
  const hasPractised = Object.keys(useUserData().dailyLogs).length > 0;
  // Signed out here, but not a stranger: the practice is in their account.
  const knownHere = useStore((s) => Object.keys(s.accounts).some((id) => id !== 'anonymous'));
  const hasFootage = useRecordingStore((s) => s.recordings.length > 0);
  const calm = useReducedMotion();
  const cardRef = useRef<HTMLElement>(null);
  const keepRoomRef = useRef<() => void>(undefined);
  const [phase, close] = useOncePerOpening(busy || !online);
  const open = phase === 'open';

  const asking = phase !== 'done';

  useEffect(() => onAsking(asking), [asking, onAsking]);

  // How the page scrolls is settled once for the visit, card or no card. Were it
  // to go back when the card does, a reader partway down would be sent to the top.
  useLayoutEffect(() => {
    const page = document.querySelector('.center-content');
    page?.classList.add('is-one-page');
    return () => page?.classList.remove('is-one-page');
  }, []);

  // The page ends above the card rather than under it, at the card's real
  // height, whatever the wording or the text size. It is laid out before it is
  // seen so that the room is there from the start and nothing moves when it shows.
  useLayoutEffect(() => {
    const el = cardRef.current;
    const page = el?.closest<HTMLElement>('.center-content');
    if (!asking || !el || !page) return;
    keepRoomRef.current?.();
    const measure = () => page.style.setProperty('--arpely-height', `${el.offsetHeight}px`);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => {
      observer.disconnect();
      keepRoomRef.current = giveBackRoom(page);
    };
  }, [asking]);

  const stay = useCallback(() => {
    if (cardRef.current) absorbSecondPress(cardRef.current);
    if (cardRef.current?.contains(document.activeElement)) onReturnFocus();
    close();
  }, [close, onReturnFocus]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      // Settings and Quick setup can be open above the card; the key is theirs.
      // Capture, so this looks before they have closed themselves.
      if (event.key === 'Escape' && !document.querySelector('[role="dialog"]')) stay();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, stay]);

  const away = { opacity: 0, y: calm ? 0 : 16 };

  return (
    <AnimatePresence>
      {asking && (
        <motion.section
          ref={cardRef}
          className="arpely"
          aria-labelledby="arpely-title"
          initial={{ ...away, visibility: 'hidden' }}
          animate={open ? { opacity: 1, y: 0, visibility: 'visible' } : { ...away, visibility: 'hidden' }}
          transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
          exit={{ ...away, transition: { duration: 0.16, ease: 'easeOut' } }}
        >
          <div className="arpely-head">
            <ArpelyMark />
            <h2 id="arpely-title" className="arpely-title">
              Meet Arpely, version 2 of Daily Fret
            </h2>
          </div>
          <div>
            <p className="arpely-new">
              Scales and the spider walk checked note by note, five coach voices, a light theme, and
              so much more.
            </p>
            <p className="arpely-carry">
              {hasAccount ? (
                'Sign in with the same email and your routines, practice days, scores and notes come with you.'
              ) : knownHere ? (
                'Sign in with your Daily Fret email and your account’s routines, practice days, scores and notes come too.'
              ) : !hasPractised ? (
                'New here? You can start with either. Practise here with an account, and you can move it to Arpely later.'
              ) : (
                <>
                  <button type="button" className="arpely-link" onClick={onOpenAccount}>
                    Create an account
                  </button>{' '}
                  here first, and your routines, practice days, scores and notes come with you.
                </>
              )}
              {hasFootage && ' Recordings stay here.'}
            </p>
          </div>
          <div className="arpely-acts">
            <button type="button" className="arpely-stay" onClick={stay}>
              Stay on Daily Fret
            </button>
            {/* Same tab: an installed iPhone app opens it in a sheet with its own way back. */}
            <a className="arpely-go" href={ARPELY_URL}>
              Go to Arpely
            </a>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}

/** Arpely's own mark at its small cut, copied from its Logo.tsx so the icon met here is the one they land on. */
function ArpelyMark() {
  return (
    <svg className="arpely-mark" viewBox="0 0 100 100" aria-hidden="true">
      <rect width="100" height="100" rx="28" fill="#c93400" />
      <g fill="none" stroke="#fff">
        <path d="M0 76.4H100" strokeWidth="6.5" opacity=".72" />
        <g strokeWidth="11.5" strokeLinecap="round">
          <circle cx="50" cy="44.5" r="17.5" />
          <path d="M67.5 27v35" />
        </g>
      </g>
    </svg>
  );
}
