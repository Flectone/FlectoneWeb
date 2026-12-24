import { isPlainObject } from "./bundle-diff"
import type {
  BundlePatchOp,
  JsonRecord,
  PulseConfigBundle,
} from "./bundle-types"

export interface SessionTextureFrame {
  x: number
  y: number
  value: string
}

export interface SessionTextureData {
  lastModified?: number
  frames: SessionTextureFrame[]
}

export interface EditorSessionMeta {
  sessionId: string
  patchSecret: string
  projectVersion: string | null
  serverCore: string | null
  serverVersion: string | null
  platform: string | null
  defaultLocale: string | null
  plugins: string[]
  images: Record<string, string>
  textures: Record<string, SessionTextureData>
  authMode: "TOKEN" | "TRIAL"
  trialRemaining: number | null
  trialLimit: number | null
  expiresAt: string
}

export interface LoadedEditorSession {
  meta: EditorSessionMeta
  bundle: PulseConfigBundle
}

export interface CreatedEditorPatch {
  applyCode: string
  command: string
  expiresAt: string
}

export interface EditorPatchStatus {
  applyCode: string
  applied: boolean
  expired: boolean
  authMode: "TOKEN" | "TRIAL"
  trialRemaining: number | null
  trialLimit: number | null
}

function sanitizeClientImages(raw: unknown): Record<string, string> {
  if (!isPlainObject(raw)) return {}
  const out: Record<string, string> = {}
  for (const [key, val] of Object.entries(raw)) {
    if (
      typeof val === "string" &&
      val.startsWith("data:image/png;base64,")
    ) {
      out[key] = val
    }
  }
  return out
}

function sanitizeClientTextures(
  raw: unknown
): Record<string, SessionTextureData> {
  if (!isPlainObject(raw)) return {}
  const out: Record<string, SessionTextureData> = {}
  for (const [key, val] of Object.entries(raw)) {
    if (!isPlainObject(val) || !Array.isArray(val.frames)) continue
    const frames: SessionTextureFrame[] = []
    for (const item of val.frames) {
      if (
        isPlainObject(item) &&
        typeof item.x === "number" &&
        typeof item.y === "number" &&
        typeof item.value === "string" &&
        item.value.length > 0
      ) {
        frames.push({ x: item.x, y: item.y, value: item.value })
      }
    }
    if (frames.length > 0) {
      out[key] = {
        lastModified:
          typeof val.lastModified === "number" ? val.lastModified : undefined,
        frames,
      }
    }
  }
  return out
}

export class EditorSessionError extends Error {
  code: string
  status: number

  constructor(code: string, message: string, status: number) {
    super(message)
    this.code = code
    this.status = status
  }
}

const SESSION_STORAGE_KEY = "fp_editor_claimed_session_v2"
const inFlightClaims = new Map<string, Promise<LoadedEditorSession>>()

function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_PULSE_EDITOR_API?.trim()
  if (configured) {
    return configured.replace(/\/+$/, "")
  }
  return "/api/pulse/editor"
}

function selectFallbackBundle(
  platform: string | null | undefined,
  fallbackBundle: PulseConfigBundle,
  hytaleFallbackBundle?: PulseConfigBundle
): PulseConfigBundle {
  return platform?.toLowerCase() === "hytale" && hytaleFallbackBundle
    ? hytaleFallbackBundle
    : fallbackBundle
}

function normalizeSessionBundle(
  fallback: PulseConfigBundle,
  rawBundle: unknown
): PulseConfigBundle {
  if (!isPlainObject(rawBundle)) return fallback

  const rawLocalizations = isPlainObject(rawBundle.localizations)
    ? rawBundle.localizations
    : {}

  const cleanLocalizations: Record<string, JsonRecord> = {}
  for (const [localeKey, localeVal] of Object.entries(rawLocalizations)) {
    if (isPlainObject(localeVal)) {
      cleanLocalizations[localeKey] = localeVal
    }
  }

  const localizations = (
    Object.keys(cleanLocalizations).length > 0
      ? cleanLocalizations
      : fallback.localizations
  ) as PulseConfigBundle["localizations"]

  return {
    config: isPlainObject(rawBundle.config) ? rawBundle.config : fallback.config,
    message: isPlainObject(rawBundle.message) ? rawBundle.message : fallback.message,
    command: isPlainObject(rawBundle.command) ? rawBundle.command : fallback.command,
    integration: isPlainObject(rawBundle.integration)
      ? rawBundle.integration
      : fallback.integration,
    permission: isPlainObject(rawBundle.permission)
      ? rawBundle.permission
      : fallback.permission,
    localizations,
  }
}

