import { eq } from "drizzle-orm"
import { describe, expect, test } from "vitest"
import { db, schema } from "../../src/db/client.ts"
import { randomId } from "../../src/lib/ids.ts"
import { acceptChecks } from "../../src/releases/checks.ts"
import { publisherWithApp } from "../fixtures.ts"

async function checkingSabineRelease() {
  const { appId } = await publisherWithApp()
  const id = randomId()
  await db.insert(schema.release).values({
    id,
    appId,
    version: "1.0.0",
    origin: "oidc",
    format: "sabine",
    updater: "sabine",
    manifest: "",
    requires: {},
    status: "checking",
  })
  await db.insert(schema.artifact).values({
    id: randomId(),
    releaseId: id,
    name: "notes-1.0.0-portable-linux-x86_64.tar.zst",
    platform: "linux-x86_64",
    format: "sabine",
    kind: "archive",
    key: `apps/${appId}/1.0.0/linux-x86_64/notes.tar.zst`,
    size: 10,
    sha256: "a".repeat(64),
  })
  return id
}

const passed = [{ name: "malware" as const, status: "passed" as const, summary: "Nothing" }]
const release = async (id: string) =>
  (await db.query.release.findFirst({ where: eq(schema.release.id, id) }))!

describe("a Sabine release's checks", () => {
  test("record the Sabine its bundles were built for", async () => {
    const id = await checkingSabineRelease()
    await acceptChecks(id, { checks: passed, sabine: "0.121", facts: {} })
    expect((await release(id)).requires.sabine).toBe("0.121")
  })

  test("fail it when no bundle says which Sabine it was built for", async () => {
    const id = await checkingSabineRelease()
    expect(await acceptChecks(id, { checks: passed, sabine: null, facts: {} })).toBe("failed")
  })
})
