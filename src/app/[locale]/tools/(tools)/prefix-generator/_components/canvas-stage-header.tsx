"use client"

import React from "react"
import { useTranslations } from "next-intl"
import { Grid2x2, Grid3x3, Minus, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { StageBackdrop } from "../_lib/editor-types"
import { EditorTooltip } from "./editor-tooltip"
import { getBackdropSwatchStyle } from "../_lib/canvas-stage-utils"

interface CanvasStageHeaderProps {
  zoom: number
  showPixelGrid: boolean
  showTileGrid: boolean
  backdrop: StageBackdrop
  onZoomOut: () => void
  onZoomIn: () => void
  onFitToViewport: () => void
  onTogglePixelGrid: () => void
  onToggleTileGrid: () => void
  onBackdropChange: (mode: StageBackdrop) => void
}

export function CanvasStageHeader({
  zoom,
  showPixelGrid,
  showTileGrid,
  backdrop,
  onZoomOut,
  onZoomIn,
  onFitToViewport,
  onTogglePixelGrid,
  onToggleTileGrid,
  onBackdropChange,
}: CanvasStageHeaderProps) {
  const t = useTranslations("FlectoneTools.PrefixGenerator")

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted-card/60 px-3 py-2 sm:grid sm:grid-cols-[1fr_auto_1fr]">
      <div className="flex items-center justify-start gap-1">
        <EditorTooltip label={t("Canvas.zoomOut")} shortcut="-">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={onZoomOut}
          >
            <Minus />
          </Button>
        </EditorTooltip>
        <EditorTooltip label={t("Canvas.fitView")} shortcut="0">
          <button
            type="button"
            onClick={onFitToViewport}
            className="min-w-12 rounded px-1.5 py-0.5 text-center font-mono text-xs font-medium text-foreground hover:bg-muted"
          >
            {zoom}x
          </button>
        </EditorTooltip>
        <EditorTooltip label={t("Canvas.zoomIn")} shortcut="+">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={onZoomIn}
          >
            <Plus />
          </Button>
        </EditorTooltip>
      </div>

      <div className="flex items-center justify-center gap-1">
        <EditorTooltip label={t("Canvas.pixelGrid")}>
          <Button
            type="button"
            variant={showPixelGrid ? "secondary" : "ghost"}
            size="xs"
            onClick={onTogglePixelGrid}
          >
            <Grid3x3 className="size-3.5" />
            <span>1px</span>
          </Button>
        </EditorTooltip>
        <EditorTooltip label={t("Canvas.tileGrid")}>
          <Button
            type="button"
            variant={showTileGrid ? "secondary" : "ghost"}
            size="xs"
            onClick={onToggleTileGrid}
          >
            <Grid2x2 className="size-3.5" />
            <span>8px</span>
          </Button>
        </EditorTooltip>
      </div>

      <div className="flex items-center justify-end gap-1">
        {(["checker", "dark", "light"] as StageBackdrop[]).map((mode) => (
          <EditorTooltip key={mode} label={t(`Canvas.backdrop.${mode}`)}>
            <button
              type="button"
              onClick={() => onBackdropChange(mode)}
              className={cn(
                "size-5 rounded-sm transition",
                backdrop === mode
                  ? "ring-2 ring-primary ring-offset-1 ring-offset-card"
                  : "opacity-75 hover:opacity-100"
              )}
              style={getBackdropSwatchStyle(mode)}
            />
          </EditorTooltip>
        ))}
      </div>
    </div>
  )
}
