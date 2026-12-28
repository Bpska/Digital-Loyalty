import type { CSSProperties } from 'react';

/**
 * Renders a headline as fixed lines, one block per phrase, so it never breaks mid-phrase.
 * Each line is also a clean target for a line entrance.
 * Lines are kept whole (`nowrap`); size the type so the longest line fits at 360 px.
 * `mask`: each line is clipped, and its inner span (`--i` = line index) can rise into view
 * (the `.rise-lines` CSS entrance in globals.css).
 */
export function HeadingLines({ lines, mask = false }: { lines: readonly string[]; mask?: boolean }) {
  return (
    <>
      {lines.map((line, i) => {
        // Keeps a word gap for copy-paste and screen readers between lines
        const gap = i < lines.length - 1 ? ' ' : null;
        if (!mask) {
          return (
            <span key={i} data-line className="block whitespace-nowrap">
              {line}
              {gap}
            </span>
          );
        }
        return (
          <span key={i} data-line className="line-mask block">
            <span className="block whitespace-nowrap" style={{ '--i': i } as CSSProperties}>
              {line}
              {gap}
            </span>
          </span>
        );
      })}
    </>
  );
}
