# khiemisme.com v2 — "The Line" build brief

A brief for Claude Code. Build on the `v2` branch. The approved prototype is `reference/the-line-prototype.html` (single file, canvas). **When this brief and the prototype disagree on behavior, timing, or drawing, match the prototype.** When they disagree on architecture, follow this brief.

---

## 1. What we're building

A minimalist portfolio where a stick figure walks a single horizontal line back in time through Khiem's career. Visitors walk, run and jump; project "doors" open into calm, readable case-study pages; personal moments sit along the way. Tone: Dieter Rams minimalism, one orange accent, game *feel* without game *visuals*.

Audience: design leaders, recruiters, founders. Skimmers must always have a fast path (progress map, Index view).

## 2. Stack and architecture

- **Astro** (static output) replacing the Vite/React SPA. Deploy with `withastro/action` to GitHub Pages; keep `public/CNAME`.
- **The Line** is one client island: a framework-free TypeScript module (`src/line/`) rendering to `<canvas>`. No React needed. Load with `client:load` on `/` only.
- **Case studies** are static Astro pages generated from a content collection. Zero JS except the reading rail (a tiny inline script).
- **View Transitions** (Astro `<ClientRouter />`) for door → case study → back.
- Drop: React, Framer Motion, the old components, background music, background effects, custom cursor, the old `Projects.tsx` data.

### Routes

| Route | Content |
|---|---|
| `/` | The Line (canvas) + hidden semantic list of every stop for screen readers and no-JS |
| `/work/[slug]` | Case study page (incl. the Microsoft AI "coming soon" variant) |
| `/index` | The Index: plain list of projects, chapters, personal moments, contact. Also the reduced-motion landing |
| `404.html` | Simple page with a link back to the line |

## 3. Content model (all copy lives in data, never in code)

### `src/content/line.yaml` — the stops, in order (left → right = present → past)

Each stop:

```yaml
- type: door          # start | era | door | home | float | office | gate | desk | books | plane | end | contact
  x: 860              # world position in px (prototype values; see §4)
  title: Microsoft AI # always-visible title below the line
  meta: 2026–present  # always-visible gray line below the title (optional)
  story: Still being written   # fades in above the object on approach (optional)
  story2: ...         # optional second gray story line (desk only today)
  slug: microsoft-ai  # doors only → /work/[slug]
  soon: true          # doors only → dashed door + builder figure + coming-soon page
```

Current stops (copy is final unless noted):

| type | title | meta | story |
|---|---|---|---|
| start | Hi, I'm Khiem | — | Tagline: "I make technical systems intuitive, functional, and delightful" · Prompt: "Come with me on a journey back in time →" |
| era | Now | Principal designer at Microsoft AI | — |
| door (soon) | Microsoft AI | 2026–present | Still being written |
| home | Family | — | Husband, dad, and corgi parent (×2) |
| door | TikTok | Staff product designer · 2024–26 | My first agentic AI feature |
| door | Domino AI | Lead product designer · 2023–24 | Into AI/ML, right before it blew up |
| float | Got married · 2022 | — | revealed by jumping |
| door | Salesforce · MuleSoft | Lead product designer · 2021–23 | Learning to tame technical complexity |
| office | Oracle | Sr. product designer · 2017–20 | First real design gig, post grad school |
| gate | University of Washington (Graduate) | Information Management · 2015–17 | Where I trained in UX |
| desk | Inside sales rep | Local tech startup · 2014–15 | Not my calling (pun intended) / …but it got me into tech, and I'd later design for sellers |
| books | University of Washington (Undergraduate) | International Studies · 2012–14 | — |
| plane | Came to Seattle | From Vietnam · 2010 | — |
| end | Vietnam | Home · where it started | — |
| contact | That's the line so far. | Let's draw the next part together. | LinkedIn button → https://www.linkedin.com/in/kylekhiemnguyen/ |

### `src/content/work/*.mdx` — case studies

Frontmatter schema (zod):

```ts
{ title: string, slug: string, role: string, focus: string, year: string,
  tenure: string, summary: string, hero?: { src: string, alt: string },
  soon?: boolean, order: number }
```

Body = sections (`## Heading` + prose + images). Source text: the existing `case-studies-export.md`. Convert `**bold**`/`*italic*` to real Markdown; JSX icons become plain icon names or are dropped.

## 4. The Line — behavior spec

