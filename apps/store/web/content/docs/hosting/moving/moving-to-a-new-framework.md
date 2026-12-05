---

title: Moving to a new framework
description: Port your app to another framework or updater without leaving anyone on an old version.
---

Copies of your app that are already installed only understand the updater they were built with. If you rebuild an Electron app with Sabine, every copy out there still asks electron-updater's feed for updates, and would never hear of the new version. Schelf handles the move so that every copy ends up on the new build.

A Sabine app that updates from GitHub Releases doesn't need any of this. See [Moving from GitHub Releases](/docs/moving-from-github-releases).

## Starting the move

Change `format` and `updater` in [schelf.toml](/docs/schelf-toml), for example from `format = "files"` with `updater = "electron"` to `format = "sabine"`, and run `schelf apply` signed in. In a project that isn't [managed in files](/docs/store-page#managed-in-files-or-managed-here), choose **Change** next to how it updates on the **Updates** tab instead.

If nothing has shipped with the old updater yet, that's all: the project simply updates the new way. Otherwise, from then on you ship two things, in either order:

1. **The first release built with the new framework.** Publish it as usual. The new feed and download links serve it as it [rolls out](/docs/rollouts), like any release.
2. **A bridge.** One last release built the old way, whose only job is to install the new build and hand over. Publish it with `bridge: true` in the [publish action](/docs/publish-action), `schelf publish --bridge`, or by turning on **This is the bridge** when you upload.

The old feed keeps working during the move. Once the bridge is out, it only ever offers the bridge: a copy still on the old framework updates to the bridge, the bridge installs the new build, and that copy follows the new feed from then on. Download links never serve the bridge, and a channel's `keep` limit never removes it.

The release history marks where the move happened, and the bridge is labelled as one.

## Building the bridge

What the bridge has to do depends on how the old updater installs an update.

| Old updater      | macOS                                                                                                                 | Windows                                                                                                                    | Linux AppImage                                                            |
| ---------------- | --------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| electron-updater | Swaps the app in place, so the bridge can be the new app zipped, signed with the same Apple certificate               | Runs the installer it downloads, so the bridge is a small Electron build that runs the new installer and uninstalls itself | Swaps the AppImage, so the bridge can be the new AppImage                 |
| Tauri            | Swaps the app in place, so the bridge can be the new app in Tauri's `.app.tar.gz`, signed with your updater key       | Runs the installer it downloads, so the bridge is a small Tauri build that runs the new installer and uninstalls itself    | Swaps the AppImage, so the bridge can be the new AppImage with its `.sig` |
| Sabine           | Sabine only updates to Sabine apps, so the bridge is a last Sabine build that installs the new app and removes itself | The same                                                                                                                   | The same                                                                  |

Test the bridge on each system before you publish it: install the old version, let it update, and check that you end up on the new build with your settings intact.

## Moving to Sabine

Sabine needs a reverse-DNS app id under a namespace you've [proven](/docs/app-ids). Use the project's app id in `Sabine.toml`, and set the provider:

```toml
[updates]
provider = "schelf"
```

Sabine follows Schelf's signed feed from the first new release.

## Changing your mind

Until either release is out, putting the old `format` and `updater` back, or **Stay with** the old framework in the dashboard, undoes the move. Once one is out, finish it with the bridge.
