import type { ReactNode } from 'react';

// The wrapper every icon is drawn through, so they share one grid and one pen:
//   - 24x24 grid, drawn inside a 20x20 box so icons line up with text
//   - 1.75 stroke, round caps and joins
//   - currentColor only: the caller picks the colour
//   - hidden from assistive tech unless a `title` is given, since icons sit beside a label

export const ICON_STROKE = 1.75;

export interface IconProps {
  size?: number;
  className?: string;
  /** Override the stroke for a specific optical context. Rarely correct. */
  strokeWidth?: number;
  /** Supply only when the icon is the sole carrier of meaning. */
  title?: string;
  /**
   * Paint this mark a specific color. Prefer inheriting from the control, which
   * is what `currentColor` gives for free; this exists for the few places a
   * glyph is deliberately off the surrounding text color.
   */
  color?: string;
}

interface BaseProps extends IconProps {
  children: ReactNode;
}

export function IconBase({
  size = 20,
  className,
  strokeWidth = ICON_STROKE,
  title,
  color,
  children,
}: BaseProps) {
  return (
    <svg
      className={className ? `icon-glyph ${className}` : 'icon-glyph'}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={color ? { color } : undefined}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
    >
      {title && <title>{title}</title>}
      {children}
    </svg>
  );
}
