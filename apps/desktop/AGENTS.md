# AGENTS.md

## Scope

- `apps/desktop` is the Electron app.
- Main: `src/main`; preload: `src/preload`; shared contracts/domain: `src/shared`; renderer: `src/renderer`.
- Treat preload as the only renderer boundary to privileged APIs. Never import Electron in renderer.

## Workflow

- Run from repo root.
- Desktop commands: `pnpm --dir apps/desktop ...`.
- Validate meaningful desktop changes with relevant checks:
  `pnpm run lint`, `pnpm run typecheck:desktop`, `pnpm run test:desktop`, `pnpm run build:desktop`.

## Architecture

- Import rules: `apps/desktop/docs/architecture.md`.
- Keep business logic in `src/main` or `src/shared`.
- Keep renderer focused on presentation, interaction flow, and local UI state.
- Share only neutral reusable UI/helpers through `src/renderer/shared`; do not move feature workflow/state/copy/side effects there.
- Use explicit domain types over duplicated object shapes.
- Keep modules small. Avoid convenience utilities that blur boundaries.

## Renderer Patterns

- Read state from the feature's store and call its actions directly. Do not add view-model or action-bag layers.
- Move nontrivial derived data out of `.tsx` into feature `lib`.
- Keep component prop interfaces beside component. Use `*.types.ts` only for shared contracts/view models/domain aliases.
- Import from component files directly; no barrel files.
- Keep only ephemeral UI state directly in components.

## State And Side Effects

- Classify new state as `canonical`, `cache`, or `ephemeral` before persistence.
- Store canonical state in SQLite through main process and preload/IPC.
- Renderer-persisted cache state must be non-authoritative and feature-local.
- Do not add an interface for a class with one implementation. Pass a dependency in only when a test or a second implementation needs it.

## Electron Security

- Preserve `contextIsolation`, strict navigation rules, and narrow IPC contracts.
- Validate IPC inputs at main-process boundary.
- Keep filesystem, updater, notifications, tray, and OS integration in main process.
- Dispose long-lived resources explicitly.
- Avoid remote code, new external origins, and unnecessary renderer privileges.

## Tests

- Keep tests deterministic and targeted.
- Add/update tests when behavior materially changes.
- Prefer focused Vitest tests over broad E2E-style tests.
- Do not leave `.only` or `.skip`.
