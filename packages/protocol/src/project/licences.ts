export const OSI_LICENCES = new Set([
  "0BSD",
  "AGPL-3.0",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "BSL-1.0",
  "EUPL-1.2",
  "GPL-2.0",
  "GPL-3.0",
  "ISC",
  "LGPL-2.1",
  "LGPL-3.0",
  "MIT",
  "MPL-2.0",
  "Unlicense",
  "Zlib",
])
export const FSF_LICENCES = new Set([
  "AGPL-3.0",
  "Apache-2.0",
  "BSD-3-Clause",
  "BSL-1.0",
  "CC0-1.0",
  "EUPL-1.2",
  "GPL-2.0",
  "GPL-3.0",
  "ISC",
  "LGPL-2.1",
  "LGPL-3.0",
  "MIT",
  "MPL-2.0",
  "Unlicense",
  "Zlib",
  "BSD-2-Clause",
])

export const baseLicence = (spdx: string) => spdx.replace(/-(only|or-later)$/, "").replace(/\+$/, "")

export function licenceIds(expression: string) {
  return expression
    .split(/\s+(?:AND|OR|WITH)\s+|[()]/i)
    .map((part) => part.trim())
    .filter(Boolean)
}

export function osiLicence(expression: string | null) {
  const ids = expression ? licenceIds(expression).map(baseLicence) : []
  return ids.length > 0 && ids.every((id) => OSI_LICENCES.has(id))
}

export const licencedInBoth = (declared: string | null, repository: string | null) =>
  osiLicence(declared) && repository !== null && licenceIds(declared!).map(baseLicence).includes(repository)