function isExpired(expiresAt: string): boolean {
  if (!expiresAt) return false
  const ms = Date.parse(expiresAt)
  return Number.isFinite(ms) && ms <= Date.now()
}

function saveStoredEditorSession(session: LoadedEditorSession): void {
  if (typeof window === "undefined") return
  try {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
  } catch {}
}

export function loadStoredEditorSession(
  fallbackBundle: PulseConfigBundle,
  hytaleFallbackBundle?: PulseConfigBundle
): LoadedEditorSession | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<LoadedEditorSession>
    if (
      !parsed?.meta?.sessionId ||
      !parsed?.meta?.patchSecret ||
      isExpired(parsed.meta.expiresAt)
    ) {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY)
      return null
    }
    const base = selectFallbackBundle(
      parsed.meta.platform,
      fallbackBundle,
      hytaleFallbackBundle
    )
    return {
      meta: {
        ...parsed.meta,
        images: sanitizeClientImages(parsed.meta.images),
        textures: sanitizeClientTextures(parsed.meta.textures),
      },
      bundle: normalizeSessionBundle(base, parsed.bundle),
    }
  } catch {
    return null
  }
}

function updateStoredSessionExpiry(expiresAt: string): void {
  if (typeof window === "undefined" || !expiresAt) return
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) return
    const parsed = JSON.parse(raw) as Partial<LoadedEditorSession>
    if (!parsed?.meta) return
    parsed.meta.expiresAt = expiresAt
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(parsed))
  } catch {}
}

export function updateStoredSessionAfterApply(
  bundle: PulseConfigBundle,
  trialRemaining: number | null,
  trialLimit: number | null,
  mergedImages?: Record<string, string>
): void {
  if (typeof window === "undefined") return
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) return
    const parsed = JSON.parse(raw) as Partial<LoadedEditorSession>
    if (!parsed?.meta) return
    parsed.bundle = bundle
    parsed.meta.trialRemaining = trialRemaining
    parsed.meta.trialLimit = trialLimit
    if (mergedImages) {
      parsed.meta.images = mergedImages
    }
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(parsed))
  } catch {}
}

async function parseErrorResponse(res: Response): Promise<EditorSessionError> {
  try {
    const data = (await res.json()) as { code?: string; error?: string }
    return new EditorSessionError(
      data.code || `HTTP_${res.status}`,
      data.error || `HTTP ${res.status}`,
      res.status
    )
  } catch {
    return new EditorSessionError(
      `HTTP_${res.status}`,
      `HTTP ${res.status}`,
      res.status
    )
  }
}

