/** A VCR on-screen word beside a real label ("PLAY ▶", "REC ●"; THEMES.md §4). Hidden from screen readers; shown in CRT/VHS only (theme/vhs.css). */
export function Osd({ children }: { children: string }) {
  return <span className="osd" aria-hidden="true">{children}</span>;
}
