"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { Check, Copy, Loader2, Pencil } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"
import {
  type AdminEditorToken,
  copyToClipboard,
  createAdminToken,
  updateAdminToken,
} from "../_lib/admin-client"

function formatDate(
  iso: string | null | undefined,
  locale: "ru" | "en",
  neverLabel: string
): string {
  if (!iso) return neverLabel
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date)
}

function toDateTimeLocalValue(iso: string | null): string {
  if (!iso) return ""
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function AdminTokensSection({
  locale,
  tokens,
  loadingData,
  createOpen,
  onCreateOpenChange,
  onTokensChange,
  onApiError,
}: {
  locale: "ru" | "en"
  tokens: AdminEditorToken[]
  loadingData: boolean
  createOpen: boolean
  onCreateOpenChange: (open: boolean) => void
  onTokensChange: React.Dispatch<React.SetStateAction<AdminEditorToken[]>>
  onApiError: (err: unknown) => void
}) {
  const t = useTranslations("FlectonePulse.Admin")
  const tt = useTranslations("FlectonePulse.Admin.Tokens")
  const [expandedTokenId, setExpandedTokenId] = useState<number | null>(null)

  const [newTokenLabel, setNewTokenLabel] = useState("")
  const [newTokenDiscord, setNewTokenDiscord] = useState("")
  const [newTokenMaxServers, setNewTokenMaxServers] = useState("3")
  const [newTokenExpiryPreset, setNewTokenExpiryPreset] = useState<
    "7" | "30" | "90" | "never" | "custom"
  >("30")
  const [newTokenCustomExpiry, setNewTokenCustomExpiry] = useState("")
  const [createdPlainToken, setCreatedPlainToken] = useState<string | null>(null)
  const [copiedNewToken, setCopiedNewToken] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [editingToken, setEditingToken] = useState<AdminEditorToken | null>(null)
  const [editTokenLabel, setEditTokenLabel] = useState("")
  const [editTokenDiscord, setEditTokenDiscord] = useState("")
  const [editTokenMaxServers, setEditTokenMaxServers] = useState("3")
  const [editTokenExpiresAt, setEditTokenExpiresAt] = useState("")
  const [editTokenNeverExpires, setEditTokenNeverExpires] = useState(false)
  const [editTokenValid, setEditTokenValid] = useState(true)

  const handleCreateOpenChange = (open: boolean) => {
    if (open) {
      setNewTokenLabel("")
      setNewTokenDiscord("")
      setNewTokenMaxServers("3")
      setNewTokenExpiryPreset("30")
      setNewTokenCustomExpiry("")
      setCreatedPlainToken(null)
      setCopiedNewToken(false)
    } else {
      setCreatedPlainToken(null)
      setCopiedNewToken(false)
    }
    onCreateOpenChange(open)
  }

  const handleCreateToken = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const maxServers = Number.parseInt(newTokenMaxServers, 10)
      const payload: {
        label?: string | null
        discordUserId?: string | null
        maxServers?: number
        expiresAt?: string | null
        validDays?: number | null
      } = {
        label: newTokenLabel.trim() || null,
        discordUserId: newTokenDiscord.trim() || null,
        maxServers: Number.isFinite(maxServers) ? maxServers : 3,
      }

      if (newTokenExpiryPreset === "custom" && newTokenCustomExpiry) {
        payload.expiresAt = new Date(newTokenCustomExpiry).toISOString()
      } else if (
        newTokenExpiryPreset === "7" ||
        newTokenExpiryPreset === "30" ||
        newTokenExpiryPreset === "90"
      ) {
        payload.validDays = Number(newTokenExpiryPreset)
      }

      const created = await createAdminToken(payload)
      setCreatedPlainToken(created.token)
      onTokensChange((prev) => [created.metadata, ...prev])
    } catch (err) {
      onApiError(err)
    } finally {
      setSubmitting(false)
    }
  }

  const openEditToken = (tok: AdminEditorToken) => {
    setEditingToken(tok)
    setEditTokenLabel(tok.label ?? "")
    setEditTokenDiscord(tok.discordUserId ?? "")
    setEditTokenMaxServers(String(tok.maxServers))
    setEditTokenExpiresAt(toDateTimeLocalValue(tok.expiresAt))
    setEditTokenNeverExpires(!tok.expiresAt)
    setEditTokenValid(tok.valid)
  }

  const handleUpdateToken = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingToken) return
    setSubmitting(true)
    try {
      const maxServers = Number.parseInt(editTokenMaxServers, 10)
      const updated = await updateAdminToken(editingToken.id, {
        label: editTokenLabel.trim(),
        discordUserId: editTokenDiscord.trim(),
        maxServers: Number.isFinite(maxServers) ? maxServers : 3,
        valid: editTokenValid,
        clearExpiration: editTokenNeverExpires,
        expiresAt:
          !editTokenNeverExpires && editTokenExpiresAt
            ? new Date(editTokenExpiresAt).toISOString()
            : null,
      })
      onTokensChange((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      )
      setEditingToken(null)
      toast.add({
        type: "success",
        description: tt("updated"),
      })
    } catch (err) {
      onApiError(err)
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleTokenValid = async (tok: AdminEditorToken) => {
    try {
      const updated = await updateAdminToken(tok.id, { valid: !tok.valid })
      onTokensChange((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      )
    } catch (err) {
      onApiError(err)
    }
  }

  return (
    <>
      <div className="overflow-hidden rounded-xl border border-border/70 bg-card/40">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border/60 bg-muted/30 text-sm text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">{tt("columnToken")}</th>
                <th className="px-4 py-3 font-medium">Discord</th>
                <th className="px-4 py-3 font-medium">{tt("columnServers")}</th>
                <th className="px-4 py-3 font-medium">{tt("columnStatus")}</th>
                <th className="px-4 py-3 font-medium">{tt("columnExpires")}</th>
                <th className="px-4 py-3 text-right font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {tokens.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-12 text-center text-sm text-muted-foreground"
                  >
                    {loadingData ? t("loading") : tt("empty")}
                  </td>
                </tr>
              ) : (
                tokens.map((tok) => {
                  const expanded = expandedTokenId === tok.id
                  return (
                    <tr
                      key={tok.id}
                      className="transition-colors hover:bg-muted/20"
                    >
                      <td className="px-4 py-3.5 align-top">
                        <div className="font-medium text-foreground">
                          {tok.label || (
                            <span className="font-mono text-sm">
                              {tok.tokenPrefix}...
                            </span>
                          )}
                        </div>
                        {tok.label && (
                          <div className="mt-0.5 font-mono text-xs text-muted-foreground">
                            {tok.tokenPrefix}...
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top font-mono text-sm text-muted-foreground">
                        {tok.discordUserId || ""}
                      </td>
                      <td className="px-4 py-3.5 align-top text-sm">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedTokenId(expanded ? null : tok.id)
                          }
                          className="cursor-pointer text-foreground hover:text-primary"
                        >
                          {tok.boundServerCount} /{" "}
                          {tok.maxServers <= 0 ? "∞" : tok.maxServers}
                        </button>
                        {expanded && tok.boundServers.length > 0 && (
                          <div className="mt-2 space-y-1">
                            {tok.boundServers.map((uuid) => (
                              <div
                                key={uuid}
                                className="rounded bg-muted/60 px-2 py-1 font-mono text-xs text-muted-foreground"
                              >
                                {uuid}
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <span className="inline-flex items-center gap-2 text-sm">
                          <span
                            className={cn(
                              "size-2 rounded-full",
                              tok.valid
                                ? "bg-emerald-500"
                                : tok.expired
                                  ? "bg-amber-500"
                                  : "bg-muted-foreground/45"
                            )}
                          />
                          <span
                            className={
                              tok.valid
                                ? "text-foreground"
                                : "text-muted-foreground"
                            }
                          >
                            {tok.valid
                              ? tt("statusValid")
                              : tok.expired
                                ? tt("statusExpired")
                                : tt("statusInvalid")}
                          </span>
                        </span>
                      </td>
                      <td className="px-4 py-3.5 align-top text-sm text-muted-foreground">
                        {formatDate(tok.expiresAt, locale, tt("never"))}
                      </td>
                      <td className="px-4 py-3.5 text-right align-top">
                        <div className="inline-flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void handleToggleTokenValid(tok)}
                          >
                            {tok.valid ? tt("disable") : tt("enable")}
                          </Button>
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            aria-label={t("edit")}
                            onClick={() => openEditToken(tok)}
                          >
                            <Pencil className="size-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={createOpen} onOpenChange={handleCreateOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{tt("newTitle")}</DialogTitle>
          </DialogHeader>

          {createdPlainToken ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 p-2.5">
                <code className="min-w-0 flex-1 overflow-x-auto font-mono text-sm text-foreground select-all">
                  {createdPlainToken}
                </code>
                <Button
                  size="sm"
                  onClick={async () => {
                    await copyToClipboard(createdPlainToken)
                    setCopiedNewToken(true)
                    setTimeout(() => setCopiedNewToken(false), 2000)
                  }}
                >
                  {copiedNewToken ? (
                    <Check className="size-4" />
                  ) : (
                    <Copy className="size-4" />
                  )}
                </Button>
              </div>
              <DialogFooter>
                <Button onClick={() => handleCreateOpenChange(false)}>
                  {t("done")}
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <form
              onSubmit={(e) => void handleCreateToken(e)}
              className="space-y-4"
            >
              <div className="space-y-2">
                <Label htmlFor="tok-label" className="text-sm">
                  {tt("label")}
                </Label>
                <Input
                  id="tok-label"
                  value={newTokenLabel}
                  onChange={(e) => setNewTokenLabel(e.target.value)}
                  className="h-10 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="tok-discord" className="text-sm">
                    Discord ID
                  </Label>
                  <Input
                    id="tok-discord"
                    value={newTokenDiscord}
                    onChange={(e) => setNewTokenDiscord(e.target.value)}
                    className="h-10 font-mono text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tok-max" className="text-sm">
                    {tt("serverLimit")}
                  </Label>
                  <Input
                    id="tok-max"
                    type="number"
                    min={0}
                    value={newTokenMaxServers}
                    onChange={(e) => setNewTokenMaxServers(e.target.value)}
                    className="h-10 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm">{tt("expiration")}</Label>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: "7" as const, label: tt("days7") },
                      { id: "30" as const, label: tt("days30") },
                      { id: "90" as const, label: tt("days90") },
                      { id: "never" as const, label: tt("never") },
                      { id: "custom" as const, label: tt("customDate") },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setNewTokenExpiryPreset(p.id)}
                      className={cn(
                        "cursor-pointer rounded-md border px-3 py-1.5 text-sm font-medium transition-colors",
                        newTokenExpiryPreset === p.id
                          ? "border-primary/50 bg-primary/15 text-primary"
                          : "border-border/70 text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                {newTokenExpiryPreset === "custom" && (
                  <Input
                    type="datetime-local"
                    value={newTokenCustomExpiry}
                    onChange={(e) => setNewTokenCustomExpiry(e.target.value)}
                    className="h-10 text-sm"
                    required
                  />
                )}
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleCreateOpenChange(false)}
                >
                  {t("cancel")}
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting && <Loader2 className="size-4 animate-spin" />}
                  <span>{t("create")}</span>
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={editingToken !== null}
        onOpenChange={(open) => {
          if (!open) setEditingToken(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{tt("editTitle")}</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => void handleUpdateToken(e)}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="edit-tok-label" className="text-sm">
                {tt("label")}
              </Label>
              <Input
                id="edit-tok-label"
                value={editTokenLabel}
                onChange={(e) => setEditTokenLabel(e.target.value)}
                className="h-10 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="edit-tok-discord" className="text-sm">
                  Discord ID
                </Label>
                <Input
                  id="edit-tok-discord"
                  value={editTokenDiscord}
                  onChange={(e) => setEditTokenDiscord(e.target.value)}
                  className="h-10 font-mono text-sm"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-tok-max" className="text-sm">
                  {tt("serverLimit")}
                </Label>
                <Input
                  id="edit-tok-max"
                  type="number"
                  min={0}
                  value={editTokenMaxServers}
                  onChange={(e) => setEditTokenMaxServers(e.target.value)}
                  className="h-10 text-sm"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="edit-tok-exp" className="text-sm">
                  {tt("expiration")}
                </Label>
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={editTokenNeverExpires}
                    onChange={(e) => setEditTokenNeverExpires(e.target.checked)}
                  />
                  {tt("never")}
                </label>
              </div>
              {!editTokenNeverExpires && (
                <Input
                  id="edit-tok-exp"
                  type="datetime-local"
                  value={editTokenExpiresAt}
                  onChange={(e) => setEditTokenExpiresAt(e.target.value)}
                  className="h-10 text-sm"
                />
              )}
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={editTokenValid}
                onChange={(e) => setEditTokenValid(e.target.checked)}
              />
              <span>{tt("statusValid")}</span>
            </label>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingToken(null)}
              >
                {t("cancel")}
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2 className="size-4 animate-spin" />}
                <span>{t("save")}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
