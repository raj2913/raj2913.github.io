# raj2913.github.io

The portfolio of **Raj Vardhan**, Forward Deployed AI Engineer (Voice AI). Live at **https://raj2913.github.io**.

The concept is **Night Game**: the whole page is one continuous 3D arena, and scrolling moves a camera through it.

| Section | Camera | What it is |
| --- | --- | --- |
| **Tip-off** (hero) | Floor level, ball in a spotlight | Name, role, intro, and a live scoreboard strip (current team, previous teams, local time in Mumbai). |
| **The read** | Broadcast view of the whole court | A pinned manifesto that lights up word by word as you scroll, the scouting report, and Read / Decide / Execute. |
| **The playbook** | Straight down; the court markings rewire into glowing circuit traces | Projects as plays, sliding past sideways while pinned. Each diagram is the project's real architecture in playbook notation (O handles the ball, X is a check, ◎ scores). Every play has a case study under `/work/<slug>/`. |
| **The voice lab** | The ball lifts and becomes a voice orb | A phone call with the Courtside demo agent. The orb ripples with the agent's voice and your mic. |
| **The game log** | Along the sideline | Experience, with rolling scoreboard stats. |
| **The kit** | Over the circuit | Skills, each linked to where it was actually used. |
| **Final possession** | Facing the hoop | "Take the shot" sends the ball into the hoop; then the contact form, 1:1 booking and direct lines. |

A shot clock runs 24 → 00 as the intro, once per visit.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static export into ./out
npm run lint
```

Requires Node 20+.

## Edit the content

Everything a visitor reads lives in `src/content/`, separate from the components:

| File | Holds |
| --- | --- |
| `site.ts` | Name, role, links, email, headline, intro, scouting report, nav. Set `resumeUrl` to show a résumé link. |
| `experience.ts` | Roles, dates, stats and bullet points. |
| `projects.ts` | Plays, play diagrams (node positions on a 400 × 300 half court), case-study copy, archive. |
| `skills.ts` | The kit, and where each tool shows up. |

To add a résumé: put the PDF in `public/` (for example `public/raj-vardhan-resume.pdf`) and set `resumeUrl: "/raj-vardhan-resume.pdf"` in `site.ts`.

## The voice lab

The demo agent ("Courtside") books court time at a fictional gym. It is a **rule-based dialogue manager** (`src/lib/courtside.ts`), not a language model, and the page says so. The call loop (`src/lib/useVoiceSession.ts`) is real:

- **A call, not a chat window:** "Call Courtside" rings, then it answers. Live captions show the agent's line word by word as it's spoken, with your words above it. Mute, speaker and hang-up controls, and a call timer. "Type instead" runs the same call by keyboard.
- **Voice:** speech-to-text and text-to-speech come from the browser (Web Speech API). It picks the best voice the browser offers (natural, neural, premium or enhanced voices first). The lab decides for itself when you've finished speaking (1.1 s after your words stop changing), ignores its own voice coming back through the speakers, and says plainly when a browser can't do speech recognition (Firefox, Brave).
- **Under the hood, live:** the conversation flow (collect → confirm → booked), the booking slots as they fill, and where the last turn's time went: the end-of-speech wait, the rules engine (measured), the model call (a labelled stand-in delay), and how long the voice took to start.
- **What the agent understands:** days (today, tomorrow, weekdays, "next Thursday"), times ("7", "seven thirty", "half past six", "18:00", "noon", "6 to 8"), court size and length, opening hours, a slot that's always taken (so you can hear it offer alternatives), edits at confirmation, cancel and reschedule, prices, hours, location, "are you a bot?", language requests, frustration, abuse and handoff to a person.
- **Interruptions and silence:** talking over it cuts it off mid-word, keeping only what was said; nine seconds of silence gets one reprompt, then a graceful end.
- **Tests:** behaviour is pinned by `npm run test:agent` (54 scripted conversations, also run in CI).

No API keys, no backend, and nothing is sent anywhere by this site. To put a real model behind it, you would need a small server (for example a FastAPI or serverless function holding the API key) that the lab calls in place of `respond()`. Never put a key in this repo: everything here ships to the browser.

## Contact form and 1:1 booking

- **Messages** post to [FormSubmit](https://formsubmit.co) (`contactFormEndpoint` in `site.ts`), which forwards them to the inbox in the URL. The very first submission triggers an activation email; click the link in it once, and every message after that is delivered. FormSubmit then shows a random alias you can swap in for the email address.
- **Book a 1:1** works out of the box: the visitor picks a slot (shown in IST and their own time zone), Google Calendar opens with Raj added as a guest, and saving it sends Raj a calendar invite. Raj also gets an email about the request.
- For a real availability-aware scheduler, create a free booking page on [Cal.com](https://cal.com) (or Calendly, or a Google Calendar appointment schedule) and paste its link into `bookingUrl` in `site.ts`. The tab then embeds it.

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`, which lints, builds the static export and publishes it to GitHub Pages (Settings → Pages → Source: GitHub Actions).

## Stack

Next.js (static export) · React · TypeScript · Tailwind CSS · Motion · three.js (React Three Fiber, drei, postprocessing) · Lenis · Lucide. Type: Archivo (one family across its width axis: compressed headings, expanded name), Geist and Geist Mono.

The arena (`src/components/arena/`):
- `rig.ts` holds one camera shot per section, and the scroll timing that moves between them.
- `Arena.tsx` is the scene: a reflective hardwood floor, court lines that dissolve into circuit traces (a shader), the hoops, rafter spotlights, arena dust, bloom, and the ball/voice orb.
- `textures.ts` draws the floor, court markings and circuit with 2D canvas calls. The ball's leather is pre-baked by `scripts/bake-ball-texture.html` into `public/textures/`.
- It starts on the visitor's first move (or after 6 s idle), so it never competes with the first screen. Without WebGL, or with reduced motion, a static poster stays behind the page, and smooth scrolling, the custom cursor and the intro are off.

Lighthouse (local build): desktop 100 / 100 / 100 / 100, mobile 90 / 100 / 100 / 100 (performance / accessibility / best practices / SEO).

Accessibility: semantic landmarks, skip link, keyboard-operable diagrams, tabs and menu, visible focus, live captions announced to screen readers, and reduced-motion support.
