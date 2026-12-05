import type { Updater } from "@schelf/protocol"

export const FRAMEWORKS: { updater: Updater; title: string; text: string }[] = [
  { updater: "sabine", title: "Sabine", text: "Sabine's own updates, signed by Schelf." },
  { updater: "electron", title: "electron-updater", text: "For Electron apps, from latest.yml." },
  { updater: "tauri", title: "Tauri's updater", text: "For Tauri apps, from a signed JSON feed." },
]

export const frameworkName = (updater: Updater | null) =>
  updater ? FRAMEWORKS.find((framework) => framework.updater === updater)!.title : "Downloads only"
