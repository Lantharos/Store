export const DOC_SECTIONS = [
  { title: "Start here", pages: ["getting-started", "host-your-releases", "terminal", "app-ids"] },
  {
    title: "Your app",
    pages: ["store-page", "permissions", "sabine-apps", "appimages", "luft-extensions", "closed-source-apps"],
  },
  {
    title: "Releases",
    pages: [
      "publish-action",
      "trusted-publishing",
      "manual-uploads",
      "channels",
      "rollouts",
      "stopping-a-release",
    ],
  },
  {
    title: "Downloads and updates",
    pages: [
      "download-links",
      "update-feeds",
      "systems-and-parts",
      "command-line-tools",
      "custom-domains",
      "moving-to-a-new-framework",
      "moving-from-github-releases",
    ],
  },
  { title: "Publishers", pages: ["organisations", "verification"] },
  { title: "Reference", pages: ["schelf-toml", "listing-toml", "cli", "links-and-feeds"] },
  { title: "Policies", pages: ["review-guidelines", "faq"] },
] as const

export const DOC_ORDER: string[] = DOC_SECTIONS.flatMap((section) => section.pages)

export const docHref = (slug: string) => (slug === "getting-started" ? "/docs" : `/docs/${slug}`)