export function fetchEditorSession(
  sessionId: string,
  fallbackBundle: PulseConfigBundle,
  hytaleFallbackBundle?: PulseConfigBundle
): Promise<LoadedEditorSession> {
  const existing = inFlightClaims.get(sessionId)
  if (existing) {
    return existing
  }

  const promise = (async (): Promise<LoadedEditorSession> => {
    const res = await fetch(
      `${getApiBaseUrl()}/sessions/${encodeURIComponent(sessionId)}`,
      {
        method: "GET",
        headers: { Accept: "application/json" },
        cache: "no-store",
      }
    )

    if (!res.ok) {
      throw await parseErrorResponse(res)
    }

    const data = (await res.json()) as {
      sessionId: string
      patchSecret?: string
      projectVersion?: string | null
      serverCore?: string | null
      serverVersion?: string | null
      platform?: string | null
      defaultLocale?: string | null
      plugins?: string[]
      images?: Record<string, string>
      textures?: Record<string, SessionTextureData>
      authMode?: string
      trialRemaining?: number | null
      trialLimit?: number | null
      bundle?: unknown
      expiresAt?: string
    }

    const effectiveFallback = selectFallbackBundle(
      data.platform,
      fallbackBundle,
      hytaleFallbackBundle
    )

    const loaded: LoadedEditorSession = {
      meta: {
        sessionId: data.sessionId || sessionId,
        patchSecret: data.patchSecret || "",
        projectVersion: data.projectVersion ?? null,
        serverCore: data.serverCore ?? null,
        serverVersion: data.serverVersion ?? null,
        platform: data.platform ?? null,
        defaultLocale: data.defaultLocale ?? null,
        plugins: Array.isArray(data.plugins) ? data.plugins : [],
        images: sanitizeClientImages(data.images),
        textures: sanitizeClientTextures(data.textures),
        authMode: data.authMode === "TOKEN" ? "TOKEN" : "TRIAL",
        trialRemaining:
          typeof data.trialRemaining === "number" ? data.trialRemaining : null,
        trialLimit: typeof data.trialLimit === "number" ? data.trialLimit : null,
        expiresAt: data.expiresAt || "",
      },
      bundle: normalizeSessionBundle(effectiveFallback, data.bundle),
    }

    saveStoredEditorSession(loaded)
    return loaded
  })()

  inFlightClaims.set(sessionId, promise)
  promise
    .finally(() => {
      setTimeout(() => inFlightClaims.delete(sessionId), 2000)
    })
    .catch(() => {})

  return promise
}

export async function heartbeatEditorSession(
  sessionId: string,
  patchSecret: string
): Promise<{ sessionId: string; expiresAt: string }> {
  const res = await fetch(
    `${getApiBaseUrl()}/sessions/${encodeURIComponent(sessionId)}/heartbeat`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "X-Patch-Secret": patchSecret,
      },
    }
  )

  if (!res.ok) {
    throw await parseErrorResponse(res)
  }

  const data = (await res.json()) as { sessionId: string; expiresAt: string }
  if (data.expiresAt) {
    updateStoredSessionExpiry(data.expiresAt)
  }
  return data
}

export async function createEditorPatch(
  sessionId: string,
  patchSecret: string,
  operations: BundlePatchOp[],
  images?: Record<string, string>
): Promise<CreatedEditorPatch> {
  const hasImages = Boolean(images && Object.keys(images).length > 0)
  const res = await fetch(
    `${getApiBaseUrl()}/sessions/${encodeURIComponent(sessionId)}/patch`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-Patch-Secret": patchSecret,
      },
      body: JSON.stringify({
        operations: operations.map(({ file, op, path, value }) => ({
          file,
          op,
          path,
          ...(value !== undefined ? { value } : {}),
        })),
        ...(hasImages ? { images } : {}),
      }),
    }
  )

  if (!res.ok) {
    throw await parseErrorResponse(res)
  }

  const data = (await res.json()) as CreatedEditorPatch
  return {
    applyCode: data.applyCode,
    command: data.command || `/fp editor apply ${data.applyCode}`,
    expiresAt: data.expiresAt || "",
  }
}

export async function fetchEditorPatchStatus(
  sessionId: string,
  patchSecret: string,
  applyCode: string
): Promise<EditorPatchStatus> {
  const res = await fetch(
    `${getApiBaseUrl()}/sessions/${encodeURIComponent(sessionId)}/patches/${encodeURIComponent(applyCode)}/status`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        "X-Patch-Secret": patchSecret,
      },
      cache: "no-store",
    }
  )

  if (!res.ok) {
    throw await parseErrorResponse(res)
  }

  const data = (await res.json()) as {
    applyCode?: string
    applied?: boolean
    expired?: boolean
    authMode?: string
    trialRemaining?: number | null
    trialLimit?: number | null
  }

  return {
    applyCode: data.applyCode || applyCode,
    applied: Boolean(data.applied),
    expired: Boolean(data.expired),
    authMode: data.authMode === "TOKEN" ? "TOKEN" : "TRIAL",
    trialRemaining:
      typeof data.trialRemaining === "number" ? data.trialRemaining : null,
    trialLimit: typeof data.trialLimit === "number" ? data.trialLimit : null,
  }
}
