# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## v2 source of truth

On the `v2` branch the site is being rebuilt as "The Line". [`BUILD_BRIEF.md`](BUILD_BRIEF.md) and the approved prototype [`reference/the-line-prototype.html`](reference/the-line-prototype.html) are the source of truth for v2. Where they disagree on behavior, timing or drawing, match the prototype; on architecture, follow the brief. Build milestone by milestone (brief §8) and stop for review after each.

## Project Overview

Personal portfolio for khiemisme.com: an Astro 7 static site, "The Line". `v2` was merged into `main` and went live in Dec 2026; work happens on `v2` (preview) and is merged into `main` to go live.

## Commands

```bash
npm install
npm run dev        # http://localhost:4321
npm run check      # astro check: strict TypeScript + content schema validation
npm test           # node --test: The Line's physics vs the prototype's own step() code
npm run build      # static site in dist/ (also fails on content problems)
npm run preview    # serve dist/
```

There is no linter. Tests use Node's built-in runner (no dependencies). `tests/line-parity.test.ts` runs the prototype's `step()`, `dip()` and per-frame ink update next to `src/line/` with identical inputs and fails on any per-frame difference: if you change physics or camera on purpose, that test has to change with it. Verify changes with `npm run check`, `npm test` and `npm run build`; CI runs all three.

## Deployment

- `.github/workflows/deploy.yml`: production. Runs only on pushes to `main`: check, test, build with `withastro/action`, deploy to GitHub Pages. `public/CNAME` (`khiemisme.com`) keeps the custom domain.
- **Cloudflare Pages** builds `v2` (Git integration, production branch `v2`) as the hosted preview. Cloudflare sets `CF_PAGES_URL`, so preview builds use that as `site` and every page gets `noindex`. Node version comes from `.node-version`.
- `.github/workflows/preview.yml`: runs on pushes to `v2`: check, test, build, upload `dist/` as the `site-preview` artifact. It never deploys to Pages; never point it at the `github-pages` environment, which would replace the live site.

## Architecture

- **All copy lives in content, never in code.**
  - `src/content/line.yaml`: every stop on the line (id, type, world `x`, title, meta, story, …). Order on the line comes from `x`, not file order.
  - `src/content/work/*.mdx`: one case study per door. Frontmatter schema in `src/content.config.ts`. Body is `## Section` headings, Markdown prose, `<Figure src alt caption />` and `<Stats items={[…]} />`. These components are injected by `src/pages/work/[slug].astro`; MDX files don't import them.
