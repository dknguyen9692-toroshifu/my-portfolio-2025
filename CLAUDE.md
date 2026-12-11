# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## v2 source of truth

On the `v2` branch the site is being rebuilt as "The Line". [`BUILD_BRIEF.md`](BUILD_BRIEF.md) and the approved prototype [`reference/the-line-prototype.html`](reference/the-line-prototype.html) are the source of truth for v2. Where they disagree on behavior, timing or drawing, match the prototype; on architecture, follow the brief. Build milestone by milestone (brief §8) and stop for review after each.

## Project Overview

Personal portfolio site for khiemisme.com: a single-page React 19 + TypeScript app built with Vite 6, styled with Tailwind CSS 3.4, animated with Framer Motion, icons from Lucide React. Originally scaffolded from Google AI Studio.

## Commands

```bash
npm install
npm run dev        # dev server on http://localhost:3000 (bound to 0.0.0.0)
npm run build      # production build to dist/
npm run preview    # serve the production build
npx tsc --noEmit   # typecheck (no script for it; Vite does not typecheck on build)
```

There is no linter and no test framework. Verify changes with `npx tsc --noEmit` and `npm run build`; CI runs both. The typecheck is strict and `@types/react` / `@types/react-dom` are installed, so it catches real prop and JSX errors. (Before these were added, React was typed as `any` and `tsc` passed regardless — don't remove them or turn strict off.)

## Deployment

`.github/workflows/deploy.yml` (Node 24, `npm ci`, typecheck, build) deploys `dist/` to GitHub Pages on every push to `main`. The custom domain comes from `public/CNAME` (`khiemisme.com`), which is why `base` in `vite.config.ts` is `'/'` — don't change it back to `'/my-portfolio-2025/'`. SEO / Open Graph tags are hand-written in `index.html`.

## Architecture

- **No router.** `App.tsx` holds a `view` state (`'home' | 'case-study'`) plus `selectedProject`. Home renders the section components in order; clicking a project swaps in the lazy-loaded `CaseStudy`. Navbar links are hash anchors (`#work`, `#about`, `#experience`, `#contact`) that `App.handleNavigation` resolves with `scrollIntoView`; when on a case study it switches back to home first, then scrolls after a timeout. Nav items live in `data/navigation.ts`; adding one requires a matching `id` on a section element.
- **Content lives in `data/`, typed by `types.ts`.** `projects.ts` (projects, case studies, watch stories), `experience.ts`, `snapshots.ts`, `socials.ts` (the single source for social links, used by Navbar and Contact), `navigation.ts`, and `profile.ts` (email, resume URL). Components only render; edit copy in `data/`, not in components. Data files must stay plain serializable values — no JSX.
- **Block-based case studies.** `CaseStudyData.content` is a `ContentBlock[]` discriminated union (`text`, `image`, `list`, `testimonial`, `stats`), rendered by the `renderBlock` switch in `components/CaseStudy.tsx`. A new block type needs both a type in `types.ts` and a case in `renderBlock`. Block strings support a tiny inline markup via `formatText`: `**bold**` and `*italic*` only.
- **Watches.** Each `Project` can carry `watches: WatchStory[]`, shown in the `WatchDrawer` (portal) inside `Projects.tsx` via the "Timepieces" button.
- **Icons in data are names, not components.** Fields like `ListBlock` item `icon` and `SocialLink.icon` take an `IconName`; `lib/icons.ts` maps names to Lucide components. To use a new icon in data, add it to that map first.
- **Motion.** `App.tsx` wraps everything in `MotionConfig reducedMotion="user"`, so Framer Motion skips transform/layout animations when the OS asks for reduced motion. Scroll-linked values from `useScroll`/`useTransform` (Hero fade, project and snapshot parallax) are not covered by it.
- **Images** are hosted on Cloudinary; `optimizeCloudinaryUrl` in `lib/cloudinary.ts` injects `q_auto,f_auto` (applied to project data, not yet to `snapshots.ts`). Only `favicon.png` and `CNAME` live in `public/`.
- **Styling.** Dark theme tokens (`background`, `surface`, `primary`, `secondary`, `accent`) and fonts (`font-serif` = Manrope, `font-sans` = Inter, loaded from Google Fonts in `index.html`) are defined in `tailwind.config.js`; prefer these tokens over raw colors. `vite.config.ts` splits `react-vendor` and `framer-motion` into separate chunks.
- **Path alias:** `@/*` resolves to the repo root.

## Environment

No environment variables or API keys are needed.
