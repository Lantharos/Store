import { SvelteSet } from "svelte/reactivity"

const KEY = "schelf:collapsed-groups"

function stored(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]")
  } catch {
    return []
  }
}

export const collapsed = new SvelteSet<string>(stored())

export function toggleGroup(group: string) {
  if (!collapsed.delete(group)) collapsed.add(group)
  localStorage.setItem(KEY, JSON.stringify([...collapsed]))
}
