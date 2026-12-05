export const SKILL_COMMAND = "npx skills add schelf.store"

export type AgentGoal = "store" | "hosting"

export const AGENT_PROMPTS: Record<AgentGoal, { label: string; text: string }> = {
  store: {
    label: "List it in the store",
    text: `List this app on schelf.store. Get the Schelf skill with \`${SKILL_COMMAND}\` and follow it.`,
  },
  hosting: {
    label: "Releases and updates",
    text: `Use schelf.store for this app's releases, download links and updates. Get the Schelf skill with \`${SKILL_COMMAND}\` and follow it.`,
  },
}
