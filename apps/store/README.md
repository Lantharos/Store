# store

The `schelf` Worker: the API in `src/` (publishing, checks, review, signing, downloads on `dl.schelf.store`, search, the dashboard API and the Pult back office) and the SvelteKit site in `web/` (storefront, app pages, docs, dashboard). It serves `schelf.store`, `dl.schelf.store` and projects' own domains. Pages read from the API in process.

## Run it

```sh
cp .dev.vars.example .dev.vars   # fill in at least the first four
bun run db:migrate
bun run dev
bun run test
```

`bun run dev` builds the site once, then runs the Worker on port 8787 and the site with hot reload on port 5174, which is the one to open.

`STORE_HYBRID_SIGNING_KEY` is 64 random bytes in base64, an Ed25519 seed followed by an ML-DSA-65 seed, and `SEALING_KEY` 32 random bytes in base64. Locally, also set `ROOT_PUBLIC_KEY` to a root of your own and sign store keys with it (`scripts/store-keys.ts init`), since the store only signs with keys its root vouches for.

## Deploy

```sh
bun run deploy
```

It builds the Pult definitions and the site, applies D1 migrations and deploys. The Worker sends its definitions to Pult itself the first time it runs a new version, using its `PULT_KEY` secret. Lantharos's own listings come from `OWNER_EMAIL=… bun scripts/seed-lantharos.ts --remote`, which finds every app and extension in Luft with a `schelf.toml` and takes its text, categories, links, colour and screenshots from its `store/listing.toml`; the store signs them on its next hourly run.

`bun scripts/signatures.ts check` verifies every signed file and feed in the bucket against the root. Before a key change, `plan <trust-out> <store key .pub>` checks the newly signed store keys and lists what re-signing everything would rewrite.

## Pult

Review, rollouts, pulling apps and key rotation all happen in Pult, in the `schelf` project with `dev` and `prod` environments. Each environment's origin is where the Worker runs (`https://schelf.store` for prod); Pult calls `/api/ops`. Put the prod key in the `PULT_KEY` secret.

Mail to the store's addresses arrives through Cloudflare Email Routing. The rule for each address and the catch-all are listed in `cloudflare.config.ts`, and deploying points them at this Worker's `email` handler. See [Email](../../docs/review.md#email).

## Secrets

Set with `cf workers secrets update <name> --worker schelf`.

| Secret                                     | What it is                                                                                                                                   |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `BETTER_AUTH_SECRET`                       | Random string for sessions.                                                                                                                  |
| `UPLOAD_SECRET`                            | Random string that signs upload tokens.                                                                                                      |
| `STORE_HYBRID_SIGNING_KEY`                 | The store signing key (Ed25519 and ML-DSA-65 seeds, base64). Its public half must be in `trust/v1/store-keys.json`.                          |
| `SEALING_KEY`                              | 32 random bytes in base64 that seal store keys made for a rotation.                                                                          |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | GitHub OAuth app for signing in, callback `https://schelf.store/api/auth/callback/github`.                                                   |
| `GITHUB_TOKEN`                             | Fine-grained token with Contents read and write on Lantharos/Store, to start the checks workflow. Without it releases go straight to review. |
| `ANALYTICS_TOKEN`                          | API token with Account Analytics Read, for the nightly download counts.                                                                      |
| `PULT_KEY`                                 | The `schelf` project's Pult key. Without it nothing reaches Pult.                                                                            |
| `CUSTOM_HOSTNAMES_TOKEN`                   | API token with SSL and Certificates Edit on the schelf.store zone, to connect custom domains. Without it they're proven but wait.            |

## Custom domains

Projects' own domains are Cloudflare for SaaS custom hostnames on the schelf.store zone (100 included, then $0.10 each a month). Once per zone: a proxied `AAAA domains.schelf.store 100::` record set as the fallback origin under **SSL/TLS → Custom Hostnames**, and the `CUSTOM_HOSTNAMES_TOKEN` secret. The Worker's `*/*` route takes the domains' traffic.

## Store keys

`scripts/store-keys.ts` signs `trust/v1/store-keys.json` with the root key: `init` for the first key, `add` to rotate in a new one, `revoke` to drop a leaked one, `renew` to sign the same keys again with a newer serial. A new key comes from Prepare a new store key in Pult, and the signed file goes live with Publish store keys, which also re-signs everything.
