/* Boot preloader — the splash warms the cinematic hero imagery FIRST.
   The /api/home fetch is shared with the Home page (single request) and the
   hero stills are decoded up front so the first hero paint is instant. The
   splash is hard-capped so a slow network can never hold it hostage. */

import { api } from "./api.js";

let homePromise = null;
export function preloadHome() {
  if (!homePromise) homePromise = api.get("/home").catch(() => null);
  return homePromise;
}

const delay = (ms) => new Promise((res) => setTimeout(res, ms));

export async function preloadHeroMedia() {
  try {
    const home = await preloadHome();
    if (!home) return;
    const hero = (home.sections || []).find((s) => s.key === "hero");
    const cfg = hero?.config || {};
    const tasks = [];

    [...(cfg.images || []), cfg.poster].forEach((src) => {
      if (!src) return;
      tasks.push(new Promise((res) => { const img = new Image(); img.onload = img.onerror = () => res(); img.src = src; }));
    });

    // overall guard so a stalled request/image never pins the splash
    await Promise.race([Promise.all(tasks), delay(3000)]);
  } catch {
    /* boot proceeds regardless */
  }
}
