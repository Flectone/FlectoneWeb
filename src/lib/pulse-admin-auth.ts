import crypto from "node:crypto"
import { cookies, headers } from "next/headers"
import { NextResponse } from "next/server"
import { checkRateLimit, getClientIp } from "./rate-limit"

export const ADMIN_COOKIE_NAME = "fp_admin_session"
export const ADMIN_CSRF_HEADER = "x-requested-with"
export const ADMIN_CSRF_VALUE = "FlectoneAdmin"

const SESSION_TTL_SECONDS = 8 * 60 * 60
const TOTP_STEP_SECONDS = 30
const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"

const revokedJtis = new Map<string, number>()
const usedTotpCodes = new Map<string, number>()

export interface AdminSessionPayload {
  sub: "admin"
  jti: string
  iat: number
  exp: number
  ua: string
}

export const SECURITY_HEADERS: Record<string, string> = {
  "Cache-Control": "no-store, no-cache, must-revalidate, private",
  Pragma: "no-cache",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
}

export function adminJson(
  data: unknown,
  status = 200,
  extraHeaders?: Record<string, string>
): NextResponse {
  return NextResponse.json(data, {
    status,
    headers: {
      ...SECURITY_HEADERS,
      ...extraHeaders,
    },
  })
}

export function isAdminAuthConfigured(): boolean {
  const hash = process.env.PULSE_ADMIN_PASSWORD_HASH?.trim()
  const plain = process.env.PULSE_ADMIN_PASSWORD?.trim()
  const backendToken = getBackendAdminToken()
  return Boolean((hash || plain) && backendToken)
}

export function isTotpEnabled(): boolean {
  return Boolean(process.env.PULSE_ADMIN_TOTP_SECRET?.trim())
}

export function getBackendBaseUrl(): string {
  const configured = process.env.PULSE_ADMIN_BACKEND_URL?.trim()
  if (configured) {
    return configured.replace(/\/+$/, "")
  }
  return "http://127.0.0.1:8080"
}

export function getBackendAdminToken(): string {
  return (
    process.env.PULSE_ADMIN_BACKEND_TOKEN?.trim() ||
    process.env.EDITOR_ADMIN_TOKEN?.trim() ||
    process.env.ADDONS_ADMIN_TOKEN?.trim() ||
    ""
  )
}

function getSessionSigningKey(): Buffer {
  const explicit = process.env.PULSE_ADMIN_SESSION_SECRET?.trim()
  if (explicit) {
    return crypto.createHash("sha256").update(explicit, "utf8").digest()
  }
  const fallbackSeed =
    process.env.PULSE_ADMIN_PASSWORD_HASH?.trim() ||
    process.env.PULSE_ADMIN_PASSWORD?.trim() ||
    ""
  return crypto
    .createHmac("sha256", "flectone-pulse-admin-session-key-v1")
    .update(fallbackSeed, "utf8")
    .digest()
}

function hashUserAgent(ua: string | null): string {
  return crypto
    .createHash("sha256")
    .update(ua || "unknown", "utf8")
    .digest("hex")
    .slice(0, 16)
}

function sweepMaps(nowMs: number): void {
  for (const [jti, expMs] of revokedJtis) {
    if (expMs <= nowMs) revokedJtis.delete(jti)
  }
  for (const [code, expMs] of usedTotpCodes) {
    if (expMs <= nowMs) usedTotpCodes.delete(code)
  }
}

export function isIpAllowed(request: Request): boolean {
  const allowListRaw = process.env.PULSE_ADMIN_ALLOWED_IPS?.trim()
  if (!allowListRaw) return true
  const allowed = allowListRaw
    .split(",")
    .map((ip) => ip.trim())
    .filter(Boolean)
  if (allowed.length === 0) return true
  const clientIp = getClientIp(request)
  return allowed.includes(clientIp)
}

