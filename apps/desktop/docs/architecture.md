# Architecture

Dependencies flow one way: runtime code may depend on pure code, never the
reverse. Fallow enforces the split between `web`, `main`, `preload`, `renderer`,
and `shared` through `boundaries` in
[`.fallowrc.json`](../../../.fallowrc.json). The finer rules below are
conventions.

## Allowed Imports

| Layer                          | May import                                       |
| ------------------------------ | ------------------------------------------------ |
| `main/app`                     | Every `main` layer, `shared`                     |
| `main/features`                | `main/infra/persistence`, `main/ports`, `shared` |
| `main/infra/ipc`               | `main/features`, `main/ports`, `shared`          |
| `main/infra/persistence`, `db` | `main/ports`, `shared`                           |
| `main/ports`                   | `shared`                                         |
| `preload`                      | `shared`                                         |
| `renderer/app`                 | `renderer/features`, `renderer/shared`, `shared` |
| `renderer/features/*`          | Its own folder, `renderer/shared`, `shared`      |
| `renderer/shared`              | `shared`                                         |
| `shared/contracts`             | `shared/domain`, `read-models`, `config`         |
| `shared/domain`, `read-models` | `shared/config`                                  |

`apps/web` never imports desktop code.

## Responsibilities

- **`main/app`** wires everything: windows, tray, updater, repositories, and
  services.
- **`main/features`** owns behavior. It calls `SqliteAppRepository` directly,
  never Drizzle or SQLite.
- **`main/infra`** adapts external systems. Repositories persist and retrieve;
  they do not make business decisions. IPC may call features because it turns
  renderer requests into application behavior.
- **`main/ports`** holds the contracts shared between `main` layers.
- **`preload`** is a thin bridge, not a second runtime. The renderer reaches
  the main process only through its API, at runtime.
- **`renderer`** is UI only: no Electron, database, or filesystem access.
- **`shared/domain`** holds pure types, validation, and rules usable from any
  runtime.

## Cross-Feature Imports

Renderer features should not import each other. Move neutral code to
`renderer/shared`; otherwise treat the import as intentional coupling and
review it. The one current case is `history`, which embeds the `weekly-review`
section.
