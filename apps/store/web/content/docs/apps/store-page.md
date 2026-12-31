---

title: Your store page
description: Write the name, description, icon and screenshots people see, in listing.toml or in the dashboard, and ask to be listed.
---

Every project has a page: its name, summary, description, icon, screenshots, links and what it asks for. You can keep it in `listing.toml` next to your code, or edit it on the project's **Listing** tab in the dashboard. Not both at once.

## In listing.toml

`schelf init` writes `store/listing.toml` and copies the icon and screenshots it found next to it. The folder is named by `listing` in [schelf.toml](/docs/schelf-toml).

```toml
#:schema https://schelf.store/schemas/listing.toml.json
name = "Notes"
summary = "Notes that stay out of your way"
description = """
Plain paragraphs and lists. Links and **bold** work.
"""
categories = ["Office", "Utility"]
homepage = "https://example.com/notes"
support = "https://example.com/notes/help"
icon = "icon.svg"
screenshots = ["screenshots/editor.png", { file = "screenshots/dark.png", scheme = "dark" }]
listed = true
```

Check it, then send it:

```sh
bunx schelf check   # validates the files and previews the page
bunx schelf apply   # makes the store match them
```

Every release from your workflow applies the files too. Editors that read [JSON Schema](https://json-schema.org) complete and check the file from its `#:schema` line. Every key is in the [listing.toml reference](/docs/listing-toml).

Already have a page in the dashboard? `bunx schelf listing pull` writes it into `listing.toml`, with its icon and screenshots, so the file can take over.

## Managed in files or managed here

Once the files have been applied, the project's **Settings** shows **Managed in files**. While it is:

- the files win: whatever the dashboard had for a field is replaced on the next apply;
- the dashboard hides the **Listing** tab, and shows the settings that come from `schelf.toml`, like channels and links following the rollout, read-only.

To edit everything in the dashboard instead, an owner or admin chooses **Manage here**. `schelf apply` and releases then leave the project alone until someone chooses **Use the files**, and the next apply replaces what was set in the dashboard.

A project without a `listing` folder keeps the page the dashboard has, and the **Listing** tab edits it as usual.

## Icon and screenshots

- **Icon:** square, as SVG, or as PNG, JPEG or WebP of at least 256 pixels (512 or more looks sharp everywhere).
- **Screenshots:** up to 8, as PNG, JPEG or WebP, at least 640 pixels on each side, in the order they're shown. `schelf check` warns with fewer than two.
- **Video:** a WebM of up to 30 seconds and 8 MB, which plays without sound when you're featured.

[Luft extensions](/docs/luft-extensions#icon-and-picture) are shown wide, from their first screenshot.

## Privacy

What the page says about your app's data comes from `[privacy]` in `schelf.toml`: telemetry, ads and AI features, in plain words. Declare it honestly: reviewers check it against what the app does, and a declaration that doesn't match is a reason to stop a release.

```toml
[privacy]
telemetry = "opt-in"
ads = false
ai = "none"
```

## Being listed

Listed means in the catalog, in search and in the Schelf app on Luft.

Everything `schelf init` makes starts unlisted. Once a release is out, set `listed = true` and run `schelf apply`, or choose **Ask to be listed** in the project's **Settings**. A person reviews the project and its latest release. In the dashboard you can also choose **Listed** when you create an app, and it appears once its first release is approved.

To take a project out, set `listed = false` and run `schelf apply`, or choose **Unlist** in its **Settings**. Its links and updates keep working.

Until your publisher is [verified](/docs/verification), only open-source apps can be listed, and only with an OSI-approved `licence` in `schelf.toml` that matches the LICENSE file in the repository. Without one, an app starts unlisted, asking to list it is refused, and a listed app's releases fail the licence check.

An unlisted page is hidden from search engines unless you set `indexed = true`.

## Being featured

The front page of schelf.store and of Schelf on Luft changes every Monday, by itself. Anything listed can be there once it has an icon, a screenshot or a video, and a stable release. Installs over the last 30 days count, and so do being new, having a recent release and having a video. Apps for different things take turns, so it isn't the same few every week. Nobody can pay or ask to be there.

Your `brand_color` is the background, with your summary and first screenshot or `video` on it.

## What still goes to review

Applying a file changes the page at once, except where a person decides: asking to be listed goes to review, and a wider [permission declaration](/docs/permissions) or a name or icon that looks like another app's is reviewed with the next release. `schelf apply` says what's waiting.
