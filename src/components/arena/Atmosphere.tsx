"use client";

import { lazy, Suspense, useEffect, useState } from "react";
import Lenis from "lenis";
import { motion, useMotionValue, useSpring } from "motion/react";
import { whenReady, wireArena } from "@/components/arena/rig";

const Arena = lazy(() => import("@/components/arena/Arena"));

const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = () => matchMedia("(pointer: fine)").matches;

function webgl() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

// Smooth, weighted scrolling. In-page links scroll through it too, honouring each target's scroll-margin.
function useLenis(on: boolean) {
  useEffect(() => {
    if (!on) return;
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.95 });
    (window as Window & { __lenis?: Lenis }).__lenis = lenis;
    let raf = requestAnimationFrame(function loop(t) {
      lenis.raf(t);
      raf = requestAnimationFrame(loop);
    });
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.("a[href^='#']") as HTMLAnchorElement | null;
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
      const id = a.getAttribute("href")!.slice(1);
      const el = id ? document.getElementById(id) : null;
      if (!el) return;
      e.preventDefault();
      lenis.scrollTo(el, { offset: -parseFloat(getComputedStyle(el).scrollMarginTop || "0"), duration: 1.4 });
      history.replaceState(null, "", `#${id}`);
    };
    document.addEventListener("click", onClick);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("click", onClick);
      lenis.destroy();
    };
  }, [on]);
}

// A dot that tracks the pointer exactly, and a ring that lags behind and grows over anything clickable.
function Cursor() {
  const x = useMotionValue(-100), y = useMotionValue(-100);
  const rx = useSpring(x, { stiffness: 260, damping: 26, mass: 0.5 });
  const ry = useSpring(y, { stiffness: 260, damping: 26, mass: 0.5 });
  const [hover, setHover] = useState<string | null>(null);
  const [down, setDown] = useState(false);
  useEffect(() => {
    document.documentElement.classList.add("has-cursor");
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x.set(e.clientX);
      y.set(e.clientY);
      const t = (e.target as Element).closest?.("a, button, [data-cursor], label, summary, [role=tab]") as HTMLElement | null;
      setHover(t ? (t.dataset.cursor ?? "") : null);
    };
    const press = () => setDown(true), release = () => setDown(false);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", press);
    window.addEventListener("pointerup", release);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", release);
      document.documentElement.classList.remove("has-cursor");
    };
  }, [x, y]);
  return (
    <>
      <motion.div className="cur-dot" style={{ x, y }} aria-hidden />
      <motion.div className={`cur-ring${hover !== null ? " on" : ""}${hover ? " label" : ""}${down ? " down" : ""}`} style={{ x: rx, y: ry }} aria-hidden>
        {hover ? <span>{hover}</span> : null}
      </motion.div>
    </>
  );
}

export function Atmosphere() {
  const [env, setEnv] = useState<{ world: boolean; still: boolean; cursor: boolean } | null>(null);
  const [lit, setLit] = useState(false);
  useEffect(() => {
    wireArena();
    const still = reducedMotion();
    // The arena loads after the first screen has painted, never in its way. Reduced motion keeps the poster.
    // Only the home page has the arena; case studies are plain reading pages.
    const home = !!document.getElementById("top");
    return whenReady(() => setEnv({ world: home && webgl() && !still, still, cursor: finePointer() && !still }));
  }, []);
  useLenis(!!env && !env.still);
  return (
    <>
      <div className="poster" aria-hidden />
      {env?.world && (
        <Suspense fallback={null}>
          <div className={`arena-wrap${lit ? " lit" : ""}`}>
            <Arena onReady={() => setLit(true)} />
          </div>
        </Suspense>
      )}
      <div className="veil" aria-hidden />
      {env?.cursor && <Cursor />}
    </>
  );
}
