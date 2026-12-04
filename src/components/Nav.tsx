"use client";

import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { nav, site } from "@/content/site";

const SNAP = [0.77, 0, 0.175, 1] as const;
const lenis = () => (window as Window & { __lenis?: { stop(): void; start(): void } }).__lenis;

// The scoreboard: which section you're in, and how much of the game is left.
export function Nav() {
  const [active, setActive] = useState<string>("top");
  const [open, setOpen] = useState(false);
  const first = useRef<HTMLAnchorElement>(null);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30 });

  useEffect(() => {
    const els = nav.map((n) => document.getElementById(n.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    lenis()?.stop();
    first.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
      lenis()?.start();
    };
  }, [open]);

  const current = nav.find((n) => n.id === active) ?? nav[0];

  return (
    <>
      <a href="#main" className="sr-only z-[80] bg-paper px-4 py-2 text-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>
      <motion.header className="fixed inset-x-0 top-0 z-50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.1 }}>
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-ink/90 via-ink/50 to-transparent" aria-hidden />
        <div className="frame relative flex items-center justify-between gap-4 py-4 md:py-5">
          <a href="#top" className="flex items-center gap-3" aria-label={`RV, ${site.name}, back to the top`}>
            <span className="font-wide grid h-9 w-11 place-items-center bg-orange text-[0.95rem] text-ink">RV</span>
            <span className="label hidden text-paper/80 sm:inline">{site.name}</span>
          </a>

          <div className="hidden min-w-[16rem] flex-col gap-2 md:flex" aria-hidden>
            <div className="label flex items-center justify-between text-muted">
              <span>
                <span className="text-orange">{current.short}</span> / 0{nav.length - 1}
              </span>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={current.id}
                  className="text-paper"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6, transition: { duration: 0.12 } }}
                  transition={{ duration: 0.2 }}
                >
                  {current.label}
                </motion.span>
              </AnimatePresence>
            </div>
            <div className="h-px bg-line">
              <motion.div className="h-px origin-left bg-orange" style={{ scaleX: progress }} />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a href="#contact" className="btn btn-hot hidden !py-2.5 sm:inline-flex">
              Let&rsquo;s talk
            </a>
            <button
              type="button"
              className="btn btn-line !py-2.5 bg-ink/40 backdrop-blur"
              aria-expanded={open}
              aria-controls="menu"
              onClick={() => setOpen((o) => !o)}
            >
              {open ? "Close" : "Menu"}
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            data-lenis-prevent
            className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-ink pt-24"
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)", transition: { duration: 0.45, ease: SNAP } }}
            exit={{ clipPath: "inset(0 0 100% 0)", transition: { duration: 0.3, ease: SNAP } }}
          >
            <div className="frame flex flex-1 flex-col pb-8">
              <nav aria-label="Sections">
                <ul>
                  {nav.map((n, i) => (
                    <motion.li
                      key={n.id}
                      className="border-b border-line"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.12 + i * 0.04, duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
                    >
                      <a
                        ref={i === 0 ? first : undefined}
                        href={`#${n.id}`}
                        onClick={() => setOpen(false)}
                        aria-current={active === n.id ? "location" : undefined}
                        className="group flex items-baseline gap-5 py-2.5 md:py-3"
                      >
                        <span className={`font-mono text-xs ${active === n.id ? "text-orange" : "text-dim"}`}>{n.short}</span>
                        <span className="font-wide text-[clamp(2.2rem,6vw,5.2rem)] transition-colors group-hover:text-orange">{n.label}</span>
                      </a>
                    </motion.li>
                  ))}
                </ul>
              </nav>
              <div className="mt-auto grid gap-x-8 gap-y-3 pt-10 sm:grid-cols-2 lg:grid-cols-4">
                <a href={`mailto:${site.email}`} className="label text-paper/80 hover:text-orange">
                  {site.email}
                </a>
                <a href={`tel:${site.phone.tel}`} className="label text-paper/80 hover:text-orange">
                  {site.phone.display}
                </a>
                <a href={site.links.linkedin} target="_blank" rel="noreferrer" className="label text-paper/80 hover:text-orange">
                  LinkedIn ↗
                </a>
                <a href={site.links.github} target="_blank" rel="noreferrer" className="label text-paper/80 hover:text-orange">
                  GitHub ↗
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
