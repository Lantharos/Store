import BookOpen from "@lucide/svelte/icons/book-open"
import Building2 from "@lucide/svelte/icons/building-2"
import ChartLine from "@lucide/svelte/icons/chart-line"
import FileText from "@lucide/svelte/icons/file-text"
import House from "@lucide/svelte/icons/house"
import LayoutDashboard from "@lucide/svelte/icons/layout-dashboard"
import Moon from "@lucide/svelte/icons/moon"
import Plus from "@lucide/svelte/icons/plus"
import RefreshCw from "@lucide/svelte/icons/refresh-cw"
import Rocket from "@lucide/svelte/icons/rocket"
import Settings from "@lucide/svelte/icons/settings"
import Share2 from "@lucide/svelte/icons/share-2"
import ShoppingBag from "@lucide/svelte/icons/shopping-bag"
import Sun from "@lucide/svelte/icons/sun"
import SunMoon from "@lucide/svelte/icons/sun-moon"
import type { DashboardApp } from "@schelf/protocol"
import type { Component } from "svelte"
import { goto } from "$app/navigation"
import { scheme } from "../../theme/scheme.svelte.ts"
import { session } from "../api/session.svelte.ts"
import { projectTabs } from "../apps/tabs.ts"
import { projectGroups } from "../project/list/groups.ts"
import { accountSections, publisherSections, sectionAfterSwitch, settingsHref } from "../settings/sections.ts"

export interface Command {
  id: string
  label: string
  group: string
  hint?: string
  detail?: string
  icon: Component | { src: string | null; name: string }
  run: () => unknown
}

const TAB_ICONS: Record<string, Component> = {
  Releases: Rocket,
  Share: Share2,
  Updates: RefreshCw,
  Listing: FileText,
  Stats: ChartLine,
  Settings,
}

const go = (href: string) => () => goto(href)

function sectionsOf(app: DashboardApp): Command[] {
  return projectTabs(app.kind, app.listing_declared).map((tab) => ({
    id: `section:${tab.label}`,
    label: tab.label,
    group: app.name,
    icon: TAB_ICONS[tab.label] ?? LayoutDashboard,
    run: go(`/dashboard/apps/${app.id}${tab.path}`),
  }))
}

function projects(): Command[] {
  return projectGroups(session.apps).flatMap((entry) =>
    entry.apps.map((app) => ({
      id: `app:${app.id}`,
      label: app.name,
      hint: app.id,
      group: entry.label,
      icon: { src: app.icon, name: app.name },
      run: go(`/dashboard/apps/${app.id}`),
    })),
  )
}

function publishers(pathname: string): Command[] {
  return (session.account?.publishers ?? [])
    .filter((publisher) => publisher.id !== session.publisher?.id)
    .map((publisher) => ({
      id: `publisher:${publisher.id}`,
      label: `Switch to ${publisher.name}`,
      group: "Publishers",
      icon: { src: publisher.logo, name: publisher.name },
      run: () =>
        session.use(publisher.id).then(() => goto(sectionAfterSwitch(pathname, publisher) ?? "/dashboard")),
    }))
}

function pages(): Command[] {
  const settings = session.publisher ? [...publisherSections(session.publisher), ...accountSections] : []
  return [
    { id: "home", label: "Home", group: "Go to", icon: House, run: go("/dashboard") },
    ...(session.can("apps")
      ? [
          {
            id: "new-project",
            label: "New project",
            group: "Go to",
            icon: Plus,
            run: go("/dashboard/projects/new"),
          },
        ]
      : []),
    {
      id: "organisation",
      label: "New organisation",
      group: "Go to",
      icon: Building2,
      run: go("/dashboard/organisations/new"),
    },
    { id: "docs", label: "Docs", group: "Go to", icon: BookOpen, run: go("/docs") },
    { id: "store", label: "The store", group: "Go to", icon: ShoppingBag, run: go("/") },
    ...settings.map((section) => ({
      id: `settings:${section.slug}`,
      label: section.label,
      group: "Settings",
      icon: section.icon,
      run: go(settingsHref(section.slug)),
    })),
    {
      id: "light",
      label: "Light appearance",
      group: "Appearance",
      icon: Sun,
      run: () => scheme.set("light"),
    },
    { id: "dark", label: "Dark appearance", group: "Appearance", icon: Moon, run: () => scheme.set("dark") },
    {
      id: "system",
      label: "Match the system",
      group: "Appearance",
      icon: SunMoon,
      run: () => scheme.set("system"),
    },
  ]
}

export function dashboardCommands(pathname: string): Command[] {
  const current = session.apps.find((app) => pathname.startsWith(`/dashboard/apps/${app.id}`))
  return [...(current ? sectionsOf(current) : []), ...projects(), ...publishers(pathname), ...pages()]
}

function score(command: Command, words: string[]) {
  const haystack = `${command.label} ${command.hint ?? ""} ${command.group}`.toLowerCase()
  let total = 0
  for (const word of words) {
    const at = haystack.indexOf(word)
    if (at < 0) return -1
    total += at === 0 || haystack[at - 1] === " " || haystack[at - 1] === "." ? 2 : 1
  }
  return total
}

export function rank(commands: Command[], query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return commands
  return commands
    .map((command) => ({ command, score: score(command, words) }))
    .filter((entry) => entry.score >= 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.command)
}
