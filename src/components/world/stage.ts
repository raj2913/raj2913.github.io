// Shared, non-React state for the 3D world: which section is on screen and where the pointer is.
// Read every frame by the scene, so it lives outside React to avoid re-renders.

export type SectionId = "top" | "about" | "work" | "voice-lab" | "experience" | "kit" | "contact";

export const stage = {
  section: "top" as SectionId,
  pointer: { x: 0, y: 0 },
};

// Colour pair and object arrangement for each section. a = key light / particles, b = fill.
export const THEMES: Record<SectionId, { a: string; b: string; layout: number }> = {
  top: { a: "#ff5a1f", b: "#ffb27a", layout: 0 },
  about: { a: "#ff7a3d", b: "#f4f2ed", layout: 1 },
  work: { a: "#ff5a1f", b: "#7cc8ff", layout: 2 },
  "voice-lab": { a: "#7cc8ff", b: "#4f7dff", layout: 3 },
  experience: { a: "#ffb27a", b: "#ff5a1f", layout: 1 },
  kit: { a: "#7cc8ff", b: "#ff7a3d", layout: 4 },
  contact: { a: "#ff5a1f", b: "#ffd2b0", layout: 0 },
};

let wired = false;
export function wireStage() {
  if (wired || typeof window === "undefined") return;
  wired = true;
  window.addEventListener(
    "pointermove",
    (e) => {
      stage.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      stage.pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    },
    { passive: true },
  );
  // The section crossing the middle of the screen sets the theme.
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const id = e.target.id as SectionId;
        if (!(id in THEMES)) continue;
        stage.section = id;
        const t = THEMES[id];
        document.documentElement.style.setProperty("--g1", t.a);
        document.documentElement.style.setProperty("--g2", t.b);
      }
    },
    { rootMargin: "-45% 0px -45% 0px" },
  );
  const watch = () => document.querySelectorAll<HTMLElement>("main > section[id]").forEach((s) => io.observe(s));
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watch);
  else watch();
}

// When to start the 3D layers. Desktop: once the browser is idle. Touch devices: on the first scroll or tap,
// so a phone never pays for three.js before the visitor has done anything.
export function whenReady(cb: () => void) {
  let done = false;
  const run = () => {
    if (done) return;
    done = true;
    off();
    cb();
  };
  const events = ["scroll", "pointerdown", "touchstart", "keydown"] as const;
  const off = () => events.forEach((e) => window.removeEventListener(e, run));
  if (matchMedia("(pointer: coarse)").matches) {
    events.forEach((e) => window.addEventListener(e, run, { passive: true, once: true }));
    return off;
  }
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
  const t = w.requestIdleCallback ? (w.requestIdleCallback(run, { timeout: 1500 }), 0) : window.setTimeout(run, 600);
  return () => {
    done = true;
    window.clearTimeout(t);
  };
}
