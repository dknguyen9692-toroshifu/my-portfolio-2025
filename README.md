# khiemisme.com

Personal portfolio of Khiem Nguyen.

- `main`: the live site (React/Vite), deployed to GitHub Pages.
- `v2`: the "The Line" rebuild in Astro. See [BUILD_BRIEF.md](BUILD_BRIEF.md) and [reference/the-line-prototype.html](reference/the-line-prototype.html).

## Develop (v2)

Requires Node.js 24 or later.

```bash
npm install
npm run dev     # http://localhost:4321
npm run check   # types + content validation
npm run build   # static site in dist/
```

Copy lives in `src/content/`: `line.yaml` for the stops on the line, `work/*.mdx` for case studies.
