/* One oversized brilliant-cut watermark pinned in the page's blank space.
   It is the lowest layer on the site (sits behind every element), breathes
   between 10% and 20% opacity, and uses the studio showcase's motion: a
   continuous turntable turn with a slow vertical levitation. Shift + wheel
   rotates it manually; it can be dragged to another spot. */

import { useEffect, useRef, useState } from "react";
import { DIAMOND_WIREFRAME } from "./diamond3d.js";

/* The showcase spins at 0.55 rad/s * 0.6x default, expressed in degrees. */
const TURNTABLE_DEG_PER_SEC = (0.55 * 0.6 * 180) / Math.PI;

const BLOCKING_SELECTOR =
  "a,button,input,select,textarea,summary,label,img,video,canvas,iframe,[role='button'],.rm-card,.rm-chip";

export function DiamondCompanion() {
  const rootRef = useRef(null);
  const posRef = useRef(null);
  const sizeRef = useRef({ w: 600, h: 450 });
  const dragRef = useRef({ active: false, dx: 0, dy: 0 });
  const hoverRef = useRef(false);
  const frontPathRef = useRef(null);
  const backPathRef = useRef(null);
  const yawRef = useRef(0);
  const redrawRef = useRef(true);

  const [pos, setPos] = useState(null);
  const [placed, setPlaced] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let animFrame = 0;

    const { vertices, edges } = DIAMOND_WIREFRAME;

    /* Project the 3D wireframe: spin about its own vertical axis, tilt the
       crown toward the viewer, then faint-back / crisp-front by depth. */
    const drawGem = (time) => {
      const front = frontPathRef.current;
      const back = backPathRef.current;
      if (!front || !back || !vertices.length) return;

      const t = calm ? 0 : time;
      const yaw = (yawRef.current * Math.PI) / 180;
      /* The showcase keeps its camera still so the facets reveal themselves
         as the stone turns, then floats it on a slow sine. */
      const tilt = (9 * Math.PI) / 180;
      const cs = Math.cos(yaw);
      const sn = Math.sin(yaw);
      const ct = Math.cos(tilt);
      const st = Math.sin(tilt);
      const SCALE = 126;
      const CAM_Z = 7.5;
      const hover = Math.sin(t * 1.4) * 0.035 * SCALE;

      const n = vertices.length;
      const px = new Float32Array(n);
      const py = new Float32Array(n);
      const pz = new Float32Array(n);

      for (let i = 0; i < n; i++) {
        const v = vertices[i];
        const y0 = v[1] + 0.1;
        const x1 = v[0] * cs + v[2] * sn;
        const z1 = v[2] * cs - v[0] * sn;
        const y2 = y0 * ct - z1 * st;
        const z2 = y0 * st + z1 * ct;
        const f = (SCALE * CAM_Z) / (CAM_Z - z2);
        px[i] = 200 + x1 * f;
        py[i] = 150 - y2 * f - hover;
        pz[i] = z2;
      }

      const frontSegs = [];
      const backSegs = [];
      for (let i = 0; i < edges.length; i++) {
        const a = edges[i][0];
        const b = edges[i][1];
        const seg =
          `M${px[a].toFixed(1)} ${py[a].toFixed(1)}` +
          `L${px[b].toFixed(1)} ${py[b].toFixed(1)}`;
        if (pz[a] + pz[b] > 0) frontSegs.push(seg);
        else backSegs.push(seg);
      }
      back.setAttribute("d", backSegs.join(""));
      front.setAttribute("d", frontSegs.join(""));
    };

    const measure = () => {
      const el = rootRef.current;
      if (!el) return;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (w > 40) sizeRef.current = { w, h };
    };

    const clampPos = (x, y) => {
      const { w, h } = sizeRef.current;
      return {
        x: Math.min(Math.max(x, w / 2 + 4), window.innerWidth - w / 2 - 4),
        y: Math.min(Math.max(y, h / 2 + 4), window.innerHeight - h / 2 - 4),
      };
    };

    const place = () => {
      measure();
      const p = clampPos(window.innerWidth * 0.5, window.innerHeight * 0.46);
      posRef.current = p;
      setPos(p);
      setPlaced(true);
    };

    const insideGem = (x, y) => {
      const p = posRef.current;
      if (!p) return false;
      const { w, h } = sizeRef.current;
      return Math.abs(x - p.x) <= w / 2 && Math.abs(y - p.y) <= h / 2;
    };

    const onPointerMove = (event) => {
      if (event.pointerType !== "mouse") return;
      const blocking = event.target instanceof Element && event.target.closest(BLOCKING_SELECTOR);
      const hot = Boolean(!blocking && insideGem(event.clientX, event.clientY));
      if (hot !== hoverRef.current) {
        hoverRef.current = hot;
        setHovered(hot);
      }
      const drag = dragRef.current;
      if (!drag.active) return;
      const p = clampPos(event.clientX - drag.dx, event.clientY - drag.dy);
      posRef.current = p;
      setPos(p);
    };

    const onPointerDown = (event) => {
      if (event.pointerType !== "mouse" || event.button !== 0 || !hoverRef.current) return;
      dragRef.current = {
        active: true,
        dx: event.clientX - posRef.current.x,
        dy: event.clientY - posRef.current.y,
      };
      setDragging(true);
      document.body.classList.add("rm-gem-drag");
      event.preventDefault();
    };

    const endDrag = () => {
      if (!dragRef.current.active) return;
      dragRef.current.active = false;
      setDragging(false);
      document.body.classList.remove("rm-gem-drag");
    };

    const onWheel = (event) => {
      if (!hoverRef.current || !event.shiftKey) return;
      event.preventDefault();
      yawRef.current += event.deltaY > 0 ? 9 : -9;
      redrawRef.current = true;
    };

    const onResize = () => {
      measure();
      if (posRef.current) {
        const p = clampPos(posRef.current.x, posRef.current.y);
        if (p.x !== posRef.current.x || p.y !== posRef.current.y) {
          posRef.current = p;
          setPos(p);
        }
      }
    };

    const boot = requestAnimationFrame(place);

    let lastTime = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.06, (now - lastTime) / 1000);
      lastTime = now;
      if (!calm) yawRef.current += dt * TURNTABLE_DEG_PER_SEC;
      if (!calm || redrawRef.current) {
        drawGem(now / 1000);
        redrawRef.current = false;
      }
      animFrame = requestAnimationFrame(tick);
    };
    animFrame = requestAnimationFrame(tick);

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(boot);
      cancelAnimationFrame(animFrame);
      document.body.classList.remove("rm-gem-drag");
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", endDrag);
      window.removeEventListener("pointercancel", endDrag);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const className = [
    "rm-diamond",
    placed && "is-placed",
    dragging && "is-dragging",
    hovered && "is-hot",
  ]
    .filter(Boolean)
    .join(" ");

  const style = pos ? { left: `${pos.x}px`, top: `${pos.y}px` } : { visibility: "hidden" };

  return (
    <div className="rm-gem-layer" aria-hidden="true">
      <div ref={rootRef} className={className} style={style}>
        <svg viewBox="0 0 400 300" focusable="false">
          <path
            ref={backPathRef}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.24"
          />
          <path
            ref={frontPathRef}
            fill="none"
            stroke="currentColor"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.92"
          />
        </svg>
      </div>
    </div>
  );
}
