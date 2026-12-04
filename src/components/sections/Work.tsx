"use client";

import Link from "next/link";
import { motion, useMotionValue, useScroll, useTransform } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef } from "react";
import { GithubIcon } from "@/components/ui/BrandIcons";
import { archive, projects, type Project } from "@/content/projects";
import { FadeUp, MaskLine } from "@/components/motion/Reveal";
import { SectionTag } from "@/components/ui/SectionTag";
import { PlayDiagram } from "@/components/work/PlayDiagram";
import { useReducedMotionSafe } from "@/components/motion/useReducedMotionSafe";

const ACCENT_TEXT = { orange: "text-orange", signal: "text-signal", paper: "text-paper" } as const;

function Play({ p }: { p: Project }) {
  return (
    <article id={`play-${p.slug}`} className="grid w-full shrink-0 scroll-mt-24 items-center gap-10 lg:w-[84vw] lg:max-w-[1500px] lg:grid-cols-12 lg:gap-12" aria-labelledby={`play-${p.slug}-title`}>
      <div className="lg:col-span-5">
        <p className="label flex items-center gap-3 text-muted">
          <span className={ACCENT_TEXT[p.accent]}>Play {p.number}</span>
          <span className="h-px w-8 bg-line" aria-hidden />
          <span>{p.year}</span>
        </p>
        <h3 id={`play-${p.slug}-title`} className="font-wide mt-5 text-[clamp(3.2rem,6.4vw,6.6rem)]">
          {p.title}
        </h3>
        <p className="mt-5 max-w-[28rem] text-xl leading-snug text-paper md:text-[1.45rem]">{p.tagline}</p>
        <div className="mt-7 max-w-[30rem] border-l-2 border-orange pl-4">
          <p className="label text-orange">Play call: {p.call}</p>
          <p className="mt-1.5 text-[0.95rem] leading-snug text-paper/70">{p.callNote}</p>
        </div>
        <p className="mt-7 max-w-[30rem] font-mono text-[0.72rem] leading-relaxed text-paper/60">{p.stack.join("  ·  ")}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href={`/work/${p.slug}/`} className="btn btn-hot" data-cursor="Read">
            Case study <ArrowUpRight className="size-4" />
          </Link>
          <a href={p.repo} target="_blank" rel="noreferrer" className="btn btn-line">
            <GithubIcon /> Source
          </a>
        </div>
      </div>
      <div className="lg:col-span-7">
        <PlayDiagram project={p} />
      </div>
    </article>
  );
}

// Desktop: the plays pin to the screen and slide past sideways as you scroll. Phones and reduced motion: a plain stack.
function Track() {
  const pin = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotionSafe();
  const distance = useMotionValue(0);
  useEffect(() => {
    const measure = () => {
      const t = track.current;
      distance.set(t && window.innerWidth >= 1024 ? Math.max(0, t.scrollWidth - window.innerWidth) : 0);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [distance]);
  const { scrollYProgress } = useScroll({ target: pin, offset: ["start start", "end end"] });
  const x = useTransform(() => -distance.get() * scrollYProgress.get());
  const bar = useTransform(scrollYProgress, [0, 1], [0, 1]);

  if (reduce)
    return (
      <div className="frame flex flex-col gap-24">
        {projects.map((p) => (
          <Play key={p.slug} p={p} />
        ))}
      </div>
    );
  return (
    <div ref={pin} className="lg:h-[300svh]">
      <div className="lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col lg:justify-center lg:overflow-hidden">
        <motion.div ref={track} style={{ x }} className="frame flex flex-col gap-24 lg:max-w-none lg:flex-row lg:gap-[8vw] lg:pr-[8vw]">
          {projects.map((p) => (
            <Play key={p.slug} p={p} />
          ))}
        </motion.div>
        <div className="frame mt-10 hidden items-center gap-4 lg:flex" aria-hidden>
          <span className="label text-dim">Plays</span>
          <div className="h-px flex-1 bg-line">
            <motion.div className="h-px origin-left bg-orange" style={{ scaleX: bar }} />
          </div>
          <span className="label text-dim">0{projects.length}</span>
        </div>
      </div>
    </div>
  );
}

export function Work() {
  return (
    <section id="work" className="relative scroll-mt-0 bg-ink/70 pt-28" aria-labelledby="work-title">
      <div className="frame grid gap-8 pb-16 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <SectionTag n="02">The playbook</SectionTag>
          <h2 id="work-title" className="font-display mt-8 text-[clamp(3.4rem,9vw,9.5rem)]">
            <MaskLine>Three plays,</MaskLine>
            <MaskLine delay={0.06}>
              <span className="text-orange">tip to buzzer.</span>
            </MaskLine>
          </h2>
        </div>
        <FadeUp className="self-end lg:col-span-4">
          <p className="leading-relaxed text-paper/70">
            Personal projects I designed and built end to end. Each diagram is the real architecture, drawn the way a coach would draw it:{" "}
            <span className="text-paper">O</span> handles the ball, <span className="text-paper">X</span> is a check that can stop it, and{" "}
            <span className="text-paper">◎</span> is where it scores. Hover or tab through the nodes.
          </p>
        </FadeUp>
      </div>

      <Track />

      <div id="archive" className="frame scroll-mt-24 pb-28 pt-24">
        <p className="label text-muted">Off the bench · earlier work</p>
        <ul className="mt-5 grid border-t border-line md:grid-cols-2">
          {archive.map((a) => (
            <li key={a.title} className="border-b border-line py-5 md:odd:pr-8 md:even:border-l md:even:pl-8">
              {a.href ? (
                <a href={a.href} target="_blank" rel="noreferrer" className="group flex items-start justify-between gap-4">
                  <span>
                    <span className="block font-semibold text-paper transition-colors group-hover:text-orange">{a.title}</span>
                    <span className="mt-1 block text-sm text-paper/65">{a.note}</span>
                  </span>
                  <ArrowUpRight className="size-4 shrink-0 text-muted transition-colors group-hover:text-orange" />
                </a>
              ) : (
                <>
                  <span className="block font-semibold text-paper">{a.title}</span>
                  <span className="mt-1 block text-sm text-paper/65">{a.note}</span>
                </>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
