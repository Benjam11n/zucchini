# AGENTS.md

Static React and Vite marketing site, deployed by Vercel.

- Use plain React, local CSS, and small components. It needs no router, data
  layer, or desktop code.
- Keep external and download links in `src/constants.ts`.
- A passing `pnpm run build:web` is the main check. Add tests only for
  interactive or stateful behavior.
- The app preview image is generated: run `pnpm run marketing:screenshot`.
