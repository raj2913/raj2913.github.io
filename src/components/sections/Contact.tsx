"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, ArrowUpRight, CalendarDays, Check, Copy, FileText, Mail, MessageSquare, Phone } from "lucide-react";
import { useState } from "react";
import { site } from "@/content/site";
import { SectionTag } from "@/components/ui/SectionTag";
import { arena } from "@/components/arena/rig";
import { FadeUp, MaskLine } from "@/components/motion/Reveal";
import { GithubIcon, LinkedinIcon } from "@/components/ui/BrandIcons";
import { MessageForm } from "@/components/contact/MessageForm";
import { BookCall } from "@/components/contact/BookCall";

const TABS = [
  { id: "message", label: "Send a message", icon: MessageSquare },
  { id: "book", label: "Book a 1:1", icon: CalendarDays },
] as const;

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked: the link next to it still works */
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      className="grid size-9 shrink-0 place-items-center rounded-full border border-line text-muted transition-colors hover:border-paper hover:text-paper"
      aria-label={copied ? `${label} copied` : `Copy ${label}`}
    >
      {copied ? <Check className="size-3.5 text-orange" /> : <Copy className="size-3.5" />}
    </button>
  );
}

function Line({ icon, label, value, href, copy, external }: { icon: React.ReactNode; label: string; value: string; href: string; copy?: string; external?: boolean }) {
  return (
    <li className="flex items-center gap-3 border-b border-line py-4 last:border-b-0">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-paper/[0.06] text-paper/80">{icon}</span>
      <a href={href} {...(external ? { target: "_blank", rel: "noreferrer" } : {})} className="group min-w-0 flex-1">
        <span className="label block text-[0.58rem] text-muted">{label}</span>
        <span className="mt-0.5 flex items-center gap-1.5 truncate text-[0.95rem] text-paper transition-colors group-hover:text-orange">
          <span className="truncate">{value}</span>
          {external && <ArrowUpRight className="size-3.5 shrink-0 opacity-60" />}
        </span>
      </a>
      {copy && <CopyButton value={copy} label={label.toLowerCase()} />}
    </li>
  );
}

// The last play: the ball in the arena arcs into the hoop. Without the 3D arena it still keeps score.
function TakeTheShot() {
  const [made, setMade] = useState(0);
  const [flight, setFlight] = useState(false);
  const shoot = () => {
    if (flight) return;
    arena.shotAt = performance.now();
    setFlight(true);
    window.setTimeout(() => {
      setMade((m) => m + 1);
      setFlight(false);
    }, 1150);
  };
  return (
    <div className="mt-8 flex items-center gap-5">
      <button type="button" onClick={shoot} className="btn btn-line" data-cursor="Shoot" disabled={flight}>
        Take the shot
      </button>
      <p className="label text-muted" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={made}
            className="inline-block"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4, transition: { duration: 0.15 } }}
            transition={{ duration: 0.22 }}
          >
            {made ? (
              <>
                <span className="text-orange">Swish.</span> {made * 2} pts
              </>
            ) : (
              "Then say hello below."
            )}
          </motion.span>
        </AnimatePresence>
      </p>
    </div>
  );
}

export function Contact() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("message");

  return (
    <section id="contact" className="relative overflow-hidden max-lg:bg-ink/40" aria-labelledby="contact-title">
      <div className="relative flex min-h-svh flex-col">
        <div className="frame relative z-10 flex flex-1 flex-col pb-20 pt-28 md:pt-36">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <SectionTag n="06">Final possession</SectionTag>
              <h2 id="contact-title" className="font-wide mt-8 text-[clamp(3.4rem,8.4vw,9rem)]">
                <MaskLine>The court</MaskLine>
                <MaskLine delay={0.06}>
                  is yours<span className="text-orange">.</span>
                </MaskLine>
              </h2>
              <FadeUp delay={0.15} className="mt-8 max-w-xl">
                <p className="text-lg leading-relaxed text-paper/75">
                  Building voice agents, LLM systems, or anything that has to work while someone is waiting on the line? Send a note or grab 30 minutes.
                </p>
                <TakeTheShot />
              </FadeUp>
            </div>
          </div>

          <FadeUp delay={0.2} className="mt-16 grid w-full gap-4 lg:grid-cols-12">
            {/* Message or 1:1 */}
            <div className="min-w-0 overflow-hidden glass rounded-sm border border-line lg:col-span-8">
              <div role="tablist" aria-label="How to reach Raj" className="flex border-b border-line">
                {TABS.map((t) => {
                  const on = tab === t.id;
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      role="tab"
                      id={`contact-tab-${t.id}`}
                      aria-selected={on}
                      aria-controls="contact-panel"
                      onClick={() => setTab(t.id)}
                      className={`relative flex flex-1 items-center justify-center gap-2.5 px-4 py-4 text-sm font-semibold transition-colors sm:flex-none sm:px-6 ${on ? "text-paper" : "text-paper/50 hover:text-paper/80"}`}
                    >
                      <Icon className={`size-4 ${on ? "text-orange" : ""}`} />
                      {t.label}
                      {on && <motion.span layoutId="contact-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-orange" />}
                    </button>
                  );
                })}
              </div>
              <div id="contact-panel" role="tabpanel" aria-labelledby={`contact-tab-${tab}`} className="p-5 md:p-8">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
                    {tab === "message" ? <MessageForm /> : <BookCall />}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* Direct lines */}
            <aside className="flex flex-col glass rounded-sm border border-line p-5 md:p-6 lg:col-span-4" aria-label="Direct contact">
              <p className="label text-orange">Direct lines</p>
              <ul className="mt-2">
                <Line icon={<Mail className="size-4" />} label="Email" value={site.email} href={`mailto:${site.email}`} copy={site.email} />
                <Line icon={<Phone className="size-4" />} label="Phone" value={site.phone.display} href={`tel:${site.phone.tel}`} copy={site.phone.tel} />
                <Line icon={<LinkedinIcon />} label="LinkedIn" value="raj-vardhan" href={site.links.linkedin} external />
                <Line icon={<GithubIcon />} label="GitHub" value="raj2913" href={site.links.github} external />
                {site.resumeUrl && <Line icon={<FileText className="size-4" />} label="Résumé" value="Download PDF" href={site.resumeUrl} external />}
              </ul>
              <div className="mt-auto flex items-end justify-between gap-4 pt-6">
                <p className="text-sm leading-relaxed text-dim">
                  {site.location} · {site.timezone.label} (UTC+5:30)
                </p>
              </div>
            </aside>
          </FadeUp>
        </div>

        <footer className="frame relative z-10 flex flex-col gap-3 border-t border-line py-6 text-sm text-dim sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {site.name} · {site.location}
          </p>
          <p className="label text-[0.6rem]">The arena, the ball and the court are all drawn in code. No stock photos.</p>
          <a href="#top" className="inline-flex items-center gap-2 text-paper/70 hover:text-orange">
            Back to tip-off <ArrowUp className="size-3.5" />
          </a>
        </footer>
      </div>
    </section>
  );
}