Port the prototype's logic into typed modules: `world.ts` (stops, layout), `physics.ts`, `camera.ts`, `figure.ts`, `draw/*.ts` (one file per object type), `atmosphere.ts`, `input.ts`, `hud.ts` (progress map, hint).

### Rendering
- Canvas sized to its container × `devicePixelRatio`; redraw via `requestAnimationFrame`; **pause when the tab is hidden**.
- Draw only objects within the viewport ± 260px.
- Colors from CSS variables (light + dark), read via a probe element (canvas can't use `light-dark()` directly). Re-read on theme change.

### Drawing system (non-negotiable)
- One stroke weight **2px**, round caps/joins, **no fills**. The line and the main figure are **2.5px**.
- Scale relative to the figure (~68px tall): doors ~1.1×, archway ~1.15×, furniture at hip/seat height, buildings ~1×, animals knee-high, other people same proportions as the figure.
- ≤ ~8 strokes per object. Suggest, don't describe.
- **Orange (#ff5a1f) only for alive/interactive things:** door handles, a door you're standing at, builder's hammer + sparks, archway flash, contact flag, accent text.
- At most one slow idle motion per object.

### Text system
1. Title — always, below the line, 14px/600.
2. Meta — always, under the title, 13px gray.
3. Story — fades in above the object on approach (distance ~40–180px), 14px/500, optional gray second line.
Exceptions: the opening greeting and the closing message use headline sizes.

### Physics and controls (prototype constants)
| | Value |
|---|---|
| Walk / run (Shift) / autopilot | 250 / 460 / 700 px/s |
| Acceleration | lerp toward target, rate 10/s on ground, 4/s in air |
| Gravity / jump velocity | 2200 / 760 px/s² , px/s |
| Short hop | releasing Space while rising caps vy at 320 |
| Jump buffer | 0.14 s |
| Anticipation crouch | 0.07 s before take-off |
| Line flex on landing | damped spring k=200, c=11, impulse = impact × 0.09 |
| Door proximity (enter) | 34 px |

Inputs: ←/→ or A/D walk · Shift run · Space jump · ↑/W/Enter enter door · Esc close · mouse wheel/trackpad walk · touch: swipe walks, tap jumps or enters the nearby door. Progress map click = autopilot to that point. First-load intro: figure auto-walks ~120px; hint pulses after 3.5s idle; if the page lacks focus, hint says "Click anywhere, then use ← → to walk".

### Camera
- Look-ahead: lead eases toward ±13% of viewport width in the facing direction (rate 1.6/s).
- Follow: `camX` eases to `fig.x − W/2 + lead` (rate 4.5/s), clamped to the world.
- Vertical: eases to 28% of jump height (rate 6/s).

### Main figure
Relaxed stance (legs ±0.3 rad, arms ±0.45 rad); walk cycle with knee bend, 2.2px step bob, lean with speed; breathing idle; glances left/right after 3s idle; turns head toward a door within 140px when slow; nose tick shows facing; turnaround passes through a front view (smoothed facing, rate 12/s); tucked jump pose; landing squash; running dust puffs; landing dust.

### Doors
- Preview card (thumbnail frame + story line) fades in on approach. Later: real project thumbnail from Cloudinary.
- Enter: figure steps to the door center and faces it, camera zooms into the doorway (0.6 s ease-in-out cubic), then navigate to `/work/[slug]` via View Transition.
- **Return to the same spot:** store `fig.x` in `sessionStorage` before navigating; restore on `/` load (zoom-out 0.5 s).
- Soon door: dashed outline + lighter (45% alpha, 1.5px) builder figure hammering a box with orange sparks.

### Signature moment — the UW archway
- Line is solid from start to the archway, dashed and lighter from the archway to "Vietnam", solid again for the closing stretch.
- Figure "ink": 1 in the design era, 0 past the archway; eases at 3.5/s. Ink drives stroke width (1.6→2.5), alpha (.55→1) and dash ([4, 4·(1−ink)]).
- On every crossing: archway flashes orange, an expanding orange ring (alpha fades over 1.2 s), and a ripple travels along the line in both directions (650 px/s, 5px amplitude, decays over 1.3 s). Crossing toward the present also kicks up a dust burst.

### Atmosphere
Faint background line art (1.2px, 11% alpha), parallax factor 0.5, by era: hills + low campus (now) → skyline with Space Needle (tech career) → trees + campus towers (university) → waves (ocean) → karst hills (Vietnam) → rising sun (closing). A few slow-drifting clouds.

### HUD
- Header: name (left), progress map (center; markers for doors = orange squares, chapters = ticks, personal = circles; click to travel), Index button (right).
- Bottom: controls hint. Hidden after first interaction is fine if it tests well.

## 5. Case study pages

> Superseded by §10f: case studies are now slide decks. The reading layout below is what visitors without JavaScript get; the reading rail was removed.

- Calm vertical reading layout, max ~680px column.
- **Reading rail:** the line redrawn vertically at the left (draws in on load), ticks per section (current one orange, click to jump), small stick figure walks down it with scroll (two-pose walk while scrolling).
- Header: "← Back to the line" · meta (role · focus · year) · title · one-line summary. Same button at the end.
- Images from Cloudinary with explicit width/height, `srcset`, lazy loading below the fold.
- **Coming-soon variant** (Microsoft AI): looping SVG of the figure drawing the line forward with an orange pencil; copy: "Coming soon. For now: designing the CRM platform for Microsoft Advertising, and helping our designers build with AI."

## 6. Accessibility

- `/` contains a visually hidden `<nav>` listing every stop in order with links to case studies — always rendered, works without JS.
- `prefers-reduced-motion: reduce` → land on `/index`; on the line, no ripple/ring/drifting/bobbing, instant transitions.
- Canvas has `role="application"` + an aria-label describing the controls; focusable; visible focus ring on all controls.
- All buttons ≥ 44px targets. Color contrast AA for all text, both themes.

## 7. Performance, SEO, sharing

- Budgets: `/` JS ≤ 40 KB gzipped; case-study pages ≤ 5 KB JS; LCP < 2s on mid-tier mobile.
- Per-page `<title>`, description, `og:*` / `twitter:*` tags, 1200×630 share image. Remove all outdated TikTok-era share text.
- Fonts: Inter via `@fontsource` or self-hosted subset, `font-display: swap`.

## 8. Build milestones (commit each separately; stop for review after each)

1. **Scaffold:** Astro project, content collections + schemas, migrate case-study content from the export, deploy pipeline to a preview (do not touch `main`).
2. **The Line, core:** canvas, world, physics, camera, input, figure, line + flex. Acceptance: walking/running/jumping feel identical to the prototype.
3. **Objects + text system:** every stop type drawn per §4, preview cards, progress map, Index overlay/page.
4. **Doors → pages:** zoom, View Transitions, `/work/[slug]`, reading rail, return-to-position, coming-soon page.
5. **Atmosphere + archway moment.**
6. **Accessibility, reduced motion, mobile** (portrait camera framing: test at 390×844; consider zooming the world to ~0.8 on narrow screens).
7. **SEO/share tags, performance pass, 404,** then open a PR from `v2` for review.

## 9. Open items (don't block the build)

- Case-study endings: give each a final "What I learned" section matching its door line. Salesforce needs one written (and a stronger ending than "contact me"); Domino needs a line on business impact/scope.
- Microsoft AI case study (currently "coming soon").
- Real thumbnails for door preview cards.
- Additional contact links besides LinkedIn (email?).

## 10. Updates

Decisions made after the build. Where they differ from earlier sections, these win.

**a) Case studies.** The three `.mdx` files in `src/content/work/` (TikTok, Domino AI, Salesforce · MuleSoft) are the final content. Each follows the same structure: At a glance → The problem → (story sections) → What happened → What I learned. The reading rail's ticks map to these H2 sections. The Microsoft AI page stays "coming soon".

**b) Share metadata for v2.** All pages default to the values below; case-study pages override title and description with their own.
- Title: Khiem · Principal product designer
- Description: I make technical systems intuitive, functional, and delightful. Walk the line through my work, from Vietnam to AI.
- `og:image` / `twitter:image`: `/og/share-card.png` (1200×630), `twitter:card` = `summary_large_image`

