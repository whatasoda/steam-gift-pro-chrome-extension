# steam-gift-pro-chrome-extension

A Chrome extension that enhances Steam inventory gift cards with buttons for opening the store page and downloading the game's header image.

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
bun run validate
```

This checks formatting, lint, TypeScript, Vitest, and the production Webpack build. To build only the unpacked extension, run `bun run build`, then load the generated `dist/` directory from `chrome://extensions` with Developer mode enabled.

## Main commands

| Command                | Purpose                                       |
| ---------------------- | --------------------------------------------- |
| `bun run dev`          | Watch and rebuild the extension               |
| `bun run test`         | Run the Vitest suite once                     |
| `bun run test:watch`   | Run Vitest in watch mode                      |
| `bun run typecheck`    | Run strict TypeScript checks                  |
| `bun run lint`         | Run ESLint                                    |
| `bun run format:check` | Verify Prettier formatting                    |
| `bun run build`        | Create the production extension under `dist/` |
| `bun run validate`     | Run all required checks                       |

## Claude Code

Project-specific Claude Code guidance is in `CLAUDE.md`. Shared permissions in `.claude/settings.json` allow only routine verification commands without prompting and block release commands by default.
