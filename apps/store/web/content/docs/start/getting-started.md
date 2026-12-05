---

title: Getting started
description: Put a Sabine app, an AppImage or a Luft extension on Schelf, from setup to its first release.
---

Schelf takes the apps you already build in GitHub Actions and gets them to people: a store page, a download link that picks the right file for each visitor, updates, and the Schelf app on Luft. You never hand Schelf a secret, and it never hands you one.

This page is for apps in the store. For an Electron or Tauri app, installers, or downloads you just want hosted, start with [Host your releases](/docs/host-your-releases).

## What you need

- Your app's code in a GitHub repository, public or private.
- A [Sabine](https://github.com/Lantharos/Sabine) app, an [AppImage](/docs/appimages) or a [Luft extension](/docs/luft-extensions).
- An app id under a namespace you can prove is yours, like `io.github.you.Notes` or `com.example.Notes`. See [App ids and namespaces](/docs/app-ids).
- Linux or WSL with Bun or Node, to run `bunx schelf` (or `npx schelf`).

## 1. Set it up

In your app's repository, run:

```sh
bunx schelf init
```

It opens your browser to sign in, then reads `Sabine.toml` or `extension.toml`, your AppStream metadata and the git remote. Registering the app, claiming its id and trusting the repository's workflow wait for you to press **Approve** on a page it opens. Then it writes:

- `schelf.toml`, which says what the app is and how it's published. See the [reference](/docs/schelf-toml).
- `store/listing.toml`, your [store page](/docs/store-page), with the icon and screenshots it found.
- `.github/workflows/schelf.yml`, which builds the app and [publishes it](/docs/publish-action).

For a Sabine app it also sets `[updates] provider = "schelf"` in `Sabine.toml`, so the app [updates itself](/docs/sabine-apps) from Schelf.

Prefer clicking? **New project** in the [dashboard](/dashboard/projects/new) does the same and shows you the files to copy.

## 2. Fill in the store page

Edit `store/listing.toml`: a summary, a description, categories, links, an icon and at least two screenshots. Then check it and send it:

```sh
bunx schelf check
bunx schelf apply
```

## 3. Commit and push

```sh
git add schelf.toml store .github/workflows/schelf.yml
git commit -m "Publish on Schelf"
git push
```

## 4. Publish the first release

For a Sabine app or an extension, open the repository's **Actions** tab, choose **Publish to Schelf**, press **Run workflow** and pick a channel. Or from the terminal:

```sh
gh workflow run schelf.yml
```

The version comes from `Sabine.toml` or `extension.toml`, so there's nothing to tag. For an AppImage, publish a GitHub release with the AppImages attached instead.

Then:

1. **Checks** run within a few minutes: the id and namespace, the version, the systems and files, the build attestations, the listing, the permissions, a malware scan, a look inside every file, the source changes and the licence. If one fails, the dashboard and `schelf status` say what to change.
2. **Review.** A person looks at the release, usually within a day. See [who reviews what](/docs/review-guidelines#who-reviews-what).
3. **Rollout.** Once approved, the app is in the store and the release reaches 10% of people, then 25%, 50% and everyone, a step a day. You can [change that](/docs/rollouts).

You get an email at each step, and `bunx schelf status` shows the same thing in your terminal.

## Next releases

Bump the version in `Sabine.toml` or `extension.toml` and run the workflow again. `schelf init --publish-on-version-change` sets the workflow up to publish by itself whenever that version changes on your default branch.

## Where to go next

- [Declare permissions](/docs/permissions) so Luft can sandbox your app and people see what it uses.
- Ship [beta and nightly builds](/docs/channels) beside stable.
- Put a [download button](/docs/download-links) on your own site.
- Using a coding agent? [From the terminal](/docs/terminal) is written so it can follow along.
