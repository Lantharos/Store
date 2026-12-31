---

title: Manual uploads
description: Upload a release from the dashboard or with schelf publish and a token, for builds that don't come from GitHub Actions.
---

Not every build comes from GitHub Actions. You can upload a release yourself, from the dashboard or from any computer with `schelf publish`. Uploads get more care than releases from Actions, because Schelf can't see where they were built.

## From the dashboard

Open the project and choose **Upload**. Drop the files in; Schelf reads each one's system and kind from its name, and you can change them. Add the version, a channel if it isn't stable, and notes. The page shows each step as it happens: reading the files, uploading them (big files go up in parts), and checking them. Then the release opens, and you can follow it from there.

## From the command line

Signed in with `schelf login`, run `schelf publish` in the project's folder:

```sh
bunx schelf publish --version 1.4.0 dist/*
```

For other CI, or a computer nobody signs in on, use an upload token. Make one in the project's **Settings**, or with `schelf token create "Build server"`, which asks for your passkey. A token publishes releases of that one project only, is shown once, expires after a year and can be revoked at any time. Then:

```sh
SCHELF_TOKEN=schelf_… bunx schelf publish --version 1.4.0 --channel beta --notes "Fixes the sync" dist/*
```

`schelf publish` reads `schelf.toml`, applies it, hashes the files, uploads them in parts when they're big, and prints the checks. It exits 1 if a check failed.

| Flag                     | What it does                                                                            |
| ------------------------ | --------------------------------------------------------------------------------------- |
| `--version <version>`    | The version. Without it, the version in the app's manifest; a leading `v` is dropped.   |
| `--channel <name>`       | The [channel](/docs/channels). Without it, stable or the one the version names.         |
| `--notes <text>`         | Release notes.                                                                          |
| `--bridge`               | The bridge for a [move to a new framework](/docs/moving-to-a-new-framework).            |
| `--dry-run`              | Lists the files it would send, with their systems and checksums, and publishes nothing. |
| `--config <schelf.toml>` | The project's `schelf.toml`, when it isn't the nearest one.                             |
| `file#<system>`          | Says which system a file is for, like `dist/raffi.dmg#macos-aarch64`.                   |

## What's different about uploads

- **A person reviews every upload**, on every channel and whether the project is listed or not.
- **The malware scan has to finish.** If it can't, the release fails instead of going on with a warning.
- **It's marked** "Uploaded by the developer" on the release, in review and on the project page, instead of "Built on GitHub Actions".
- **New publishers can upload three releases a day** for their first 30 days. Releases from GitHub Actions don't count towards that; every project can publish up to 50 releases a day either way.

If you can, [publish from GitHub Actions](/docs/publish-action) instead: there are no tokens to keep safe, every file carries proof of the workflow run that built it, and unlisted projects go out as soon as the checks pass.
