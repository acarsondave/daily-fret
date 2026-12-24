import type { ReactNode } from 'react';
import './emptyState.css';

interface Props {
  /**
   * A drawing of this panel with something in it, at the weight of a thing that
   * has not happened yet. See EmptyPreviews.
   */
  preview: ReactNode;
  title: string;
  action?: { label: string; onClick: () => void };
}

/**
 * The shape of every empty state: a dashed outline (as in surfaceBoundary.css) with a ghost of the
 * filled screen inside, the state in words and the one tap that ends it.
 */
export function EmptyState({ preview, title, action }: Props) {
  return (
    <div className="empty-state">
      <div className="empty-state-preview">{preview}</div>
      <h3 className="empty-state-title">{title}</h3>
      {action && (
        <button type="button" className="empty-state-action" onClick={action.onClick}>
          {action.label}
        </button>
      )}
    </div>
  );
}