export function verifyAdminPassword(candidate: string): boolean {
  if (!candidate) return false

  const storedHash = process.env.PULSE_ADMIN_PASSWORD_HASH?.trim()
  if (storedHash) {
    const delimiter = storedHash.includes(":") ? ":" : "$"
    const parts = storedHash.split(delimiter)
    if (parts.length !== 3 || parts[0] !== "scrypt") {
      return false
    }
    const saltHex = parts[1]
    const expectedHex = parts[2]
    try {
      const salt = Buffer.from(saltHex, "hex")
      const expected = Buffer.from(expectedHex, "hex")
      const derived = crypto.scryptSync(candidate, salt, expected.length)
      return (
        derived.length === expected.length &&
        crypto.timingSafeEqual(derived, expected)
      )
    } catch {
      return false
    }
  }

  const plain = process.env.PULSE_ADMIN_PASSWORD?.trim()
  if (!plain) return false
  const a = crypto.createHash("sha256").update(candidate, "utf8").digest()
  const b = crypto.createHash("sha256").update(plain, "utf8").digest()
  return crypto.timingSafeEqual(a, b)
}

function decodeBase32(input: string): Buffer | null {
  const cleaned = input.toUpperCase().replace(/[^A-Z2-7]/g, "")
  if (!cleaned) return null
  let bits = 0
  let value = 0
  const bytes: number[] = []

  for (const ch of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(ch)
    if (idx === -1) return null
    value = (value << 5) | idx
    bits += 5
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff)
      bits -= 8
    }
  }
  return Buffer.from(bytes)
}

function generateTotpAtCounter(secretKey: Buffer, counter: number): string {
  const counterBuf = Buffer.alloc(8)
  counterBuf.writeBigUInt64BE(BigInt(counter))
  const hmac = crypto.createHmac("sha1", secretKey).update(counterBuf).digest()
  const offset = hmac[hmac.length - 1] & 0x0f
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff)
  return String(code % 1_000_000).padStart(6, "0")
}

export function verifyTotpCode(codeInput: string): boolean {
  const secretRaw = process.env.PULSE_ADMIN_TOTP_SECRET?.trim()
  if (!secretRaw) return true

  const cleanedCode = codeInput.replace(/\s+/g, "")
  if (!/^\d{6}$/.test(cleanedCode)) return false

  const secretKey = decodeBase32(secretRaw)
  if (!secretKey || secretKey.length === 0) return false

  const nowMs = Date.now()
  sweepMaps(nowMs)
  const currentCounter = Math.floor(nowMs / 1000 / TOTP_STEP_SECONDS)

  for (const drift of [-1, 0, 1]) {
    const step = currentCounter + drift
    const expected = generateTotpAtCounter(secretKey, step)
    const match = crypto.timingSafeEqual(
      Buffer.from(cleanedCode, "utf8"),
      Buffer.from(expected, "utf8")
    )
    if (match) {
      const replayKey = `${step}:${cleanedCode}`
      if (usedTotpCodes.has(replayKey)) {
        return false
      }
      usedTotpCodes.set(replayKey, nowMs + 90_000)
      return true
    }
  }

  return false
}

export function createAdminSessionToken(userAgent: string | null): {
  token: string
  payload: AdminSessionPayload
} {
  const nowSec = Math.floor(Date.now() / 1000)
  const payload: AdminSessionPayload = {
    sub: "admin",
    jti: crypto.randomBytes(16).toString("base64url"),
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SECONDS,
    ua: hashUserAgent(userAgent),
  }

  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  )
  const sig = crypto
    .createHmac("sha256", getSessionSigningKey())
    .update(encoded, "utf8")
    .digest("base64url")

  return { token: `${encoded}.${sig}`, payload }
}

export function verifyAdminSessionToken(
  token: string | undefined | null,
  userAgent: string | null
): AdminSessionPayload | null {
  if (!token || !isAdminAuthConfigured()) return null

  const dotIdx = token.indexOf(".")
  if (dotIdx <= 0 || dotIdx === token.length - 1) return null

  const encoded = token.slice(0, dotIdx)
  const providedSig = token.slice(dotIdx + 1)
  const expectedSig = crypto
    .createHmac("sha256", getSessionSigningKey())
    .update(encoded, "utf8")
    .digest("base64url")

  const a = Buffer.from(providedSig, "utf8")
  const b = Buffer.from(expectedSig, "utf8")
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as AdminSessionPayload

    const nowSec = Math.floor(Date.now() / 1000)
    if (
      payload.sub !== "admin" ||
      typeof payload.exp !== "number" ||
      payload.exp <= nowSec ||
      !payload.jti
    ) {
      return null
    }

    sweepMaps(Date.now())
    if (revokedJtis.has(payload.jti)) {
      return null
    }

    if (payload.ua && payload.ua !== hashUserAgent(userAgent)) {
      return null
    }

    return payload
  } catch {
    return null
  }
}

