import {
  adminJson,
  auditAdminAction,
  parseNumericId,
  proxyAdminBackend,
  requireAdminRequest,
} from "@/lib/pulse-admin-auth"

export async function GET(request: Request) {
  const auth = await requireAdminRequest(request)
  if (!auth.ok) return auth.response

  const url = new URL(request.url)
  const discordUserId = url.searchParams.get("discordUserId")?.trim()
  const query = discordUserId
    ? `?discordUserId=${encodeURIComponent(discordUserId)}`
    : ""

  return proxyAdminBackend(`/api/pulse/editor/admin/tokens${query}`, {
    method: "GET",
  })
}

export async function POST(request: Request) {
  const auth = await requireAdminRequest(request)
  if (!auth.ok) return auth.response

  let body: unknown = {}
  try {
    body = await request.json()
  } catch {
    return adminJson({ error: "Invalid JSON body" }, 400)
  }

  auditAdminAction("create_editor_token", auth.clientIp)
  return proxyAdminBackend("/api/pulse/editor/admin/tokens", {
    method: "POST",
    body,
  })
}

export async function PATCH(request: Request) {
  const auth = await requireAdminRequest(request)
  if (!auth.ok) return auth.response

  const id = new URL(request.url).searchParams.get("id") ?? ""
  const numericId = parseNumericId(id)
  if (!numericId) {
    return adminJson({ error: "Invalid token ID" }, 400)
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return adminJson({ error: "Invalid JSON body" }, 400)
  }

  auditAdminAction("update_editor_token", auth.clientIp, `id=${numericId}`)
  return proxyAdminBackend(`/api/pulse/editor/admin/tokens/${numericId}`, {
    method: "PATCH",
    body,
  })
}
