import schelf from "../../content/skills/schelf/SKILL.md?raw"

export const SKILL_MD = schelf

const DESCRIPTION = schelf.match(/^description: (.+)$/m)![1]!

async function sha256(text: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("")
}

export async function skillsIndex() {
  return {
    $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
    skills: [
      {
        name: "schelf",
        type: "skill-md",
        description: DESCRIPTION,
        url: "schelf/SKILL.md",
        digest: `sha256:${await sha256(schelf)}`,
      },
    ],
  }
}
