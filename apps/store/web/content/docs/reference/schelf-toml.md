---

title: schelf.toml
description: Every key of schelf.toml, the file that says what a project is and how it's built, published and updated.
---

`schelf.toml` sits next to your code and describes the project. `schelf apply`, and every release from your workflow, makes Schelf match it; `schelf check` validates it. Unknown keys are errors. Editors that read JSON Schema complete and check it from the `#:schema` line, against [schelf.store/schemas/schelf.toml.json](/schemas/schelf.toml.json).

How the files and the dashboard share a project is in [Your store page](/docs/store-page#managed-in-files-or-managed-here).

```toml
#:schema https://schelf.store/schemas/schelf.toml.json
id = "io.github.alice.Notes"
format = "sabine"
permissions = "Sabine.toml"
listing = "store"
licence = "MIT"
repository = "alice/notes"
platforms = ["linux-x86_64", "linux-aarch64", "windows-x86_64", "macos-aarch64"]

[requires]
sabine = "0.70"

[privacy]
telemetry = "opt-in"
ads = false
ai = "none"

[channels.nightly]
keep = 10
```

A project Schelf only hosts files for needs very little:

```toml
#:schema https://schelf.store/schemas/schelf.toml.json
project = "alice/raffi"
format = "files"
updater = "electron"
distribution = "proprietary"
```

## Top level

| Key            | Values                                               | What it is                                                                                                                                                       |
| -------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`           | A reverse-DNS id, like `io.github.alice.Notes`       | Your [app id](/docs/app-ids). Use either `id` or `project`; extensions need `id`.                                                                                |
| `project`      | `<publisher>/<project>`, lowercase                   | The address of a [project](/docs/host-your-releases) without an app id.                                                                                          |
| `kind`         | `app` (the default) or `extension`                   | `extension` for [Luft extensions](/docs/luft-extensions).                                                                                                        |
| `format`       | `sabine`, `appimage`, `luft-extension`, `files`      | Required. `luft-extension` goes with `kind = "extension"`; `files` is anything else Schelf hosts.                                                                |
| `updater`      | `electron` or `tauri`                                | With `format = "files"`: the [feed](/docs/update-feeds) Schelf serves. Changing it starts a [move to a new framework](/docs/moving-to-a-new-framework).          |
| `permissions`  | A path, relative to `schelf.toml`                    | The file holding your [permission declaration](/docs/permissions). Leave it out and the app is listed with full access. Extensions point it at `extension.toml`. |
| `listing`      | A folder                                             | The folder holding [listing.toml](/docs/listing-toml), the icon and the screenshots. Without it, the dashboard keeps the store page.                             |
| `distribution` | `open` (the default) or `proprietary`                | `proprietary` for [closed-source apps](/docs/closed-source-apps), which can't have a `licence`.                                                                  |
| `licence`      | An SPDX expression, like `MIT` or `GPL-3.0-or-later` | Shown on the page.                                                                                                                                               |
| `repository`   | `<owner>/<name>` on GitHub                           | Where the source is, shown on the page and used for the source diff.                                                                                             |
| `platforms`    | A list of [systems](/docs/systems-and-parts#systems) | The systems every release carries. A system left out stops being offered.                                                                                        |
| `domain`       | A subdomain, like `downloads.example.com`            | Serves the project's links from a [custom domain](/docs/custom-domains).                                                                                         |
| `tool`         | A short lowercase name                               | Makes the whole project a [command-line tool](/docs/command-line-tools). Needs `format = "files"` and `platforms`, and can't have `updater` or `listing`.        |

## `[requires]`

| Key             | Values                   | What it is                                                                          |
| --------------- | ------------------------ | ----------------------------------------------------------------------------------- |
| `sabine`        | A version, like `"0.70"` | The oldest Sabine version the app runs on.                                          |
| `extension_api` | A whole number, like `1` | The Luft extension API version an extension was built for. Required for extensions. |

## `[privacy]`

What the store page says about your app's data. All three are required when the table is there, and reviewers check them against what the app does.

| Key         | Values                                                                                                                   |
| ----------- | ------------------------------------------------------------------------------------------------------------------------ |
| `telemetry` | `none`, `opt-in` when people turn it on, or `opt-out` when it's on until they turn it off.                               |
| `ads`       | `true` if the app shows ads.                                                                                             |
| `ai`        | `none`, `on-device` when AI features run on the computer, or `online` when they send what people give them to a service. |

## `[links]`

| Key              | Values                          | What it is                                                                                  |
| ---------------- | ------------------------------- | ------------------------------------------------------------------------------------------- |
| `follow_rollout` | `true` or `false` (the default) | Lets [download links](/docs/download-links#rollouts) hand out a release while it rolls out. |

## `[channels.<name>]`

Settings for one [channel](/docs/channels). A name is lowercase letters, digits and dashes, up to 20 characters.

| Key           | Values                 | What it is                                                                                                                                                       |
| ------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `keep`        | 1 to 100               | Keep only the newest releases. Nightly keeps 10 unless you say otherwise; other channels keep everything.                                                        |
| `gradual`     | `true` or `false`      | [Roll out](/docs/rollouts) step by step, or to everyone at once. Only stable is gradual unless you say otherwise.                                                |
| `ended_into`  | Another channel's name | [End the channel](/docs/channels#ending-a-channel) and move its people there. Not for stable, and not into an ended or invite-only channel. Remove it to reopen. |
| `invite_only` | `true` or `false`      | Only [invited people and download tokens](/docs/channels#invite-only-channels) get its releases. Not for stable, and only before the channel's first release.    |

## `[parts.<name>]`

A [part](/docs/systems-and-parts#parts) shipped in every release beside the app. A name is lowercase letters, digits and dashes, up to 20 characters, and can't be a system's name. Extensions can't have parts.

| Key         | Values                                          | What it is                                                                         |
| ----------- | ----------------------------------------------- | ---------------------------------------------------------------------------------- |
| `files`     | File name patterns, with `*` for any characters | Required. Files whose names match belong to the part.                              |
| `platforms` | A list of systems                               | Required. The systems every release carries the part for.                          |
| `format`    | `files` (the default) or `sabine`               | `sabine` for a part that is a Sabine app updating itself.                          |
| `id`        | A reverse-DNS id                                | The part's own app id. Required with `format = "sabine"`.                          |
| `updater`   | `electron` or `tauri`                           | A part of files that [updates itself](/docs/systems-and-parts#updates-for-a-part). |
| `tool`      | A short lowercase name                          | Makes the part a [command-line tool](/docs/command-line-tools).                    |

## Who can change what

`schelf apply` signed in, a release from your workflow and a release with an upload token all apply the file. A few keys only change when an owner or admin runs `schelf apply` signed in, and some of them ask in the browser first:

- `domain`, `updater` and `channels.<name>.invite_only`.
- `repository`, unless the workflow publishing comes from the repository already on record.

A workflow or token that would change them is refused, and so is a developer's signed-in apply that changes anything in `schelf.toml`.

`id` or `project`, and `kind`, have to match the registered project. `format` only changes together with `updater`, as part of a move.
