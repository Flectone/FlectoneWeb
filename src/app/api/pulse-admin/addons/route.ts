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

  return proxyAdminBackend("/api/pulse/addons/admin", {
    method: "GET",
  })
}

export async function POST(request: Request) {
  const auth = await requireAdminRequest(request)
  if (!auth.ok) return auth.response

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return adminJson({ error: "Invalid JSON body" }, 400)
  }

  auditAdminAction("create_addon", auth.clientIp)
  return proxyAdminBackend("/api/pulse/addons/admin", {
    method: "POST",
    body,
  })
}

export async function PUT(request: Request) {
  const auth = await requireAdminRequest(request)
  if (!auth.ok) return auth.response

  const id = new URL(request.url).searchParams.get("id") ?? ""
  const numericId = parseNumericId(id)
  if (!numericId) {
    return adminJson({ error: "Invalid addon ID" }, 400)
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return adminJson({ error: "Invalid JSON body" }, 400)
  }

  auditAdminAction("update_addon", auth.clientIp, `id=${numericId}`)
  return proxyAdminBackend(`/api/pulse/addons/admin/${numericId}`, {
    method: "PUT",
    body,
  })
}

export async function PATCH(request: Request) {
  const auth = await requireAdminRequest(request)
  if (!auth.ok) return auth.response

  const id = new URL(request.url).searchParams.get("id") ?? ""
  const numericId = parseNumericId(id)
  if (!numericId) {
    return adminJson({ error: "Invalid addon ID" }, 400)
  }

  let body: { valid?: boolean }
  try {
    body = (await request.json()) as { valid?: boolean }
  } catch {
    return adminJson({ error: "Invalid JSON body" }, 400)
  }

  if (typeof body.valid !== "boolean") {
    return adminJson({ error: "Boolean field 'valid' is required" }, 400)
  }

  auditAdminAction(
    "set_addon_valid",
    auth.clientIp,
    `id=${numericId} valid=${body.valid}`
  )
  return proxyAdminBackend(`/api/pulse/addons/admin/${numericId}/valid`, {
    method: "PATCH",
    body: { valid: body.valid },
  })
}
