import {
  ADMIN_COOKIE_NAME,
  adminJson,
  auditAdminAction,
  createAdminSessionToken,
  isAdminAuthConfigured,
  isIpAllowed,
  isSecureRequest,
  isTotpEnabled,
  verifyAdminPassword,
  verifyCsrf,
  verifyTotpCode,
} from "@/lib/pulse-admin-auth"
import { checkRateLimit, getClientIp } from "@/lib/rate-limit"

const FAILED_DELAY_MS = 350

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function POST(request: Request) {
  if (!isAdminAuthConfigured()) {
    return adminJson(
      { error: "Admin panel credentials are not configured on the server" },
      503
    )
  }

  if (!isIpAllowed(request)) {
    return adminJson({ error: "Access denied from this IP" }, 403)
  }

  if (!verifyCsrf(request)) {
    return adminJson({ error: "CSRF validation failed" }, 403)
  }

  const clientIp = getClientIp(request)

  const ipLimit = checkRateLimit(request, {
    name: "pulse-admin-login-ip",
    limit: 5,
    windowMs: 15 * 60 * 1000,
  })
  if (!ipLimit.allowed) {
    auditAdminAction("login_rate_limited", clientIp)
    return adminJson(
      {
        error: "Too many login attempts. Try again later.",
        retryAfter: ipLimit.retryAfter,
      },
      429,
      { "Retry-After": String(ipLimit.retryAfter) }
    )
  }

  const globalLimit = checkRateLimit(request, {
    name: "pulse-admin-login-global",
    limit: 20,
    windowMs: 15 * 60 * 1000,
    scope: "global",
  })
  if (!globalLimit.allowed) {
    auditAdminAction("login_global_rate_limited", clientIp)
    return adminJson(
      {
        error: "Login temporarily locked due to high failed attempts.",
        retryAfter: globalLimit.retryAfter,
      },
      429,
      { "Retry-After": String(globalLimit.retryAfter) }
    )
  }

  let body: { password?: string; totp?: string }
  try {
    body = (await request.json()) as { password?: string; totp?: string }
  } catch {
    return adminJson({ error: "Invalid request body" }, 400)
  }

  const password = typeof body.password === "string" ? body.password : ""
  const totp = typeof body.totp === "string" ? body.totp : ""

  const passwordOk = verifyAdminPassword(password)
  const totpOk = !isTotpEnabled() || verifyTotpCode(totp)

  if (!passwordOk || !totpOk) {
    auditAdminAction(
      "login_failed",
      clientIp,
      `passwordOk=${passwordOk} totpOk=${totpOk}`
    )
    await sleep(FAILED_DELAY_MS)
    return adminJson({ error: "Invalid credentials" }, 401)
  }

  const { token, payload } = createAdminSessionToken(
    request.headers.get("user-agent")
  )
  auditAdminAction("login_success", clientIp)

  const response = adminJson({
    authenticated: true,
    expiresAt: new Date(payload.exp * 1000).toISOString(),
  })

  response.cookies.set({
    name: ADMIN_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "strict",
    secure: isSecureRequest(request),
    path: "/",
    maxAge: 8 * 60 * 60,
  })

  return response
}
