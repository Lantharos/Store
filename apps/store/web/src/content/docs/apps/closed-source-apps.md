---

title: Closed-source apps
description: Schelf hosts and lists apps whose source isn't public, and says so plainly.
---

Your app doesn't have to be open source to be on Schelf. Pick **Closed source** when you make the project, or say so in [schelf.toml](/docs/schelf-toml), leaving out `licence`:

```toml
distribution = "proprietary"
```

You can publish from a private repository's GitHub Actions or [upload releases](/docs/manual-uploads) yourself.

## What changes

- **The page says "Closed source"** where an open-source app shows its licence and repository.
- **The checks look at the build, not the code.** Every file is scanned for malware and opened up to see what it contains and what it does. There's no source to compare between releases and no licence to check.
- **The repository stays private.** Schelf only needs to know which workflow is allowed to publish; it doesn't read your code.

Licence checks apply only to open-source projects. Schelf reads the licence from the repository and the build, and checks it against the OSI and FSF lists. An open-source project without a licence is treated as closed source, including for [listing](/docs/store-page#being-listed).

## Listing a closed-source app

Anyone can host a closed-source app unlisted. Listing one in the store needs a [verified publisher](/docs/verification), since there's no code for anyone to read: an unverified publisher's closed-source app starts unlisted, and you can [ask to list it](/docs/store-page#being-listed) once you're verified. The reviewer looks at the app as it runs, and the listing says it's closed source.

If a publisher stops being verified, its listed apps that don't meet the licence rule become unlisted. Their links and updates keep working.
