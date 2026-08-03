# steam-gift-pro-chrome-extension

A Chrome extension that enhances Steam inventory gift cards with controls for opening the store page, downloading the game's header image, and saving the card as a screenshot.

## Features

- Open a gift's Steam store page from its inventory card or thumbnail.
- Download the localized Steam header image from a gift card.
- Select header images from bundle gifts; save one as a JPEG or multiple in a ZIP.
- Save a gift card as a Retina PNG screenshot without its activation controls.
- Prefer full-resolution sender avatars and fall back safely when unavailable.
- Show the inferred year alongside gift received dates that only contain a month and day.
- Customize thumbnail and screenshot filenames independently from the Options page.

Both filename templates default to `{game}`. They also support `{date}`, `{year}`, `{month}`, `{day}`, and `{appId}`. Date tokens use the gift's received date. The extension adds `.jpg` to header images, `.zip` to multi-image bundle downloads, and `.png` to screenshots automatically.

## Development

Requirements:

- Node.js 22.22.2 (see `.node-version`)
- Bun 1.3.13 or newer
- Google Chrome or Chromium for manual extension testing

Install dependencies and run the development watcher:

```sh
bun install --frozen-lockfile
bun run dev
```

Run all automated checks:

```sh
bun run playwright install chromium
bun run validate:all
```

The Playwright browser only needs to be installed once. `validate:all` checks formatting, lint, TypeScript, Vitest, the production WXT build, and the browser-level extension flows. The E2E suite uses deterministic Steam HTML and CDN fixtures, so it does not require a Steam account or external network access.

To build only the unpacked extension, run `bun run build`, then load the generated `.output/chrome-mv3/` directory from `chrome://extensions` with Developer mode enabled.

## Main commands

| Command                   | Purpose                                          |
| ------------------------- | ------------------------------------------------ |
| `bun run dev`             | Watch and rebuild the extension                  |
| `bun run test`            | Run the Vitest suite once                        |
| `bun run test:watch`      | Run Vitest in watch mode                         |
| `bun run test:e2e`        | Build and run Playwright extension tests         |
| `bun run typecheck`       | Run strict TypeScript checks                     |
| `bun run lint`            | Run Oxlint                                       |
| `bun run format:check`    | Verify Prettier formatting                       |
| `bun run build`           | Create the extension under `.output/chrome-mv3/` |
| `bun run zip`             | Create a Chrome Web Store-ready ZIP with WXT     |
| `bun run validate`        | Run all required checks                          |
| `bun run validate:all`    | Run required checks and browser E2E tests        |
| `bun run release:prepare` | Validate and create the Chrome release ZIP       |

## Claude Code

Project-specific Claude Code guidance is in `CLAUDE.md`. Shared permissions in `.claude/settings.json` allow only routine verification commands without prompting and block release commands by default.