**c) Contact.** LinkedIn only (https://www.linkedin.com/in/kylekhiemnguyen/).

**d) Door preview thumbnails.** Replace the placeholder "mountain" image inside each door's preview card with a small line drawing per project, drawn on the canvas in the line's drawing system: 2px ink strokes, round caps, no fills, ≤ ~8 strokes, centered in the 120×70 frame with ~12px padding. Orange (`#ff5a1f`) is used for exactly one "alive" detail per drawing. Each door in `line.yaml` gets a `thumb` field:
- `tiktok` → `chat`: a speech bubble (rounded rectangle with a tail) containing two short text lines; a small orange citation mark (a tiny circle or bracket) after the second line. Idea: trust in AI answers.
- `domino` → `containers`: three stacked boxes, slightly offset, each with one short horizontal line as a label; the top box's label in orange. Idea: environments/containers.
- `salesforce` → `network`: five small circles connected by lines in a loose network; one node orange with a slightly larger ring around it. Idea: see the whole, then drill in.
- `microsoft-ai` → `sketch`: a rectangle whose top and right sides are solid and whose remaining sides are dashed (unfinished), with a small pencil at the end of the drawn stroke; pencil tip orange. Idea: still being written.

Optional: one subtle idle motion per thumbnail (e.g. the orange node ring pulses slowly, the pencil nudges), disabled under `prefers-reduced-motion`.

