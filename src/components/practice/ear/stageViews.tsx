// One screen per exercise. They only draw: what happens next is decided in src/ear/stages.ts.

import { useEffect, useState, useSyncExternalStore } from 'react';
import clsx from 'clsx';
import { INTERVALS, PLAYS, barLines, type IntervalId, type Spot, type Tune } from '../../../ear/notes';
import type { FindNote, LearnSet, TellSet, TuneHunt } from '../../../ear/stages';
import { MusicNoteIcon, PlayIcon, SkipIcon } from '../../icons';
import { SignalMeter } from '../SignalMeter';
import { TabStaff } from '../TabStaff';
import { QuestionNeck, EarNeck } from './EarNeck';
import type { EarSetup } from './useEarIo';
import { findWords, learnWords, type Words } from './words';

function useStage<S extends object>(stage: { subscribe: (fn: () => void) => () => void; get: () => S }): S {
  return useSyncExternalStore(stage.subscribe, stage.get);
}

function Say({ say, sub, tone }: Words) {
  return (
    <div className={clsx('ear-words', tone && `is-${tone}`)} role="status" data-testid="ear-words">
      <p className="ear-say">{say}</p>
      <p className="ear-sub">{sub ?? '\u00a0'}</p>
    </div>
  );
}

/** Whether the app hears anything at all. Hidden while it is deaf to its own sound, so it never moves to that. */
function Hearing({ setup, live }: { setup: EarSetup; live: boolean }) {
  const [level, setLevel] = useState<'silent' | 'weak' | 'good' | 'loud'>('good');
  useEffect(() => {
    let quietSince = performance.now();
    const id = setInterval(() => {
      const rms = setup.level(), now = performance.now();
      if (rms > 0.006 || setup.deaf()) quietSince = now;
      // Breathing in is not a fault: only a long silence is worth a word.
      setLevel(rms > 0.6 ? 'loud' : now - quietSince > 5000 ? 'silent' : rms < 0.02 ? 'weak' : 'good');
    }, 150);
    return () => clearInterval(id);
  }, [setup]);
  return <div className={clsx('ear-hearing', !live && 'is-off')} aria-hidden={!live}><SignalMeter quality={live ? level : 'weak'} /></div>;
}

export function FindView({ stage, setup }: { stage: FindNote; setup: EarSetup }) {
  const s = useStage(stage);
  return (
    <>
      <div className="ear-picture"><Pips done={s.phase === 'hum' ? 0 : s.n + Number(s.there)} of={s.of} /></div>
      <Say {...findWords(s)} />
      <Hearing setup={setup} live={!s.playing} />
      <div className="ear-foot">
        <button type="button" className="te-aux" disabled={s.phase !== 'match' || s.there} onClick={() => stage.again()}><PlayIcon size={16} /> Hear again</button>
        <button type="button" className="te-aux" disabled={s.phase !== 'match'} onClick={() => stage.skip()}><SkipIcon size={16} /> Too hard to reach</button>
      </div>
    </>
  );
}

function Pips({ done, of }: { done: number; of: number }) {
  return (
    <div className="ear-pips" role="img" aria-label={`${done} of ${of}`}>
      {Array.from({ length: of }, (_, i) => <span key={i} className={i < done ? 'is-done' : undefined} />)}
    </div>
  );
}

export function LearnView({ stage, setup }: { stage: LearnSet; setup: EarSetup }) {
  const s = useStage(stage);
  const [songs, setSongs] = useState(false);
  const appSounds = s.phase === 'song' || s.phase === 'first';
  const verdict = s.phase === 'verdict';
  const list = INTERVALS[s.question.interval].songs;
  return (
    <>
      <div className="ear-picture">
        <QuestionNeck question={s.question} next={verdict ? 'found' : s.shape ? 'shown' : 'hidden'} />
      </div>
      <Say {...learnWords(s)} />
      {s.quiet
        ? <p className="ear-quiet">Without the mic you judge it yourself</p>
        : <Hearing setup={setup} live={!appSounds && !verdict} />}
      {songs ? (
        <div className="ear-foot ear-songs" role="group" aria-label="Song">
          {list.map((song) => (
            <button key={song.id} type="button" className={clsx('te-aux', song.id === s.song.id && 'is-on')} aria-pressed={song.id === s.song.id}
              onClick={() => { stage.useSong(song.id); setSongs(false); }}>
              {song.name}
            </button>
          ))}
        </div>
      ) : s.quiet && (s.phase === 'play-root' || s.phase === 'play-next') ? (
        <div className="ear-foot">
          <button type="button" className="te-aux" onClick={() => stage.again()}><PlayIcon size={16} /> Hear again</button>
          <button type="button" className="practice-btn ghost" onClick={() => stage.mark(false)}>I was off</button>
          <button type="button" className="practice-btn primary" onClick={() => stage.mark(true)}>I had it</button>
        </div>
      ) : (
        <div className="ear-foot">
          <button type="button" className="te-aux" onClick={() => stage.again()}><PlayIcon size={16} /> Hear again</button>
          <button type="button" className="te-aux" disabled={verdict} onClick={() => setSongs(true)}><MusicNoteIcon size={16} /> Song</button>
          {verdict
            ? <button type="button" className="te-aux" disabled={s.full} onClick={() => stage.next()}>Next</button>
            : <button type="button" className="te-aux" disabled={appSounds} onClick={() => stage.skip()}>{s.quiet ? 'I sang it' : <><SkipIcon size={16} /> Skip</>}</button>}
        </div>
      )}
    </>
  );
}

