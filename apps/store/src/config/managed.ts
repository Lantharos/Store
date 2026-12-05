import { fail } from "../lib/http.ts"
import type { AppRow } from "../signing/records.ts"

const governing = (app: AppRow, file: string | null | undefined) => (app.filesIgnored ? null : (file ?? null))

export const listingFileOf = (app: AppRow) => governing(app, app.configFiles?.listing_toml)

export function refuseIfListingInFiles(app: AppRow) {
  const file = listingFileOf(app)
  if (file) fail(409, `The listing is set in ${file}; change it there and run schelf apply`)
}

export function refuseIfSetInFiles(app: AppRow) {
  const file = governing(app, app.configFiles?.schelf_toml)
  if (file) fail(409, `This is set in ${file}; change it there and run schelf apply`)
}
