---

title: From the terminal
description: Go from a repository to a published app with the schelf command alone, step by step. Written so a coding agent can follow it too.
---

Everything the dashboard does, the `schelf` command does too. A person signs in once and approves a few things in the browser; the rest needs no clicking. Run every command in the app's repository, which needs a GitHub remote.

Coding agents can install the Schelf skill, which walks them through this:

```sh
npx skills add schelf.store
```

## 1. Sign in

```sh
bunx schelf login
```

Prints a code and a link, and opens the link. The person checks the code and presses **Sign in**; the command waits and prints `Signed in as …`.

## 2. Set up the project

```sh
bunx schelf init --yes --wait
```

`init` reads `Sabine.toml`, `extension.toml`, AppStream metadata, `package.json` or `src-tauri/tauri.conf.json`, and the git remote. Pass what it can't find as options: `--name`, `--summary`, `--id`, `--namespace`, `--publisher <slug>` when the account has several, and `--publisher-name` for a first publisher. `--publish-on-version-change` makes the workflow publish whenever the version changes on the default branch, `--remove-old-workflows` removes the Sabine release workflows the new one replaces, and `--replace` writes over files that are already there.

Registering the project, claiming its id and trusting the repository's workflow are one request the person approves in the browser. `init` prints the link and opens it; with `--wait` it waits for the decision. Then it writes:

- `schelf.toml` and `store/listing.toml`, the files that describe the project, with the icon and screenshots it found copied into `store/`.
- `.github/workflows/schelf.yml`, which builds and publishes.

An id under a domain (`com.example.*`) needs a DNS record first: `init` prints the record, and running it again once the record exists finishes the setup. Ids under `io.github.<you>` are proven through the GitHub account the person signed in with. See [App ids and namespaces](/docs/app-ids).

## 3. Describe the store page

Edit `store/listing.toml`: name, summary, description, categories, links, icon and screenshots ([reference](/docs/listing-toml)). Then:

```sh
bunx schelf check
bunx schelf apply
```

`check` validates both files and the permission declaration and previews the page. Each problem names the file, the key and what's allowed, and it exits 1 while something must be fixed. `apply` makes the store match the files and lists each change. See [Your store page](/docs/store-page) for how the files and the dashboard share the page.

## 4. Publish

Commit and push, then run the workflow:

```sh
git add schelf.toml store .github/workflows/schelf.yml
git commit -m "Publish on Schelf" && git push
gh workflow run schelf.yml
```

For an AppImage or a project that publishes a GitHub release's files, publish the release instead of running the workflow. Each run applies the files, then sends the release through the checks.

```sh
bunx schelf status
```

shows each release in flight (checks, review, rolling out), what a check flagged and what waits on the person. It exits 4 while an approval is waiting or the newest release on a channel failed or needs changes.

## 5. Listing

Sabine apps, AppImages and extensions are set up to be listed, and appear in the store once their first release is approved. Keep `listed = true` in `store/listing.toml`.

A project (`format = "files"`) starts unlisted. Once a release is out, set `listed = true` and run `bunx schelf apply`. The person approves the request in the browser, and a reviewer decides; `schelf status` shows it waiting.

## What needs the person

| Step                                                                                                                                              | How                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Signing in                                                                                                                                        | Confirms the code on the page `schelf login` opens.          |
| Registering a project, claiming ids, asking to be listed, connecting a domain, inviting people, download tokens, renaming, rolling a release back | Presses **Approve** on the page the command opens.           |
| Deleting a project, changing who may publish, making upload tokens, changing roles or ownership                                                   | Approves with a passkey, adding one first if they have none. |
| Proving a domain                                                                                                                                  | Adds the DNS record or file `init` prints.                   |
| Verification, account settings                                                                                                                    | In the dashboard.                                            |

In a terminal, a command that needs approval waits for it. With `--json`, `--no-wait` or outside a terminal, it prints the link and exits 4; `schelf request status <id> --wait` waits for it later. Requests expire after 30 minutes. Publishing commands take `--json` for output a program can read, and never ask a question when they aren't in a terminal or `--yes` is given. The [command reference](/docs/cli) lists them all.
