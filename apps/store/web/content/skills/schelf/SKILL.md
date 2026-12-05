---

name: schelf
description: Publish, list and update apps on schelf.store with the schelf command. Use when the user wants to list an app on Schelf or Luft, host releases, download links or update feeds on schelf.store, set up publishing from GitHub Actions, send a release, or check where a release is.
---

# Schelf

schelf.store hosts an app's releases (a page, download links that pick the right file, update feeds for Sabine, electron-updater and Tauri) and lists apps in the Schelf store and on Luft. Releases come from GitHub Actions through trusted publishing, with no secrets, or are uploaded with a token. Everything is done with `bunx schelf` (or `npx schelf`) in the app's repository, which needs a GitHub remote. The command runs on Linux and in WSL.

The person does three things themselves: signs in once, presses Approve (sometimes with a passkey) on pages the command opens, and adds DNS records it prints. Everything else is yours. When a step waits on them, tell them, with the link the command printed.

Docs, each page as Markdown: https://schelf.store/llms.txt. Read the page for a task before guessing; the links below are the ones you'll need most.

## Set up a project

1. `bunx schelf login`. Prints a code and opens a page; the person confirms it. Waits until they do.
2. `bunx schelf init --yes --wait`. Reads `Sabine.toml`, `extension.toml`, AppStream metadata, `package.json`, `src-tauri/tauri.conf.json` and the git remote, then asks the person to approve registering the project, claiming its id and trusting the repository's workflow. Pass what it can't find: `--name`, `--summary`, `--id`, `--namespace`, `--publisher <slug>`. An id under a domain needs a DNS record first: `init` prints it; run `init` again once it exists. It writes:
   - `schelf.toml`: what the project is and how it's published and updated (https://schelf.store/docs/schelf-toml.md)
   - `store/listing.toml`: the store page, with any icon and screenshots it found (https://schelf.store/docs/listing-toml.md)
   - `.github/workflows/schelf.yml`: builds and publishes (https://schelf.store/docs/publish-action.md)
3. Fill in `store/listing.toml`: name (up to 60 characters), one-line summary (what it does, not how; up to 120), description, categories, homepage, support, icon (square SVG, or PNG/JPEG/WebP of at least 256 px) and at least two screenshots (at least 640 px each side). JSON schemas: https://schelf.store/schemas/schelf.toml.json and https://schelf.store/schemas/listing.toml.json.
4. `bunx schelf check`, then `bunx schelf apply`. `check` names the file, key and allowed values of every problem and exits 1 while something must be fixed. `apply` makes the store match the files.
5. Commit `schelf.toml`, `store` and the workflow, and push.

The files are the source of truth: while they're applied, the dashboard hides its Listing tab and shows `schelf.toml` settings read-only, unless the person switches the project to "Manage here" in its Settings; then `apply` leaves it alone. https://schelf.store/docs/store-page.md

## Release from CI

- Sabine apps and extensions: `gh workflow run schelf.yml` (optionally `-f channel=beta`). The version comes from `Sabine.toml` or `extension.toml`; bump it to release. `init --publish-on-version-change` makes the workflow run whenever that version changes on the default branch.
- AppImages and projects (`format = "files"`): the workflow runs when a GitHub release is published, and takes its assets and tag.
- In an existing workflow, add the action to the job that has the files, with `permissions: id-token: write, attestations: write, contents: read`:

  ```yaml
  - uses: Lantharos/Store/publish@v1
    with:
      files: dist/**
  ```

  The workflow must be a trusted publisher: `bunx schelf trust add owner/repo --workflow .github/workflows/<file>.yml`. https://schelf.store/docs/trusted-publishing.md

Each version is published once per project; another channel means `schelf release promote <version> <channel>`. Versions like `2.0.0-beta.1` go to beta, `-nightly`/`-canary` to nightly, the rest to stable. https://schelf.store/docs/channels.md

Without GitHub Actions: the person makes an upload token (project Settings, or `bunx schelf token create <name>` with a passkey), then `SCHELF_TOKEN=… bunx schelf publish --version 1.0.0 dist/*`. A person reviews every release sent this way. https://schelf.store/docs/manual-uploads.md

## Set up updates

Get the project's feed address with `bunx schelf project show`. https://schelf.store/docs/update-feeds.md

- Sabine: in `Sabine.toml`, `[updates]` with `provider = "schelf"`; the Sabine app id is the Schelf app id. `init` sets this.
- electron-updater: in `electron-builder.yml`, `publish: { provider: generic, url: https://dl.schelf.store/<publisher>/<project>, useMultipleRangeRequest: false }`, and `updater = "electron"` in `schelf.toml`. Publish the installers, `.zip`, AppImage and `.blockmap` files; Schelf writes `latest*.yml`.
- Tauri: in `tauri.conf.json`, `plugins.updater.endpoints = ["https://dl.schelf.store/<publisher>/<project>/tauri.json"]` with the app's `pubkey`, and `updater = "tauri"` in `schelf.toml`. Publish each bundle with its `.sig`.
- AppImages update through the Schelf app; nothing to set up.

Changing an app's updater after it has shipped needs a bridge release: https://schelf.store/docs/moving-to-a-new-framework.md. Download links for websites: https://schelf.store/docs/download-links.md

## Listing

Everything `init` makes starts unlisted. Once a release is out, set `listed = true` in `listing.toml` and run `bunx schelf apply`; the person approves the request and a reviewer decides. Until the publisher is verified, only open-source apps can be listed, and only with an OSI-approved `licence` in `schelf.toml` that matches the repository's LICENSE file; without one, listing is refused and a listed app's releases fail the licence check. A listed app's releases are reviewed by a person on every channel except nightly. https://schelf.store/docs/review-guidelines.md

## Checking on things

`bunx schelf status` shows each release in flight (checks, review, rolling out), what a check flagged, and what waits on the person. It exits 4 while an approval waits or a channel's newest release failed or needs changes. `bunx schelf request status <id> --wait` waits for an approval. Publishing commands take `--json`, and none asks questions with `--yes` or outside a terminal. All commands, flags and exit codes: https://schelf.store/docs/cli.md
