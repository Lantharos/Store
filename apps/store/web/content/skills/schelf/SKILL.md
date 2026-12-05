---

name: schelf
description: Publish, list and update apps on schelf.store with the schelf command. Use when the user wants to list an app on Schelf or Luft, host releases, download links or update feeds on schelf.store, send a release, or check where a release is.
---

# Schelf

schelf.store hosts an app's releases (a download page, stable download links, update feeds for electron-updater, Tauri and Sabine) and lists apps in the Schelf store and on Luft. Releases come from GitHub Actions through trusted publishing, or are sent with a token. Everything is done with `bunx schelf` (or `npx schelf`) in the app's repository, which needs a GitHub remote.

The person does three things themselves: signs in once, presses Approve on pages the command opens, and adds DNS records it prints. Everything else is yours. Tell them when a step waits on them, with the link the command printed.

## Set it up

1. `bunx schelf login`. Prints a code and opens a page; the person confirms it. Waits until they do.
2. `bunx schelf init --yes --wait`. Reads `Sabine.toml`, AppStream metadata, `package.json`, `src-tauri/tauri.conf.json` and the git remote, then asks the person to approve registering the project and trusting the repository's workflow. Pass what it can't find: `--name`, `--summary`, `--id`, `--namespace`, `--publisher <slug>`. It writes:
   - `schelf.toml`, how the project is built, published and updated
   - `store/listing.toml`, the store page, with any icon and screenshots it found in `store/`
   - `.github/workflows/schelf.yml`, which builds and publishes
3. Fill in `store/listing.toml`: name, one-line summary (what it does, not how), description, categories, homepage, support, icon (square SVG, or PNG of at least 512 px) and at least two screenshots. Both files have JSON schemas at https://schelf.store/schemas/schelf.toml.json and https://schelf.store/schemas/listing.toml.json.
4. `bunx schelf check`, then `bunx schelf apply`. `check` names the file, key and allowed values of every problem and exits 1 while something must be fixed. `apply` makes the store match the files.
5. Commit `schelf.toml`, `store` and the workflow, push, and run `gh workflow run schelf.yml`, or publish a GitHub release.

The files are the source of truth: the dashboard hides the listing editor and shows the settings read-only, unless the person switches the project to be managed in the dashboard.

## Only hosting releases

For download links and updates without a store listing, `init` makes an unlisted project. Point the app's updater at its feed as https://schelf.store/docs/update-feeds.md shows: electron-updater's generic provider, Tauri's updater endpoints, or `[updates] provider = "schelf"` in `Sabine.toml`.

## Listing it

Once a release is out, set `listed = true` in `store/listing.toml` and run `bunx schelf apply`. The person approves the request, and a reviewer decides. From then on a person reviews every stable and beta release.

## Checking on things

`bunx schelf status` shows each release in flight (checks, review, rolling out), what a check flagged, and what waits on the person. It exits 4 while something waits on them; `bunx schelf request status <id> --wait` waits for an approval. Every command takes `--json`, and none asks questions with `--yes` or outside a terminal.

## Publishing without GitHub Actions

The person makes a token in the project's settings. Then `SCHELF_TOKEN=… bunx schelf publish --tag v1.0.0 dist/*`. A person reviews every release sent this way.

## More

The full docs are at https://schelf.store/llms.txt, each page as Markdown. Start with https://schelf.store/docs/terminal.md and https://schelf.store/docs/cli.md.
