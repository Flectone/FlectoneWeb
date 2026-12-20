"use client"

import React, { useMemo, useRef } from "react"
import { useTranslations } from "next-intl"
import { Upload } from "lucide-react"
import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu"
import { cn } from "@/lib/utils"
import type {
  EditorDocument,
  EditorLayer,
  EditorTool,
  LayerBounds,
} from "../_lib/editor-types"
import type { RasterizedLayer } from "../_lib/canvas-renderer"
import { CanvasStageContextMenuContent } from "./canvas-stage-context-menu"
import { CanvasStageHeader } from "./canvas-stage-header"
import { CanvasStageOverlays } from "./canvas-stage-overlays"
import { getBackdropStyle } from "../_lib/canvas-stage-utils"
import { MinecraftChatPreviewCanvas } from "./minecraft-chat-preview-canvas"
import { useCanvasStage } from "../_lib/use-canvas-stage"

interface CanvasStageProps {
  doc: EditorDocument
  selectedLayerId: string | null
  activeTool: EditorTool
  brushColor: string
  brushSize: number
  canUndo: boolean
  canRedo: boolean
  masterCanvasRef: React.RefObject<HTMLCanvasElement | null>
  boundsMap: Map<string, LayerBounds>
  rasterMap: Map<string, RasterizedLayer>
  renderVersion: number
  onSelectLayer: (id: string | null) => void
  onUpdateLayerLive: (id: string, patch: Partial<EditorLayer>) => void
  onCommitDocument: (nextDoc: EditorDocument) => void
  onPaintPixels: (
    points: [number, number][],
    mode: "pencil" | "brush" | "eraser",
    commit: boolean
  ) => void
  onFloodFill: (px: number, py: number) => void
  onPickColor: (hex: string) => void
  onDropImageFile: (file: File) => void
  onAddTextLayer: () => void
  onAddRectLayer: () => void
  onOpenImagePicker: () => void
  onAddPixelLayer: () => void
  onDuplicateLayer: (id: string) => void
  onDeleteLayer: (id: string) => void
  onMoveLayer: (id: string, direction: "up" | "down") => void
  onToggleVisible: (id: string) => void
  onToggleLocked: (id: string) => void
  onAlignLayer: (
    id: string,
    alignment: "left" | "centerH" | "right" | "top" | "centerV" | "bottom"
  ) => void
  onUndo: () => void
  onRedo: () => void
  onTrimCanvas: () => void
  onCopyPng: () => void
  onDownloadPng: (scale?: number) => void
}

