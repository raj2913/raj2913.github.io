"use client";

import { AnimatePresence, motion } from "motion/react";
import { Mic, MicOff, Phone, PhoneOff, Send, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatTime, suggestions, type AgentState, type Slots, type Stage } from "@/lib/courtside";
import { useVoiceSession, type Entry, type Phase, type TurnInfo } from "@/lib/useVoiceSession";
import { FadeUp, MaskLine } from "@/components/motion/Reveal";
import { SectionTag } from "@/components/ui/SectionTag";
import { arena } from "@/components/arena/rig";

const NOTES = [
  {
    title: "Speech in, speech out",
    body: "Streaming speech-to-text produces partial transcripts while the caller is still talking, and text-to-speech has to start before the full reply exists. Every hop is delay the caller can hear.",
  },
  {
    title: "Orchestration",
    body: "Something has to own the turn: what the caller meant, which step of the flow this is, and whether a model should answer at all. Anything with legal or business weight belongs in code, not in a prompt.",
  },
  {
    title: "Latency & turn-taking",
    body: "People leave very short gaps between turns. Call end-of-speech too early and you cut callers off; too late and it feels like a bad line. Endpointing is a product decision as much as a model one.",
  },
  {
    title: "Conversation state",
    body: "Slots, stage, what's been confirmed, what's been said. Keep it explicit and serialisable, so a call can be replayed, regression-tested, and handed to a person without starting over.",
  },
  {
    title: "Interruptions & silence",
    body: "Barge-in means stopping audio mid-word and remembering only what the caller actually heard. Silence needs a policy too: reprompt once, then end gracefully.",
  },
];

const TRY = ["Talk over it mid-sentence", "Say “6 to 8 on Saturday”", "Go quiet for 9 seconds", "Ask “are you a bot?”", "Ask for a person"];

const STATUS: Record<Phase, { label: string; tone: string }> = {
  idle: { label: "Ready", tone: "text-muted" },
  processing: { label: "Thinking", tone: "text-paper" },
  listening: { label: "Listening", tone: "text-signal" },
  responding: { label: "Speaking", tone: "text-orange" },
  interrupted: { label: "Barge-in", tone: "text-paper" },
  ended: { label: "Call ended", tone: "text-muted" },
};

function CallTimer({ since }: { since: number | null }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const s = since ? Math.max(0, Math.floor((now - since) / 1000)) : 0;
  return <span className="font-mono tabular-nums">{`${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`}</span>;
}

// The agent's current line, revealed word by word as it is spoken; the caller's last words underneath.
function Captions({ entries, partial, ringing }: { entries: Entry[]; partial: string; ringing: boolean }) {
  const agentAt = entries.findLastIndex((e) => e.who === "agent");
  const callerAt = entries.findLastIndex((e) => e.who !== "agent");
  const agent = entries[agentAt];
  const caller = entries[callerAt];
  // The caller's words sit above the reply they prompted, or below the agent while it's their turn.
  const callerFirst = callerAt >= 0 && callerAt < agentAt;
  const words = agent ? agent.text.split(" ") : [];
  const callerLine = caller && !partial && (
    <p className={`font-mono text-[0.95rem] ${caller.who === "system" ? "text-dim" : "text-paper/60"}`}>
      <span className="label mr-3 text-dim">{caller.who === "system" ? "Line" : "You"}</span>
      {caller.text}
    </p>
  );
  return (
    <div className="flex min-h-[15rem] flex-col justify-end gap-5 md:min-h-[17rem]">
      {callerFirst && callerLine}
      {ringing ? (
        <p className="label flex items-center gap-3 text-muted">
          <span className="live-dot size-2 rounded-full bg-orange" /> Ringing Northside Courts…
        </p>
      ) : (
        agent && (
          <p className="text-[clamp(1.45rem,2.4vw,2.1rem)] font-medium leading-[1.2] tracking-[-0.02em]">
            {words.map((w, i) => (
              <span key={i} className={`transition-colors duration-200 ${i < agent.shown ? "text-paper" : "text-paper/15"}`}>
                {w}{" "}
              </span>
            ))}
            {agent.cut && <span className="label ml-1 align-middle text-orange">cut off</span>}
          </p>
        )
      )}
      <div className="min-h-[1.75rem]">
        {partial ? (
          <p className="font-mono text-[0.95rem] text-signal">
            <span className="label mr-3 text-dim">You</span>
            {partial}…
          </p>
        ) : !callerFirst ? (
          callerLine
        ) : null}
      </div>
    </div>
  );
}

const FLOW: { id: Stage | "greet"; label: string }[] = [
  { id: "collect", label: "Collect" },
  { id: "confirm", label: "Confirm" },
  { id: "booked", label: "Booked" },
];

