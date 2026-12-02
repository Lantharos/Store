import { env } from "cloudflare:workers"

const API = "https://api.github.com"

export class GitHubError extends Error {
  constructor(
    readonly status: number,
    path: string,
  ) {
    super(`GitHub answered ${status} for ${path}`)
  }
}

export async function github<T>(path: string, init: RequestInit & { token?: string | null } = {}) {
  const token = init.token === undefined ? env.GITHUB_TOKEN || null : init.token
  const headers = new Headers(init.headers)
  headers.set("accept", "application/vnd.github+json")
  headers.set("x-github-api-version", "2022-11-28")
  headers.set("user-agent", "schelf.store")
  if (token) headers.set("authorization", `Bearer ${token}`)
  const response = await fetch(`${API}${path}`, { ...init, headers })
  if (!response.ok) throw new GitHubError(response.status, path)
  return (response.status === 204 ? null : await response.json()) as T
}

export async function maybeGithub<T>(path: string, init: RequestInit & { token?: string | null } = {}) {
  try {
    return await github<T>(path, init)
  } catch (error) {
    if (error instanceof GitHubError && error.status === 404) return null
    throw error
  }
}

export interface Repository {
  id: number
  full_name: string
  private: boolean
  fork: boolean
  default_branch: string
  owner: { id: number; login: string; type: "User" | "Organization" }
}

export function repository(fullName: string, token?: string | null) {
  return maybeGithub<Repository>(`/repos/${fullName}`, { token })
}

export function githubUser(login: string) {
  return maybeGithub<{ id: number; login: string }>(`/users/${encodeURIComponent(login)}`)
}

export async function visibleRepository(fullName: string, personal: string | undefined) {
  const found = await repository(fullName, personal)
  return personal || !found?.private ? found : null
}

export interface TrustableRepository {
  name: string
  id: string | null
  ownerId: string | null
}

async function ownsOrBelongsTo(owner: string, account: { login: string; token: string }) {
  if (owner.toLowerCase() === account.login.toLowerCase()) return true
  const organizations = await github<{ login: string }[]>("/user/orgs?per_page=100", { token: account.token })
  return organizations.some((organization) => organization.login.toLowerCase() === owner.toLowerCase())
}

export async function trustableRepository(
  fullName: string,
  account: { login: string; token: string } | null,
): Promise<TrustableRepository | null> {
  const found = await visibleRepository(fullName, account?.token)
  if (found) return { name: found.full_name, id: String(found.id), ownerId: String(found.owner.id) }
  const [owner] = fullName.split("/")
  if (!account || !owner || !(await ownsOrBelongsTo(owner, account))) return null
  return { name: fullName, id: null, ownerId: null }
}
