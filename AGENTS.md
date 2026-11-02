# AGENTS.md

Personal portfolio site for https://alaront.github.io, built with Vite, Pug, and SASS and deployed via GitHub Pages.

## Commands

- `npm install` then `npm run dev` — Vite dev server.
- `npm run build` — production build into `dist/`. There are no lint, test, or typecheck scripts; a successful build is the only verification step.
- `npm run preview` — serve the built site.
- Use npm: CI (`.github/workflows/main.yml`) runs `npm install` from `package-lock.json` on Node 18. `yarn.lock` is untracked and not used by CI.
- Pushes to `master` deploy automatically (build → upload `dist` → GitHub Pages). Do not change the `dist` output path.

## How the site is wired

- Single entry point: `index.html`. `main.js` starts fullpage.js (`scripts/page.js`) and Swiper/lightGallery (`scripts/slider.js`).
- Pug templates are referenced from `index.html` as `<template data-type="pug" data-src="./components/...">` and inlined at build time by `vite-plugin-pug-transformer`. Add new section/block template tags there; Pug `include` works normally inside `.pug` files.
- Styles use indented `.sass` syntax (not SCSS). `style/index.sass` imports `style/components/index.sass`, so new component partials must be added there too.
- Assets under `assets/` are referenced with root-absolute paths (`/assets/...`) from Pug and SASS, so Vite hashes and bundles them. `public/` is copied as-is. Keep URLs root-absolute because the site is served from the domain root.
- `pages/` is copied verbatim into `dist/pages/` by `vite-plugin-static-copy` and is not part of the Vite graph.
- `pages/portfolio/valorant/` is a separate Gulp/Pug demo with its own `package.json`. Edit its `src/`, then run `npm install` and `npm run build` inside that directory to regenerate the checked-in `production/` folder. The root build only copies it; it never rebuilds it.

## Conventions and gotchas

- fullpage anchors are hardcoded in `scripts/page.js` as `['about', 'skills', 'portfolio', 'portfolioSlider', 'footer']`; header menu `data-type` values and active-state logic depend on them.
- Portfolio slides are ordered by includes in `components/portfolio/index.pug`, and that order must match `.portfolio__items li[data-index]` in `components/blocks/portfolio.pug` because `data-index` is passed to `fullpage.moveTo`.
- Yandex Metrika is injected by `components/blocks/metrika.pug` only when `process.env.NODE_ENV === 'production'`, so `ym()` is undefined during `npm run dev`. Slide links use `data-id` and portfolio items use `data-index` for Metrika goals in `scripts/page.js`.
- Slide `data-src` attributes are overwritten at runtime by `Slider.preparingUrl()` from each `<img>` `src`; do not rely on the `data-src` values in Pug, some are stale.
- JS behavior hooks use `js-` prefixed classes (`.js-theme-btn`, `.js-portfolio-slider`, `.js-portfolio-gallery`), while styling uses BEM-style class names.
- fullpage.js initializes only when `window.innerHeight > 560` (`Page.checkSystem`); on shorter viewports menu navigation is intentionally not wired.