function tellWords(s: ReturnType<TellSet['get']>, sameNote: boolean): Words {
  if (s.verdict !== null) {
    if (s.verdict) return { say: 'Right', sub: s.gut === s.question.interval ? 'So was your first guess' : 'The song got you there', tone: 'right' };
    return { say: `It was ${s.question.interval === 'P8' ? 'an octave' : `a ${INTERVALS[s.question.interval].short}`}`, sub: 'Listen to the distance', tone: 'wrong' };
  }
  if (s.test) return { say: 'Which one is it?', sub: `${s.n} of ${s.of}. Change it until it moves on.` };
  if (!s.gut) return { say: 'Which one is it?', sub: sameNote ? 'Always the same first note' : 'New first note, same distances' };
  return { say: 'Check with the song', sub: 'Then pick again. The same is fine.' };
}

export function TellView({ stage, songs }: { stage: TellSet; songs: Partial<Record<IntervalId, string>> }) {
  const s = useStage(stage);
  return (
    <>
      <div className="ear-picture">
        {s.test ? <Pips done={s.plays} of={PLAYS} /> : (
          <button type="button" className={clsx('ear-replay', s.playing && 'is-playing')} onClick={() => stage.again()}>
            <span aria-hidden="true"><PlayIcon size={32} /></span>Hear again
          </button>
        )}
      </div>
      <Say {...tellWords(s, stage.part.level === 0)} />
      <div className="te-tray is-intervals" role="group" aria-label="Interval">
        {s.known.map((id) => (
          <button
            key={id} type="button" data-value={id}
            aria-pressed={(s.answer ?? s.gut) === id}
            className={clsx('te-key ear-key',
              s.verdict === null && (s.answer ?? s.gut) === id && 'is-answer',
              s.verdict !== null && s.question.interval === id && (s.verdict ? 'is-right' : 'is-answer'),
              s.verdict === false && s.answer === id && 'is-wrong')}
            onClick={() => stage.pick(id)}
          >
            {INTERVALS[id].name}{!s.test && <small>{INTERVALS[id].songs.find((x) => x.id === songs[id])?.name}</small>}
          </button>
        ))}
      </div>
      <div className="ear-foot">
        <button type="button" className="te-aux" disabled={s.full || (s.test ? !s.answer : s.verdict === null)} onClick={() => stage.next()}><SkipIcon size={16} /> Next</button>
      </div>
    </>
  );
}

const ROWS = ['e', 'B', 'G', 'D', 'A', 'E'];
function asTab(tune: Tune, spots: readonly Spot[]): string {
  const bars = barLines(tune);
  return ROWS.map((name, i) => `${name}|-${spots.map((s, n) => (bars[n] ? '|-' : '') + (s.string === i + 1 ? `${s.fret}` : '').padEnd(3, '-')).join('')}|`).join('\n');
}

export function TuneView({ stage, setup, onNext }: { stage: TuneHunt; setup: EarSetup; onNext: () => void }) {
  const s = useStage(stage);
  const spot = `string ${s.start.string}, fret ${s.start.fret}`;
  const finger = s.place === 0 ? 'first finger' : 'little finger';
  const from = s.place === 0 ? s.start.fret : s.start.fret - 3;
  const words: Words = s.done
    ? { say: 'You found it', sub: s.peeked ? 'With the tab this time' : 'All by ear', tone: 'right' }
    : s.last === 'wrong' ? { say: 'Not that one', sub: s.at ? 'Keep hunting. You keep your place.' : `Start on ${spot}`, tone: 'nudge' }
      : { say: `Play ${s.tune.name}`, sub: `Start on ${spot}, ${finger}` };
  return (
    <>
      <div className="ear-picture">
        {s.tab
          ? <TabStaff source={asTab(s.tune, s.tab)} />
          : <EarNeck from={Math.max(1, from - 1)} to={from + 4} marks={[{ stringPosition: s.start.string, fret: s.start.fret, kind: 'show', name: true }]} />}
      </div>
      <Say {...words} />
      {!s.quiet && <Pips done={s.at} of={s.tune.notes.length} />}
      {!s.quiet && !s.done && <Hearing setup={setup} live={!s.playing} />}
      <div className="ear-foot">
        {s.done ? (
          <button type="button" className="practice-btn primary" onClick={onNext}>Next</button>
        ) : (
          <>
            <button type="button" className="te-aux" onClick={() => stage.again()}><PlayIcon size={16} /> First note</button>
            <button type="button" className="te-aux" onClick={() => stage.hearTune()}><MusicNoteIcon size={16} /> Whole tune</button>
            {s.at > 0 && <button type="button" className="te-aux" onClick={() => stage.restart()}>Start over</button>}
            {s.quiet && <button type="button" className="te-aux" onClick={() => stage.mark()}>I found it</button>}
            {!s.tab && <button type="button" className="te-aux" onClick={() => stage.peek()}>Show tab</button>}
          </>
        )}
      </div>
    </>
  );
}
