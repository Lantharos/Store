---

title: Sabine apps
description: Publish a Sabine app built for every system, and let it update itself from Schelf on Windows and macOS.
---

A [Sabine](https://github.com/Lantharos/Sabine) app gets the most out of Schelf: one workflow builds it for Linux, Windows and macOS, and it updates itself everywhere. People on Windows and macOS download it from its page on Schelf, and from then on it updates itself. On Luft and other Linux systems, the Schelf app installs and updates it.

## Setup

```sh
bunx schelf init
```

reads `Sabine.toml`, writes `schelf.toml` with `format = "sabine"`, and `permissions = "Sabine.toml"` when it has a [`[sandbox]` table](/docs/permissions), and writes a workflow that calls Sabine's release workflow and publishes everything it builds. See [the publish action](/docs/publish-action#a-sabine-app) for the workflow.

The app id in `Sabine.toml` is the app's id on Schelf, so it has to be under a namespace you've [proven](/docs/app-ids).

## Built-in updates

`schelf init` sets this in `Sabine.toml`, replacing any `[updates]` table that was there:

```toml
[updates]
provider = "schelf"
```

That's all. Sabine's update service follows your app's feed on Schelf, which is signed with the store's key that Sabine has built in, so there's no key of your own to keep.

- Updates arrive in the background and apply the next time the app starts, the way Sabine's updates always work.
- Each device follows your [rollout](/docs/rollouts): it keeps one random number and compares it with the release's percentage, so Schelf never learns who is in which group.
- The app follows the [channel](/docs/channels) set in `Sabine.toml`.
- If a release is [stopped](/docs/stopping-a-release), devices that haven't updated stay where they are, and a blocked app won't start.
- Sabine checks the store's signature on every update, so a compromised download server can't push anything.

Already shipping updates from GitHub Releases? [Moving from GitHub Releases](/docs/moving-from-github-releases) brings everyone who has the app along. Coming from Electron or Tauri? See [Moving to a new framework](/docs/moving-to-a-new-framework).

## Versions

The version in `Sabine.toml` is the release's version, so to release, bump it and run the workflow. Schelf reads the Sabine each release needs from its bundles, so Sabine and the Schelf app only offer it to computers whose Sabine runs it.

## Code signing

Sign your Windows and macOS builds with your own certificate. Schelf doesn't sign binaries for you yet. Unsigned Windows builds are allowed, and the store page tells people that Windows may warn before opening them.
