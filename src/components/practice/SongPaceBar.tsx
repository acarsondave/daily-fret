import type { SongPace } from '../../lib/songTempo';

// The tempo drawn as a fraction of the song's own: the bar fills toward the record's tempo, with a
// mark where the player is. A song with no written tempo shows the number alone. When the audio is
// held, it says so in the metronome's words and colour.

interface Props {
  pace: SongPace;
  /** The chart's current fraction of the pace above. */
  rate: number;
  audible: boolean;
}

export function SongPaceBar({ pace, rate, audible }: Props) {
  const played = Math.round(pace.bpm * rate);
  const full = pace.fullBpm;
  const fraction = full ? Math.min(1, played / full) : null;
  const label = audible
    ? full
      ? `${played} of the song's ${full} beats per minute`
      : `${played} beats per minute`
    : 'The click and the chords cannot be heard right now.';

  return (
    <div className={audible ? 'song-pace' : 'song-pace is-silent'} role="status" aria-label={label}>
      {fraction !== null && (
        <span className="song-pace-gauge" aria-hidden="true">
          {/* The fill is scaled rather than resized: a width that transitions is
              a layout pass on every frame of it. The track's own radius clips
              the ends, so the cap stays round at any fraction. */}
          <span className="song-pace-track">
            <span className="song-pace-fill" style={{ transform: `scaleX(${fraction})` }} />
          </span>
          <span className="song-pace-mark" style={{ left: `${fraction * 100}%` }} />
        </span>
      )}
      <span className="song-pace-value" aria-hidden="true">
        {audible ? played : 'muted'}
      </span>
    </div>
  );
}
