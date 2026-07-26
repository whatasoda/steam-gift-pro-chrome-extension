# Steam Gift Pro development guide

## Project overview

This repository builds a Chrome Manifest V3 extension that decorates Steam inventory gift cards with controls for opening the store page and downloading the game header image.

Use Bun 1.3.13 or newer as the package manager and script runner. Node.js 22 (see `.node-version`) remains available for tools that use a Node shebang. Keep `bun.lock` authoritative; do not switch this project to npm, Yarn, or pnpm.

## Commands

- Install exactly from the lockfile: `bun install --frozen-lockfile`
- Start the Webpack watcher: `bun run dev`
- Run the test suite once: `bun run test`
- Run one test file: `bun run test -- path/to/file.test.ts`
- Format source files: `bun run format`
- Check formatting: `bun run format:check`
- Lint: `bun run lint`
- Type-check: `bun run typecheck`
- Build the unpacked extension in `dist/`: `bun run build`
- Run every required check: `bun run validate`

Run `bun run validate` before completing a code change. Add or update a colocated Vitest test whenever behavior changes.

## Architecture and invariants

- `src/entrypoints/content.tsx` is injected into Steam Community pages. Its imports of `assets/logo.png` and `src/manifest.json.ts` are also Webpack build side effects; do not remove them without replacing the asset-emission mechanism.
- `src/content/components/Gift/Observer.tsx` observes Steam-owned DOM, extracts `BuildHover` JSON, and deduplicates gifts by ID. Steam may place unrelated script tags in the same container, so keep scanning until valid `BuildHover` data is found.
- `src/content/components/Gift/Controller.tsx` portals controls into Steam-owned DOM. The targeted ESLint exception exists because this component intentionally mutates external DOM elements.
- `src/lib/custom-fetch.ts` sends allowlisted Steam CDN GET requests through the Manifest V3 background worker. Keep the URL allowlist synchronized with `host_permissions` in the generated manifest.
- `src/lib/message.ts` is the typed content/background message boundary. Async handlers must return `true` so Chrome keeps the response channel open.
- `src/manifest.json.ts` is executed by `val-loader` and emitted as `dist/manifest.json`. Chrome's deprecated `author` manifest key is intentionally omitted.
- Tests live next to their source and run in jsdom through Vitest.

## Scope and safety

- Do not edit generated `dist/`, `zip/`, or dependency contents under `node_modules/`.
- Preserve Manifest V3 and the extension's existing ID/key unless the user explicitly requests a migration.
- `bun run publish`, package version changes, and the `postversion` hook can build archives, push the `archives` branch, or publish through `gh-pages`. Never run release commands without an explicit user request.
- For browser-level verification, run `bun run build`, load `dist/` as an unpacked extension at `chrome://extensions`, then inspect a Steam profile or vanity-ID inventory page.
