---

title: Update feeds
description: Point your app's own updater at Schelf. Sabine, electron-updater and Tauri's updater are supported.
---

Schelf serves an update feed from the project's releases, following the [rollout](/docs/rollouts) and the [channel](/docs/channels). The project's **Updates** tab and `schelf project show` give its exact address.

| Updater          | Feed                                                                                                         | Signed by                                                 |
| ---------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------- |
| Sabine           | `https://dl.schelf.store/sabine/<id>/stable.json`                                                            | Schelf's store key, which Sabine has built in             |
| electron-updater | `https://dl.schelf.store/<publisher>/<project>/latest.yml` and the `-mac`, `-linux` and `-linux-arm64` files | Your code signature; the feed carries each file's SHA-512 |
| Tauri            | `https://dl.schelf.store/<publisher>/<project>/tauri.json`                                                   | Your Tauri updater key                                    |

electron-updater and Tauri feeds are also served from your [custom domain](/docs/custom-domains) once it's connected. A [part](/docs/systems-and-parts#updates-for-a-part) with its own updater gets a feed of its own.

Say which updater a project uses with `updater` in [schelf.toml](/docs/schelf-toml) (`format = "sabine"` for Sabine apps). `schelf init` notices electron-updater and Tauri's updater on its own. In the dashboard, **Add an updater** on the **Updates** tab does the same for a project that has none yet.

## Sabine

In `Sabine.toml`, with the app id that is the app's id on Schelf:

```toml
[updates]
provider = "schelf"
```

Sabine follows the feed, its rollout and Schelf's list of stopped releases, and checks the store's signature on every update. `schelf init` sets this for you. See [Sabine apps](/docs/sabine-apps).

## electron-updater

In `electron-builder.yml`, use the generic provider with the project's address:

```yaml
publish:
  provider: generic
  url: https://dl.schelf.store/lantharos/raffi
  useMultipleRangeRequest: false
```

electron-updater reads `latest.yml` on Windows, `latest-mac.yml` on macOS and `latest-linux.yml` on Linux from there. A release that's rolling out carries its rollout as `stagingPercentage`, which electron-updater respects on its own. For another channel, set electron-updater's `channel` to `beta`, and it reads `beta.yml`.

Publish the `.exe`, the macOS `.zip` and `.dmg`, and the AppImage. Schelf writes the feed files, so you don't upload `latest*.yml`. Keep each `.blockmap` electron-builder writes next to its file: Schelf hosts it alongside, so an update only downloads what changed. `useMultipleRangeRequest: false` has electron-updater ask for those pieces one range at a time, which is what `dl.schelf.store` serves.

## Tauri

In `tauri.conf.json`, point the updater at the feed:

```json
"plugins": {
  "updater": {
    "endpoints": ["https://dl.schelf.store/lantharos/raffi/tauri.json"],
    "pubkey": "your updater public key"
  }
}
```

Publish each bundle with its `.sig` file next to it, as Tauri writes them. Schelf puts each signature in the feed under the bundle's target, like `windows-x86_64-nsis` and `darwin-aarch64`. Tauri's updater can't take part in a rollout by itself, so the feed offers a release once it reaches everyone, or with the rollout's chance if download links [follow the rollout](/docs/download-links#rollouts). It answers 204 when it has no release to offer. For another channel, use `/@beta/tauri.json`.

## AppImages

AppImages in the store are kept up to date by the Schelf app, which installs them and follows the rollout. There's no feed or update information to set up. See [AppImages](/docs/appimages).

## Invite-only channels

Feeds of an [invite-only channel](/docs/channels#invite-only-channels) need a download token, sent as `Authorization: Bearer <token>`. electron-updater and Tauri can send it with their request headers.

## Changing updater

Copies already installed only understand the feed they were built with. If you move your app to another framework, see [Moving to a new framework](/docs/moving-to-a-new-framework).
