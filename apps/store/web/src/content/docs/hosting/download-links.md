---

title: Download links
description: Links that always point at the newest release, a JSON description, a download button for your own site and a badge for your store page.
---

Every project gets stable links on `dl.schelf.store`. They redirect to the release's file, which never changes once it's published.

| Link                                          | Goes to                                                                     |
| --------------------------------------------- | --------------------------------------------------------------------------- |
| `/<publisher>/<project>/latest`               | The file for the visitor's system, or the project's page if there isn't one |
| `/<publisher>/<project>/latest/windows`       | The newest Windows installer. Also `macos`, `linux`, `android`              |
| `/<publisher>/<project>/latest/macos-aarch64` | A specific system. An Apple silicon Mac also gets a universal build         |
| `/<publisher>/<project>/latest/windows/msi`   | A specific kind of file, when a release has several                         |
| `/<publisher>/<project>/v/1.4.0/windows`      | One version                                                                 |
| `/<publisher>/<project>/latest/SHA256SUMS`    | Checksums of the newest release, in the format `sha256sum -c` reads         |
| `/<publisher>/<project>/latest.json`          | The newest version, its notes and every file, as JSON                       |
| `/<publisher>/<project>/latest/cli/linux`     | A [part](/docs/systems-and-parts#parts) of the release, like a CLI          |

Links follow the stable channel. Put `@beta` or `@nightly` after the project for another, like `/lantharos/raffi/@beta/latest/windows`. Every form is in [Links and feeds](/docs/links-and-feeds), and the project's **Share** tab in the dashboard and `schelf project show` list the project's own. With a [custom domain](/docs/custom-domains), the same links work on it.

## Which file you get

When a link names only a system, Schelf picks in this order: `exe`, `msi`, `dmg`, `pkg`, `app-image`, `deb`, `rpm`, `flatpak`, `apk`, `zip`, `tarball`, `binary`. So `/latest/windows` gives the `.exe` of a release that has both. Add the kind to choose: `/latest/windows/msi`, `/latest/linux/deb` or `/latest/linux/appimage`.

`/latest` reads the visitor's system from their browser. Every Mac counts as Apple silicon, so it gets a `macos-aarch64` or universal build; ship one of those rather than Intel only. A file for any system is offered to everyone, Windows on Arm falls back to x86_64, and if the newest release has nothing for a system, the link serves the newest one that does. Phones and tablets without a build go to the project's page.

## Rollouts

A new release [rolls out](/docs/rollouts) over a few days. Until it reaches everyone, the links keep pointing at the release before it, so a bad release never lands on your front page. A first release has nothing before it, so the links serve it as soon as it's approved. If you'd rather hand it out as it rolls out, set this in [schelf.toml](/docs/schelf-toml), or turn on **Links follow the rollout** in the project's **Settings**:

```toml
[links]
follow_rollout = true
```

Each request then gets the new release with the rollout's chance.

## The JSON

```json
{
  "project": "lantharos/raffi",
  "name": "Raffi",
  "channel": "stable",
  "version": "1.4.0",
  "published": "2026-11-03T10:00:00.000Z",
  "notes": "…",
  "page": "https://schelf.store/lantharos/raffi",
  "files": [
    {
      "part": null,
      "version": "1.4.0",
      "name": "Raffi-Setup-1.4.0.exe",
      "platform": "windows-x86_64",
      "kind": "exe",
      "size": 84123456,
      "sha256": "…",
      "url": "https://dl.schelf.store/apps/lantharos.raffi/1.4.0/windows-x86_64/Raffi-Setup-1.4.0.exe",
      "link": "https://dl.schelf.store/lantharos/raffi/latest/windows-x86_64/exe",
      "attestation": "https://github.com/…/attestations/…"
    }
  ]
}
```

`part` names the [part](/docs/systems-and-parts#parts) a file belongs to, and is `null` for the app itself. It's served with CORS, so your site can read it from the browser.

## A download button for your site

```html
<a href="https://dl.schelf.store/lantharos/raffi/latest" data-schelf="lantharos/raffi">Download</a>
<script src="https://dl.schelf.store/embed.js" async></script>
```

Without the script, the link already sends each visitor the right file. With it, the link reads "Download for macOS", shows the version and size when someone hovers it, and points straight at the file. It's a plain link, so style it like your own buttons. The project's **Share** tab has this snippet with your address in it, and a preview.

## A badge for your store page

For people who'd rather install through Schelf, link to your store page with the Get it on schelf.store badge:

```html
<a href="https://schelf.store/lantharos/raffi">
  <img src="https://schelf.store/brand/get-it-on-schelf-dark.svg" alt="Get it on schelf.store" height="56">
</a>
```

There's a dark and a light badge in three sizes. Pick your app on the [brand page](/brand) or under **Share** in the project to get the HTML or Markdown with your link already in it, including a version for READMEs that follows the reader's dark mode.

## Checksums and provenance

Every file's SHA-256 is on the project page, in the JSON and in `SHA256SUMS`. Files built on GitHub Actions also link to their [build attestation](https://docs.github.com/en/actions/security-for-github-actions/using-artifact-attestations), which proves which workflow run built them.

## Stats

Downloads through every link and feed are counted per day, by version and system, and shown on the project's **Stats** tab and by `schelf project stats`. Nothing about who downloaded them is kept.
