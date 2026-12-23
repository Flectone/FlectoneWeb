import {
  adminJson,
  getServerAdminSession,
  isAdminAuthConfigured,
  isTotpEnabled,
} from "@/lib/pulse-admin-auth"

export async function GET() {
  const configured = isAdminAuthConfigured()
  const totpRequired = isTotpEnabled()
  const session = configured ? await getServerAdminSession() : null

  return adminJson({
    authenticated: Boolean(session),
    configured,
    totpRequired,
    expiresAt: session ? new Date(session.exp * 1000).toISOString() : null,
  })
}
