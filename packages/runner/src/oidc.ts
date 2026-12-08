import { OIDC_AUDIENCE } from "@schelf/protocol"
import { request } from "./http.ts"

export async function githubOidcToken(audience = OIDC_AUDIENCE) {
  const { ACTIONS_ID_TOKEN_REQUEST_URL: address, ACTIONS_ID_TOKEN_REQUEST_TOKEN: token } = process.env
  if (!address || !token)
    throw new Error("GitHub hands out identity tokens only to jobs with permissions: id-token: write")
  const url = new URL(address)
  url.searchParams.set("audience", audience)
  return (await request<{ value: string }>(url.href, { token })).value
}