export function CanvasStage({
  doc,
  selectedLayerId,
  activeTool,
  brushColor,
  brushSize,
  canUndo,
  canRedo,
  masterCanvasRef,
  boundsMap,
  rasterMap,
  renderVersion,
  onSelectLayer,
  onUpdateLayerLive,
  onCommitDocument,
  onPaintPixels,
  onFloodFill,
  onPickColor,
  onDropImageFile,
  onAddTextLayer,
  onAddRectLayer,
  onOpenImagePicker,
  onAddPixelLayer,
  onDuplicateLayer,
  onDeleteLayer,
  onMoveLayer,
  onToggleVisible,
  onToggleLocked,
  onAlignLayer,
  onUndo,
  onRedo,
  onTrimCanvas,
  onCopyPng,
  onDownloadPng,
}: CanvasStageProps) {
  const t = useTranslations("FlectoneTools.PrefixGenerator")
  const viewportRef = useRef<HTMLDivElement>(null)
  const displayCanvasRef = useRef<HTMLCanvasElement>(null)

  const {
    zoom,
    pan,
    showPixelGrid,
    showTileGrid,
    backdrop,
    hoverPixel,
    isDragOver,
    selectedLayer,
    selectedIndex,
    selectedBounds,
    effectiveTool,
    canResizeSelected,
    setZoom,
    setShowPixelGrid,
    setShowTileGrid,
    setBackdrop,
    fitToViewport,
    handleContextMenuOpen,
    handleStagePointerDown,
    handleResizePointerDown,
    handleStagePointerMove,
    finishPointerDrag,
    handlePointerLeave,
    handleDragOver,
    handleDragLeave,
    handleDrop,
  } = useCanvasStage({
    doc,
    selectedLayerId,
    activeTool,
    masterCanvasRef,
    viewportRef,
    displayCanvasRef,
    boundsMap,
    rasterMap,
    renderVersion,
    onSelectLayer,
    onUpdateLayerLive,
    onCommitDocument,
    onPaintPixels,
    onFloodFill,
    onPickColor,
    onDropImageFile,
  })

  const stageW = doc.width * zoom
  const stageH = doc.height * zoom

  const backdropStyle = useMemo(
    () => getBackdropStyle(backdrop, zoom),
    [backdrop, zoom]
  )

  const cursorClass =
    effectiveTool === "pan"
      ? "cursor-grab active:cursor-grabbing"
      : effectiveTool === "select"
        ? "cursor-default"
        : "cursor-crosshair"

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-col overflow-hidden rounded-xl border bg-card">
        <CanvasStageHeader
          zoom={zoom}
          showPixelGrid={showPixelGrid}
          showTileGrid={showTileGrid}
          backdrop={backdrop}
          onZoomOut={() => setZoom((z) => Math.max(2, z - 2))}
          onZoomIn={() => setZoom((z) => Math.min(32, z + 2))}
          onFitToViewport={fitToViewport}
          onTogglePixelGrid={() => setShowPixelGrid((v) => !v)}
          onToggleTileGrid={() => setShowTileGrid((v) => !v)}
          onBackdropChange={setBackdrop}
        />

        <ContextMenu>
          <ContextMenuTrigger
            render={
              <div
                ref={viewportRef}
                onContextMenu={handleContextMenuOpen}
                onPointerDown={handleStagePointerDown}
                onPointerMove={handleStagePointerMove}
                onPointerUp={finishPointerDrag}
                onPointerCancel={finishPointerDrag}
                onPointerLeave={handlePointerLeave}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={cn(
                  "relative flex h-[340px] w-full touch-none items-center justify-center overflow-hidden bg-muted/40 select-none sm:h-[380px]",
                  cursorClass,
                  isDragOver && "ring-2 ring-primary ring-inset"
                )}
              />
            }
          >
            <div
              className="relative shadow-lg ring-1 ring-black/25 dark:ring-white/15"
              style={{
                width: `${stageW}px`,
                height: `${stageH}px`,
                transform: `translate(${pan.x}px, ${pan.y}px)`,
                ...backdropStyle,
              }}
            >
              <canvas
                ref={displayCanvasRef}
                width={doc.width}
                height={doc.height}
                className="block h-full w-full"
                style={{ imageRendering: "pixelated" }}
              />

              <CanvasStageOverlays
                zoom={zoom}
                showPixelGrid={showPixelGrid}
                showTileGrid={showTileGrid}
                selectedBounds={selectedBounds}
                effectiveTool={effectiveTool}
                canResizeSelected={canResizeSelected}
                hoverPixel={hoverPixel}
                brushColor={brushColor}
                brushSize={brushSize}
                onResizePointerDown={handleResizePointerDown}
              />
            </div>

            {isDragOver && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-primary/15 backdrop-blur-[1px]">
                <Upload className="size-7 text-primary" />
                <span className="rounded-md bg-background/90 px-3 py-1 text-xs font-medium">
                  {t("Canvas.dropImage")}
                </span>
              </div>
            )}

            <div className="pointer-events-none absolute bottom-2 left-2 flex items-center gap-2 rounded-md bg-background/85 px-2 py-1 font-mono text-[11px] text-muted-foreground shadow-xs backdrop-blur-xs">
              <span>
                {doc.width}×{doc.height}px
              </span>
              {hoverPixel && (
                <>
                  <span className="opacity-40">|</span>
                  <span>
                    x:{hoverPixel[0]} y:{hoverPixel[1]}
                  </span>
                </>
              )}
            </div>
          </ContextMenuTrigger>

          <CanvasStageContextMenuContent
            selectedLayer={selectedLayer}
            selectedIndex={selectedIndex}
            layersCount={doc.layers.length}
            canUndo={canUndo}
            canRedo={canRedo}
            onDuplicateLayer={onDuplicateLayer}
            onDeleteLayer={onDeleteLayer}
            onMoveLayer={onMoveLayer}
            onToggleVisible={onToggleVisible}
            onToggleLocked={onToggleLocked}
            onAlignLayer={onAlignLayer}
            onAddTextLayer={onAddTextLayer}
            onAddRectLayer={onAddRectLayer}
            onOpenImagePicker={onOpenImagePicker}
            onAddPixelLayer={onAddPixelLayer}
            onUndo={onUndo}
            onRedo={onRedo}
            onFitToViewport={fitToViewport}
            onTrimCanvas={onTrimCanvas}
            onCopyPng={onCopyPng}
            onDownloadPng={onDownloadPng}
          />
        </ContextMenu>
      </div>

      <div className="flex min-w-0 flex-col justify-between gap-2 rounded-xl border bg-card p-3">
        <span className="text-xs font-medium text-muted-foreground">
          {t("Preview.minecraftChat")}
        </span>

        <MinecraftChatPreviewCanvas
          masterCanvasRef={masterCanvasRef}
          prefixWidth={doc.width}
          prefixHeight={doc.height}
          scale={2}
          message={t("Preview.sampleMessage")}
          renderVersion={renderVersion}
        />
      </div>
    </div>
  )
}