function Flow({ agent, turn }: { agent: AgentState; turn: TurnInfo | null }) {
  const off = agent.stage === "handoff" || agent.stage === "ended";
  const at = FLOW.findIndex((f) => f.id === agent.stage);
  return (
    <div>
      <p className="label text-dim">Conversation flow</p>
      <ol className="mt-4 flex items-center gap-2">
        {FLOW.map((f, i) => (
          <li key={f.id} className="flex flex-1 items-center gap-2">
            <span className={`label border px-2.5 py-1.5 transition-colors duration-300 ${i === at ? "border-orange bg-orange/10 text-orange" : i < at ? "border-paper/30 text-paper/70" : "border-line text-dim"}`}>
              {f.label}
            </span>
            {i < FLOW.length - 1 && <span className={`h-px flex-1 ${i < at ? "bg-paper/40" : "bg-line"}`} aria-hidden />}
          </li>
        ))}
      </ol>
      <dl className="mt-5 grid grid-cols-2 gap-y-2 text-sm">
        <dt className="label pt-0.5 text-dim">Last intent</dt>
        <dd className="font-mono text-paper">{turn?.intent ?? "—"}</dd>
        <dt className="label pt-0.5 text-dim">Exit</dt>
        <dd className="font-mono text-paper">{off ? agent.stage : "—"}</dd>
        <dt className="label pt-0.5 text-dim">Turns</dt>
        <dd className="font-mono text-paper">{agent.turns}</dd>
      </dl>
    </div>
  );
}

