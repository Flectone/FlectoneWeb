"use client"

import type React from "react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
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
import {
  bresenhamLine,
  type DragState,
  type ResizeHandle,
} from "./canvas-stage-utils"

interface UseCanvasStageOptions {
  doc: EditorDocument
  selectedLayerId: string | null
  activeTool: EditorTool
  masterCanvasRef: React.RefObject<HTMLCanvasElement | null>
  viewportRef: React.RefObject<HTMLDivElement | null>
  displayCanvasRef: React.RefObject<HTMLCanvasElement | null>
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
}

export function useCanvasStage({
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
}: UseCanvasStageOptions) {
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
  }, [doc.width, doc.height, viewportRef])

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
  }, [viewportRef])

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
  }, [doc.width, doc.height, masterCanvasRef, displayCanvasRef, renderVersion])

  const clientToPixel = useCallback(
    (clientX: number, clientY: number): [number, number] | null => {
      const display = displayCanvasRef.current
      if (!display) return null
      const rect = display.getBoundingClientRect()
      const px = Math.floor(((clientX - rect.left) / rect.width) * doc.width)
      const py = Math.floor(((clientY - rect.top) / rect.height) * doc.height)
      return [px, py]
    },
    [doc.width, doc.height, displayCanvasRef]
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

  const handlePointerLeave = () => {
    setHoverPixel(null)
    finishPointerDrag()
  }

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragOver(true)
  }

  const handleDragLeave = () => {
    setIsDragOver(false)
  }

  const canResizeSelected = Boolean(
    selectedLayer &&
    !selectedLayer.locked &&
    (selectedLayer.type === "rect" || selectedLayer.type === "image") &&
    effectiveTool === "select"
  )

  return {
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
  }
}
