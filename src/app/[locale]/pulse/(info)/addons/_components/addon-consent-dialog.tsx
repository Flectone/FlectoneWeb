"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { TriangleAlert } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

export const CONSENT_STORAGE_KEY = "flectonepulse_addons_external_consent"

interface AddonConsentDialogProps {
  pendingLink: string
  onClose: () => void
}

export default function AddonConsentDialog({
  pendingLink,
  onClose,
}: AddonConsentDialogProps) {
  const t = useTranslations("FlectonePulse.Addons.Consent")
  const [dontShowAgain, setDontShowAgain] = useState(false)

  function handleConfirm() {
    if (dontShowAgain) {
      try {
        localStorage.setItem(CONSENT_STORAGE_KEY, "true")
      } catch {}
    }

    setDontShowAgain(false)
    onClose()
  }

  function handleClose() {
    setDontShowAgain(false)
    onClose()
  }

  return (
    <Dialog
      open={Boolean(pendingLink)}
      onOpenChange={(open) => {
        if (!open) handleClose()
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TriangleAlert className="size-5 shrink-0 text-warning" />
            {t("title")}
          </DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        <div className="flex min-h-8 items-center rounded-md border bg-muted/50 px-3 font-mono text-xs break-all text-muted-foreground">
          {pendingLink}
        </div>

        <Label className="cursor-pointer font-normal text-muted-foreground">
          <Checkbox
            checked={dontShowAgain}
            onCheckedChange={(checked) => setDontShowAgain(Boolean(checked))}
          />
          <span>{t("dontShowAgain")}</span>
        </Label>

        <DialogFooter className="grid w-full grid-cols-2 gap-2">
          <Button variant="secondary" className="w-full" onClick={handleClose}>
            {t("cancel")}
          </Button>
          <a
            href={pendingLink}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleConfirm}
            className={cn(buttonVariants(), "w-full")}
          >
            {t("confirm")}
          </a>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
