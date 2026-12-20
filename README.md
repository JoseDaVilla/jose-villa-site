# Jose Villa — portfolio

Astro site. Light, minimal layout with a 3D glass hero (three.js), smooth scroll (Lenis) and scroll animations (GSAP ScrollTrigger).

## Run
```
npm install
npm run dev      # http://localhost:4321
npm run build    # type-checks, then builds to dist/
```

## Deploy (Cloudflare)
Static site, output in `dist/`.
- **Workers & Pages → Create → Import a repository** (this repo, branch `main`)
  - Build command: `npm run build`
  - Deploy command (Workers): `npx wrangler deploy` (uses `wrangler.jsonc`)
  - Or, as a Pages project: build output directory `dist`
- Optional variable `PUBLIC_SITE_URL` = the final address (used for canonical links and social cards).

## Edit content
- Text, projects, jobs and links: `src/data/site.ts`
- Project window write-ups, screenshots and links: `src/data/details.json` (images in `public/img/p/<project>/`)
- Bildeo sample sites: `bildeo` list in `src/data/site.ts` (images in `public/img/bildeo/`)

## Structure
- `src/components/` one file per section (Nav, Hero, Intro, Work, Experience, Websites, About, Contact)
- `src/scripts/motion.ts` smooth scroll, scroll animations, project window, contact form
- `src/scripts/scene.ts` the 3D hero (glass AI star, database, chart and laptop), loaded after first paint
- `src/styles/global.css` colours (`:root`), type and layout

The contact form has no backend: it opens the visitor's email app with the message filled in.
