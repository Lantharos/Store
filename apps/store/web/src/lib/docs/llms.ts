import { STORE_ORIGIN } from "@schelf/protocol"
import { docMarkdown, docPage } from "../content/docs.ts"
import { DOC_ORDER, DOC_SECTIONS } from "./nav.ts"

const SUMMARY =
  "Schelf hosts app releases and lists apps in the Schelf store and on Luft: download links that pick the right file, update feeds for Sabine, electron-updater and Tauri, and releases sent from GitHub Actions without secrets."

const INTRO = `Everything is done with the \`schelf\` command (\`bunx schelf\`) in the app's repository. Coding agents can install the Schelf skill with \`npx skills add schelf.store\`. Every page below is Markdown; [llms-full.txt](${STORE_ORIGIN}/llms-full.txt) has all of them in one file.`

const markdownHref = (slug: string | undefined, anchor = "") =>
  `${STORE_ORIGIN}/docs/${slug ?? "getting-started"}.md${anchor}`

const absolute = (markdown: string) =>
  markdown
    .replace(
      /\]\(\/docs(?:\/([a-z0-9-]+))?(#[a-z0-9-]+)?\)/g,
      (_, slug, anchor) => `](${markdownHref(slug, anchor)})`,
    )
    .replaceAll("](/", `](${STORE_ORIGIN}/`)

export function docAsMarkdown(slug: string) {
  const page = docPage(slug)
  const body = docMarkdown(slug)
  return page && body && `# ${page.title}\n\n> ${page.description}\n\n${absolute(body)}\n`
}

export function llmsIndex() {
  const sections = DOC_SECTIONS.map(({ title, pages }) => {
    const links = pages.map((slug) => {
      const page = docPage(slug)!
      return `- [${page.title}](${markdownHref(slug)}): ${page.description}`
    })
    return `## ${title}\n\n${links.join("\n")}`
  })
  return `# Schelf\n\n> ${SUMMARY}\n\n${INTRO}\n\n${sections.join("\n\n")}\n`
}

export function llmsFull() {
  return `# Schelf\n\n> ${SUMMARY}\n\n${DOC_ORDER.map(docAsMarkdown).join("\n")}`
}
