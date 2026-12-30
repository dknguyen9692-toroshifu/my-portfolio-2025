# khiemisme.com

Personal portfolio of Khiem Nguyen.

The home page is a painted walk from now back to Vietnam; each project is a building you can step into. Built with Astro.

- `main`: the live site, deployed to GitHub Pages.
- `v2`: where work happens, with its own preview.

## Develop

Requires Node.js 24 or later.

```bash
npm install
npm run dev     # http://localhost:4321
npm run check   # types + content validation
npm run build   # static site in dist/
```

Copy lives in `src/content/`: `line.yaml` for the stops on the walk, `work/*.mdx` for case studies. The paintings are made by the scripts in [reference/paint](reference/paint/README.md).
