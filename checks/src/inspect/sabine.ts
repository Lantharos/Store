import { readFile } from "node:fs/promises"
import { parseSabineVersion, type SabineVersion } from "@schelf/protocol"
import { parse } from "smol-toml"
import type { TreeFile } from "./tree.ts"

export const SABINE_MANIFEST = /(^|\/)resources\/Sabine\.toml$/

const newer = (left: SabineVersion, right: SabineVersion) =>
  left.major > right.major || (left.major === right.major && left.build > right.build)

/** The newest of the Sabine versions these labels name. */
export function newestSabine(labels: (string | null)[]) {
  return labels.reduce<string | null>(
    (newest, label) =>
      label && (!newest || newer(parseSabineVersion(label), parseSabineVersion(newest))) ? label : newest,
    null,
  )
}

/** The Sabine a bundle was built for, as the `[app] sabine` of its Sabine.toml says. */
export async function builtFor(files: TreeFile[]) {
  const manifests = files.filter((file) => SABINE_MANIFEST.test(file.path))
  const labels = await Promise.all(
    manifests.map(async (file) => {
      const app = parse(await readFile(file.absolute, "utf8")).app as { sabine?: unknown } | undefined
      return typeof app?.sabine === "string" ? app.sabine : null
    }),
  )
  return newestSabine(labels)
}
