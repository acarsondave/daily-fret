// Which overlay is on top, for Escape, Tab and paint order.
// Overlays listen for Escape on `window`, so without this a nested overlay and its parent both close
// (the song editor inside the task creator would lose its unsaved chart). Listener order cannot fix
// it, because the outer overlay always registers first.
// Layers are assigned here, not in stylesheets: chunks ship their own copies of `.practice-overlay`,
// so with equal specificity the load order decides which overlay paints on top.

/** Above the context menu (1000), below the crash screen (9999). */
const BASE_LAYER = 1100;

/** Room inside one layer for a backdrop and the panel that sits on it. */
const LAYER_STEP = 10;

export interface OverlayClaim {
  /** True while nothing has opened on top of this overlay. */
  isTop: () => boolean;
  /** The z-index this overlay paints at. */
  layer: number;
  /** Call on teardown. */
  release: () => void;
}

let stack: symbol[] = [];

/** Claim the top of the stack. Call `release` on teardown. */
export function pushOverlay(): OverlayClaim {
  const token = Symbol('overlay');
  stack.push(token);
  return {
    isTop: () => stack[stack.length - 1] === token,
    // Fixed at the moment of opening rather than recomputed. An overlay that
    // outlives one opened beneath it keeps the layer it claimed, because
    // "opened on top" is a fact about when it opened; recomputing would let a
    // surface drop behind something the user is still working in.
    layer: BASE_LAYER + (stack.length - 1) * LAYER_STEP,
    // Removed by identity rather than popped: overlays do not always unmount in
    // the order they mounted, and popping blindly would hand the top to
    // something already gone.
    release: () => {
      stack = stack.filter((t) => t !== token);
    },
  };
}

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

// The `tabIndex >= 0` filter below is not tidying. The selector above admits
// every enabled button, including one a roving-tabindex group has taken out of
// the tab order, so a group of that kind ending a dialog made `last` an element
// Tab can never reach and the wrap therefore never fired. Measured on the note
// circle, whose three radio groups are the last thing in the panel: Tab walked
// off the dialog onto the practice screen behind it. Any panel ending in tabs or
// a radio group had the same hole waiting.

/**
 * Keep Tab inside `panel`, wrapping at both ends.
 *
 * Beside the stack because it answers the same question from the other side:
 * while an overlay is on top, both Escape and Tab belong to it. An overlay that
 * leaks focus to the page underneath is an overlay in appearance only, because a
 * keyboard lands on controls it cannot see.
 */
export function containFocus(panel: HTMLElement, event: KeyboardEvent): void {
  const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => (el.offsetParent !== null || el === document.activeElement) && el.tabIndex >= 0,
  );
  if (items.length === 0) {
    event.preventDefault();
    panel.focus();
    return;
  }
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  if (event.shiftKey && (active === first || active === panel)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
}
