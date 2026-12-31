---

title: listing.toml
description: Every key of listing.toml, the file that holds your store page.
---

`listing.toml` lives in the folder `listing` names in [schelf.toml](/docs/schelf-toml), usually `store/`, with the icon and screenshots beside it. Paths in it are relative to that folder. Unknown keys are errors. Editors that read JSON Schema complete and check it from the `#:schema` line, against [schelf.store/schemas/listing.toml.json](/schemas/listing.toml.json). How to use it is in [Your store page](/docs/store-page).

```toml
#:schema https://schelf.store/schemas/listing.toml.json
name = "Notes"
summary = "Notes that stay out of your way"
description = "Plain paragraphs and lists. Links and **bold** work."
keywords = ["notes", "markdown"]
categories = ["Office", "Utility"]
homepage = "https://example.com/notes"
support = "https://example.com/notes/help"
privacy_url = "https://example.com/privacy"
content_rating = "oars-1.1"
brand_color = "#3e6b4f"
icon = "icon.svg"
screenshots = ["screenshots/editor.png", { file = "screenshots/dark.png", caption = "In the dark", platform = "macos-aarch64" }]
listed = true

[translations.de]
summary = "Notizen, die nicht im Weg sind"
```

## Keys

| Key              | Values                                                                   | What it is                                                                                                                                                                                |
| ---------------- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`           | Required, up to 60 characters                                            | The app's name.                                                                                                                                                                           |
| `summary`        | Required, up to 120 characters                                           | One line on what the app does.                                                                                                                                                            |
| `description`    | Up to 10,000 characters                                                  | The page's text: plain paragraphs and lists, with links and **bold**.                                                                                                                     |
| `keywords`       | Up to 20, each up to 40 characters                                       | More words people might search for.                                                                                                                                                       |
| `categories`     | Up to 4, each up to 40 characters                                        | The first is your primary category, shown under the name and in lists.                                                                                                                    |
| `homepage`       | A web address                                                            | Shown on the page.                                                                                                                                                                        |
| `support`        | A web address                                                            | Where people get help.                                                                                                                                                                    |
| `privacy_url`    | A web address                                                            | Your privacy policy.                                                                                                                                                                      |
| `content_rating` | An OARS rating, like `oars-1.1`                                          | Shown on the page.                                                                                                                                                                        |
| `brand_color`    | `#rrggbb`                                                                | Shown behind the app when it's featured.                                                                                                                                                  |
| `icon`           | A path                                                                   | Square SVG, or square PNG, JPEG or WebP of at least 256 pixels, up to 8 MB.                                                                                                               |
| `screenshots`    | Up to 8 paths, or tables with `file`, `caption`, `platform` and `scheme` | In the order they're shown. PNG, JPEG or WebP, at least 640 pixels on each side; captions up to 200 characters. `scheme` is `light` or `dark`, for a pair showing the same thing in both. |
| `video`          | A path                                                                   | Plays without sound, over and over, when the app is featured. WebM (VP8, VP9 or AV1), up to 30 seconds and 8 MB, 360 to 1920 pixels on each side.                                         |
| `listed`         | `true` or `false` (the default)                                          | `true` asks for the project to be in the catalog, search and Schelf on Luft; `false` takes it out, or withdraws the request. See [being listed](/docs/store-page#being-listed).           |
| `indexed`        | `true` or `false` (the default)                                          | Lets search engines show an unlisted project's page.                                                                                                                                      |

`schelf check` warns, without failing, when the description, icon, categories, homepage or support link is missing, or there are fewer than two screenshots.

## `[translations.<language>]`

The page in another language, keyed by a language code like `de` or `pt-BR`. Each table takes `name`, `summary`, `description` and `keywords`; anything left out falls back to English.

```toml
[translations.pt-BR]
name = "Notas"
summary = "Notas que não atrapalham"
```
