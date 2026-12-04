"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

const SNAP = [0.77, 0, 0.175, 1] as const;

// Tip-off: a shot clock runs 24 → 00, then the screen wipes up to the arena. Once per visit, never with reduced motion.
export function Intro() {
  const [n, setN] = useState(24);
  const [done, setDone] = useState(false);
  useEffect(() => {
    let skip = matchMedia("(prefers-reduced-motion: reduce)").matches;
    try {
      skip ||= sessionStorage.getItem("tipoff") === "1";
      sessionStorage.setItem("tipoff", "1");
    } catch {
      /* storage blocked: just play it */
    }
    if (skip) {
      const t = window.setTimeout(() => setDone(true), 0);
      return () => window.clearTimeout(t);
    }
    const start = performance.now();
    let raf = requestAnimationFrame(function tick(now) {
      const t = Math.min(1, (now - start) / 1100);
      setN(Math.round(24 * (1 - t * t * (3 - 2 * t))));
      if (t < 1) raf = requestAnimationFrame(tick);
      else window.setTimeout(() => setDone(true), 180);
    });
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-ink"
          exit={{ clipPath: "inset(0 0 100% 0)", transition: { duration: 0.55, ease: SNAP } }}
          style={{ clipPath: "inset(0 0 0% 0)" }}
          aria-hidden
        >
          <p className="label text-muted">Shot clock</p>
          <p className="font-wide led mt-4 text-[clamp(6rem,22vw,16rem)] tabular-nums">{String(n).padStart(2, "0")}</p>
          <p className="label mt-6 text-paper/70">Raj Vardhan · Tip-off</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
