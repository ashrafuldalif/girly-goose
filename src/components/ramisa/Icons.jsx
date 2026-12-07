import { forwardRef } from "react";

/* Every shape carries pathLength={1} — one full stroke = one dash — enabling the
   CSS draw-on animations in the motion layer (see styles/motion.css). */
const PATHS = {
  search: (<><circle cx="11" cy="11" r="6.5" pathLength="1" /><path d="M16 16l4.5 4.5" pathLength="1" /></>),
  bag: (<><path d="M5 8h14l-1 12H6L5 8z" pathLength="1" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" pathLength="1" /></>),
  account: (<><circle cx="12" cy="8" r="4" pathLength="1" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" pathLength="1" /></>),
  wishlist: (<path d="M12 20.5S3 15 3 8.8a4.8 4.8 0 0 1 9-2.4 4.8 4.8 0 0 1 9 2.4C21 15 12 20.5 12 20.5z" pathLength="1" />),
  arrow: (<path d="M3 12h18M15 6l6 6-6 6" pathLength="1" />),
  close: (<path d="M5 5l14 14M19 5L5 19" pathLength="1" />),
  menu: (<path d="M3 8h18M3 16h18" pathLength="1" />),
  plus: (<path d="M12 4v16M4 12h16" pathLength="1" />),
  minus: (<path d="M4 12h16" pathLength="1" />),
  filter: (<><path d="M3 7h9M18 7h3M3 17h3M12 17h9" pathLength="1" /><circle cx="15" cy="7" r="2" pathLength="1" /><circle cx="9" cy="17" r="2" pathLength="1" /></>),
  sun: (<><circle cx="12" cy="12" r="4" pathLength="1" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" pathLength="1" /></>),
  moon: (<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" pathLength="1" />),
  eye: (<><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" pathLength="1" /><circle cx="12" cy="12" r="3" pathLength="1" /></>),
  eyeoff: (<><path d="M4 4l16 16" pathLength="1" /><path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17.4 17.4 0 0 1-3.2 4M6.6 6.6A16.4 16.4 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 4.3-1" pathLength="1" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" pathLength="1" /></>),
  chat: (<path d="M4 5h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H9l-5 4V6a1 1 0 0 1 1-1z" pathLength="1" />),
};

export const ICON_NAMES = ["search", "bag", "account", "wishlist", "arrow", "close", "menu", "plus", "filter", "sun", "moon"];

/**
 * 24px glyph in the house style (1.25px strokes). `data-glyph` lets the motion
 * layer target per-icon draw-on animations. Inherits the current text colour.
 */
export const Glyph = forwardRef(function Glyph({ name, className = "", ...rest }, ref) {
  return (
    <svg ref={ref} className={`rm-glyph ${className}`.trim()} data-glyph={name} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...rest}>
      {PATHS[name]}
    </svg>
  );
});

/** 24px glyph in a 44px touch target. Always pass an accessible `label`. */
export const IconButton = forwardRef(function IconButton({ name, label, pressed, className = "", ...rest }, ref) {
  return (
    <button ref={ref} type="button" className={`rm-icon ${className}`.trim()} aria-label={label}
      aria-pressed={pressed === undefined ? undefined : pressed} {...rest}>
      <Glyph name={name} />
    </button>
  );
});
