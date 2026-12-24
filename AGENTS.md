# AGENTS.md

Zucchini is a local-first habit tracker. `apps/desktop` is the Electron app and
`apps/web` is the marketing site. Each has its own `AGENTS.md`; read it before
working there. The two apps share no code.

## Workflow

- Run commands from the repo root. mise provides Node and pnpm (`mise install`);
  prefix commands with `mise exec --` if your shell doesn't activate it.
- Start dev servers only when the user asks.
- `scripts/fetch-fonts.mjs` downloads Satoshi before each build. Its license
  forbids sharing the files, so never commit them.
- Finish code changes with `pnpm run format`, then `pnpm run check`.
- Treat Fallow findings as leads: check ownership, dynamic loading, and app
  boundaries before deleting anything.

## Code

- Make small, typed, direct changes.
- Import from the file that defines a thing; no barrel files.
- Make invalid states hard to represent, and validate at boundaries.
- Keep side effects at the edges and logic pure.
- When something changes, update every caller; leave no compatibility shims.
- Fix accessibility findings with semantic markup, not lint suppression.

## UI

- Clean and minimal: few cards, few clicks, obvious primary actions, inline
  controls.
