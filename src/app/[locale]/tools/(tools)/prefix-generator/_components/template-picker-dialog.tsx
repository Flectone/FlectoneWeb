"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { renderDocumentToCanvas } from "../_lib/canvas-renderer"
import { TEMPLATE_PRESETS } from "../_lib/editor-presets"
import type { EditorDocument, TemplatePreset } from "../_lib/editor-types"

function TemplatePreviewCanvas({ doc }: { doc: EditorDocument }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [tick, setTick] = useState(0)

  const scale = useMemo(() => {
    return Math.max(2, Math.min(4, Math.floor(176 / doc.width)))
  }, [doc.width])

  useEffect(() => {
    let cancelled = false

    const render = async () => {
      try {
        await document.fonts.ready
      } catch {
        return
      }
      if (cancelled) return

      const display = canvasRef.current
      if (!display) return

      const offscreen = document.createElement("canvas")
      renderDocumentToCanvas(doc, offscreen, () => {
        if (!cancelled) {
          setTick((v) => v + 1)
        }
      })

      const w = doc.width * scale
      const h = doc.height * scale
      display.width = w
      display.height = h

      const ctx = display.getContext("2d")
      if (!ctx) return

      ctx.imageSmoothingEnabled = false
      const cell = Math.max(4, scale * 2)
      for (let y = 0; y < h; y += cell) {
        for (let x = 0; x < w; x += cell) {
          const isEven = (Math.floor(x / cell) + Math.floor(y / cell)) % 2 === 0
          ctx.fillStyle = isEven ? "#262626" : "#363636"
          ctx.fillRect(x, y, cell, cell)
        }
      }

      ctx.drawImage(offscreen, 0, 0, w, h)
    }

    render()

    return () => {
      cancelled = true
    }
  }, [doc, scale, tick])

  return (
    <canvas
      ref={canvasRef}
      width={doc.width * scale}
      height={doc.height * scale}
      className="max-h-14 max-w-full rounded-[3px] shadow-xs [image-rendering:pixelated]"
      style={{
        width: `${doc.width * scale}px`,
        height: `${doc.height * scale}px`,
      }}
    />
  )
}

interface TemplatePickerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelectTemplate: (templateId: string) => void
}

export function TemplatePickerDialog({
  open,
  onOpenChange,
  onSelectTemplate,
}: TemplatePickerDialogProps) {
  const t = useTranslations("FlectoneTools.PrefixGenerator")

  const items = useMemo(
    () =>
      TEMPLATE_PRESETS.map((tpl: TemplatePreset) => ({
        tpl,
        doc: tpl.create(),
      })),
    []
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("TemplatePicker.title")}</DialogTitle>
          <DialogDescription>
            {t("TemplatePicker.description")}
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {items.map(({ tpl, doc }) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => {
                onSelectTemplate(tpl.id)
                onOpenChange(false)
              }}
              className="group flex flex-col gap-2 rounded-xl bg-muted-card p-3 text-start transition hover:bg-accent"
            >
              <div className="flex h-16 w-full items-center justify-center rounded-lg bg-background px-2">
                {open && <TemplatePreviewCanvas doc={doc} />}
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-medium text-foreground">
                  {t(`Templates.${tpl.labelKey}`)}
                </span>
                <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                  {doc.width}×{doc.height}
                </span>
              </div>
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
