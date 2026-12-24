// Catches a lazy surface that fails to load, so it does not take the whole app to the root
// ErrorBoundary. Suspense only handles a pending import, not a rejected one. This happens when a
// redeploy removes the old hashed chunks while a tab is open.
// The fallback fills the surface's footprint and leaves the rest of the app visible.
// It offers Reload, not retry: React caches a lazy component's rejected promise.

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RetryIcon } from './icons';
import './surfaceBoundary.css';

interface Props {
  /**
   * What the user was opening, in their words. Used verbatim, so pass "Progress"
   * and not "JourneyPanel".
   */
  name: string;
  /** A way out that is not a reload, when the surface has somewhere to go back to. */
  onDismiss?: () => void;
  /**
   * True for a surface that would have covered the screen: a drill, the coached
   * session, settings.
   *
   * The inline form takes the room the panel would have taken, which is what
   * makes the failure legibly local. A full-screen surface has no such room in
   * the flow, so its absence is drawn where it would have opened instead, over
   * a scrim, and it is always dismissable.
   */
  overlay?: boolean;
  /**
   * Changes when the guarded surface does (open task id, selected tab, null when nothing is open).
   * An error boundary latches, so this resets it, or the old failure would show over another surface.
   * A prop because several surfaces sit under an AnimatePresence that must stay mounted for the
   * closing animation.
   */
  resetKey?: string | null;
  children: ReactNode;
}

interface State {
  failed: boolean;
  shownFor: string | null | undefined;
}

export class SurfaceBoundary extends Component<Props, State> {
  state: State = { failed: false, shownFor: undefined };

  static getDerivedStateFromError(): Partial<State> {
    return { failed: true };
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    if (state.failed && state.shownFor !== props.resetKey) {
      return { failed: false, shownFor: props.resetKey };
    }
    if (!state.failed && state.shownFor !== props.resetKey) {
      return { shownFor: props.resetKey };
    }
    return null;
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Logged rather than swallowed. A chunk that will not load is worth finding
    // in a console when someone reports a screen that would not open.
    console.error(`The ${this.props.name} screen failed to load`, error, info.componentStack);
  }

  render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <SurfaceMissing
        name={this.props.name}
        onDismiss={this.props.onDismiss}
        overlay={this.props.overlay}
      />
    );
  }
}

interface MissingProps {
  name: string;
  onDismiss?: () => void;
  overlay?: boolean;
}

export function SurfaceMissing({ name, onDismiss, overlay }: MissingProps) {
  const panel = (
    <div className={overlay ? 'surface-missing is-full' : 'surface-missing'} role="alert">
      <p className="surface-missing-title">{name} did not load.</p>
      {/* The one thing worth knowing before pressing reload, and the only claim
          here that is certain: the practice store writes to disk on every
          change, so nothing is lost. Why the chunk failed is not certain, so it
          is not asserted. */}
      <p className="surface-missing-body">
        Your practice is saved. Reloading fetches the current version.
      </p>
      <div className="surface-missing-actions">
        <button
          type="button"
          className="surface-missing-btn is-primary"
          onClick={() => window.location.reload()}
        >
          <RetryIcon size={16} /> Reload
        </button>
        {onDismiss && (
          <button type="button" className="surface-missing-btn" onClick={onDismiss}>
            Go back
          </button>
        )}
      </div>
    </div>
  );

  if (!overlay) return panel;
  return <div className="surface-missing-scrim">{panel}</div>;
}
