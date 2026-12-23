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

  return proxyAdminBackend("/api/pulse/editor/admin/trials", {
    method: "GET",
  })
}

export async function PATCH(request: Request) {
  const auth = await requireAdminRequest(request)
  if (!auth.ok) return auth.response

  const id = new URL(request.url).searchParams.get("id") ?? ""
  const numericId = parseNumericId(id)
  if (!numericId) {
    return adminJson({ error: "Invalid trial ID" }, 400)
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return adminJson({ error: "Invalid JSON body" }, 400)
  }

  auditAdminAction("update_editor_trial", auth.clientIp, `id=${numericId}`)
  return proxyAdminBackend(`/api/pulse/editor/admin/trials/${numericId}`, {
    method: "PATCH",
    body,
  })
}
