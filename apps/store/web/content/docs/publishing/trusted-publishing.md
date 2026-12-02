---

title: Trusted publishing
description: How Schelf knows a release really came from your repository, without any secrets to copy or leak.
---

A trusted publisher is a rule on your app: “releases of this app may come from the workflow `.github/workflows/schelf.yml` in the repository `alice/notes`”, optionally only from one GitHub environment or one branch. When that workflow runs, GitHub gives it a short-lived token that proves which repository, workflow, branch or tag and commit it is. Schelf checks that token against your rule. Nothing else can publish.

There are no keys to keep, rotate or lose, and nothing to paste into your repository's secrets.

## Setting one up

`schelf init` adds one for you. To add or change one by hand, open your app in the dashboard and go to its **Settings**. You need:

| Field       | Example                              |
| ----------- | ------------------------------------ |
| Repository  | `alice/notes`                        |
| Workflow    | `.github/workflows/schelf.yml`       |
| Environment | `release`, or leave it empty         |
| Ref         | `refs/heads/main`, or leave it empty |

A private repository works the same way, as long as it belongs to you or one of your organisations. Schelf confirms it on the first publish, from the token GitHub gives that run.

Schelf stores GitHub's numeric ids for the repository and its owner next to the names, so if the repository is deleted and someone re-creates one with the same name, it can't publish.

## What the workflow needs

The job that publishes needs permission to ask GitHub for the token and to record build attestations:

```yaml
permissions:
  contents: read
  id-token: write
  attestations: write
```

Every release records the branch or tag, the commit and the workflow run it came from, and the store page links to them.

GitHub only records build attestations for a private repository on a paid plan. Without them, the release still publishes and a reviewer checks the build by hand.

## Limiting the branch

Without a ref, the workflow can publish from any branch or tag it runs on. Set one to narrow that down: `refs/heads/main` accepts only runs on `main`, and `refs/tags/*` only runs for tags. A `*` matches anything, so `refs/heads/release/*` accepts every branch under `release/`.

## Using an environment

If you set an environment, only jobs that run in it can publish. Add required reviewers to the environment in your repository's settings and every release needs a click from one of them before it leaves GitHub, on top of Schelf's own review.

## Publishing from somewhere else

For other CI or your own computer, create a token in the app's **Settings** and use [`schelf publish`](/docs/cli). A token is scoped to one app, shown once, expires after a year and can be revoked at any time. Releases sent with a token are marked “uploaded by the developer” instead of “built on GitHub”, and reviewers see the difference.
