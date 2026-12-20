"use client"

import React from "react"
import { useTranslations } from "next-intl"
import { Crop } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Field, FieldContent, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  CANVAS_PRESETS,
  MAX_CANVAS_HEIGHT,
  MAX_CANVAS_WIDTH,
  MIN_CANVAS_SIZE,
} from "../_lib/editor-presets"
import type { EditorDocument } from "../_lib/editor-types"

interface CanvasInspectorProps {
  doc: EditorDocument
  onResizeCanvas: (width: number, height: number) => void
  onSnapCanvasTo8px: () => void
  onTrimCanvas: () => void
}

export function CanvasInspector({
  doc,
  onResizeCanvas,
  onSnapCanvasTo8px,
  onTrimCanvas,
}: CanvasInspectorProps) {
  const t = useTranslations("FlectoneTools.PrefixGenerator")

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border bg-card">
      <div className="flex items-center justify-between border-b bg-muted-card/60 px-3 py-2">
        <span className="text-xs font-bold tracking-wide uppercase">
          {t("Inspector.canvasTitle")}
        </span>
        <span className="font-mono text-[11px] text-muted-foreground">
          {doc.width}×{doc.height}px
        </span>
      </div>

      <div className="flex flex-col gap-3.5 p-3 text-xs">
        <div className="grid grid-cols-2 gap-2">
          <Field>
            <FieldLabel className="text-[11px]">{t("Canvas.width")}</FieldLabel>
            <FieldContent>
              <Input
                type="number"
                min={MIN_CANVAS_SIZE}
                max={MAX_CANVAS_WIDTH}
                value={doc.width}
                onChange={(e) => {
                  const val = Math.max(
                    MIN_CANVAS_SIZE,
                    Math.min(MAX_CANVAS_WIDTH, Number(e.target.value) || 8)
                  )
                  onResizeCanvas(val, doc.height)
                }}
                className="h-8 font-mono text-xs"
              />
            </FieldContent>
          </Field>
          <Field>
            <FieldLabel className="text-[11px]">
              {t("Canvas.height")}
            </FieldLabel>
            <FieldContent>
              <Input
                type="number"
                min={MIN_CANVAS_SIZE}
                max={MAX_CANVAS_HEIGHT}
                value={doc.height}
                onChange={(e) => {
                  const val = Math.max(
                    MIN_CANVAS_SIZE,
                    Math.min(MAX_CANVAS_HEIGHT, Number(e.target.value) || 8)
                  )
                  onResizeCanvas(doc.width, val)
                }}
                className="h-8 font-mono text-xs"
              />
            </FieldContent>
          </Field>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] text-muted-foreground">
            {t("Canvas.presets")}
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {CANVAS_PRESETS.map((preset) => (
              <Button
                key={preset.id}
                type="button"
                variant={
                  doc.width === preset.width && doc.height === preset.height
                    ? "default"
                    : "secondary"
                }
                size="xs"
                onClick={() => onResizeCanvas(preset.width, preset.height)}
                className="justify-between px-2"
              >
                <span className="truncate">
                  {t(`Canvas.presetNames.${preset.labelKey}`)}
                </span>
                <span className="font-mono opacity-75">
                  {preset.width}×{preset.height}
                </span>
              </Button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Button
            type="button"
            variant="secondary"
            size="xs"
            onClick={onSnapCanvasTo8px}
          >
            {t("Canvas.snap8px")}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="xs"
            onClick={onTrimCanvas}
          >
            <Crop className="size-3.5" />
            {t("Canvas.trimTransparent")}
          </Button>
        </div>
      </div>
    </div>
  )
}
