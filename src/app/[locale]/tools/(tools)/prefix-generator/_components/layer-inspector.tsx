"use client"

import React from "react"
import { useTranslations } from "next-intl"
import { Dot } from "lucide-react"
import { CanvasInspector } from "./canvas-inspector"
import type {
  EditorDocument,
  EditorLayer,
  LayerBounds,
} from "../_lib/editor-types"
import { ImageInspectorTabs } from "./image-inspector-tabs"
import { PixelInspectorTabs } from "./pixel-inspector-tabs"
import { RectInspectorTabs } from "./rect-inspector-tabs"
import { TextInspectorTabs } from "./text-inspector-tabs"

interface LayerInspectorProps {
  doc: EditorDocument
  selectedLayer: EditorLayer | null
  selectedBounds: LayerBounds | null
  brushColor: string
  brushSize: number
  onBrushColorChange: (hex: string) => void
  onBrushSizeChange: (size: number) => void
  onUpdateLayer: (id: string, patch: Partial<EditorLayer>) => void
  onAlignLayer: (
    id: string,
    alignment: "left" | "centerH" | "right" | "top" | "centerV" | "bottom"
  ) => void
  onReplaceImage: () => void
  onClearPixelLayer: (id: string) => void
  onFlipPixelLayer: (id: string, axis: "x" | "y") => void
  onResizeCanvas: (width: number, height: number) => void
  onSnapCanvasTo8px: () => void
  onTrimCanvas: () => void
}

export function LayerInspector({
  doc,
  selectedLayer,
  selectedBounds,
  brushColor,
  brushSize,
  onBrushColorChange,
  onBrushSizeChange,
  onUpdateLayer,
  onAlignLayer,
  onReplaceImage,
  onClearPixelLayer,
  onFlipPixelLayer,
  onResizeCanvas,
  onSnapCanvasTo8px,
  onTrimCanvas,
}: LayerInspectorProps) {
  const t = useTranslations("FlectoneTools.PrefixGenerator")

  if (!selectedLayer) {
    return (
      <CanvasInspector
        doc={doc}
        onResizeCanvas={onResizeCanvas}
        onSnapCanvasTo8px={onSnapCanvasTo8px}
        onTrimCanvas={onTrimCanvas}
      />
    )
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border bg-card">
      <div className="flex items-center justify-between border-b bg-muted-card/60 px-3 py-2">
        <div className="flex min-w-0 items-center">
          <span className="shrink-0 text-xs font-bold tracking-wide uppercase">
            {t(`Layers.types.${selectedLayer.type}`)}
          </span>
          <Dot className="size-4 shrink-0 text-muted-foreground" />
          <span className="truncate text-[11px] text-muted-foreground">
            {selectedLayer.name}
          </span>
        </div>
        {selectedBounds && (
          <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
            {selectedBounds.width}×{selectedBounds.height}
          </span>
        )}
      </div>

      {selectedLayer.type === "text" && (
        <TextInspectorTabs
          key={selectedLayer.id}
          layer={selectedLayer}
          onChange={(patch) => onUpdateLayer(selectedLayer.id, patch)}
          onAlign={(a) => onAlignLayer(selectedLayer.id, a)}
        />
      )}

      {selectedLayer.type === "rect" && (
        <RectInspectorTabs
          key={selectedLayer.type}
          layer={selectedLayer}
          canvasWidth={doc.width}
          canvasHeight={doc.height}
          onChange={(patch) => onUpdateLayer(selectedLayer.id, patch)}
          onAlign={(a) => onAlignLayer(selectedLayer.id, a)}
        />
      )}

      {selectedLayer.type === "image" && (
        <ImageInspectorTabs
          key={selectedLayer.type}
          layer={selectedLayer}
          canvasWidth={doc.width}
          canvasHeight={doc.height}
          onChange={(patch) => onUpdateLayer(selectedLayer.id, patch)}
          onAlign={(a) => onAlignLayer(selectedLayer.id, a)}
          onReplaceImage={onReplaceImage}
        />
      )}

      {selectedLayer.type === "pixel" && (
        <PixelInspectorTabs
          key={selectedLayer.type}
          layer={selectedLayer}
          brushColor={brushColor}
          brushSize={brushSize}
          onBrushColorChange={onBrushColorChange}
          onBrushSizeChange={onBrushSizeChange}
          onChange={(patch) => onUpdateLayer(selectedLayer.id, patch)}
          onAlign={(a) => onAlignLayer(selectedLayer.id, a)}
          onClear={() => onClearPixelLayer(selectedLayer.id)}
          onFlip={(axis) => onFlipPixelLayer(selectedLayer.id, axis)}
        />
      )}
    </div>
  )
}
