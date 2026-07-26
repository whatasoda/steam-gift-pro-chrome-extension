# Steam Gift Pro development guide

## Project overview

This repository builds a Chrome Manifest V3 extension that decorates Steam inventory gift cards with controls for opening the store page and downloading the game header image.

Use Bun 1.3.13 or newer as the package manager and script runner. Node.js 22 (see `.node-version`) remains available for tools that use a Node shebang. Keep `bun.lock` authoritative; do not switch this project to npm, Yarn, or pnpm.

## Commands

- Install exactly from the lockfile: `bun install --frozen-lockfile`
- Start the WXT development watcher: `bun run dev`
- Run the test suite once: `bun run test`
- Run one test file: `bun run test -- path/to/file.test.ts`
- Build and run browser-level extension tests: `bun run test:e2e`
- Format source files: `bun run format`
- Check formatting: `bun run format:check`
- Lint: `bun run lint`
- Type-check: `bun run typecheck`
- Build the unpacked extension in `.output/chrome-mv3/`: `bun run build`
- Build a store-ready ZIP with WXT: `bun run zip`
- Run every required check: `bun run validate`
- Run required checks and browser-level tests: `bun run validate:all`

Run `bun run validate` before completing a code change. Run `bun run validate:all` when content scripts, background messaging, manifest permissions, Steam DOM integration, or thumbnail downloading can be affected. Add or update a colocated Vitest test for logic changes and a Playwright test for critical browser-visible behavior changes.

## Architecture and invariants

- `src/entrypoints/content.tsx` is a WXT content-script entrypoint injected into Steam Community pages. Browser-only work must stay inside its `main` function because WXT evaluates entrypoint modules during builds.
- `src/entrypoints/background.ts` is the Manifest V3 service worker entrypoint. Keep Chrome API registration inside its `main` function for the same reason.
- `src/content/components/Gift/Observer.tsx` observes Steam-owned DOM, extracts `BuildHover` JSON, and deduplicates gifts by ID. Steam may place unrelated script tags in the same container, so keep scanning until valid `BuildHover` data is found.
- `src/content/components/Gift/Controller.tsx` portals controls into Steam-owned DOM and intentionally mutates those external DOM elements.
- `src/lib/custom-fetch.ts` sends allowlisted Steam CDN GET requests through the Manifest V3 background worker. Keep the URL allowlist synchronized with `host_permissions` in the generated manifest.
- `src/lib/message.ts` is the typed content/background message boundary. Async handlers must return `true` so Chrome keeps the response channel open.
- `wxt.config.ts` owns global manifest fields, the extension key, host permissions, and React integration. Content-script matches belong to the content entrypoint. Keep the generated production manifest semantically equivalent when changing either file.
- `public/assets/logo.png` is copied unchanged into the extension by WXT.
- Unit tests live next to their source and run in jsdom through Vitest.
- Browser-level tests under `e2e/` load the production `.output/chrome-mv3/` build into Playwright Chromium. They must use the deterministic Steam and CDN fixtures instead of accessing third-party services.

## Scope and safety

- Do not edit generated `.output/`, `.wxt/`, `dist/`, `zip/`, or dependency contents under `node_modules/`.
- Preserve Manifest V3 and the extension's existing ID/key unless the user explicitly requests a migration.
- `bun run publish`, package version changes, and the `postversion` hook can build archives, push the `archives` branch, or publish through `gh-pages`. Never run release commands without an explicit user request.
- For browser-level verification, run `bun run build`, load `.output/chrome-mv3/` as an unpacked extension at `chrome://extensions`, then inspect a Steam profile or vanity-ID inventory page.
