---

title: Links and feeds
description: Every address Schelf serves for a project, its update feeds, and the files that describe Schelf itself.
---

Links are on `https://dl.schelf.store`, under `/<publisher>/<project>`, like `/lantharos/raffi`. With a [custom domain](/docs/custom-domains) the same paths work on it, without the `/<publisher>/<project>` of a project's own domain. How to use them is in [Download links](/docs/download-links) and [Update feeds](/docs/update-feeds).

## Download links

Every path below can start with `@<channel>` after the project for a channel other than stable, like `/lantharos/raffi/@beta/latest/windows`.

| Path                                              | Goes to                                                                                                              |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `/<publisher>/<project>/latest`                   | The file for the visitor's system, or the project's page if there isn't one                                          |
| `/<publisher>/<project>/latest/<system>`          | The newest file for `windows`, `macos`, `linux`, `android`, or a system like `macos-aarch64`                         |
| `/<publisher>/<project>/latest/<system>/<kind>`   | One kind of file: `exe`, `msi`, `dmg`, `pkg`, `appimage`, `deb`, `rpm`, `flatpak`, `apk`, `zip`, `tarball`, `binary` |
| `/<publisher>/<project>/latest/SHA256SUMS`        | Checksums of the newest release, in the format `sha256sum -c` reads                                                  |
| `/<publisher>/<project>/latest.json`              | The newest version, its notes and every file, as [JSON](/docs/download-links#the-json)                               |
| `/<publisher>/<project>/latest/<part>[/<system>]` | A [part](/docs/systems-and-parts#parts) of the newest release                                                        |
| `/<publisher>/<project>/v/<version>`              | One version, as JSON                                                                                                 |
| `/<publisher>/<project>/v/<version>/<system>`     | One version's file for a system; also `/<kind>`, `/<part>` and `/SHA256SUMS`                                         |

Links go to the newest release that has reached everyone, unless they [follow the rollout](/docs/download-links#rollouts). Links of an [invite-only channel](/docs/channels#invite-only-channels) need a sign-in or `Authorization: Bearer <download token>`.

## Update feeds

| Updater                        | Feed                                                                                                                                            |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Sabine                         | `/sabine/<id>/<channel>.json`, like `stable.json`, always on `dl.schelf.store`                                                                  |
| electron-updater               | `/<publisher>/<project>/latest.yml`, `latest-mac.yml`, `latest-linux.yml`, `latest-linux-arm64.yml`; `beta.yml` and the like for other channels |
| Tauri                          | `/<publisher>/<project>/tauri.json`, or `/@<channel>/tauri.json`                                                                                |
| A part's Sabine feed           | `/sabine/<id>/parts/<part>/<channel>.json`                                                                                                      |
| A part's electron-updater feed | `/<publisher>/<project>/latest/<part>/latest.yml` and the others                                                                                |
| A part's Tauri feed            | `/<publisher>/<project>/latest/<part>/tauri.json`                                                                                               |

## For your site

| Address                                           | What it is                                                                                                          |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `https://dl.schelf.store/embed.js`                | Turns [download links](/docs/download-links#a-download-button-for-your-site) into buttons for the visitor's system. |
| `https://schelf.store/<publisher>/<project>`      | The project's page.                                                                                                 |
| `https://schelf.store/apps/<id>`                  | A listed app's store page.                                                                                          |
| `https://schelf.store/brand`                      | Badges for your store page.                                                                                         |
| `https://schelf.store/install/<publisher>/<tool>` | The install script for a [command-line tool](/docs/command-line-tools).                                             |

## About Schelf

| Address                                          | What it is                                                          |
| ------------------------------------------------ | ------------------------------------------------------------------- |
| `https://schelf.store/schemas/schelf.toml.json`  | JSON Schema for [schelf.toml](/docs/schelf-toml).                   |
| `https://schelf.store/schemas/listing.toml.json` | JSON Schema for [listing.toml](/docs/listing-toml).                 |
| `https://schelf.store/install`                   | Installs the `schelf` command.                                      |
| `https://schelf.store/llms.txt`                  | An index of these docs, each page as Markdown at `/docs/<page>.md`. |
| `https://schelf.store/llms-full.txt`             | All of these docs in one file.                                      |
