export interface AdminEditorToken {
  id: number
  tokenPrefix: string
  label: string | null
  discordUserId: string | null
  maxServers: number
  boundServerCount: number
  boundServers: string[]
  valid: boolean
  expired: boolean
  expiresAt: string | null
  createdAt: string
  lastUsedAt: string | null
}

export interface CreateEditorTokenResponse {
  token: string
  metadata: AdminEditorToken
}

export interface AdminEditorTrial {
  id: number
  serverUuid: string
  firstIp: string | null
  lastIp: string | null
  usedApplies: number
  maxApplies: number
  remainingApplies: number
  valid: boolean
  createdAt: string
  lastUsedAt: string | null
}

export interface AdminAddon {
  id: number
  name: string
  author: string | null
  avatarUrl: string | null
  descriptionRu: string
  descriptionEn: string
  projectUrl: string | null
  valid: boolean
}

export class AdminApiError extends Error {
  status: number
  retryAfter?: number

  constructor(message: string, status: number, retryAfter?: number) {
    super(message)
    this.status = status
    this.retryAfter = retryAfter
  }
}

async function adminFetch<T>(
  path: string,
  init: { method?: string; body?: unknown } = {}
): Promise<T> {
  const res = await fetch(path, {
    method: init.method ?? "GET",
    credentials: "same-origin",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      "X-Requested-With": "FlectoneAdmin",
      ...(init.body !== undefined
        ? { "Content-Type": "application/json" }
        : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  })

  const data = (await res.json().catch(() => ({}))) as {
    error?: string
    retryAfter?: number
  }

  if (!res.ok) {
    throw new AdminApiError(
      data.error || `HTTP ${res.status}`,
      res.status,
      typeof data.retryAfter === "number" ? data.retryAfter : undefined
    )
  }

  return data as T
}

export async function loginAdmin(password: string, totp?: string) {
  return adminFetch<{ authenticated: boolean; expiresAt: string }>(
    "/api/pulse-admin/auth/login",
    {
      method: "POST",
      body: { password, totp: totp ?? "" },
    }
  )
}

export async function logoutAdmin() {
  return adminFetch<{ authenticated: boolean }>(
    "/api/pulse-admin/auth/logout",
    { method: "POST" }
  )
}

export async function fetchAdminTokens(discordUserId?: string) {
  const q = discordUserId?.trim()
    ? `?discordUserId=${encodeURIComponent(discordUserId.trim())}`
    : ""
  return adminFetch<AdminEditorToken[]>(`/api/pulse-admin/tokens${q}`)
}

export async function createAdminToken(payload: {
  label?: string | null
  discordUserId?: string | null
  maxServers?: number
  expiresAt?: string | null
  validDays?: number | null
}) {
  return adminFetch<CreateEditorTokenResponse>("/api/pulse-admin/tokens", {
    method: "POST",
    body: payload,
  })
}

export async function updateAdminToken(
  id: number,
  payload: {
    label?: string | null
    discordUserId?: string | null
    maxServers?: number
    expiresAt?: string | null
    clearExpiration?: boolean
    valid?: boolean
  }
) {
  return adminFetch<AdminEditorToken>(`/api/pulse-admin/tokens?id=${id}`, {
    method: "PATCH",
    body: payload,
  })
}

export async function fetchAdminTrials() {
  return adminFetch<AdminEditorTrial[]>("/api/pulse-admin/trials")
}

export async function updateAdminTrial(
  id: number,
  payload: {
    usedApplies?: number
    maxApplies?: number
    valid?: boolean
  }
) {
  return adminFetch<AdminEditorTrial>(`/api/pulse-admin/trials?id=${id}`, {
    method: "PATCH",
    body: payload,
  })
}

export async function fetchAdminAddons() {
  return adminFetch<AdminAddon[]>("/api/pulse-admin/addons")
}

export async function createAdminAddon(payload: {
  name: string
  author?: string | null
  avatarUrl?: string | null
  descriptionRu: string
  descriptionEn: string
  projectUrl?: string | null
  valid?: boolean
}) {
  return adminFetch<AdminAddon>("/api/pulse-admin/addons", {
    method: "POST",
    body: payload,
  })
}

export async function updateAdminAddon(
  id: number,
  payload: {
    name: string
    author?: string | null
    avatarUrl?: string | null
    descriptionRu: string
    descriptionEn: string
    projectUrl?: string | null
    valid?: boolean
  }
) {
  return adminFetch<AdminAddon>(`/api/pulse-admin/addons?id=${id}`, {
    method: "PUT",
    body: payload,
  })
}

export async function setAdminAddonValid(id: number, valid: boolean) {
  return adminFetch<AdminAddon>(`/api/pulse-admin/addons?id=${id}`, {
    method: "PATCH",
    body: { valid },
  })
}

export async function copyToClipboard(text: string): Promise<void> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return
    } catch {}
  }
  const textarea = document.createElement("textarea")
  textarea.value = text
  textarea.style.position = "fixed"
  textarea.style.opacity = "0"
  document.body.appendChild(textarea)
  textarea.focus()
  textarea.select()
  document.execCommand("copy")
  document.body.removeChild(textarea)
}
