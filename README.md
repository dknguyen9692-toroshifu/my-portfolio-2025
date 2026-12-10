# khiemisme.com

Personal portfolio of Khiem Nguyen, built with React 19, TypeScript, Vite, Tailwind CSS and Framer Motion.

## Develop

Requires Node.js 24 or later.

```bash
npm install
npm run dev        # http://localhost:3000
npx tsc --noEmit   # typecheck
npm run build      # production build in dist/
```

Content (projects, case studies, experience, social links) lives in `data/`.

## Deploy

Pushing to `main` builds the site and publishes it to GitHub Pages (`.github/workflows/deploy.yml`) at the domain in `public/CNAME`.
