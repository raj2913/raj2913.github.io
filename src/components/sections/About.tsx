"use client";

import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";
import { readDecideExecute, scoutingReport } from "@/content/site";
import { FadeUp } from "@/components/motion/Reveal";
import { SectionTag } from "@/components/ui/SectionTag";
import { useReducedMotionSafe } from "@/components/motion/useReducedMotionSafe";

const MANIFESTO =
  "A live call doesn’t wait. A caller interrupts, goes quiet, switches language, asks for a human, and the system has to answer like it saw it coming. I build the parts that make that possible: backend services, conversation state, and the evaluations that decide what ships.";

function Word({ word, i, n, p }: { word: string; i: number; n: number; p: MotionValue<number> }) {
  const opacity = useTransform(p, [i / n, (i + 1) / n], [0.14, 1]);
  return <motion.span style={{ opacity }}>{word} </motion.span>;
}

export function About() {
  const pin = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotionSafe();
  // The manifesto lights word by word as you scroll through the pinned screen.
  const { scrollYProgress } = useScroll({ target: pin, offset: ["start start", "end end"] });
  const lit = useTransform(scrollYProgress, [0.05, 0.85], [0, 1]);
  const words = MANIFESTO.split(" ");

  return (
    <section id="about" className="relative scroll-mt-0" aria-labelledby="about-title">
      <div ref={pin} className={reduce ? "" : "h-[220svh]"}>
        <div className={`${reduce ? "" : "sticky top-0"} flex min-h-svh items-center bg-[radial-gradient(ellipse_80%_70%_at_30%_50%,rgb(5_5_6/0.78),rgb(5_5_6/0.3)_70%)]`}>
          <div className="frame py-28">
            <SectionTag n="01">The read</SectionTag>
            <h2 id="about-title" className="sr-only">
              The read
            </h2>
            <p className="mt-8 max-w-[22ch] text-[clamp(2rem,4.6vw,4.6rem)] font-medium leading-[1.05] tracking-[-0.03em] sm:max-w-[24ch]">
              {reduce ? MANIFESTO : words.map((w, i) => <Word key={i} word={w} i={i} n={words.length} p={lit} />)}
            </p>
          </div>
        </div>
      </div>

      <div className="frame grid gap-16 pb-32 pt-10 lg:grid-cols-12 lg:gap-10">
        <FadeUp className="lg:col-span-5">
          <h3 className="label text-orange">Scouting report</h3>
          <dl className="mt-5 border-t border-line">
            {scoutingReport.map((r) => (
              <div key={r.label} className="grid grid-cols-[8rem_1fr] gap-4 border-b border-line py-4 sm:grid-cols-[10rem_1fr]">
                <dt className="label pt-0.5 text-dim">{r.label}</dt>
                <dd className="text-[0.98rem] text-paper/90">{r.value}</dd>
              </div>
            ))}
          </dl>
        </FadeUp>

        <ol className="grid gap-10 sm:grid-cols-3 sm:gap-6 lg:col-span-7">
          {readDecideExecute.map((s, i) => (
            <FadeUp as="li" key={s.word} delay={i * 0.06} className="border-t border-orange/60 pt-5">
              <p className="label text-dim">{s.n}</p>
              <p className="font-display mt-3 text-[3.4rem]">{s.word}</p>
              <p className="mt-4 text-[0.95rem] leading-relaxed text-paper/60">{s.court}</p>
              <p className="mt-3 text-[0.95rem] leading-relaxed text-paper">{s.code}</p>
            </FadeUp>
          ))}
        </ol>
      </div>
    </section>
  );
}
