---

title: Channels
description: Ship stable, beta and nightly builds side by side, and promote a build without uploading it again.
---

Every release goes to a channel. Most go to **stable**. A pre-release version names its own: `2.0.0-beta.1` and `2.0.0-rc.1` go to **beta**, `2.0.0-nightly.20261103` and `-canary` to **nightly**, and `-alpha` to **alpha**. Any other version, `2.0.0-preview.1` included, goes to stable. To choose one yourself, set `channel:` on the [publish action](/docs/publish-action), pass `--channel` to `schelf publish`, or pick it when you [upload](/docs/manual-uploads). A channel's name is lowercase letters, digits and dashes, up to 20 characters.

Nightly releases of a listed app go out once the checks pass, while every other channel is reviewed by a person. See [who reviews what](/docs/review-guidelines#who-reviews-what).

## Setting a channel up

Channels exist as soon as something is published to them. Their settings live under `[channels.<name>]` in [schelf.toml](/docs/schelf-toml), or on the project's **Updates** tab when it isn't [managed in files](/docs/store-page#managed-in-files-or-managed-here):

```toml
[channels.beta]
gradual = true   # roll out step by step, like stable
keep = 20        # keep the newest 20 releases

[channels.nightly]
keep = 5
```

`schelf channel list` shows them.

## Following a channel

Download links and feeds follow stable unless you name a channel: `/lantharos/raffi/@beta/latest/windows`, `/@nightly/tauri.json`, or `channel: beta` in electron-updater, which reads `beta.yml`. Sabine apps follow the channel set in `Sabine.toml`. The Schelf app installs stable releases unless someone picks another channel on the app's page.

On the store page people can pick any channel that isn't invite-only or ended. An app with nothing on stable yet offers its newest channel, so a nightly-only app can be downloaded and installed like any other.

## Promoting

When a beta is ready, open it in the dashboard and choose **Promote** with the channel, or run `schelf release promote 2.0.0-beta.3 stable`. The same files go to that channel as a new release, without uploading them again, and the channel's review rules apply. A promoted release keeps its checks.

Promoting is refused when the channel already has that version or a newer one, and when the release is missing a system `schelf.toml` now asks for.

## Keeping old releases

Stable keeps its newest 3 releases and every other channel its newest 2. Each time a release goes out, older ones on its channel are removed, files and all, and the signed indexes and feeds stop listing them. Set how many a channel keeps, from 1 to 100, with `keep` under `[channels.<name>]` in `schelf.toml`, or on the project's **Updates** tab. A new limit applies from the channel's next release.

A few releases always stay, whatever the limit: the one the channel offers, the last one that reached everyone while a newer one rolls out, the newest one for each Luft version an extension needs, bridges, and pulled releases.

## Ending a channel

When a channel has done its job, set `ended_into = "stable"` (or another open channel) under its `[channels.<name>]` table in `schelf.toml` and run `schelf apply`; without `schelf.toml`, choose **End channel** on the project's **Updates** tab. Anyone who can publish releases can do this, and it's recorded in the project's history. Stable can't be ended.

- **People move on their next update check.** That covers Schelf, Sabine, electron-updater and Tauri, including people who picked the channel themselves in Schelf, whose page shows what they're really on.
- **Nobody goes backwards.** Someone on a newer build than the destination has keeps it until the destination catches up. Update feeds can't tell which version is asking, so `beta.yml` and `/@beta/tauri.json` answer with the highest version among the ended channel and its destination. Until the destination catches up, someone behind on the old channel can still get that channel's last build.
- **Links keep working.** `/@beta/latest/windows`, `/@beta/latest.json` and the feeds answer with the destination, and if it has nothing for that system yet, with the ended channel's releases. Links to a specific version, like `/@beta/v/2.0.0-beta.3`, keep pointing at that version.
- **Publishing is refused.** Publishing or promoting to an ended channel fails with a message saying where it points, whether the channel was named or came from the version, as with `2.0.0-beta.1`. Promoting a release out of an ended channel still works.
- **It leaves the store.** The store page and the Schelf app stop offering the ended channel, so nobody new downloads it there.
- **Old releases stay.** Nothing new goes out on it, so its releases stay as they are.

A channel can't be ended while one of its releases is being checked or reviewed. If you end a channel's destination later, people follow it on to where it points now.

### Reopening

Remove `ended_into`, or choose **Reopen**, to publish to it again. People who were moved come back on their next update check. electron-updater accepts a lower version from a channel it's set to, so if the destination has passed the channel's newest release, have a newer one ready.

## Deleting a channel

To get rid of a channel for good, like an internal one nobody uses anymore, choose **Delete** on it in the project's **Updates** tab and type its name. Owners and admins can do this, and it's recorded in the project's history.

Every release on the channel goes with it, along with its files, its invitations and download tokens. A version that was also promoted to another channel keeps its files there. The channel's links and feeds answer 404 with "There's no beta channel", and it disappears from the store page, the Schelf app and the signed indexes. It can't be undone.

Stable can't be deleted. Neither can a channel another one has ended into, until that one is reopened or ended elsewhere, nor one with a release that's still being checked or reviewed. A channel still named in `schelf.toml` comes back, empty, the next time you run `schelf apply`, so take it out of the file too.

## Invite-only channels

A channel can be for invited people only, like a closed beta:

```toml
[channels.beta]
invite_only = true
```

Run `schelf apply` signed in, then invite people from **People** on the channel in the project's **Updates** tab, or with `schelf channel invite beta ada@example.com`. Who is invited never goes in a file. Owners and admins can invite people and make download tokens, and each asks you in the browser first. Each person gets an email, and once they sign in to Schelf with that address:

- **On the web**, the project's page shows them the channel's newest files.
- **In the Schelf app**, they get its releases and updates.
- **Machines**, like a test lab or CI, use a download token from **People** or `schelf channel token beta "Test lab"`, sent as `Authorization: Bearer <token>` to the channel's links and feeds, like `/@beta/latest/windows`. electron-updater and Tauri can send it with their request headers.

Members of the publisher always get in. The channel's links, feeds and files answer 401 without a sign-in or token, and 403 to someone signed in or a token that isn't let in, it's left out of the public listing and Schelf's index, and nobody but the people and tokens you add can see its releases. Take an invitation back or revoke a token and it stops working at once; a file link already handed out works for up to an hour. `schelf channel people`, `uninvite` and `revoke` manage them from the terminal.

A channel becomes invite-only before its first release, so nothing on it was ever public; for a channel that already has releases, make a new one. Stable is always for everyone, and a channel can't end into an invite-only one, since its people couldn't follow. Promoting a release from an invite-only channel to an open one makes it public.
