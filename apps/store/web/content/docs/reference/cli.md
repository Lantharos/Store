---

title: The schelf command
description: Every schelf command and flag, with exit codes and environment variables, for people, scripts and coding agents.
---

`schelf` is one program for Linux on Intel and Arm computers, and runs on Windows in WSL. Run it through Bun or Node, which fetch it for your computer and check it against schelf.store's signature:

```sh
bunx schelf <command>
```

Or install it in `~/.local/bin`, with `sch` as a shorter name, on Linux or macOS:

```sh
curl -fsSL https://schelf.store/install | sh
```

New here? [From the terminal](/docs/terminal) walks through it in order. `schelf help <command>` or `--help` after a command shows its options.

## In the project's repository

| Command                             | What it does                                                                                                                                         |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `schelf init`                       | Registers the app or project, claims its id, trusts its workflow, and writes `schelf.toml`, `store/listing.toml` and `.github/workflows/schelf.yml`. |
| `schelf check`                      | Validates [schelf.toml](/docs/schelf-toml), [listing.toml](/docs/listing-toml) and the permission declaration, and previews the store page.          |
| `schelf apply [--dry-run]`          | Makes the store match the files. `--dry-run` only lists what would change.                                                                           |
| `schelf listing pull [--force]`     | Writes the store page as it is now into `listing.toml`, with its icon and screenshots. `--force` replaces a file that's there.                       |
| `schelf publish [files…]`           | Applies the files and publishes a release: from GitHub Actions, with a token, or signed in. See [flags](/docs/manual-uploads#from-the-command-line). |
| `schelf status [version]`           | What's in flight and where each release is, what checks flagged and what waits on you; or one release in full.                                       |
| `schelf rollout <version> <change>` | Sets a percentage like `50`, or `pause`, `resume` or `all`.                                                                                          |

`init` takes `--id`, `--name`, `--summary`, `--namespace`, `--publisher`, `--publisher-name`, `--publish-on-version-change`, `--remove-old-workflows` and `--replace`.

These read the project from the nearest `schelf.toml`, looking up from the folder you're in, so in a repository with several apps run them in the app's folder, or pass `--config apps/notes/schelf.toml`. The commands below take `--app <id>` to name a project from anywhere.

## Everything else

| Command                                                                                                                          | What it does                                                                                           |
| -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `schelf project list`, `show`                                                                                                    | Projects, and one project's links, feeds and channels.                                                 |
| `schelf project stats [--days 30]`                                                                                               | Installs and downloads.                                                                                |
| `schelf project domain [--check]`                                                                                                | The [custom domain](/docs/custom-domains)'s records and status.                                        |
| `schelf project rename <address>`, `delete`, `restore <id>`                                                                      | Move, delete or restore a project.                                                                     |
| `schelf release list`, `show [version]`                                                                                          | Releases and their checks, review and rollout.                                                         |
| `schelf release promote <version> <channel>`                                                                                     | Put a shipped release on [another channel](/docs/channels#promoting).                                  |
| `schelf release rollback <version>`                                                                                              | [Stop a release](/docs/stopping-a-release) and offer the one before it again.                          |
| `schelf release inside-luft <version>`                                                                                           | Ask for an extension release to [run inside Luft](/docs/luft-extensions#running-inside-luft).          |
| `schelf channel list`                                                                                                            | Channels; change them in `schelf.toml`.                                                                |
| `schelf channel people <channel>`, `invite <channel> <email>`, `uninvite <channel> <id>`                                         | Who gets an [invite-only channel](/docs/channels#invite-only-channels).                                |
| `schelf channel token <channel> <name>`, `revoke <channel> <id>`                                                                 | Download tokens for an invite-only channel.                                                            |
| `schelf trust list`, `add <owner/repository>`, `remove <id>`                                                                     | [Trusted publishers](/docs/trusted-publishing). `add` takes `--workflow`, `--environment` and `--ref`. |
| `schelf token list`, `create <name>`, `revoke <id>`                                                                              | Upload tokens for [publishing outside GitHub Actions](/docs/manual-uploads).                           |
| `schelf publisher list`, `show`, `create <name> [--organisation]`                                                                | Publishers.                                                                                            |
| `schelf publisher update`                                                                                                        | The public page: `--name`, `--slug`, `--description`, `--website`, `--logo <file>`.                    |
| `schelf publisher domain [<domain>] [--check] [--remove]`                                                                        | A [domain for all the publisher's links](/docs/custom-domains#for-all-your-projects).                  |
| `schelf member list`, `invite <email or @github> [--role]`, `role <email> <role>`, `remove <email>`, `transfer <email>`, `leave` | An [organisation's](/docs/organisations) members.                                                      |
| `schelf invite list`, `accept <id>`, `decline <id>`, `revoke <id>`                                                               | Invitations.                                                                                           |
| `schelf namespace list`, `claim <prefix>`, `verify <prefix> [--method dns\|well-known\|github]`, `release <prefix>`              | The [namespaces](/docs/app-ids) your app ids live under.                                               |
| `schelf tool list`, `name <name>`                                                                                                | [Command-line tools](/docs/command-line-tools), and giving one its bare name.                          |
| `schelf verification status`                                                                                                     | Whether the publisher is [verified](/docs/verification).                                               |
| `schelf request status <id> [--wait]`, `cancel <id>`                                                                             | Something waiting for your approval.                                                                   |
| `schelf login`, `logout`, `whoami`                                                                                               | Sign in through the browser, sign out, and who you are.                                                |

`--publisher <slug>` picks the publisher when your account has more than one.

## Installing apps and tools

The same program installs things on your computer:

| Command                                | What it does                                             |
| -------------------------------------- | -------------------------------------------------------- |
| `schelf add <name>`                    | Installs an app or a tool, like `alice/notes`.           |
| `schelf remove <name>`                 | Removes it.                                              |
| `schelf update [<name>…]`              | Updates everything, or what you name, `schelf` included. |
| `schelf search <words>`, `info <name>` | Finds things and shows one.                              |
| `schelf list`                          | What's installed.                                        |

## Approving in the browser

Anything that changes who can do what, or what the public sees, waits for you: the command prints a link, opens it, and the page lists exactly what will happen, with **Approve** and **Cancel**. Several changes asked for together are one page. Deleting a project, changing who may publish, making upload tokens and changing roles or ownership also need your passkey. Requests expire after 30 minutes. Everything else, like the listing, rollouts and channels, happens straight away.

In a terminal the command waits for your decision. With `--no-wait`, `--json` or outside a terminal it prints the link and exits 4; `--wait` waits anyway, and `schelf request status <id> --wait` waits later.

Your account's settings and verification are only in the dashboard.

## For scripts and agents

- `--json` prints the result as JSON on standard output, and progress on standard error.
- `--yes`, `--json`, or not being in a terminal means the command never asks; what it would have asked becomes an option.

| Environment variable         | What it does                                                        |
| ---------------------------- | ------------------------------------------------------------------- |
| `SCHELF_TOKEN`, or `--token` | Publishes and applies with an [upload token](/docs/manual-uploads). |
| `SCHELF_API`, or `--api`     | Talks to another store than `https://schelf.store`.                 |
| `SCHELF_NO_BROWSER`, `CI`    | Prints links instead of opening them.                               |
| `SCHELF_BIN`                 | Where `schelf` and tools are installed, instead of `~/.local/bin`.  |

`publish` and `apply` use a token if one is given, then GitHub Actions' identity, then your sign-in.

| Exit code | Means                                                                                         |
| --------- | --------------------------------------------------------------------------------------------- |
| 0         | Done.                                                                                         |
| 1         | Failed, a check failed, or a file needs fixing.                                               |
| 2         | Wrong usage, or something it needs is missing, like `schelf.toml`.                            |
| 3         | Not signed in, or the sign-in was refused. When installing, the thing isn't there.            |
| 4         | Waiting for a person: an approval, a domain proof, or a release that failed or needs changes. |
| 5         | Cancelled, expired or declined.                                                               |
| 130       | Interrupted.                                                                                  |
