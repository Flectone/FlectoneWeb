"use client"

import { useTranslations } from "next-intl"
import { SiDiscord } from "react-icons/si"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

interface AddonSubmitDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function AddonSubmitDialog({
  open,
  onOpenChange,
}: AddonSubmitDialogProps) {
  const t = useTranslations("FlectonePulse.Addons.Submit")

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <SiDiscord className="size-5 shrink-0 text-primary" />
            {t("title")}
          </DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        <div className="flex min-h-8 items-center rounded-md border bg-muted/50 px-3 font-mono text-xs text-muted-foreground">
          https://discord.flectone.net
        </div>

        <DialogFooter className="grid w-full grid-cols-2 gap-2">
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => onOpenChange(false)}
          >
            {t("close")}
          </Button>
          <a
            href="https://discord.flectone.net"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full"
          >
            <Button className="w-full">
              <SiDiscord />
              {t("openDiscord")}
            </Button>
          </a>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
