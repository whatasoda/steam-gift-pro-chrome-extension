# steam-gift-pro-chrome-extension

A Chrome extension that enhances Steam inventory gift cards with buttons for opening the store page and downloading the game's header image.

## Development

Requirements:

- Node.js 22.22.2 (see `.node-version`)
- npm 10
- Google Chrome or Chromium for manual extension testing

Install dependencies and run the development watcher:

```sh
npm ci
npm run dev
```

Run all automated checks:

```sh
npm run validate
```

This checks formatting, lint, TypeScript, Vitest, and the production Webpack build. To build only the unpacked extension, run `npm run build`, then load the generated `dist/` directory from `chrome://extensions` with Developer mode enabled.

## Main commands

| Command                | Purpose                                       |
| ---------------------- | --------------------------------------------- |
| `npm run dev`          | Watch and rebuild the extension               |
| `npm run test`         | Run the Vitest suite once                     |
| `npm run test:watch`   | Run Vitest in watch mode                      |
| `npm run typecheck`    | Run strict TypeScript checks                  |
| `npm run lint`         | Run ESLint                                    |
| `npm run format:check` | Verify Prettier formatting                    |
| `npm run build`        | Create the production extension under `dist/` |
| `npm run validate`     | Run all required checks                       |

## Claude Code

Project-specific Claude Code guidance is in `CLAUDE.md`. Shared permissions in `.claude/settings.json` allow only routine verification commands without prompting and block release commands by default.
