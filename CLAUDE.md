# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Personal portfolio site for khiemisme.com: a single-page React 19 + TypeScript app built with Vite 6, styled with Tailwind CSS 3.4, animated with Framer Motion, icons from Lucide React. Originally scaffolded from Google AI Studio (hence the README).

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

- **No router.** `App.tsx` holds a `view` state (`'home' | 'case-study'`) plus `selectedProject`. Home renders the section components in order; clicking a project swaps in the lazy-loaded `CaseStudy`. Navbar links are hash anchors (`#work`, `#about`, `#experience`, `#contact`) that `App.handleNavigation` resolves with `scrollIntoView`; when on a case study it switches back to home first, then scrolls after a timeout. Adding a nav item requires a matching `id` on a section element.
- **Content is hard-coded data, not fetched.** All project / case-study / watch content lives in the `projects: Project[]` array at the top of `components/Projects.tsx` (most of that ~1000-line file). Editing portfolio copy means editing that array; its shape is defined in `types.ts`.
- **Block-based case studies.** `CaseStudyData.content` is a `ContentBlock[]` discriminated union (`text`, `image`, `list`, `testimonial`, `stats`), rendered by the `renderBlock` switch in `components/CaseStudy.tsx`. A new block type needs both a type in `types.ts` and a case in `renderBlock`. Block strings support a tiny inline markup via `formatText`: `**bold**` and `*italic*` only.
- **Watches.** Each `Project` can carry `watches: WatchStory[]`, shown in the `WatchDrawer` (portal) inside `Projects.tsx` via the "Timepieces" button.
- **Images** are hosted on Cloudinary; `optimizeCloudinaryUrl` in `Projects.tsx` injects `q_auto,f_auto`. Only `favicon.png` and `CNAME` live in `public/`.
- **Global effects** in `App.tsx`: `BackgroundAnimation` and a custom cursor updated by writing to DOM refs on `mousemove` (deliberately not React state, to avoid re-renders).
- **Styling.** Dark theme tokens (`background`, `surface`, `primary`, `secondary`, `accent`) and fonts (`font-serif` = Manrope, `font-sans` = Inter, loaded from Google Fonts in `index.html`) are defined in `tailwind.config.js`; prefer these tokens over raw colors. `vite.config.ts` splits `react-vendor` and `framer-motion` into separate chunks.
- **Path alias:** `@/*` resolves to the repo root.

## Environment

`vite.config.ts` injects `GEMINI_API_KEY` from `.env.local` as `process.env.GEMINI_API_KEY` / `process.env.API_KEY`, but no code currently reads it — the site runs without it.
