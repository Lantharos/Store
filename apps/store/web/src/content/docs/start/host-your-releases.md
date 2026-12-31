---

title: Host your releases
description: Put any app's downloads and updates on Schelf, Electron and Tauri included, listed in the store or not.
---

Schelf can host the releases of any app you make, not only the ones in the store. You get a page, download links that always point at the newest version, update feeds for your app's own updater, checksums and build provenance for every file, and download counts. Your app doesn't have to be open source, and it doesn't have to be listed.

## Make a project

In the app's repository:

```sh
bunx schelf init
```

It creates the project under your publisher, like `schelf.store/lantharos/raffi`, notices whether the app uses electron-updater or Tauri's updater, trusts the repository's `.github/workflows/schelf.yml` to publish, and writes `schelf.toml` and that workflow. Or choose **New project** in the dashboard and pick an Electron app, a Tauri app or something else, like installers, programs or APKs. Leave the dashboard halfway and it picks up where you were.

The `schelf.toml` for an Electron app looks like this:

```toml
#:schema https://schelf.store/schemas/schelf.toml.json
project = "lantharos/raffi"
format = "files"
updater = "electron"
platforms = ["windows-x86_64", "macos-aarch64", "linux-x86_64"]
```

A project can have an [app id](/docs/app-ids) too, under a namespace you've proven, like `al.kaleid.raffi`. Add it when you create the project, and use `id` instead of `project` in `schelf.toml`. Its address stays the same, so its links and feeds don't depend on it.

## Send a release

The workflow `schelf init` writes publishes a GitHub release's files when you publish the release:

```yaml
- uses: Lantharos/Store/publish@v1
  with:
    release-assets: "*"
```

Use `files:` instead to publish files your job built. See [the publish action](/docs/publish-action), or [upload a release](/docs/manual-uploads) by hand.

Schelf reads each file's system from its name, like `Raffi_1.2.0_aarch64.dmg`. See [Systems and parts](/docs/systems-and-parts) for what it hosts and how to ship a CLI beside the app.

## Point people and updates at it

- [Download links](/docs/download-links) for your site, including a download button.
- [Update feeds](/docs/update-feeds) for electron-updater, Tauri or Sabine.

The project's **Share** tab in the dashboard has the same links ready to copy, and the **Updates** tab has the feed.

## Listed or unlisted

A project starts unlisted.

|                                 | Unlisted                                                           | Listed                                    |
| ------------------------------- | ------------------------------------------------------------------ | ----------------------------------------- |
| Catalog, search, the Schelf app | No                                                                 | Yes                                       |
| Page                            | At its address, hidden from search engines unless you turn that on | In the store, at `schelf.store/apps/<id>` |
| Download links, feeds, stats    | Yes                                                                | Yes                                       |

Releases from GitHub Actions of an unlisted project go out once the checks pass; once it's listed, a person reviews them. [Who reviews what](/docs/review-guidelines#who-reviews-what) has the details.

To list a project, publish a release first, then set `listed = true` in `listing.toml` and run `schelf apply`, or choose **Ask to be listed** in its **Settings**. A person reviews the project and its latest release; until then nothing changes. Until your publisher is [verified](/docs/verification), only open-source apps can be listed, and only with an OSI-approved `licence` in `schelf.toml` that matches the LICENSE file in the repository. Without one, an app starts unlisted, asking to list it is refused, and a listed app's releases fail the licence check.

## Deleting a project

Delete a project at the bottom of its **Settings**, or with `schelf project delete`; owners and admins can, with a passkey. If nothing was ever released, it's removed right away, and its id and address are free again.

Once a release has gone out, people may have it installed. Deleting then takes down its listing, page, download links and update feeds, and nobody new can get it. Copies already installed keep working; they just don't update anymore. For 30 days you can restore it as it was, from your projects in the dashboard or with `schelf project restore <id>`. After that its files are removed for good, and its id stays with your publisher, so nobody else can ever ship an update to the people who have it.
