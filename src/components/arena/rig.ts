// The arena's director: where the camera, the ball and the floor should be for each section, and the
// shared live values the scene reads every frame. Plain objects, so nothing here re-renders React.

export type V3 = [number, number, number];
export type Shot = {
  cam: V3;
  look: V3;
  ball: V3;
  ballSize: number; // ball radius in metres (stylised: a real ball is 0.12)
  lines: number; // how lit the court markings are
  circuit: number; // 0 = court markings, 1 = circuit traces
  orb: number; // 0 = leather ball, 1 = voice orb
  floor: number; // floor light level
  hue: "orange" | "signal";
};

export const SHOTS: Record<string, Shot> = {
  top: { cam: [6.4, 0.95, 3.4], look: [-2, 0.85, 1.6], ball: [3.5, 0.3, 1.9], ballSize: 0.3, lines: 0.35, circuit: 0, orb: 0, floor: 1, hue: "orange" },
  about: { cam: [0.5, 8.5, 12.5], look: [0, 0, 0.6], ball: [-3.2, 0.3, 2.6], ballSize: 0.3, lines: 0.8, circuit: 0, orb: 0, floor: 0.85, hue: "orange" },
  work: { cam: [0, 21, 0.01], look: [0, 0, 0], ball: [0, 0.3, 0], ballSize: 0.42, lines: 1, circuit: 1, orb: 0, floor: 0.35, hue: "orange" },
  "voice-lab": { cam: [0, 1.75, 5.4], look: [-1.5, 1.45, 0], ball: [0, 1.55, 0], ballSize: 0.78, lines: 0.5, circuit: 1, orb: 1, floor: 0.3, hue: "signal" },
  experience: { cam: [9.5, 1.4, 9.4], look: [2.5, 0.7, 0], ball: [7.9, 0.3, 3.1], ballSize: 0.3, lines: 0.6, circuit: 0, orb: 0, floor: 0.75, hue: "orange" },
  kit: { cam: [-2.5, 5.2, 9.5], look: [-6.5, 0.4, 0], ball: [-7.6, 0.3, 2.2], ballSize: 0.3, lines: 0.85, circuit: 1, orb: 0, floor: 0.5, hue: "signal" },
  contact: { cam: [-5.2, 2.3, 2.6], look: [-13.2, 2.5, 2.8], ball: [-7.6, 1.9, 1.3], ballSize: 0.3, lines: 0.9, circuit: 0, orb: 0, floor: 1, hue: "orange" },
};

export const arena = {
  pointer: { x: 0, y: 0 },
  voice: 0, // 0..1, written by the voice lab while a call is live
  shotAt: 0, // performance.now() of the last shot taken from the contact section
  section: "top",
  live: { ...SHOTS.top } as Shot,
};

const ease = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

// Each section holds its shot while you read it, and the camera moves to the next one during the last
// stretch of scrolling before that section arrives.
export function shotForScroll(): Shot {
  const secs = Array.from(document.querySelectorAll<HTMLElement>("main > section[id]")).filter((s) => s.id in SHOTS);
  if (!secs.length) return SHOTS.top;
  const vh = window.innerHeight;
  const y = window.scrollY;
  // The move to the next shot ends when that section's top is a fifth of the way down the screen, and takes
  // up to a screen of scrolling (less if the current section is shorter).
  const endOf = (s: HTMLElement) => s.offsetTop - vh * 0.2;
  let i = 0;
  while (i < secs.length - 1 && endOf(secs[i + 1]) <= y) i++;
  const a = SHOTS[secs[i].id];
  arena.section = secs[i].id;
  if (i === secs.length - 1) return a;
  const next = secs[i + 1];
  const end = endOf(next), start = Math.max(secs[i].offsetTop, end - vh);
  const t = ease(Math.min(1, Math.max(0, (y - start) / (end - start))));
  if (t === 0) return a;
  const b = SHOTS[next.id];
  return {
    cam: mix3(a.cam, b.cam, t),
    look: mix3(a.look, b.look, t),
    ball: mix3(a.ball, b.ball, t),
    ballSize: mix(a.ballSize, b.ballSize, t),
    lines: mix(a.lines, b.lines, t),
    circuit: mix(a.circuit, b.circuit, t),
    orb: mix(a.orb, b.orb, t),
    floor: mix(a.floor, b.floor, t),
    hue: t < 0.5 ? a.hue : b.hue,
  };
}

let wired = false;
export function wireArena() {
  if (wired) return;
  wired = true;
  window.addEventListener(
    "pointermove",
    (e) => {
      arena.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      arena.pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    },
    { passive: true },
  );
}

// Start the 3D on the visitor's first move (pointer, wheel, scroll, tap or key), or after a few seconds of idling,
// so it never competes with the first screen for the main thread.
export function whenReady(cb: () => void) {
  let done = false;
  const run = () => {
    if (done) return;
    done = true;
    off();
    cb();
  };
  const events = ["pointermove", "wheel", "scroll", "pointerdown", "touchstart", "keydown"] as const;
  const t = window.setTimeout(run, 6000);
  const off = () => {
    window.clearTimeout(t);
    events.forEach((e) => window.removeEventListener(e, run));
  };
  events.forEach((e) => window.addEventListener(e, run, { passive: true, once: true }));
  return () => {
    done = true;
    off();
  };
}