- **Content integrity is enforced at build time.** `getStops()` in `src/lib/content.ts` fails the build if a door points to a missing case study, a case study has no door, `soon` differs between the two, or two stops share an `x`. Always read stops and work through these helpers.
- **Case pages** (`src/pages/work/[slug].astro`) are slide decks (brief §10f): `Deck.astro` + `src/scripts/deck.ts` build full-screen slides from the rendered article (one slide per section, figure, quote, story step or product screen), with "← Back to the line", the theme switch, ← → / swipe and `?slide=N`. The article stays in the HTML as the deck's source and for search, link previews and no-JS visitors; an inline head script sets `html.deck-on` so it is hidden before first paint. `<Figure>` needs the image's real `width`/`height` (the build fails without them; hero sizes are in frontmatter), and `<ComingSoon />` is available to MDX. Case studies can also use `<Glance {...frontmatter.glance} />` (the At a glance box; in the deck it draws in and counts up via `src/scripts/glance.ts`), and Salesforce uses `<NetworkStory steps={frontmatter.story} />` (its signature interaction, brief §10e; the prototype `reference/salesforce-network-prototype.html`; `src/scripts/network-story.ts`, which the deck moves into each step's slide and drives with `data-present`) and `<ProductTour groups={frontmatter.tour} />` (product screens with callouts via `Shot.astro`; a shot with `demo: query`, `drill`, `preview`, `spike` or `trace` instead shows a CSS-only looping demo, `OverviewDemo.astro` (building and submitting a filter query), `DrillDemo.astro` (clicking from the network into one API, past a latency anomaly, down to its client applications), `PreviewDemo.astro` (opening a chart in Metric preview) `SpikeDemo.astro` (hovering a latency spike) or `TraceDemo.astro` (from the failing traces to the failing span, then the logs)). `<Signals items={frontmatter.signals} />` (warning signals before a redesign, set like the results, with red trend arrows) and `<Results items={frontmatter.results} />` (big numbers with before/after bars) animates in the deck the same way as Glance (counts up, bars grow). In a quote, `<cite>` adds the attribution line. Their data lives in the case study's frontmatter, validated by the schema; MDX's `frontmatter` is the raw YAML, so components apply their own defaults. Without JavaScript, figures sit in a wider lane than the text (`--lane` and `.wide` in `base.css`) and link to the full image (`ZoomImage.astro`). Page changes use a CSS cross-document View Transition (`@view-transition` in `base.css`), so case pages need no router JS.
- **Routes:** `/` (The Line, plus a visually hidden ordered list of every stop for screen readers / no-JS), `/index/` (the Index), `/work/[slug]/`, `404` (noindex), `robots.txt` and `sitemap.xml` (generated; previews disallow all).
- **Share tags:** `src/layouts/Base.astro` writes title, description, canonical, Open Graph and Twitter tags. Site-wide title, share text and the share card live in `src/content/site.yaml`; every page uses `public/og/share-card.png` (1200×630), and case pages override only title and description (brief §10b).
- **Images** are on Cloudinary. Content stores canonical URLs without transforms; `src/lib/cloudinary.ts` (`cld`, `cldSrcset`) adds `f_auto,q_auto` and widths at render time. The one exception: Salesforce's animated title hero (`hero.scene: query`, `QueryHero.astro`) and its In the product demos (`OverviewDemo.astro`, `DrillDemo.astro`, `PreviewDemo.astro`, `SpikeDemo.astro`, `TraceDemo.astro`) use WebP layers rendered from the design files, in `public/work/salesforce/`.
- **Light/dark switch:** `ThemeSwitch.astro` (on the line's header, the Quick menu page and case pages) sets `data-theme` on `<html>` and saves it in `localStorage` (`src/scripts/theme.ts`); an inline script in `Base.astro` applies the saved choice before first paint. With no saved choice the site follows the system. The canvas follows because `colors.ts` re-reads its palette when `<html>` attributes change.
- **Styling:** plain CSS. Tokens (`--bg`, `--ink`, `--mute`, `--acc`, `--acc-text`, `--panel`) in `src/styles/base.css`, from the prototype; light/dark via `light-dark()`. `--mute` is darkened and `--acc-text` added so all text passes WCAG AA (approved): use `--acc-text` / `C.accText` for orange *text* and focus rings, `--acc` / `C.acc` for strokes. Inter is self-hosted via `@fontsource/inter`.
- **The Line** (`src/line/`, framework-free TypeScript, mounted by a `<script>` in `src/pages/index.astro`): `world.ts` (stops → layout), `physics.ts` (prototype constants in `PHYS`), `camera.ts`, `input.ts` (pure handlers + DOM wiring), `figure.ts`, `draw/*.ts` (one file per stop type, dispatched by `draw/objects.ts`; shared pen + text system in `draw/kit.ts`; door preview-card drawings in `draw/thumbs.ts`, picked by each door's `thumb` in `line.yaml`, brief §10d), `hud.ts` (hint, progress map, contact link), `doors.ts` (doorway zoom in/out and the return spot kept in `sessionStorage`), `colors.ts` (reads theme colours from hidden probe elements), `atmosphere.ts` (background scenery with parallax; positions are data there, not content). The archway moment (ink, ripple, flash, ring) is `ARCH` in `physics.ts` plus `draw/gate.ts` (a pointed-arch gateway between two spired towers, with a UX whiteboard beside it; the whole gateway flashes) and the three-era stroke in `draw/line.ts`. The page passes stops and canvas UI labels in as JSON, server-renders the progress map markers and the Index `<dialog>`, and the Index button falls back to `/index/` without JS.
- **Accessibility on `/`:** the stage is `role="application"` with the controls in its label; a polite live region (`createAnnouncer` in `hud.ts`) describes each stop as the figure reaches it; the stop list is visually hidden but appears as a card when tabbed into (`.sr-only-focusable`); the progress map is `aria-hidden` (keyboard users walk with the arrow keys; the Quick menu (the Index in code, at `/index/`) lists only Projects and Contact, `INDEX_GROUPS` in `content.ts`). Reduced motion opens the Quick menu overlay on load (with a note), freezes idle motion and skips zooms, ripples and transitions.
- **Phones:** below 600px wide the world is drawn at 0.8x (`NARROW` in `src/line/index.ts`); the sim works in world units (viewport = CSS px / scale). Story lines are kept inside the viewport. Door helpers in `index.ts` (outside the tested physics): clicking or tapping a door (or its card or title, `TAP`) runs there and goes in; on desktop, hovering a door (`scene.hover`, re-tested each frame as the camera moves) lights it, opens it a crack, shows its card and "Click to enter", with a pointer cursor; on touch, a swipe that coasts to a stop within `SETTLE.REACH` of a door glides into it. The intro is laid out for the opening camera position (`OPENING` in `physics.ts`), which on phones is right of the camera's leftmost position.
- **JavaScript budget** (brief §7): case-study pages ship the deck and theme switch (≈2.2 KB; ≤ 5 KB allowed; Salesforce with its network story ≈4.5 KB); `/` ≤ 40 KB gzipped once The Line lands in `src/line/`.

## Environment

No environment variables are required. `PUBLIC_SITE_URL` optionally overrides `site` in `astro.config.mjs` (for canonical URLs on a preview host).
