<p align="center">
  <img src="./apps/desktop/public/mascot/mascot-icon.jpeg" alt="Zucchini logo" width="120" />
</p>

# Zucchini

A local-first desktop habit tracker for people who want momentum, not
micromanagement. Your data stays on your machine.

- **Today:** daily, weekly, and monthly habits, with streaks and freezes that
  forgive a bad day.
- **Focus:** a focus timer with a floating widget and time goals.
- **History, insights, and weekly reviews:** see progress and spot trends.
- **Reminders and tray:** useful without staying in front.
- **Backups:** export, restore, and automatic backups.

Built with Electron, React, TypeScript, and SQLite.

## Repository

- `apps/desktop`: the Electron app
- `apps/web`: the marketing and download site

Requires [mise](https://mise.jdx.dev), which installs the right Node and pnpm.

```bash
mise trust && mise install
pnpm install
pnpm run dev:desktop
```

## Documentation

- [Development](./apps/desktop/docs/development.md): setup, commands, and test
  data
- [Architecture](./apps/desktop/docs/architecture.md): layers and import rules
- [Changelog](./CHANGELOG.md)

## License

[MIT](./LICENSE). The Satoshi font is not part of this repository and has its
own license.
