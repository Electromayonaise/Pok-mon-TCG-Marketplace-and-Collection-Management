// The VHS layer over the whole screen in CRT/VHS (THEMES.md §4, "The VHS layer"). Decoration only: hidden from
// assistive technology and from the pointer; theme/vhs.css decides what shows at each effects level.
export function VhsOverlay() {
  return (
    <div className="vhs" aria-hidden="true">
      <div className="vhs-scanlines" />
      <div className="vhs-grain" />
      <div className="vhs-tracking" />
      <div className="vhs-head" />
    </div>
  );
}

