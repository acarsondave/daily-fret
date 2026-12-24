import { YoutubeLogo } from '@phosphor-icons/react';
import { ChartMiniature } from './ChartMiniature';
import { ICON_STROKE } from '../icons/Icon';
import type { SongTimeline } from '../../lib/songTiming';
import './songModeChoice.css';

// Two ways to play a song, as two pictures. The chart card runs this song's own bars; the record
// card carries the YouTube mark. The choice also appears inside a coached session, because
// otherwise chart mode would never be found there.
// Offline, the record card is struck through and can't be picked. It is not dimmed: the app never
// shows availability by making text harder to read.

export type SongMode = 'chart' | 'record';

interface Props {
  /** The chart's own timeline, or null when this song has no bars to scroll. */
  timeline: SongTimeline | null;
  online: boolean;
  onPick: (mode: SongMode) => void;
}

export function SongModeChoice({ timeline, online, onPick }: Props) {
  return (
    <div className="song-modes" role="group" aria-label="How to play this song">
      {timeline && (
        <button className="song-mode is-chart" onClick={() => onPick('chart')} autoFocus>
          <ChartMiniature timeline={timeline} />
          <span className="song-mode-name">Play the song</span>
        </button>
      )}
      <button
        className="song-mode is-record"
        onClick={() => onPick('record')}
        disabled={!online}
        autoFocus={!timeline}
      >
        <span className="song-mode-art">
          <YoutubeLogo size={34} color="#ff5252" weight="fill" />
          {!online && <Strike />}
        </span>
        <span className="song-mode-name">Play with the band</span>
      </button>
    </div>
  );
}

/**
 * The card, crossed out.
 *
 * Drawn rather than styled so it holds the icon set's 1.75 pen at any card
 * shape: a border or a gradient rule would thicken and thin with the aspect
 * ratio, and a CSS line-through would only reach the words.
 */
function Strike() {
  return (
    <svg
      className="song-mode-strike"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <line
        x1="6"
        y1="6"
        x2="94"
        y2="94"
        stroke="currentColor"
        strokeWidth={ICON_STROKE}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
