"use client"

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import {
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalJustifyCenter,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalJustifyCenter,
  ArrowDown,
  ArrowUp,
  ClipboardCopy,
  Copy,
  Crop,
  Download,
  Eye,
  EyeOff,
  Grid2x2,
  Grid3x3,
  ImagePlus,
  Lock,
  Maximize,
  Minus,
  Pencil,
  Plus,
  Redo2,
  Square,
  Trash2,
  Type,
  Undo2,
  Unlock,
  Upload,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import { cn } from "@/lib/utils"
import type {
  EditorDocument,
  EditorLayer,
  EditorTool,
  LayerBounds,
  StageBackdrop,
} from "./editor-types"
import {
  hitTestLayers,
  rgbToHex,
  type RasterizedLayer,
} from "./canvas-renderer"
import { getBrushOffsets } from "./editor-presets"
import { EditorTooltip } from "./editor-tooltip"
import { MinecraftChatPreviewCanvas } from "./minecraft-chat-preview-canvas"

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

type ResizeHandle = "nw" | "ne" | "sw" | "se"

interface DragState {
  kind: "move" | "resize" | "pan" | "paint"
  startClientX: number
  startClientY: number
  startPixelX: number
  startPixelY: number
  layerId?: string
  originX: number
  originY: number
  originWidth: number
  originHeight: number
  handle?: ResizeHandle
  lastPixelX: number
  lastPixelY: number
  moved: boolean
}

function bresenhamLine(
  x0: number,
  y0: number,
  x1: number,
  y1: number
): [number, number][] {
  const points: [number, number][] = []
  let cx = x0
  let cy = y0
  const dx = Math.abs(x1 - x0)
  const dy = Math.abs(y1 - y0)
  const sx = x0 < x1 ? 1 : -1
  const sy = y0 < y1 ? 1 : -1
  let err = dx - dy

  while (true) {
    points.push([cx, cy])
    if (cx === x1 && cy === y1) break
    const e2 = 2 * err
    if (e2 > -dy) {
      err -= dy
      cx += sx
    }
    if (e2 < dx) {
      err += dx
      cy += sy
    }
  }
  return points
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

  const [zoom, setZoom] = useState(8)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [showPixelGrid, setShowPixelGrid] = useState(true)
  const [showTileGrid, setShowTileGrid] = useState(false)
  const [backdrop, setBackdrop] = useState<StageBackdrop>("checker")
  const [hoverPixel, setHoverPixel] = useState<[number, number] | null>(null)
  const [isDragOver, setIsDragOver] = useState(false)
  const [spacePressed, setSpacePressed] = useState(false)

  const dragRef = useRef<DragState | null>(null)
  const docRef = useRef(doc)
  useEffect(() => {
    docRef.current = doc
  }, [doc])

  const fitToViewport = useCallback(() => {
    const vp = viewportRef.current
    if (!vp) return
    const rect = vp.getBoundingClientRect()
    const availW = Math.max(80, rect.width - 56)
    const availH = Math.max(80, rect.height - 56)
    const fitZoom = Math.floor(
      Math.min(availW / doc.width, availH / doc.height)
    )
    setZoom(Math.max(2, Math.min(28, fitZoom)))
    setPan({ x: 0, y: 0 })
  }, [doc.width, doc.height])

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      fitToViewport()
    })
    return () => cancelAnimationFrame(frame)
  }, [fitToViewport])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const isEditingInput =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable

      if (isEditingInput) return

      if (e.code === "Space") {
        setSpacePressed(true)
        return
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return

      if (e.code === "Equal" || e.code === "NumpadAdd") {
        e.preventDefault()
        setZoom((z) => Math.min(32, z + 2))
      } else if (e.code === "Minus" || e.code === "NumpadSubtract") {
        e.preventDefault()
        setZoom((z) => Math.max(2, z - 2))
      } else if (e.code === "Digit0" || e.code === "Numpad0") {
        e.preventDefault()
        fitToViewport()
      }
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        setSpacePressed(false)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    window.addEventListener("keyup", onKeyUp)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("keyup", onKeyUp)
    }
  }, [fitToViewport])

  useEffect(() => {
    const vp = viewportRef.current
    if (!vp) return

    const onWheel = (e: WheelEvent) => {
      if (!e.altKey) return
      e.preventDefault()
      const delta = e.deltaY < 0 ? 2 : -2
      setZoom((prev) => Math.max(2, Math.min(32, prev + delta)))
    }

    vp.addEventListener("wheel", onWheel, { passive: false })
    return () => vp.removeEventListener("wheel", onWheel)
  }, [])

  useEffect(() => {
    const master = masterCanvasRef.current
    const display = displayCanvasRef.current
    if (!master || !display) return

    if (display.width !== doc.width) display.width = doc.width
    if (display.height !== doc.height) display.height = doc.height

    const ctx = display.getContext("2d")
    if (!ctx) return
    ctx.imageSmoothingEnabled = false
    ctx.clearRect(0, 0, doc.width, doc.height)
    ctx.drawImage(master, 0, 0)
  }, [doc.width, doc.height, masterCanvasRef, renderVersion])

  const clientToPixel = useCallback(
    (clientX: number, clientY: number): [number, number] | null => {
      const display = displayCanvasRef.current
      if (!display) return null
      const rect = display.getBoundingClientRect()
      const px = Math.floor(((clientX - rect.left) / rect.width) * doc.width)
      const py = Math.floor(((clientY - rect.top) / rect.height) * doc.height)
      return [px, py]
    },
    [doc.width, doc.height]
  )

  const selectedLayer = useMemo(
    () => doc.layers.find((l) => l.id === selectedLayerId) ?? null,
    [doc.layers, selectedLayerId]
  )

  const selectedIndex = selectedLayerId
    ? doc.layers.findIndex((l) => l.id === selectedLayerId)
    : -1

  const selectedBounds = selectedLayerId
    ? (boundsMap.get(selectedLayerId) ?? null)
    : null

  const effectiveTool: EditorTool = spacePressed ? "pan" : activeTool

  const handleContextMenuOpen = (e: React.MouseEvent<HTMLDivElement>) => {
    const coords = clientToPixel(e.clientX, e.clientY)
    if (!coords) return
    const [px, py] = coords
    if (px >= 0 && py >= 0 && px < doc.width && py < doc.height) {
      const hitId = hitTestLayers(doc, rasterMap, px, py)
      if (hitId) {
        onSelectLayer(hitId)
      }
    }
  }

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button === 1 || effectiveTool === "pan") {
      e.preventDefault()
      e.currentTarget.setPointerCapture(e.pointerId)
      dragRef.current = {
        kind: "pan",
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPixelX: 0,
        startPixelY: 0,
        originX: pan.x,
        originY: pan.y,
        originWidth: 0,
        originHeight: 0,
        lastPixelX: 0,
        lastPixelY: 0,
        moved: false,
      }
      return
    }

    if (e.button !== 0) return

    const coords = clientToPixel(e.clientX, e.clientY)
    if (!coords) return
    const [px, py] = coords

    if (effectiveTool === "eyedropper") {
      if (px >= 0 && py >= 0 && px < doc.width && py < doc.height) {
        const master = masterCanvasRef.current
        const ctx = master?.getContext("2d", { willReadFrequently: true })
        if (ctx) {
          const data = ctx.getImageData(px, py, 1, 1).data
          if (data[3] > 0) {
            onPickColor(rgbToHex(data[0], data[1], data[2]))
          }
        }
      }
      return
    }

    if (effectiveTool === "fill") {
      if (px >= 0 && py >= 0 && px < doc.width && py < doc.height) {
        onFloodFill(px, py)
      }
      return
    }

    if (
      effectiveTool === "pencil" ||
      effectiveTool === "brush" ||
      effectiveTool === "eraser"
    ) {
      e.currentTarget.setPointerCapture(e.pointerId)
      dragRef.current = {
        kind: "paint",
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPixelX: px,
        startPixelY: py,
        originX: 0,
        originY: 0,
        originWidth: 0,
        originHeight: 0,
        lastPixelX: px,
        lastPixelY: py,
        moved: true,
      }
      onPaintPixels([[px, py]], effectiveTool, false)
      return
    }

    if (effectiveTool === "select") {
      const hitId = hitTestLayers(doc, rasterMap, px, py)
      onSelectLayer(hitId)
      if (!hitId) return

      const targetLayer = doc.layers.find((l) => l.id === hitId)
      if (!targetLayer || targetLayer.locked) return

      e.currentTarget.setPointerCapture(e.pointerId)
      dragRef.current = {
        kind: "move",
        layerId: targetLayer.id,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPixelX: px,
        startPixelY: py,
        originX: targetLayer.x,
        originY: targetLayer.y,
        originWidth: 0,
        originHeight: 0,
        lastPixelX: px,
        lastPixelY: py,
        moved: false,
      }
    }
  }

  const handleResizePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    handle: ResizeHandle
  ) => {
    e.stopPropagation()
    if (!selectedLayer || selectedLayer.locked) return
    if (selectedLayer.type !== "rect" && selectedLayer.type !== "image") return

    viewportRef.current?.setPointerCapture(e.pointerId)
    dragRef.current = {
      kind: "resize",
      layerId: selectedLayer.id,
      handle,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPixelX: 0,
      startPixelY: 0,
      originX: selectedLayer.x,
      originY: selectedLayer.y,
      originWidth: selectedLayer.width,
      originHeight: selectedLayer.height,
      lastPixelX: 0,
      lastPixelY: 0,
      moved: false,
    }
  }

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const coords = clientToPixel(e.clientX, e.clientY)
    if (coords) {
      const [px, py] = coords
      if (px >= 0 && py >= 0 && px < doc.width && py < doc.height) {
        setHoverPixel([px, py])
      } else {
        setHoverPixel(null)
      }
    }

    const drag = dragRef.current
    if (!drag) return

    if (drag.kind === "pan") {
      setPan({
        x: drag.originX + (e.clientX - drag.startClientX),
        y: drag.originY + (e.clientY - drag.startClientY),
      })
      return
    }

    if (drag.kind === "paint" && coords) {
      const [px, py] = coords
      if (px !== drag.lastPixelX || py !== drag.lastPixelY) {
        const line = bresenhamLine(drag.lastPixelX, drag.lastPixelY, px, py)
        drag.lastPixelX = px
        drag.lastPixelY = py
        const paintMode =
          effectiveTool === "eraser"
            ? "eraser"
            : effectiveTool === "brush"
              ? "brush"
              : "pencil"
        onPaintPixels(line, paintMode, false)
      }
      return
    }

    if (drag.kind === "move" && drag.layerId) {
      const dx = Math.round((e.clientX - drag.startClientX) / zoom)
      const dy = Math.round((e.clientY - drag.startClientY) / zoom)
      if (dx !== 0 || dy !== 0) {
        drag.moved = true
      }
      onUpdateLayerLive(drag.layerId, {
        x: drag.originX + dx,
        y: drag.originY + dy,
      })
      return
    }

    if (drag.kind === "resize" && drag.layerId && drag.handle) {
      const layer = docRef.current.layers.find((l) => l.id === drag.layerId)
      if (!layer || (layer.type !== "rect" && layer.type !== "image")) return

      const dx = Math.round((e.clientX - drag.startClientX) / zoom)
      const dy = Math.round((e.clientY - drag.startClientY) / zoom)
      let nextX = drag.originX
      let nextY = drag.originY
      let nextW = drag.originWidth
      let nextH = drag.originHeight

      if (drag.handle.includes("e")) {
        nextW = Math.max(1, drag.originWidth + dx)
      }
      if (drag.handle.includes("w")) {
        const clamped = Math.min(dx, drag.originWidth - 1)
        nextX = drag.originX + clamped
        nextW = drag.originWidth - clamped
      }
      if (drag.handle.includes("s")) {
        nextH = Math.max(1, drag.originHeight + dy)
      }
      if (drag.handle.includes("n")) {
        const clamped = Math.min(dy, drag.originHeight - 1)
        nextY = drag.originY + clamped
        nextH = drag.originHeight - clamped
      }

      if (
        layer.type === "image" &&
        layer.lockAspectRatio &&
        drag.originHeight > 0
      ) {
        const ratio = drag.originWidth / drag.originHeight
        nextH = Math.max(1, Math.round(nextW / ratio))
        if (drag.handle.includes("n")) {
          nextY = drag.originY + (drag.originHeight - nextH)
        }
      }

      drag.moved = true
      onUpdateLayerLive(drag.layerId, {
        x: nextX,
        y: nextY,
        width: nextW,
        height: nextH,
      })
    }
  }

  const finishPointerDrag = () => {
    const drag = dragRef.current
    if (!drag) return
    dragRef.current = null

    if (drag.kind === "paint") {
      const paintMode =
        effectiveTool === "eraser"
          ? "eraser"
          : effectiveTool === "brush"
            ? "brush"
            : "pencil"
      onPaintPixels([], paintMode, true)
    } else if ((drag.kind === "move" || drag.kind === "resize") && drag.moved) {
      onCommitDocument(docRef.current)
    }
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file && file.type.startsWith("image/")) {
      onDropImageFile(file)
    }
  }

  const stageW = doc.width * zoom
  const stageH = doc.height * zoom

  const backdropStyle = useMemo<React.CSSProperties>(() => {
    if (backdrop === "dark") return { backgroundColor: "#141414" }
    if (backdrop === "light") return { backgroundColor: "#FFFFFF" }
    const cell = Math.max(6, Math.min(14, zoom))
    return {
      backgroundColor: "#262626",
      backgroundImage:
        "linear-gradient(45deg, #363636 25%, transparent 25%), linear-gradient(-45deg, #363636 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #363636 75%), linear-gradient(-45deg, transparent 75%, #363636 75%)",
      backgroundSize: `${cell * 2}px ${cell * 2}px`,
      backgroundPosition: `0 0, 0 ${cell}px, ${cell}px -${cell}px, -${cell}px 0px`,
    }
  }, [backdrop, zoom])

  const cursorClass =
    effectiveTool === "pan"
      ? "cursor-grab active:cursor-grabbing"
      : effectiveTool === "select"
        ? "cursor-default"
        : "cursor-crosshair"

  const canResizeSelected =
    selectedLayer &&
    !selectedLayer.locked &&
    (selectedLayer.type === "rect" || selectedLayer.type === "image") &&
    effectiveTool === "select"

  const hoverBrushFootprint =
    effectiveTool === "pencil" || effectiveTool === "eraser" ? brushSize : 1
  const hoverOffset = Math.floor(hoverBrushFootprint / 2)
  const roundBrushOffsets = useMemo(
    () => getBrushOffsets(brushSize, "circle"),
    [brushSize]
  )

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-col overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted-card/60 px-3 py-2 sm:grid sm:grid-cols-[1fr_auto_1fr]">
          <div className="flex items-center justify-start gap-1">
            <EditorTooltip label={t("Canvas.zoomOut")} shortcut="-">
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => setZoom((z) => Math.max(2, z - 2))}
              >
                <Minus />
              </Button>
            </EditorTooltip>
            <EditorTooltip label={t("Canvas.fitView")} shortcut="0">
              <button
                type="button"
                onClick={fitToViewport}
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
                onClick={() => setZoom((z) => Math.min(32, z + 2))}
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
                onClick={() => setShowPixelGrid((v) => !v)}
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
                onClick={() => setShowTileGrid((v) => !v)}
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
                  onClick={() => setBackdrop(mode)}
                  className={cn(
                    "size-5 rounded-sm transition",
                    backdrop === mode
                      ? "ring-2 ring-primary ring-offset-1 ring-offset-card"
                      : "opacity-75 hover:opacity-100"
                  )}
                  style={
                    mode === "checker"
                      ? {
                          backgroundImage:
                            "linear-gradient(45deg, #a3a3a3 25%, transparent 25%), linear-gradient(-45deg, #a3a3a3 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #a3a3a3 75%), linear-gradient(-45deg, transparent 75%, #a3a3a3 75%)",
                          backgroundSize: "6px 6px",
                          backgroundPosition: "0 0, 0 3px, 3px -3px, -3px 0px",
                          backgroundColor: "#e5e5e5",
                        }
                      : mode === "dark"
                        ? { backgroundColor: "#141414" }
                        : { backgroundColor: "#FFFFFF" }
                  }
                />
              </EditorTooltip>
            ))}
          </div>
        </div>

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
                onPointerLeave={() => {
                  setHoverPixel(null)
                  finishPointerDrag()
                }}
                onDragOver={(e) => {
                  e.preventDefault()
                  setIsDragOver(true)
                }}
                onDragLeave={() => setIsDragOver(false)}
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

              {showPixelGrid && zoom >= 5 && (
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    backgroundImage:
                      "linear-gradient(to right, rgba(255,255,255,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.14) 1px, transparent 1px)",
                    backgroundSize: `${zoom}px ${zoom}px`,
                  }}
                />
              )}

              {showTileGrid && (
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    backgroundImage:
                      "linear-gradient(to right, rgba(250,204,21,0.55) 1px, transparent 1px), linear-gradient(to bottom, rgba(250,204,21,0.55) 1px, transparent 1px)",
                    backgroundSize: `${zoom * 8}px ${zoom * 8}px`,
                  }}
                />
              )}

              {selectedBounds &&
                selectedBounds.width > 0 &&
                selectedBounds.height > 0 &&
                effectiveTool === "select" && (
                  <div
                    className="pointer-events-none absolute border border-primary shadow-[0_0_0_1px_rgba(0,0,0,0.45)]"
                    style={{
                      left: `${selectedBounds.x * zoom}px`,
                      top: `${selectedBounds.y * zoom}px`,
                      width: `${selectedBounds.width * zoom}px`,
                      height: `${selectedBounds.height * zoom}px`,
                    }}
                  >
                    {canResizeSelected && (
                      <>
                        {(
                          [
                            ["nw", "-top-1.5 -left-1.5 cursor-nwse-resize"],
                            ["ne", "-top-1.5 -right-1.5 cursor-nesw-resize"],
                            ["sw", "-bottom-1.5 -left-1.5 cursor-nesw-resize"],
                            ["se", "-bottom-1.5 -right-1.5 cursor-nwse-resize"],
                          ] as [ResizeHandle, string][]
                        ).map(([handle, posClass]) => (
                          <div
                            key={handle}
                            onPointerDown={(ev) =>
                              handleResizePointerDown(ev, handle)
                            }
                            className={cn(
                              "pointer-events-auto absolute size-2.5 rounded-[2px] border border-primary bg-background shadow-xs",
                              posClass
                            )}
                          />
                        ))}
                      </>
                    )}
                  </div>
                )}

              {hoverPixel && effectiveTool === "brush" && (
                <>
                  {roundBrushOffsets.map(([ox, oy]) => (
                    <div
                      key={`${ox},${oy}`}
                      className="pointer-events-none absolute ring-1 ring-white/80"
                      style={{
                        left: `${(hoverPixel[0] + ox) * zoom}px`,
                        top: `${(hoverPixel[1] + oy) * zoom}px`,
                        width: `${zoom}px`,
                        height: `${zoom}px`,
                        backgroundColor: `${brushColor}66`,
                      }}
                    />
                  ))}
                </>
              )}

              {hoverPixel &&
                (effectiveTool === "pencil" ||
                  effectiveTool === "eraser" ||
                  effectiveTool === "fill" ||
                  effectiveTool === "eyedropper") && (
                  <div
                    className="pointer-events-none absolute border border-white shadow-[0_0_0_1px_rgba(0,0,0,0.7)]"
                    style={{
                      left: `${(hoverPixel[0] - hoverOffset) * zoom}px`,
                      top: `${(hoverPixel[1] - hoverOffset) * zoom}px`,
                      width: `${hoverBrushFootprint * zoom}px`,
                      height: `${hoverBrushFootprint * zoom}px`,
                      backgroundColor:
                        effectiveTool === "pencil"
                          ? `${brushColor}66`
                          : effectiveTool === "eraser"
                            ? "rgba(239,68,68,0.35)"
                            : "transparent",
                    }}
                  />
                )}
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

          <ContextMenuContent className="w-56">
            {selectedLayer && (
              <>
                <ContextMenuGroup>
                  <ContextMenuLabel className="truncate">
                    {selectedLayer.name}
                  </ContextMenuLabel>
                  <ContextMenuItem
                    onClick={() => onDuplicateLayer(selectedLayer.id)}
                  >
                    <Copy />
                    {t("Layers.duplicate")}
                    <ContextMenuShortcut>
                      <KbdGroup>
                        <Kbd>Ctrl</Kbd>
                        <Kbd>D</Kbd>
                      </KbdGroup>
                    </ContextMenuShortcut>
                  </ContextMenuItem>
                  <ContextMenuSub>
                    <ContextMenuSubTrigger>
                      <AlignHorizontalJustifyCenter className="mr-2 size-4" />
                      {t("Inspector.align")}
                    </ContextMenuSubTrigger>
                    <ContextMenuSubContent className="w-48">
                      <ContextMenuItem
                        onClick={() => onAlignLayer(selectedLayer.id, "left")}
                      >
                        <AlignStartVertical />
                        {t("Inspector.alignLeft")}
                      </ContextMenuItem>
                      <ContextMenuItem
                        onClick={() =>
                          onAlignLayer(selectedLayer.id, "centerH")
                        }
                      >
                        <AlignHorizontalJustifyCenter />
                        {t("Inspector.alignCenterH")}
                      </ContextMenuItem>
                      <ContextMenuItem
                        onClick={() => onAlignLayer(selectedLayer.id, "right")}
                      >
                        <AlignEndVertical />
                        {t("Inspector.alignRight")}
                      </ContextMenuItem>
                      <ContextMenuSeparator />
                      <ContextMenuItem
                        onClick={() => onAlignLayer(selectedLayer.id, "top")}
                      >
                        <AlignStartHorizontal />
                        {t("Inspector.alignTop")}
                      </ContextMenuItem>
                      <ContextMenuItem
                        onClick={() =>
                          onAlignLayer(selectedLayer.id, "centerV")
                        }
                      >
                        <AlignVerticalJustifyCenter />
                        {t("Inspector.alignCenterV")}
                      </ContextMenuItem>
                      <ContextMenuItem
                        onClick={() => onAlignLayer(selectedLayer.id, "bottom")}
                      >
                        <AlignEndHorizontal />
                        {t("Inspector.alignBottom")}
                      </ContextMenuItem>
                    </ContextMenuSubContent>
                  </ContextMenuSub>
                  <ContextMenuItem
                    disabled={selectedIndex === doc.layers.length - 1}
                    onClick={() => onMoveLayer(selectedLayer.id, "up")}
                  >
                    <ArrowUp />
                    {t("Layers.moveUp")}
                  </ContextMenuItem>
                  <ContextMenuItem
                    disabled={selectedIndex <= 0}
                    onClick={() => onMoveLayer(selectedLayer.id, "down")}
                  >
                    <ArrowDown />
                    {t("Layers.moveDown")}
                  </ContextMenuItem>
                  <ContextMenuItem
                    onClick={() => onToggleVisible(selectedLayer.id)}
                  >
                    {selectedLayer.visible ? <EyeOff /> : <Eye />}
                    {selectedLayer.visible
                      ? t("ContextMenu.hideLayer")
                      : t("ContextMenu.showLayer")}
                  </ContextMenuItem>
                  <ContextMenuItem
                    onClick={() => onToggleLocked(selectedLayer.id)}
                  >
                    {selectedLayer.locked ? <Unlock /> : <Lock />}
                    {selectedLayer.locked
                      ? t("ContextMenu.unlockLayer")
                      : t("ContextMenu.lockLayer")}
                  </ContextMenuItem>
                  <ContextMenuItem
                    variant="destructive"
                    onClick={() => onDeleteLayer(selectedLayer.id)}
                  >
                    <Trash2 />
                    {t("Layers.delete")}
                    <ContextMenuShortcut>
                      <Kbd>Del</Kbd>
                    </ContextMenuShortcut>
                  </ContextMenuItem>
                </ContextMenuGroup>
                <ContextMenuSeparator />
              </>
            )}

            <ContextMenuSub>
              <ContextMenuSubTrigger>
                <Plus className="mr-2 size-4" />
                {t("ContextMenu.addLayer")}
              </ContextMenuSubTrigger>
              <ContextMenuSubContent className="w-48">
                <ContextMenuItem onClick={onAddTextLayer}>
                  <Type />
                  {t("Layers.addText")}
                </ContextMenuItem>
                <ContextMenuItem onClick={onAddRectLayer}>
                  <Square />
                  {t("Layers.addRect")}
                </ContextMenuItem>
                <ContextMenuItem onClick={onOpenImagePicker}>
                  <ImagePlus />
                  {t("Layers.addImage")}
                </ContextMenuItem>
                <ContextMenuItem onClick={onAddPixelLayer}>
                  <Pencil />
                  {t("Layers.addPixel")}
                </ContextMenuItem>
              </ContextMenuSubContent>
            </ContextMenuSub>

            <ContextMenuItem disabled={!canUndo} onClick={onUndo}>
              <Undo2 />
              {t("Toolbar.undo")}
              <ContextMenuShortcut>
                <KbdGroup>
                  <Kbd>Ctrl</Kbd>
                  <Kbd>Z</Kbd>
                </KbdGroup>
              </ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuItem disabled={!canRedo} onClick={onRedo}>
              <Redo2 />
              {t("Toolbar.redo")}
              <ContextMenuShortcut>
                <KbdGroup>
                  <Kbd>Ctrl</Kbd>
                  <Kbd>Y</Kbd>
                </KbdGroup>
              </ContextMenuShortcut>
            </ContextMenuItem>

            <ContextMenuSeparator />

            <ContextMenuItem onClick={fitToViewport}>
              <Maximize />
              {t("Canvas.fitView")}
            </ContextMenuItem>
            <ContextMenuItem onClick={onTrimCanvas}>
              <Crop />
              {t("Canvas.trimTransparent")}
            </ContextMenuItem>

            <ContextMenuSeparator />

            <ContextMenuItem onClick={onCopyPng}>
              <ClipboardCopy />
              {t("Toolbar.copyPng")}
            </ContextMenuItem>
            <ContextMenuItem onClick={() => onDownloadPng(1)}>
              <Download />
              {t("download")}
            </ContextMenuItem>
          </ContextMenuContent>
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
