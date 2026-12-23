import {
  ADMIN_COOKIE_NAME,
  adminJson,
  auditAdminAction,
  getServerAdminSession,
  isSecureRequest,
  revokeAdminSession,
  verifyCsrf,
} from "@/lib/pulse-admin-auth"
import { getClientIp } from "@/lib/rate-limit"

export async function POST(request: Request) {
  if (!verifyCsrf(request)) {
    return adminJson({ error: "CSRF validation failed" }, 403)
  }

  const session = await getServerAdminSession()
  if (session) {
    revokeAdminSession(session)
    auditAdminAction("logout", getClientIp(request))
  }

  const response = adminJson({ authenticated: false })
  response.cookies.set({
    name: ADMIN_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "strict",
    secure: isSecureRequest(request),
    path: "/",
    maxAge: 0,
  })
  return response
}