function SlotBoard({ slots, filled }: { slots: Slots; filled: string[] }) {
  const cells = [
    { k: "day", label: "Day", v: slots.day },
    { k: "time", label: "Time", v: slots.time && formatTime(slots.time) },
    { k: "court", label: "Court", v: slots.court },
    { k: "hours", label: "Length", v: slots.hours ? `${slots.hours}h` : slots.day || slots.time || slots.court ? "1h" : undefined },
  ];
  return (
    <div>
      <p className="label text-dim">Booking slots</p>
      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4">
        {cells.map((c) => (
          <div key={c.k} className="border-t border-line pt-2">
            <dt className="label text-dim">{c.label}</dt>
            <motion.dd
              key={c.v ?? "empty"}
              className={`led mt-1 truncate text-[1.05rem] ${c.v ? "" : "!text-dim ![text-shadow:none]"}`}
              initial={filled.includes(c.k) ? { opacity: 0, y: 6 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22 }}
            >
              {c.v ?? "--"}
            </motion.dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

// Where the last turn's time went. The rules engine is measured; the "model" is a stand-in delay, and says so.
function Waterfall({ turn }: { turn: TurnInfo | null }) {
  const rows = turn
    ? [
        { k: "End of speech", v: turn.endpointMs, note: turn.spoken ? "waiting to be sure you'd finished" : "typed, no wait", c: "bg-signal" },
        { k: "Rules engine", v: turn.engineMs, note: "measured in your browser", c: "bg-paper" },
        { k: "Model call", v: turn.thinkMs, note: "simulated delay", c: "bg-orange" },
        { k: "Voice starts", v: turn.ttsMs ?? 0, note: turn.ttsMs === undefined ? "…" : "browser speech synthesis", c: "bg-orange/50" },
      ]
    : [];
  const total = rows.reduce((a, r) => a + r.v, 0) || 1;
  let x = 0;
  return (
    <div>
      <p className="label flex justify-between text-dim">
        <span>Last turn</span>
        <span className="font-mono normal-case tracking-normal text-paper">{turn ? `${Math.round(total)} ms` : "—"}</span>
      </p>
      <ul className="mt-4 space-y-3">
        {rows.map((r) => {
          const left = (x / total) * 100, width = Math.max(0.8, (r.v / total) * 100);
          x += r.v;
          return (
            <li key={r.k}>
              <div className="flex justify-between text-[0.8rem]">
                <span className="text-paper/80">{r.k}</span>
                <span className="font-mono text-paper/70">{r.v < 0.1 ? "<0.1" : r.v < 10 ? r.v.toFixed(1) : Math.round(r.v)} ms</span>
              </div>
              <div className="relative mt-1 h-1.5 bg-line">
                <motion.span className={`absolute inset-y-0 ${r.c}`} initial={false} animate={{ left: `${left}%`, width: `${width}%` }} transition={{ duration: 0.3 }} />
              </div>
              <p className="label mt-1 text-[0.55rem] text-dim">{r.note}</p>
            </li>
          );
        })}
        {!turn && <li className="text-sm text-dim">Say something and the timing shows up here.</li>}
      </ul>
    </div>
  );
}

function IconButton({ on, onClick, label, children, danger }: { on?: boolean; onClick: () => void; label: string; children: React.ReactNode; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={on}
      className={`grid size-11 place-items-center border transition-[background-color,border-color,color,transform] duration-200 active:scale-[0.97] ${
        danger ? "border-[#e5484d] bg-[#e5484d] text-paper hover:bg-[#c93c40]" : on ? "border-signal bg-signal/15 text-signal" : "border-line text-paper/70 hover:border-paper/50 hover:text-paper"
      }`}
    >
      {children}
    </button>
  );
}

export function VoiceLab() {
  const s = useVoiceSession();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const input = useRef<HTMLInputElement>(null);

  // Feed the orb in the arena: the agent's voice and the caller's mic make it ripple.
  const { level, readMic } = s;
  useEffect(() => {
    if (!open) return;
    let raf = requestAnimationFrame(function tick() {
      level.current *= 0.93;
      arena.voice = Math.min(1, Math.max(level.current, readMic() ?? 0));
      raf = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(raf);
      arena.voice = 0;
    };
  }, [open, level, readMic]);

  const call = (withMic: boolean) => {
    setOpen(true);
    s.start();
    // The same click grants the mic, so a visitor can just start talking.
    if (withMic && !s.micOn) s.startMic();
    if (!withMic) window.setTimeout(() => input.current?.focus({ preventScroll: true }), 300);
  };
  const hangUp = () => {
    s.end();
    setOpen(false);
  };
  const submit = (text: string) => {
    if (!text.trim()) return;
    s.send(text);
    setDraft("");
  };

  const canType = s.phase === "listening" || s.phase === "responding";
  const ringing = open && s.phase === "processing" && s.entries.length === 0;
  const chips = s.phase === "ended" ? [] : suggestions[s.agent.stage];
  const status = ringing ? { label: "Ringing", tone: "text-muted" } : STATUS[s.phase];
  const lastAgent = [...s.entries].reverse().find((e) => e.who === "agent");

  return (
    <section id="voice-lab" className="relative scroll-mt-0 bg-ink/30 py-28 md:py-36" aria-labelledby="lab-title">
      <div className="frame relative">
        <div className="grid gap-8 lg:max-w-[58%]">
          <div>
            <SectionTag n="03" tone="signal">
              The voice lab
            </SectionTag>
            <h2 id="lab-title" className="font-display mt-8 text-[clamp(3.2rem,9vw,9rem)]">
              <MaskLine>Voice is the hardest</MaskLine>
              <MaskLine delay={0.06}>
                <span className="text-signal">real-time UI</span> there is.
              </MaskLine>
            </h2>
          </div>
          <FadeUp className="max-w-[34rem]">
            <p className="leading-relaxed text-paper/75">
              No buttons, no spinner, no second try. Just a person waiting for an answer. Call a small agent that books court time at a made-up gym, and watch the
              machinery behind each turn. The orb is the agent.
            </p>
          </FadeUp>
        </div>

        <div className="mt-14 grid gap-4 md:mt-20 lg:grid-cols-12">
          <div className="glass flex min-w-0 flex-col border border-line lg:col-span-7">
            <AnimatePresence mode="wait" initial={false}>
              {!open ? (
                <motion.div key="idle" className="p-6 md:p-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }}>
                  <p className="label text-signal">Courtside · demo agent</p>
                  <p className="font-display mt-4 text-[clamp(2.4rem,4.4vw,3.8rem)]">Book a court by phone.</p>
                  <p className="mt-4 max-w-[30rem] leading-relaxed text-paper/70">
                    It answers, asks what you need, checks the slot, quotes the price, and books it. Talk over it, go quiet, change your mind.
                  </p>
                  <div className="mt-8 flex flex-wrap gap-3">
                    <button type="button" onClick={() => call(true)} className="btn btn-hot" data-cursor="Call">
                      <Phone className="size-4" /> Call Courtside
                    </button>
                    <button type="button" onClick={() => call(false)} className="btn btn-line">
                      Type instead
                    </button>
                  </div>
                  <p className="label mt-6 text-dim">Uses your mic and speaker · nothing is recorded or stored by this site</p>
                  <ul className="mt-8 grid gap-x-6 gap-y-2 border-t border-line pt-6 sm:grid-cols-2">
                    {TRY.map((t) => (
                      <li key={t} className="flex gap-2.5 text-sm text-paper/75">
                        <span className="text-signal">›</span>
                        {t}
                      </li>
                    ))}
                  </ul>
                </motion.div>
              ) : (
                <motion.div key="call" className="flex flex-col" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }}>
                  <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3 md:px-6">
                    <div className="flex items-center gap-3" role="status" aria-label={`Call status: ${status.label}`}>
                      <span className={`label flex items-center gap-2 ${status.tone}`}>
                        <span className={`size-2 rounded-full bg-current ${s.phase === "ended" ? "" : "live-dot"}`} />
                        {status.label}
                      </span>
                      <span className="label text-dim">
                        Courtside · <CallTimer since={s.startedAt} />
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <IconButton on={s.micOn} onClick={s.toggleMic} label={s.micOn ? "Mute the microphone" : "Unmute the microphone"}>
                        {s.micOn ? <Mic className="size-4" /> : <MicOff className="size-4" />}
                      </IconButton>
                      <IconButton on={s.voiceOn} onClick={s.toggleVoice} label={s.voiceOn ? "Turn the agent's voice off" : "Turn the agent's voice on"}>
                        {s.voiceOn ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
                      </IconButton>
                      <IconButton onClick={hangUp} label="Hang up" danger>
                        <PhoneOff className="size-4" />
                      </IconButton>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-6 md:px-6">
                    <Captions entries={s.entries} partial={s.partial} ringing={ringing} />
                    {/* Screen readers get each agent line once it's complete. */}
                    <p className="sr-only" aria-live="polite">
                      {lastAgent && lastAgent.shown >= lastAgent.text.split(" ").length ? `Courtside: ${lastAgent.text}` : ""}
                    </p>

                    {chips.length > 0 && (
                      <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
                        {chips.map((c) => (
                          <button
                            key={c}
                            type="button"
                            disabled={!canType}
                            onClick={() => submit(c)}
                            className="shrink-0 border border-line px-3 py-1.5 text-[0.8rem] text-paper/75 transition-colors hover:border-signal hover:text-paper disabled:opacity-40"
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    )}

                    {s.phase === "ended" ? (
                      <button type="button" onClick={() => call(s.micOn)} className="btn btn-hot mt-4 w-full justify-center">
                        <Phone className="size-4" /> Call again
                      </button>
                    ) : (
                      <form
                        className="mt-4 flex items-center gap-2"
                        onSubmit={(e) => {
                          e.preventDefault();
                          submit(draft);
                        }}
                      >
                        <label htmlFor="lab-input" className="sr-only">
                          Say something to the agent
                        </label>
                        <input
                          id="lab-input"
                          ref={input}
                          value={draft}
                          onChange={(e) => {
                            setDraft(e.target.value);
                            s.nudge();
                          }}
                          placeholder={s.micOn ? "Just talk, or type here" : s.phase === "responding" ? "Type to interrupt…" : "Type your reply…"}
                          autoComplete="off"
                          className="min-w-0 flex-1 border border-line bg-transparent px-4 py-3 text-[0.95rem] placeholder:text-dim focus:border-signal focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={!canType || !draft.trim()}
                          className="grid size-11 shrink-0 place-items-center bg-signal text-ink transition-opacity disabled:opacity-30"
                          aria-label="Send"
                        >
                          <Send className="size-4" />
                        </button>
                      </form>
                    )}
                    {s.micError && <p className="mt-3 text-sm text-orange">{s.micError}</p>}
                    <details className="mt-4 text-sm">
                      <summary className="label cursor-pointer text-dim hover:text-paper">Full transcript</summary>
                      <ol className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-2" data-lenis-prevent>
                        {s.entries.map((e) => (
                          <li key={e.id} className={e.who === "agent" ? "text-paper/85" : e.who === "caller" ? "font-mono text-signal/90" : "label text-dim"}>
                            {e.who === "agent" ? "Courtside: " : e.who === "caller" ? "You: " : ""}
                            {e.who === "agent" ? e.text.split(" ").slice(0, e.shown).join(" ") : e.text}
                            {e.cut ? " —" : ""}
                          </li>
                        ))}
                      </ol>
                    </details>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Under the hood */}
          <aside className="grid gap-px border border-line bg-line sm:grid-cols-3 lg:col-span-12" aria-label="Under the hood">
            <div className="bg-ink/90 p-5 backdrop-blur-xl md:p-6">
              <Flow agent={s.agent} turn={s.turn} />
            </div>
            <div className="bg-ink/90 p-5 backdrop-blur-xl md:p-6">
              <SlotBoard slots={s.agent.slots} filled={s.turn?.filled ?? []} />
            </div>
            <div className="bg-ink/90 p-5 backdrop-blur-xl md:p-6">
              <Waterfall turn={s.turn} />
            </div>
          </aside>
        </div>

        <div className="mt-20 md:mt-28">
          <p className="label text-muted">How the loop works</p>
          <ol className="mt-5 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-5">
            {NOTES.map((n, i) => (
              <FadeUp as="li" key={n.title} delay={i * 0.05} className="border-t border-signal/50 pt-4">
                <span className="font-mono text-xs text-signal">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-3 font-semibold text-paper">{n.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-paper/65">{n.body}</p>
              </FadeUp>
            ))}
          </ol>
          <p className="mt-4 text-sm text-dim">
            A teaching version of the loop: rule-based, no model attached. It is not the internals of any system I&rsquo;ve built at work, and it runs entirely in your browser.
          </p>
        </div>
      </div>
    </section>
  );
}
