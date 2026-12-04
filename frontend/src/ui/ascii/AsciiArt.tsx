// A card image rendered as ASCII in phosphor purple (THEMES.md §4, "Card art"), computed from the real picture.
// The browser can only read the pixels of an image served with CORS; when it cannot, `onUnavailable` lets the
// caller fall back to the real image under a phosphor tint. The text is decoration: the caller gives the name.
import { useEffect, useState, type CSSProperties } from 'react';

const RAMP = ' .:-=+*#%@';

export function AsciiArt({ src, columns = 44, onUnavailable }: { src: string; columns?: number; onUnavailable: () => void }) {
  const [art, setArt] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      try {
        const rows = Math.round((columns * img.naturalHeight) / img.naturalWidth / 2);
        const canvas = document.createElement('canvas');
        canvas.width = columns;
        canvas.height = rows;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('no 2d context');
        ctx.drawImage(img, 0, 0, columns, rows);
        const { data } = ctx.getImageData(0, 0, columns, rows);
        const lines: string[] = [];
        for (let y = 0; y < rows; y++) {
          let line = '';
          for (let x = 0; x < columns; x++) {
            const i = (y * columns + x) * 4;
            const luma = (0.2126 * data[i]! + 0.7152 * data[i + 1]! + 0.0722 * data[i + 2]!) / 255;
            line += RAMP[Math.min(RAMP.length - 1, Math.floor(luma * RAMP.length))];
          }
          lines.push(line);
        }
        if (!cancelled) setArt(lines.join('\n'));
      } catch {
        if (!cancelled) onUnavailable(); // a tainted canvas: the server sent no CORS header
      }
    };
    img.onerror = () => { if (!cancelled) onUnavailable(); };
    img.src = src;
    return () => { cancelled = true; };
  }, [src, columns, onUnavailable]);

  if (art === null) return <pre className="ascii-art ascii-art-loading" aria-hidden="true">{'\n'.repeat(8)}</pre>;
  return <pre className="ascii-art" aria-hidden="true">{art}</pre>;
}

/** A block-character line chart for CRT/VHS (THEMES.md §4, "Charts"); the caller keeps the table view beside it. */
export function AsciiChart({ values, height = 8 }: { values: readonly number[]; height?: number }) {
  if (values.length === 0) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const blocks = ' ▁▂▃▄▅▆▇█';
  const levels = values.map((v) => ((v - min) / span) * height);
  const lines: string[] = [];
  for (let row = height - 1; row >= 0; row--) {
    lines.push(levels.map((l) => {
      const fill = l - row;
      if (fill >= 1) return '█';
      if (fill <= 0) return ' ';
      return blocks[Math.round(fill * 8)] ?? ' ';
    }).join(''));
  }
  // --cols lets the chart's container scale the type so every column fits its width.
  return <pre className="ascii-art" aria-hidden="true" style={{ '--cols': values.length } as CSSProperties}>{lines.join('\n')}</pre>;
}
