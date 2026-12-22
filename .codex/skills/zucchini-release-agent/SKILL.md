---
name: zucchini-release-agent
description: Release the Zucchini desktop app. Use when asked to cut, preview, or publish a prerelease or stable Zucchini release.
---

# Zucchini Release Agent

One script does the whole release: it bumps the version, updates the changelog,
runs the checks, commits, tags, pushes to `main`, waits for
[`release.yml`](../../../.github/workflows/release.yml), and publishes the
GitHub release.

1. Be on a clean `main` that matches `origin/main`, with `gh` signed in.
2. Pick the channel:
   - `prerelease`: the next `-beta.N`.
   - `main`: the stable version of the current beta line.
3. Preview the version and notes, and show them to the user:

   ```bash
   node .codex/skills/zucchini-release-agent/scripts/create-release.mjs --channel prerelease --dry-run
   ```

   Add `--version <semver>` if the inferred version is wrong.

4. Run it again without `--dry-run`. It is done when it prints the release URL.

If the script or the workflow fails, stop and show the user the error. Leave the
tag and history as they are, and let the user choose how to recover.
