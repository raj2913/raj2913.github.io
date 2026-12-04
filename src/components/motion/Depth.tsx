"use client";

import { motion, useInView, useScroll, useSpring, useTransform } from "motion/react";
import { useRef } from "react";
import { useReducedMotionSafe } from "./useReducedMotionSafe";

// A panel that grows from inset to full size as it scrolls up to the middle of the screen.
export function ScrollExpand({ children, className = "", from = 0.88 }: { children: React.ReactNode; className?: string; from?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotionSafe();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 35%"] });
  const scale = useSpring(useTransform(scrollYProgress, [0, 1], [from, 1]), { stiffness: 120, damping: 30, mass: 0.6 });
  const rotateX = useTransform(scrollYProgress, [0, 1], [14, 0]);
  return (
    <motion.div ref={ref} className={className} style={reduce ? undefined : { scale, rotateX, transformPerspective: 1400, transformOrigin: "50% 0%" }}>
      {children}
    </motion.div>
  );
}

// Digits that roll to their value like a scoreboard, once they scroll into view.
export function Odometer({ value, className = "" }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true });
  const reduce = useReducedMotionSafe();
  const on = seen || reduce;
  let k = 0;
  return (
    <span ref={ref} className={`odo ${className}`}>
      <span className="sr-only">{value}</span>
      {value.split("").map((c, i) => {
        if (!/\d/.test(c))
          return (
            <span key={i} className="odo-ch" aria-hidden>
              {c}
            </span>
          );
        const d = Number(c), n = k++;
        return (
          <span key={i} className="odo-win" aria-hidden>
            <span className="odo-col" style={{ transform: `translateY(${on ? -d * 10 : 0}%)`, transitionDelay: `${n * 0.07}s` }}>
              {"0123456789".split("").map((x) => (
                <span key={x}>{x}</span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}
