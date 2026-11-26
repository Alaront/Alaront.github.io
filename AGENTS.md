# AGENTS.md

Portfolio 3D for https://alaront.github.io. Nuxt 4 static site (SSG) deployed to GitHub Pages. This branch is the redesign; the old Vite/Pug/SASS site remains on `master`.

## Commands

- Node `22.22.3` (`.nvmrc`; Nuxt 4.6.2 requires `>=22.22.3`). Run `nvm use` first.
- `npm ci` or `npm install` — install dependencies.
- `npm run dev` — Nuxt dev server; `/__dev/models` opens the model gallery (dev only).
- `npm run lint` — ESLint.
- `npm run typecheck` — Nuxt typecheck (`vue-tsc`).
- `npm run test` — Vitest, local-only. Tests and fixtures are gitignored and are not present in a fresh clone or CI. Single file: `npx vitest run tests/unit/foo.test.ts`.
- `npm run generate` — static output in `.output/public` (not `dist`); also strips script-prefetch hints for the lazy scene chunk.
- `npm run preview` — preview the generated site.
- `npm run check:seo` — currently a placeholder; implemented in stage 02.
- Verification order locally: `lint` → `typecheck` → `test` → `generate` → `check:seo`. CI runs the same steps except unit tests (no tracked test files).

## Branches and workflow

- `master` — production and old portfolio. Do not touch until the final launch stage.
- `redesign-portfolio` — integration branch (equivalent of `develop`).
- `stage/NN-name` — one stage, branched from `redesign-portfolio`; merge only after owner acceptance.
- Conventional Commits (`feat:`, `fix:`, `chore:`, `test:`, `docs:`, `ci:`).

## CI/CD and deployment

CI/CD is implemented in stage 08: `ci.yml` runs checks, `staging.yml` deploys `redesign-portfolio` to `Alaront/portfolio-staging`, and `deploy.yml` deploys `master` to GitHub Pages. The legacy `main.yml` is removed on the launch branch. Do not merge to `master` or enable production deployment until the owner gives written acceptance.

## Local reference package

`doc/` is the architect's local documentation package and is gitignored; it may be absent in a fresh clone or CI.

- Source of truth: `doc/docs/00-architecture-and-rules.md`, then `doc/docs/01…08-*.md`.
- Behavior reference: `doc/reference/prototype-v3.html` and `doc/reference/source-chunks/`.
- Implementation plan and project docs (`LEGACY.md`, `DECISIONS.md`, `QUESTIONS.md`, `PERF.md`, `QA-REPORT.md`, `POST-LAUNCH.md`) also live in `doc/` and are not committed.
- Build, tests and CI must not read `doc/`. Tests and their fixtures are local-only under the gitignored `tests/`; keep reference data there locally when running tests.
- `doc/models/*.glb` and `doc/sounds/*.wav` are reference renders only. Runtime models are procedural and sounds are synthesized with Web Audio; do not ship or load those files.

## Architecture notes

- Nuxt app code is in `app/`: `app/pages/`, `app/assets/css/`, `app/content/`, `app/components/`, and `app/scene/`.
- `app/scene/` is framework-free TypeScript (no Vue imports). `SceneRoot.client.vue` mounts the canvas, `app/scene/index.ts` exposes `createScene()` and `dispose()`.
- Camera stops and `matrix3d` projection live in `app/scene/camera/`; monitor power transitions live in `app/scene/screens/state.ts` with local unit tests.
- Screen content is in `app/components/screens/`; the page renders semantic fallback HTML and `html.scene-on` turns `.screen` sections into fixed 640×480 overlays. Navigation and hints are `SceneNav.vue` and `HintBar.vue`.
- Terminal commands are pure functions in `app/content/terminal.ts`; `ScreenTerminal.vue` applies typed effects (`goto`, `theme`, `sound`, `lang`, `glitch`, `matrix`, `ding`, `clear`, `sudo`, `brick`, `freeze`, `reboot`). The sudo prompt checks the `sudoPassword` constant (`warrior4321`). Scene bridge events are `scene-theme`, `scene-glitch`, and `scene-audio-*`.
- Monitor knocks and the `Nostalgia OS` easter egg live in `app/scene/screens/state.ts`, `app/scene/interactions/knock.ts`, and `app/scene/screens/retro.ts`. Use only the original procedural assets and synthesized chime; never add Microsoft logos, wallpaper, fonts, or startup audio. The monitor state machine adds `dark`, `retroBoot`, and `retro`; camera stops use cached rest centers so knocking does not shake the camera.
- The boot screen streams a scrollable log and closes on any key or click (modifier keys and F-keys excluded). Terminal credentials/sudo password are in `app/content/terminal.ts`.
- Audio is synthesized in `app/scene/audio/`; prop reactions live in `app/scene/interactions/`. No audio files are shipped. The SND toggle and VOL slider use `useAudioSettings` and `localStorage`; audio unlocks on the first user gesture.
- `app/pages/__dev/models.vue` is a dev-only model gallery (route `/__dev/models`), excluded from production by `pages:extend` in `nuxt.config.ts`.
- Local model parity fixtures live in `tests/fixtures/model-parity.ts`; sound golden-test data lives in `tests/fixtures/sounds.json`. Tests build models in Node without WebGL and compare exact audio recipe events. Neither directory is tracked.
- `public/` is served at the site root. It contains `.nojekyll`, the old favicon, and the preserved legacy demo at `public/pages/portfolio/valorant/production/`.
- Production base URL is `/`; the base URL for a future staging deploy is reserved via `NUXT_APP_BASE_URL`.
- Scene quality: static geometry is batched; `high|low` quality and `prefers-reduced-motion` are handled in `app/scene/core/renderer.ts` and `app/scene/index.ts`; WebGL fallback is `scene-failed`.
- Pinned stack: Nuxt 4.6.2, `three` 0.128.0 (never update), `@fontsource/ubuntu-mono` (self-hosted, no external CDNs).
- `doc/DECISIONS.md` records deliberate deviations; `doc/QUESTIONS.md` is for unresolved questions.
