---

title: App ids and namespaces
description: Every app on Schelf has a reverse-DNS id under a namespace you've proven is yours.
---

Your app id is the same one your app already uses in `Sabine.toml`, its AppStream file and its desktop entry: a reversed domain followed by the app's name, like `com.lantharos.Wren` or `io.github.alice.Notes`. It has at least three parts, and it never changes after your first approved release, so pick one you're happy to keep.

## Proving a namespace

You can publish ids under any namespace you've proven, and every id needs one. There are three ways to prove it.

| Namespace                                        | How you prove it                                                                                    |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| `io.github.<you>`                                | Sign in with that GitHub account. It's instant.                                                     |
| `io.github.<organisation>`                       | Sign in with a GitHub account that's an owner of the organisation.                                  |
| `com.example`, `org.example`, any domain you own | A DNS TXT record on `example.com`, or a file at `https://example.com/.well-known/schelf-store.txt`. |

For a domain, the dashboard and `schelf init` give you a token, `schelf-verify=…`. Add it as a TXT record on the domain itself:

```sh
example.com.  TXT  "schelf-verify=…"
```

Or put it in the file at `https://example.com/.well-known/schelf-store.txt`. Then press **Check again** in the dashboard, or run `schelf namespace verify com.example`. DNS can take a few minutes to reach us.

A subdomain only proves its own reversed name: proving `notes.example.com` gives you `com.example.notes.*`, not all of `com.example`.

A namespace belongs to the publisher that proves it. Prove it while you're publishing as your [organisation](/docs/organisations), and every app under it can belong to that organisation. Once it's proven, no other publisher can claim it.

From the terminal, `schelf namespace list`, `claim <prefix>`, `verify <prefix> [--method dns|well-known|github]` and `release <prefix>` do the same.

## Keeping it

Schelf checks a domain proof again every 30 days. If the record or file is gone, the namespace stops counting as proven: your apps stay listed, but new releases fail the namespace check until you put the proof back and check again.

## Names that are taken

- One app per id, and ids don't care about case.
- If someone is using your name or your trademark, [tell us](/legal/contact). Trademark holders win over whoever came first.
- Forks are welcome under their own id and a name that doesn't pass for the original.