export function revokeAdminSession(payload: AdminSessionPayload): void {
  revokedJtis.set(payload.jti, payload.exp * 1000)
}

export async function getServerAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies()
  const headerStore = await headers()
  const rawToken = cookieStore.get(ADMIN_COOKIE_NAME)?.value
  const ua = headerStore.get("user-agent")
  return verifyAdminSessionToken(rawToken, ua)
}

export function isSecureRequest(request: Request): boolean {
  const forwardedProto = request.headers.get("x-forwarded-proto")
  if (forwardedProto) {
    return forwardedProto.split(",")[0].trim().toLowerCase() === "https"
  }
  try {
    return new URL(request.url).protocol === "https:"
  } catch {
    return process.env.NODE_ENV === "production"
  }
}

export function verifyCsrf(request: Request): boolean {
  const method = request.method.toUpperCase()
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true
  }

  if (request.headers.get(ADMIN_CSRF_HEADER) !== ADMIN_CSRF_VALUE) {
    return false
  }

  const origin = request.headers.get("origin")
  if (origin) {
    const host =
      request.headers.get("x-forwarded-host") || request.headers.get("host")
    if (!host) return false
    try {
      const originHost = new URL(origin).host
      if (originHost.toLowerCase() !== host.split(",")[0].trim().toLowerCase()) {
        return false
      }
    } catch {
      return false
    }
  }

  return true
}

export async function requireAdminRequest(
  request: Request
): Promise<
  | { ok: true; session: AdminSessionPayload; clientIp: string }
  | { ok: false; response: NextResponse }
> {
  if (!isAdminAuthConfigured()) {
    return {
      ok: false,
      response: adminJson(
        { error: "Admin panel is not configured on the server" },
        503
      ),
    }
  }

  if (!isIpAllowed(request)) {
    return {
      ok: false,
      response: adminJson({ error: "Access denied from this IP" }, 403),
    }
  }

  if (!verifyCsrf(request)) {
    return {
      ok: false,
      response: adminJson({ error: "CSRF validation failed" }, 403),
    }
  }

  const rate = checkRateLimit(request, {
    name: "pulse-admin-api",
    limit: 120,
    windowMs: 60_000,
  })
  if (!rate.allowed) {
    return {
      ok: false,
      response: adminJson({ error: "Too many requests" }, 429, {
        "Retry-After": String(rate.retryAfter),
      }),
    }
  }

  const session = await getServerAdminSession()
  if (!session) {
    return {
      ok: false,
      response: adminJson({ error: "Unauthorized" }, 401),
    }
  }

  return {
    ok: true,
    session,
    clientIp: getClientIp(request),
  }
}

export function auditAdminAction(
  action: string,
  clientIp: string,
  details?: string
): void {
  const suffix = details ? ` ${details}` : ""
  console.info(
    `[PULSE-ADMIN] ${new Date().toISOString()} action=${action} ip=${clientIp}${suffix}`
  )
}

export async function proxyAdminBackend(
  path: string,
  init: { method: string; body?: unknown }
): Promise<NextResponse> {
  const token = getBackendAdminToken()
  if (!token) {
    return adminJson({ error: "Backend admin token is not configured" }, 503)
  }

  const url = `${getBackendBaseUrl()}${path}`
  try {
    const res = await fetch(url, {
      method: init.method,
      headers: {
        "X-Admin-Token": token,
        Accept: "application/json",
        ...(init.body !== undefined
          ? { "Content-Type": "application/json" }
          : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
    })

    const text = await res.text()
    let data: unknown = null
    if (text) {
      try {
        data = JSON.parse(text)
      } catch {
        data = { error: text }
      }
    }

    return adminJson(data ?? {}, res.status)
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Backend unreachable"
    return adminJson({ error: `Backend connection failed: ${msg}` }, 502)
  }
}

export function parseNumericId(raw: string): number | null {
  if (!/^\d{1,12}$/.test(raw)) return null
  const n = Number(raw)
  return Number.isSafeInteger(n) && n > 0 ? n : null
}
