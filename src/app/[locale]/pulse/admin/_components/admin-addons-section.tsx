"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { ExternalLink, Loader2, Package, Pencil } from "lucide-react"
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
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"
import {
  type AdminAddon,
  createAdminAddon,
  setAdminAddonValid,
  updateAdminAddon,
} from "../_lib/admin-client"

export function AdminAddonsSection({
  isEn,
  addons,
  loadingData,
  createOpen,
  onCreateOpenChange,
  onAddonsChange,
  onApiError,
}: {
  isEn: boolean
  addons: AdminAddon[]
  loadingData: boolean
  createOpen: boolean
  onCreateOpenChange: (open: boolean) => void
  onAddonsChange: React.Dispatch<React.SetStateAction<AdminAddon[]>>
  onApiError: (err: unknown) => void
}) {
  const t = useTranslations("FlectonePulse.Admin")
  const ta = useTranslations("FlectonePulse.Admin.Addons")
  const [editingAddon, setEditingAddon] = useState<AdminAddon | null>(null)
  const [name, setName] = useState("")
  const [author, setAuthor] = useState("")
  const [avatarUrl, setAvatarUrl] = useState("")
  const [projectUrl, setProjectUrl] = useState("")
  const [descRu, setDescRu] = useState("")
  const [descEn, setDescEn] = useState("")
  const [valid, setValid] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const modalOpen = createOpen || editingAddon !== null

  const closeModal = () => {
    setEditingAddon(null)
    onCreateOpenChange(false)
    setName("")
    setAuthor("")
    setAvatarUrl("")
    setProjectUrl("")
    setDescRu("")
    setDescEn("")
    setValid(true)
  }

  const openEditAddon = (addon: AdminAddon) => {
    onCreateOpenChange(false)
    setEditingAddon(addon)
    setName(addon.name)
    setAuthor(addon.author ?? "")
    setAvatarUrl(addon.avatarUrl ?? "")
    setProjectUrl(addon.projectUrl ?? "")
    setDescRu(addon.descriptionRu)
    setDescEn(addon.descriptionEn)
    setValid(addon.valid)
  }

  const handleSaveAddon = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const payload = {
        name: name.trim(),
        author: author.trim() || null,
        avatarUrl: avatarUrl.trim() || null,
        projectUrl: projectUrl.trim() || null,
        descriptionRu: descRu.trim(),
        descriptionEn: descEn.trim(),
        valid,
      }

      if (editingAddon) {
        const updated = await updateAdminAddon(editingAddon.id, payload)
        onAddonsChange((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        )
        toast.add({
          type: "success",
          description: ta("updated"),
        })
      } else {
        const created = await createAdminAddon(payload)
        onAddonsChange((prev) => [created, ...prev])
        toast.add({
          type: "success",
          description: ta("added"),
        })
      }
      closeModal()
    } catch (err) {
      onApiError(err)
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleValid = async (addon: AdminAddon) => {
    try {
      const updated = await setAdminAddonValid(addon.id, !addon.valid)
      onAddonsChange((prev) =>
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
                <th className="px-4 py-3 font-medium">{ta("columnAddon")}</th>
                <th className="px-4 py-3 font-medium">{ta("columnAuthor")}</th>
                <th className="px-4 py-3 font-medium">
                  {ta("columnDescription")}
                </th>
                <th className="px-4 py-3 font-medium">{ta("columnStatus")}</th>
                <th className="px-4 py-3 text-right font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {addons.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-12 text-center text-sm text-muted-foreground"
                  >
                    {loadingData ? t("loading") : ta("empty")}
                  </td>
                </tr>
              ) : (
                addons.map((addon) => (
                  <tr
                    key={addon.id}
                    className="transition-colors hover:bg-muted/20"
                  >
                    <td className="px-4 py-3.5 align-top">
                      <div className="flex items-center gap-3">
                        {addon.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={addon.avatarUrl}
                            alt={addon.name}
                            className="size-8 rounded-md border border-border/60 object-cover"
                          />
                        ) : (
                          <div className="flex size-8 items-center justify-center rounded-md border border-border/60 bg-muted/50 text-muted-foreground">
                            <Package className="size-4" />
                          </div>
                        )}
                        <div className="flex items-center gap-1.5 font-medium text-foreground">
                          <span>{addon.name}</span>
                          {addon.projectUrl && (
                            <a
                              href={addon.projectUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-muted-foreground hover:text-primary"
                            >
                              <ExternalLink className="size-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top text-sm text-muted-foreground">
                      {addon.author || ""}
                    </td>
                    <td className="max-w-sm px-4 py-3.5 align-top text-sm text-muted-foreground">
                      <p className="line-clamp-2">
                        {isEn ? addon.descriptionEn : addon.descriptionRu}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <span className="inline-flex items-center gap-2 text-sm">
                        <span
                          className={cn(
                            "size-2 rounded-full",
                            addon.valid
                              ? "bg-emerald-500"
                              : "bg-muted-foreground/45"
                          )}
                        />
                        <span
                          className={
                            addon.valid
                              ? "text-foreground"
                              : "text-muted-foreground"
                          }
                        >
                          {addon.valid ? ta("published") : ta("hidden")}
                        </span>
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right align-top">
                      <div className="inline-flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void handleToggleValid(addon)}
                        >
                          {addon.valid ? ta("hide") : ta("publish")}
                        </Button>
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          aria-label={t("edit")}
                          onClick={() => openEditAddon(addon)}
                        >
                          <Pencil className="size-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog
        open={modalOpen}
        onOpenChange={(open) => {
          if (!open) closeModal()
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingAddon ? ta("editTitle") : ta("newTitle")}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => void handleSaveAddon(e)} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="addon-name" className="text-sm">
                  {ta("name")}
                </Label>
                <Input
                  id="addon-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-10 text-sm"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="addon-author" className="text-sm">
                  {ta("author")}
                </Label>
                <Input
                  id="addon-author"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  className="h-10 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="addon-avatar" className="text-sm">
                  {ta("avatarUrl")}
                </Label>
                <Input
                  id="addon-avatar"
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  className="h-10 text-sm"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="addon-project" className="text-sm">
                  {ta("projectUrl")}
                </Label>
                <Input
                  id="addon-project"
                  type="url"
                  value={projectUrl}
                  onChange={(e) => setProjectUrl(e.target.value)}
                  className="h-10 text-sm"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="addon-desc-ru" className="text-sm">
                {ta("descriptionRu")}
              </Label>
              <Textarea
                id="addon-desc-ru"
                required
                rows={3}
                value={descRu}
                onChange={(e) => setDescRu(e.target.value)}
                className="text-sm"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="addon-desc-en" className="text-sm">
                {ta("descriptionEn")}
              </Label>
              <Textarea
                id="addon-desc-en"
                required
                rows={3}
                value={descEn}
                onChange={(e) => setDescEn(e.target.value)}
                className="text-sm"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={valid}
                onChange={(e) => setValid(e.target.checked)}
              />
              <span>{ta("published")}</span>
            </label>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={closeModal}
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
