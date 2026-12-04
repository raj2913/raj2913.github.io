"use client";

import { motion } from "motion/react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { useSyncExternalStore } from "react";
import { site } from "@/content/site";
import { roles } from "@/content/experience";
import { EASE, MaskLine } from "@/components/motion/Reveal";
import { Magnetic } from "@/components/ui/Magnetic";

// Local time in Mumbai, ticking each minute. Empty on the server so hydration always matches.
const clock = {
  subscribe(cb: () => void) {
    const t = window.setInterval(cb, 15_000);
    return () => window.clearInterval(t);
  },
  get() {
    return new Intl.DateTimeFormat("en-GB", { timeZone: site.timezone.id, hour: "2-digit", minute: "2-digit" }).format(new Date());
  },
};

const now = roles.find((r) => r.current);
const before = roles.filter((r) => !r.current).map((r) => r.company);

export function Hero() {
  const time = useSyncExternalStore(clock.subscribe, clock.get, () => "");
  return (
    <section id="top" className="relative flex h-svh min-h-[640px] flex-col overflow-hidden" aria-label="Introduction">
      {/* Keep the copy legible over the arena on the left; the ball lives on the right. */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgb(5_5_6/0.82),rgb(5_5_6/0.35)_48%,transparent_70%)]" aria-hidden />

      <div className="frame relative z-10 flex flex-1 flex-col pt-28 md:pt-32">
        <motion.p
          className="label flex flex-wrap items-center gap-x-3 gap-y-1 text-muted"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <span className="text-paper">{site.role}</span>
          <span className="h-px w-8 bg-orange" aria-hidden />
          <span>{site.focus}</span>
        </motion.p>

        <h1 className="font-wide mt-6 text-[clamp(2.4rem,12.4vw,12.5rem)] md:mt-8 [@media(max-height:760px)]:text-[clamp(3.4rem,min(12vw,19svh),12.5rem)]">
          <span className="sr-only">
            {site.name}, {site.role}, {site.focus}.
          </span>
          <span aria-hidden>
            <MaskLine inView={false} delay={0.25}>
              Raj
            </MaskLine>
            <MaskLine inView={false} delay={0.33}>
              Vardhan<span className="text-orange">.</span>
            </MaskLine>
          </span>
        </h1>

        <motion.div
          className="mt-8 max-w-[30rem] md:mt-10"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE, delay: 0.6 }}
        >
          <p className="font-display text-[1.65rem] text-orange md:text-[2rem]">{site.headline.join(" ")}</p>
          <p className="mt-3 leading-relaxed text-paper/80 [@media(max-height:760px)]:hidden">{site.intro}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Magnetic>
              <a href="#work" className="btn btn-hot" data-cursor="Plays">
                See the work <ArrowDown className="size-4" />
              </a>
            </Magnetic>
            <Magnetic>
              <a href="#contact" className="btn btn-line">
                Get in touch <ArrowUpRight className="size-4" />
              </a>
            </Magnetic>
          </div>
        </motion.div>

        {/* Scoreboard strip */}
        <motion.div
          className="mt-auto grid grid-cols-2 border-t border-line md:grid-cols-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.9 }}
        >
          <dl className="contents">
          {[
            ["Now", now ? now.company : "—"],
            ["Before", before.join(" · ")],
            ["Based", `${site.location.split(",")[0]} · ${time || "--:--"} ${site.timezone.label}`],
          ].map(([k, v]) => (
            <div key={k} className="border-line py-4 pr-4 md:border-r md:py-5 [&:nth-child(3)]:hidden md:[&:nth-child(3)]:block">
              <dt className="label text-dim">{k}</dt>
              <dd className="mt-1.5 text-[0.95rem] text-paper/90">{v}</dd>
            </div>
          ))}
          </dl>
          <div className="flex items-end justify-end py-4 md:py-5">
            <a href="#about" className="label group flex items-center gap-3 text-muted hover:text-paper">
              Scroll to tip off
              <span className="relative block h-9 w-px overflow-hidden bg-line" aria-hidden>
                <span className="cue absolute inset-x-0 top-0 h-1/2 bg-orange" />
              </span>
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
