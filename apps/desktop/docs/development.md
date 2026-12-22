# Development

Requires [mise](https://mise.jdx.dev). It installs Node from `mise.toml` and pnpm
from `packageManager` in `package.json`. Run every command from the repository
root.

## Setup

```bash
mise trust && mise install
pnpm install
pnpm run dev:desktop
```

If a native module fails to load, rebuild it:

```bash
pnpm --dir apps/desktop rebuild:native
```

## Commands

| Command                                | Purpose                                                  |
| -------------------------------------- | -------------------------------------------------------- |
| `pnpm run format`                      | Fix formatting and lint                                  |
| `pnpm run check`                       | Lint, Fallow, desktop typecheck and tests, and web build |
| `pnpm run typecheck:desktop`           | Typecheck only                                           |
| `pnpm run test:desktop`                | Tests only                                               |
| `pnpm --dir apps/desktop test:e2e`     | Build, then drive the real app with Playwright           |
| `pnpm run build:desktop`               | Production bundles                                       |
| `pnpm --dir apps/desktop dist:desktop` | Build installers                                         |
| `pnpm --dir apps/desktop db:generate`  | Generate a migration after a schema change               |
| `pnpm --dir apps/desktop react-doctor` | Check React changes                                      |
| `pnpm run marketing:screenshot`        | Regenerate the website's app screenshot                  |

Before shipping, run `format`, `check`, then `test:e2e`.

If mocked modules fail in Vitest after a dependency update, delete
`node_modules/.vitest-cache`.

## Layout

- `src/main`: Electron main process
- `src/preload`: bridge exposed to the renderer
- `src/renderer`: React app
- `src/shared`: contracts, domain rules, and read models
- `drizzle`: database migrations
- `build`: icons and packaging assets

See [Architecture](./architecture.md) for how these may depend on each other.

## Test Data

Generate a demo database, then restore it through Settings > Backups & data:

```bash
pnpm --dir apps/desktop testdata:generate --overwrite
pnpm --dir apps/desktop testdata:generate --days 730 --output demo.db
```

The default output is `apps/desktop/src/test/fixtures/db/zucchini-demo.db`.
Generated `.db` files are not committed.
