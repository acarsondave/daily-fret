import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useAuthStore } from '../lib/auth';
import { useOnline } from '../lib/offline';
import { ARPELY_URL } from '../lib/arpely';
import { useStore, useUserData, type UserData } from '../store';
import { createStarterRoutine } from '../data/starterRoutine';
import { useRecordingStore } from '../media/recordingStore';
import headstock from './arpely-headstock.webp';
import './ArpelyBanner.css';

/** Long enough for the list to be seen first, short enough to belong to opening. */
const SETTLE_MS = 700;
/** An installed app is resumed far more often than it is loaded. Coming back after this is opening it. */
const AWAY_MS = 30 * 60 * 1000;
/** For this long after the card goes, the second half of a double press on Stay lands on nothing. */
const ROOM_MS = 500;
/** How long the card takes to leave, as in the stylesheet. */
const LEAVE_MS = 160;

type Phase = 'waiting' | 'open' | 'leaving' | 'done';

/**
 * Once per opening. Starting anything (`blocked`) answers it as surely as the
 * button does, so it is never waiting behind a drill for the drill to end.
 */
function useOncePerOpening(blocked: boolean): [Phase, () => void] {
  const [phase, setPhase] = useState<Phase>('waiting');
  if (blocked && phase === 'waiting') setPhase('done');
  if (blocked && phase === 'open') setPhase('leaving');

  useEffect(() => {
    if (phase !== 'waiting' && phase !== 'leaving') return;
    const next = phase === 'waiting' ? 'open' : 'done';
    const timer = setTimeout(() => setPhase((p) => (p === phase ? next : p)), phase === 'waiting' ? SETTLE_MS : LEAVE_MS);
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

  return [phase, useCallback(() => setPhase((p) => (p === 'open' ? 'leaving' : p)), [])];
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
 * Takes the card's room back out of the page, but not while the reader is scrolled into it, which
 * would pull the list down as they reach for a task. Returns a way to call it off.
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

/** Something ticked in the signed-out copy that no account on this device has. Signing out copies the account into it. */
function practisedSignedOut(mine: UserData, accounts: UserData[]): boolean {
  return Object.entries(mine.dailyLogs).some(([date, log]) =>
    log.completedTaskIds.some((id) => !accounts.some((a) => a.dailyLogs[date]?.completedTaskIds.includes(id))),
  );
}

const starter = createStarterRoutine();
/** A routine of their own, or the starter one with something added or taken out. */
const builtRoutine = (data: UserData) =>
  data.routines.some((r) => r.id !== starter.id || r.tasks.length !== starter.tasks.length);

/** "Recordings, added songs and signed-out practice stay here." */
function staysHere(things: string[]): string {
  if (things.length === 0) return '';
  const list = things.length === 1 ? things[0] : `${things.slice(0, -1).join(', ')} and ${things.at(-1)}`;
  const one = things.length === 1 && things[0].endsWith('practice');
  return `${list[0].toUpperCase()}${list.slice(1)} ${one ? 'stays' : 'stay'} here.`;
}

/**
 * Introduces Arpely as a card, not a dialog: the list behind it stays live and focus is not taken.
 *
 * What it says about practice depends on the reader. Only an account carries practice over, so
 * someone without one gets that as an answer of its own. What Arpely has no place for (recordings,
 * songs they added) is named only to those who have it, and someone with nothing yet is told nothing.
 */
export function ArpelyBanner({ busy, onOpenAccount, onAsking, onReturnFocus }: Props) {
  const online = useOnline();
  // `syncing` before the user is known means a returning account, so the wording
  // does not swap under the reader when the cloud answers.
  const hasAccount = useAuthStore((s) => !!s.user || s.syncing);
  const mine = useUserData();
  const hasPractised = Object.keys(mine.dailyLogs).length > 0;
  const accounts = useStore((s) => s.accounts);
  const known = Object.keys(accounts).filter((id) => id !== 'anonymous').map((id) => accounts[id]);
  // Signed out here, but not a stranger: the practice is in their account.
  const account = hasAccount || known.length > 0;
  const hasFootage = useRecordingStore((s) => s.recordings.length > 0);
  const cardRef = useRef<HTMLElement>(null);
  const wordsRef = useRef<HTMLDivElement>(null);
  const keepRoomRef = useRef<() => void>(undefined);
  const [phase, close] = useOncePerOpening(busy || !online);
  // The name is part of the picture, so it is written out until the picture is there.
  const [pictured, setPictured] = useState(false);
  const open = phase === 'open';

  const asking = phase === 'waiting' || phase === 'open';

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

  // With very large text the words scroll, and their last line fades to say so.
  useEffect(() => {
    const el = wordsRef.current;
    if (!open || !el) return;
    const look = () => el.classList.toggle('has-more', el.scrollHeight - el.clientHeight - el.scrollTop > 2);
    const observer = new ResizeObserver(look);
    for (const e of [el, ...el.children]) observer.observe(e);
    el.addEventListener('scroll', look, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', look);
    };
  }, [open]);

  if (phase === 'done') return null;

  const losing = account ? null : hasPractised ? 'practice' : builtRoutine(mine) ? 'routine' : null;
  const staying = [
    ...(hasFootage ? ['recordings'] : []),
    ...(mine.userSongs?.length ? ['added songs'] : []),
    ...(!hasAccount && known.length > 0 && practisedSignedOut(mine, known) ? ['signed-out practice'] : []),
  ];
  const stays = staysHere(staying);
  // What is new gives way when there is more to say about what is left.
  const showNew = staying.length <= (losing ? 0 : 1);

  return (
    <section ref={cardRef} className={`arpely is-${phase}${pictured ? '' : ' is-unpictured'}`} aria-labelledby="arpely-title">
      <img className="arpely-guitar" src={headstock} alt="" width={1000} height={1222} draggable={false} onLoad={() => setPictured(true)} />
      <div ref={wordsRef} className="arpely-words">
        <h2 id="arpely-title" className="arpely-title">
          {/* Seen as the inlay in the wood just above. */}
          <span className="arpely-name">Arpely </span>is the next Daily Fret
        </h2>
        {showNew && <p className="arpely-new">Riffs, scales, five coach voices.</p>}
        {account && <p>Same email, same practice.</p>}
        {losing && (
          <p className="arpely-first">
            Your {losing} won’t move without a Daily Fret account.
          </p>
        )}
        {stays && <p>{stays.split(/(signed-out)/i).map((t, i) => (i === 1 ? <span key={i}>{t}</span> : t))}</p>}
      </div>
      <div className={losing ? 'arpely-acts is-three' : 'arpely-acts'}>
        <button type="button" className="arpely-stay" onClick={stay}>
          Stay here
        </button>
        {/* Same tab: an installed iPhone app opens it in a sheet with its own way back. */}
        <a className="arpely-go" href={ARPELY_URL}>
          {losing ? 'Go anyway' : 'Go to Arpely'}
        </a>
        {losing && (
          <button type="button" className="arpely-create" onClick={onOpenAccount}>
            Create account
          </button>
        )}
      </div>
    </section>
  );
}
