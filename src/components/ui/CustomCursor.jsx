/* Bespoke pointer — an oxblood dot with a trailing loupe ring.
   Enabled only for fine pointers; touch and reduced-motion keep the native cursor. */

import { useEffect, useRef } from "react";

const LINK_TARGETS = "a, button, [role='button'], summary, label, select, .rm-card, .rm-chip";
const TEXT_TARGETS =
  "input:not([type='button']):not([type='submit']):not([type='checkbox']):not([type='radio']):not([type='range']):not([type='file']), textarea, [contenteditable='true']";

export function CustomCursor() {
  const shellRef = useRef(null);
  const dotRef = useRef(null);
  const ringRef = useRef(null);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const contrast = window.matchMedia("(forced-colors: active)");
    if (!fine.matches || calm.matches || contrast.matches) return undefined;

    const shell = shellRef.current;
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!shell || !dot || !ring) return undefined;

    document.documentElement.classList.add("rm-cursor-on");

    let x = -100;
    let y = -100;
    let ringX = x;
    let ringY = y;
    let frame = 0;
    let visible = false;

    const render = () => {
      ringX += (x - ringX) * 0.22;
      ringY += (y - ringY) * 0.22;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      frame = requestAnimationFrame(render);
    };

    const show = () => {
      if (visible) return;
      visible = true;
      shell.classList.add("is-visible");
      frame = requestAnimationFrame(render);
    };

    const hide = () => {
      visible = false;
      shell.classList.remove("is-visible", "is-link", "is-text", "is-down");
      cancelAnimationFrame(frame);
    };

    const onMove = (event) => {
      x = event.clientX;
      y = event.clientY;
      dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (!visible) {
        ringX = x;
        ringY = y;
        ring.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        show();
      }
    };

    const onOver = (event) => {
      if (!(event.target instanceof Element)) return;
      const isText = Boolean(event.target.closest(TEXT_TARGETS));
      shell.classList.toggle("is-text", isText);
      shell.classList.toggle("is-link", !isText && Boolean(event.target.closest(LINK_TARGETS)));
    };

    const onDown = () => shell.classList.add("is-down");
    const onUp = () => shell.classList.remove("is-down");
    const onOut = (event) => { if (event.relatedTarget === null) hide(); };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver, { passive: true });
    document.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("pointerout", onOut);
    window.addEventListener("blur", hide);

    return () => {
      cancelAnimationFrame(frame);
      document.documentElement.classList.remove("rm-cursor-on");
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointerout", onOut);
      window.removeEventListener("blur", hide);
    };
  }, []);

  return (
    <div className="rm-cursor" ref={shellRef} aria-hidden="true">
      <span className="rm-cursor__ring" ref={ringRef} />
      <span className="rm-cursor__dot" ref={dotRef} />
    </div>
  );
}
