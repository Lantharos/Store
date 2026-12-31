import type { LayoutServerLoadEvent } from "./$types"

export const load = ({ locals }: LayoutServerLoadEvent) => ({ system: locals.system })
