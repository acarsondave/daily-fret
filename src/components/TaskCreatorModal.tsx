import { useId, useState } from 'react';
import { defaultLesson } from '../lib/lessons';
import { Modal } from './Modal';
import { useStore } from '../store';
import { PlusIcon, TrashIcon } from './icons';
import clsx from 'clsx';
import { sanitizeMinutes } from '../lib/coached';
import { SongPicker } from './SongPicker';
import { useSongs } from '../hooks/useSongs';
import { StrumPatternSelect } from './StrumPatternSelect';
import { DEFAULT_PRACTICE_BPM } from '../lib/tempo';
import { MAX_BPM, MIN_BPM } from '../audio/metronome';
import type { DrillConfig, DrillKind, TimedBlock } from '../types';
import './TaskCreatorModal.css';
import './drill-fields.css';

const DRILL_CHORDS = ['A', 'C', 'D', 'E', 'G', 'Am', 'Dm', 'Em', 'F'];

interface TaskCreatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  routineId: string;
}

export function TaskCreatorModal({ isOpen, onClose, routineId }: TaskCreatorModalProps) {
  const addTask = useStore(state => state.addTask);
  // Stable per-instance ids so the visible labels above these fields are
  // actually bound to them. They were plain <label> elements with nothing to
  // point at, which is a label a screen reader never reads.
  const fieldId = useId();
  const songs = useSongs();
  const firstSongId = songs[0]?.id ?? '';
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState('');
  const [drillKind, setDrillKind] = useState<DrillKind | 'none'>('none');
  const [changesChords, setChangesChords] = useState<string[]>(['A', 'D', 'E']);
  const [trainerChords, setTrainerChords] = useState<string[]>(['A', 'D', 'E', 'G', 'C']);
  const [songId, setSongId] = useState<string>(firstSongId);
  // The tempo a timing block is measured at. It is part of what the result means
  // (holding 70 and holding 110 are different exercises and are filed apart), so
  // it is set here rather than left to whatever the click happened to be on.
  const [timingBpm, setTimingBpm] = useState(DEFAULT_PRACTICE_BPM);
  const [blocks, setBlocks] = useState<TimedBlock[]>([]);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setDuration('');
    setDrillKind('none');
    setChangesChords(['A', 'D', 'E']);
    setTrainerChords(['A', 'D', 'E', 'G', 'C']);
    setSongId(firstSongId);
    setTimingBpm(DEFAULT_PRACTICE_BPM);
    setBlocks([]);
  };

  const addBlock = () =>
    setBlocks((prev) => [...prev, { id: crypto.randomUUID(), label: '', durationSec: 60 }]);
  const updateBlock = (id: string, patch: Partial<TimedBlock>) =>
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  const removeBlock = (id: string) => setBlocks((prev) => prev.filter((b) => b.id !== id));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    let drill: DrillConfig | undefined;
    if (drillKind === 'one-minute-changes') {
      drill = {
        kind: 'one-minute-changes',
        chords: changesChords.length >= 2 ? changesChords : ['A', 'D'],
        durationSec: 60,
      };
    } else if (drillKind === 'chord-rotation') {
      drill = {
        kind: 'chord-rotation',
        chords: changesChords.length >= 2 ? changesChords : ['D', 'A', 'E'],
        durationSec: 60,
      };
    } else if (drillKind === 'chord-trainer') {
      drill = {
        kind: 'chord-trainer',
        chords: trainerChords.length >= 2 ? trainerChords : ['A', 'D', 'E', 'G', 'C'],
        durationSec: 60,
      };
    } else if (drillKind === 'strum-timing') {
      drill = { kind: 'strum-timing', durationSec: 60, bpm: timingBpm };
    } else if (drillKind === 'strum-pattern') {
      // No deck stated: the drill deals the opening rungs of the ladder, which
      // is what a player the app has never seen should be given.
      drill = { kind: 'strum-pattern', durationSec: 90, bpm: timingBpm };
    } else if (drillKind === 'alternate-picking') {
      drill = { kind: 'alternate-picking', durationSec: 60, bpm: timingBpm };
    } else if (drillKind === 'note-finder') {
      // No rung stated: the drill reads its own history and runs the lowest one
      // not yet cleared, which is what a player the app has never seen should be
      // given and what a player five grades in should be given too.
      drill = { kind: 'note-finder', durationSec: 60 };
    } else if (drillKind === 'note-circle') {
      drill = { kind: 'note-circle', durationSec: 60 };
    } else if (drillKind === 'interval-ear') {
      drill = { kind: 'interval-ear', durationSec: 60, mode: 'name' };
    } else if (drillKind === 'song') {
      drill = { kind: 'song', songId };
    }

    // A "None" task can carry several named timed blocks (e.g. strumming
    // patterns). Drop blank rows and only keep blocks when no live drill is set.
    const cleanBlocks =
      drillKind === 'none'
        ? blocks
            .map((b) => ({ ...b, label: b.label.trim() }))
            .filter((b) => b.label && b.durationSec > 0)
        : [];

    addTask(routineId, {
      id: crypto.randomUUID(),
      title: title.trim(),
      description: description.trim(),
      duration: duration.trim() || '5',
      drill,
      lesson: drill && (drill.kind === 'note-circle' || drill.kind === 'interval-ear') ? defaultLesson(drill.kind) : undefined,
      blocks: cleanBlocks.length ? cleanBlocks : undefined,
    });

    resetForm();
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} position="center" label="Add a task">
      <div className="task-creator-content">
        <div className="task-creator-header">
          <h2 className="task-creator-title">Add New Task</h2>
        </div>

        <form onSubmit={handleSubmit} className="task-creator-form">
          <div className="form-group">
            <label htmlFor={`${fieldId}-title`}>Task Title</label>
            <input
              id={`${fieldId}-title`}
              type="text"
              className="task-input"
              placeholder="e.g. Spider Exercises" 
              value={title}
              onChange={e => setTitle(e.target.value)}
              autoFocus
              required 
              maxLength={60}
            />
          </div>

          <div className="form-group">
            <label htmlFor={`${fieldId}-duration`}>Duration</label>
            <div className="task-duration-field">
              <input
                id={`${fieldId}-duration`}
                type="text"
                className="task-input"
                placeholder="Minutes"
                value={duration}
                onChange={e => setDuration(sanitizeMinutes(e.target.value))}
                inputMode="numeric"
                pattern="[0-9]*"
              />
              <span className="task-duration-suffix">mins</span>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor={`${fieldId}-desc`}>Description (Optional)</label>
            <textarea
              id={`${fieldId}-desc`}
              className="task-input task-textarea" 
              placeholder="e.g. Start at 1st fret, alternate picking." 
              value={description}
              onChange={e => setDescription(e.target.value)}
              maxLength={300}
            />
          </div>
          
          <div className="drill-edit">
            <span className="drill-edit-label">Live drill</span>
            <div className="drill-segment">
              {([
                ['none', 'None'],
                ['one-minute-changes', 'Changes'],
                ['chord-rotation', 'Anchor'],
                ['chord-trainer', 'Trainer'],
                ['strum-timing', 'Timing'],
                ['strum-pattern', 'Patterns'],
                ['alternate-picking', 'Picking'],
                ['note-finder', 'Notes'],
                ['note-circle', 'Circle'],
                ['interval-ear', 'Ear'],
                ['song', 'Song'],
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={clsx('drill-segment-btn', drillKind === value && 'active')}
                  onClick={() => setDrillKind(value)}
                >
                  {label}
                </button>
              ))}
            </div>
            {(drillKind === 'strum-timing' || drillKind === 'strum-pattern') && (
              <>
                <span className="drill-hint">
                  {drillKind === 'strum-pattern'
                    ? 'Patterns dealt from a deck against a click that never stops. Needs speakers rather than headphones.'
                    : 'One down strum per click, measured against the click in the room. Needs speakers rather than headphones.'}
                </span>
                <label className="drill-bpm" htmlFor={`${fieldId}-bpm`}>
                  <span>Tempo</span>
                  <input
                    id={`${fieldId}-bpm`}
                    type="range"
                    min={MIN_BPM}
                    max={MAX_BPM}
                    value={timingBpm}
                    onChange={(e) => setTimingBpm(Number(e.target.value))}
                  />
                  <output htmlFor={`${fieldId}-bpm`}>{timingBpm} BPM</output>
                </label>
              </>
            )}
            {drillKind === 'one-minute-changes' && (
              <>
                <span className="drill-hint">Chords to switch between (each pair becomes its own task)</span>
                <div className="drill-chip-grid">
                  {DRILL_CHORDS.map(c => (
                    <button
                      key={c}
                      type="button"
                      className={clsx('drill-chip', changesChords.includes(c) && 'active')}
                      onClick={() => setChangesChords(prev =>
                        prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c],
                      )}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </>
            )}
            {drillKind === 'chord-rotation' && (
              <>
                <span className="drill-hint">Chords to rotate through, in the order you tap them</span>
                <div className="drill-chip-grid">
                  {DRILL_CHORDS.map(c => (
                    <button
                      key={c}
                      type="button"
                      className={clsx('drill-chip', changesChords.includes(c) && 'active')}
                      onClick={() => setChangesChords(prev =>
                        prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c],
                      )}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </>
            )}
            {drillKind === 'chord-trainer' && (
              <>
                <span className="drill-hint">Chords to reinforce (all you've learned)</span>
                <div className="drill-chip-grid">
                  {DRILL_CHORDS.map(c => (
                    <button
                      key={c}
                      type="button"
                      className={clsx('drill-chip', trainerChords.includes(c) && 'active')}
                      onClick={() => setTrainerChords(prev =>
                        prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c],
                      )}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </>
            )}
            {drillKind === 'note-finder' && (
              <span className="drill-hint">
                The app names a note and a string, you play it, the pitch is
                heard back. It picks its own level from your last runs.
              </span>
            )}
            {drillKind === 'note-circle' && (
              <span className="drill-hint">
                Quick questions on notes, sharps and flats, tones and strings. What is due comes first.
              </span>
            )}
            {drillKind === 'interval-ear' && (
              <span className="drill-hint">
                Hear two notes and name the interval, or sing it back. Fifths, fourths and octaves.
              </span>
            )}
            {drillKind === 'song' && (
              <>
                <span className="drill-hint">Play along to the chords at your own pace</span>
                <SongPicker value={songId} onChange={setSongId} />
              </>
            )}
            {drillKind === 'none' && (
              <>
                <span className="drill-hint">
                  Timed blocks (optional). Each block is saved as its own task.
                </span>
                <div className="drill-blocks">
                  {blocks.map(block => (
                    <div key={block.id} className="drill-block">
                      <div className="drill-block-row">
                        <input
                          type="text"
                          className="task-input"
                          aria-label="Block name"
                          placeholder="e.g. Pattern 1"
                          value={block.label}
                          onChange={e => updateBlock(block.id, { label: e.target.value })}
                          maxLength={40}
                        />
                        <div className="drill-block-mins">
                          <input
                            type="text"
                            className="task-input"
                            aria-label="Block minutes"
                            placeholder="Min"
                            value={String(Math.round(block.durationSec / 60))}
                            onChange={e => {
                              const m = parseInt(sanitizeMinutes(e.target.value) || '0', 10);
                              updateBlock(block.id, { durationSec: Math.max(1, m) * 60 });
                            }}
                            inputMode="numeric"
                          />
                          <span className="task-duration-suffix">min</span>
                        </div>
                        <button
                          type="button"
                          className="drill-block-remove"
                          onClick={() => removeBlock(block.id)}
                          title="Remove block"
                        >
                          <TrashIcon size={16} />
                        </button>
                      </div>
                      <StrumPatternSelect
                        value={block.pattern ?? ''}
                        onChange={p => updateBlock(block.id, { pattern: p || undefined })}
                      />
                      {/* A timed block has no measurable change rate to derive a
                          tempo from, so a riff or pattern with a real tempo says
                          it here. Blank leaves the standard practice click. */}
                      <div className="drill-block-bpm">
                        <input
                          type="text"
                          className="task-input"
                          placeholder="Tempo"
                          value={block.bpm ? String(block.bpm) : ''}
                          onChange={e => {
                            const raw = e.target.value.replace(/\D/g, '').slice(0, 3);
                            updateBlock(block.id, { bpm: raw ? parseInt(raw, 10) : undefined });
                          }}
                          inputMode="numeric"
                          aria-label="Block tempo in BPM"
                        />
                        <span className="task-duration-suffix">BPM</span>
                      </div>
                    </div>
                  ))}
                  <button type="button" className="drill-block-add" onClick={addBlock}>
                    <PlusIcon size={14} /> Add block
                  </button>
                </div>
              </>
            )}
          </div>

          <button type="submit" className="task-submit-btn" disabled={!title.trim()}>
            <PlusIcon size={16} />
            <span>Add Task</span>
          </button>
        </form>
      </div>
    </Modal>
  );
}
