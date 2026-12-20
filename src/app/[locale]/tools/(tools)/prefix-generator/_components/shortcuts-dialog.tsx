"use client"

import React from "react"
import { useTranslations } from "next-intl"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Kbd, KbdGroup } from "@/components/ui/kbd"

interface ShortcutsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

interface ShortcutRow {
  label: string
  keys: string[]
}

function ShortcutList({
  title,
  items,
}: {
  title: string
  items: ShortcutRow[]
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-muted-foreground">{title}</span>
      <div className="flex flex-col gap-1">
        {items.map((item) => (
          <div
            key={item.label}
            className="flex items-center justify-between gap-3 rounded-lg bg-muted-card px-2.5 py-1.5 text-xs"
          >
            <span className="text-foreground/90">{item.label}</span>
            <KbdGroup className="shrink-0">
              {item.keys.map((key) => (
                <Kbd key={key}>{key}</Kbd>
              ))}
            </KbdGroup>
          </div>
        ))}
      </div>
    </div>
  )
}

export function ShortcutsDialog({ open, onOpenChange }: ShortcutsDialogProps) {
  const t = useTranslations("FlectoneTools.PrefixGenerator")

  const toolShortcuts: ShortcutRow[] = [
    { label: t("Tools.select"), keys: ["V"] },
    { label: t("Tools.pencil"), keys: ["B"] },
    { label: t("Tools.brush"), keys: ["P"] },
    { label: t("Tools.eraser"), keys: ["E"] },
    { label: t("Tools.fill"), keys: ["G"] },
    { label: t("Tools.eyedropper"), keys: ["I"] },
    { label: t("Tools.pan"), keys: ["H", t("ShortcutsDialog.space")] },
    { label: t("Inspector.brushSize"), keys: ["[", "]"] },
  ]

  const editorShortcuts: ShortcutRow[] = [
    { label: t("Inspector.zoomShortcut"), keys: ["Alt", "Scroll"] },
    {
      label: t("Canvas.zoomIn") + " / " + t("Canvas.zoomOut"),
      keys: ["+", "-"],
    },
    { label: t("Canvas.fitView"), keys: ["0"] },
    { label: t("Toolbar.undo"), keys: ["Ctrl", "Z"] },
    { label: t("Toolbar.redo"), keys: ["Ctrl", "Y"] },
    { label: t("Layers.duplicate"), keys: ["Ctrl", "D"] },
    { label: t("ShortcutsDialog.pasteImage"), keys: ["Ctrl", "V"] },
    { label: t("Layers.delete"), keys: ["Del"] },
    { label: t("Inspector.nudge"), keys: ["←↑↓→"] },
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("Inspector.shortcutsTitle")}</DialogTitle>
          <DialogDescription>{t("Inspector.ruLayoutHint")}</DialogDescription>
        </DialogHeader>

        <div className="grid max-h-[65vh] grid-cols-1 gap-4 overflow-y-auto pr-1 sm:grid-cols-2">
          <ShortcutList
            title={t("ShortcutsDialog.toolsGroup")}
            items={toolShortcuts}
          />
          <ShortcutList
            title={t("ShortcutsDialog.editorGroup")}
            items={editorShortcuts}
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}
