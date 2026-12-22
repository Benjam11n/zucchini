# AGENTS.md

Electron app. Before adding a module or a cross-folder import, read
[Architecture](./docs/architecture.md). For test data, screenshots, or native
module problems, read [Development](./docs/development.md).

## Checks

- After changing startup, windows, preload, or the database, also run
  `pnpm --dir apps/desktop test:e2e`. CI doesn't run it.
- After changing `schema.ts`, run `pnpm --dir apps/desktop db:generate`. Never
  edit or delete a released migration; existing users upgrade through them.

## Renderer

- Use the shadcn components in `src/renderer/shared/components/ui` and the theme
  tokens before custom styling.
- Components read their feature's store and call its actions directly, with no
  view-model or action-bag layer between.
- Move nontrivial derived data from `.tsx` into the feature's `lib`.
- `renderer/shared` holds only neutral UI and helpers. Feature workflow, state,
  and copy stay in the feature.
- Keep prop types beside the component.

## State

- Canonical state lives in SQLite, reached through preload and IPC. Anything the
  renderer persists is a feature-local cache that can be lost safely.
- Use a class directly. Add an interface or inject a dependency only when a test
  or a second implementation needs it.

## Security

- Preload is the renderer's only route to privileged APIs. Keep its API narrow
  and validate every IPC input in the main process.
- Preserve `contextIsolation` and the navigation rules. Ask before adding remote
  code or a new external origin.

## Tests

- Add or update focused Vitest tests when behavior changes.