This settles the §9 items on case-study endings, door thumbnails and contact links.

**e) Case-study signature interactions.** Each case study can have one signature interaction. The first is Salesforce's scroll-driven network ("scrollytelling"); the approved prototype is [`reference/salesforce-network-prototype.html`](reference/salesforce-network-prototype.html): match its drawing, choreography, timing and copy.
- **Two sections** (revised after two reviews: mixing the diagram and the screenshots in one sticky stage didn't read well). The diagram explains the problem and the approach; the UI follows in its own section.
- **"Taming the complexity"** is the prototype as is: text steps on the left, a sticky figure on the right, in the case study's wide lane (phones: figure pinned at the top, ~52vh, steps scroll beneath). Five steps: Before, 1 See the whole, 2 Ask precisely, 3 Read at a glance, 4 Follow the evidence. The network canvas is a small vanilla-TS island. No screenshots here. Data: `story` (kicker, title, text).
- **"In the product"** follows: the same four moves, each with a kicker, heading and short paragraph, then two product screens full width in the wide lane: 1 → network dashboard (sfanypoint_1), client applications (sfanypoint_6-2); 2 → query filters (sfanypoint_22), metric preview (sfanypoint_6-1); 3 → entity details (sfanypoint_6), logs (sfanypoint_7); 4 → traces (sfanypoint_7-1), trace preview (sfanypoint_7-2). The 1.0 "no traces" screen is a plain figure in "The problem". Each screen has one orange callout: a 2px `#ff5a1f` ring on the relevant UI, a thin leader line and a short 13px/500 label, placed with percentage coordinates; it draws itself once when the screen comes into view. Screens open full size on click (the case page's image viewer). Data: `tour[].shots` (`{src, alt, caption, width, height, callout: {x, y, r, label, side}}`), not code.
- Screenshot treatment: 2px ink border, 6px radius, no shadow, product colours untouched (orange is reserved for callouts). Caption under the frame (the screen's name), 14px grey.
- The "At a glance" box draws itself in once when it enters view, and its numbers count up once.
- Reduced motion: no jitter or pulses; callouts are simply drawn. Without JS: the diagram's steps read as a list, and the product screens show with their callouts as real images with alt text.

**f) Case studies are slide decks.** (Prototyped as a "Present" mode on Salesforce, then made the only view.) Every case study opens as a full-screen slide deck. Header: "← Back to the line" and the theme switch; footer: ← slide count →, with a thin orange progress line. Slides are built from the rendered article, so copy stays in the MDX: a title slide (meta, title, hook, hero, and anything else before the first `##`); then per section, At a glance → one slide (draws in, numbers count up); the network story → one slide per step, with the diagram animating from step to step; each "In the product" screen → its own slide with its move's heading and text (its callout draws in); figures → each beside the text that comes before it, or alone full width; remaining text → one slide; each quote → its own slide (a `<cite>` inside the blockquote attributes it). Results and lessons can be visual too: `<Results>` (a number that counts up and before/after bars that grow, drawn to scale) and `<Lessons>` (each lesson with a line drawing that draws in). ← → / Space / Page keys, Home/End, swipe. `?slide=N` links to a slide (the first keeps a clean URL). On larger screens long text shrinks to fit its slide; phones stack text above the image and scroll. Reduced motion: no slide, step or callout animation. The article stays in the HTML for search, link previews and no-JS visitors, hidden before first paint when JavaScript runs. The reading rail and the click-to-enlarge image viewer were removed.
