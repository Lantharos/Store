---

title: Questions
description: Short answers to the things developers ask most.
---

## Does it cost anything?

No. Publishing is free, and so is hosting your downloads. Paid apps will come later.

## Does my repository have to be public?

No. Private repositories publish the same way. Reviewers look at the build instead of the source diff, and your source stays private.

## Can I publish closed-source apps?

Yes. Anyone can host [closed-source apps](/docs/closed-source-apps) unlisted, and [verified publishers](/docs/verification) can list them in the store.

## Do I need a Sabine app?

No. You can publish an AppImage you build however you like, or a Luft extension. Sabine apps get the most out of Schelf: one build for every system, and updates on Windows and macOS.

## How long does review take?

Usually within a day for a first release, and faster for updates. Updates that widen permissions take longer. Many releases don't need a person at all: see [who reviews what](/docs/review-guidelines#who-reviews-what).

## What do you know about the people who install my app?

How many installs and updates each version gets per day and per system, and whether they came through Schelf, its `schelf` command, an app updating itself or anything else, such as a browser. Nothing else: no addresses, devices or accounts, because Schelf doesn't keep any.

## Can I keep my app on Flathub too?

Yes. Schelf shows each app once: if yours is on both, people on Luft get the Schelf listing.

## I don't use GitHub.

Publish from any CI or your own computer with [`schelf publish` and a token](/docs/manual-uploads), or upload releases in the dashboard. Those releases are marked “uploaded by the developer”.

## How do I remove my app?

Delete it at the bottom of the project's **Settings**, or with `schelf project delete`. It disappears from the store and its links stop, and people who have it keep it. You can restore it for 30 days. See [deleting a project](/docs/host-your-releases#deleting-a-project).
