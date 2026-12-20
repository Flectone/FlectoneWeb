"use client"

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import { HexColorPicker } from "react-colorful"
import {
  ChevronDown,
  ClipboardCopy,
  Download,
  Eraser,
  FileDown,
  FileUp,
  FolderOpen,
  Frame,
  Hand,
  Keyboard,
  LayoutTemplate,
  MousePointer2,
  Paintbrush,
  PaintBucket,
  Pencil,
  Pipette,
  Redo2,
  RotateCcw,
  Undo2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import { toast } from "@/components/ui/toast"
import { TooltipProvider } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import {
  computeTrimBounds,
  exportScaledCanvasDataUrl,
  floodFillPixelLayer,
  renderDocumentToCanvas,
  type RasterizedLayer,
} from "./canvas-renderer"
import { CanvasStage } from "./canvas-stage"
import {
  AVAILABLE_FONTS,
  MAX_CANVAS_HEIGHT,
  MAX_CANVAS_WIDTH,
  MIN_CANVAS_SIZE,
  MINECRAFT_PALETTE,
  TEMPLATE_PRESETS,
  cloneLayer,
  createAdminDocument,
  createImageLayer,
  createPixelLayer,
  createRectLayer,
  createTextLayer,
  getBrushOffsets,
} from "./editor-presets"
import { EditorTooltip } from "./editor-tooltip"
import type {
  EditorDocument,
  EditorLayer,
  EditorTool,
  LayerBounds,
  PixelLayer,
} from "./editor-types"
import { ImagePickerDialog } from "./image-picker-dialog"
import { LayerInspector } from "./layer-inspector"
import { LayersPanel } from "./layers-panel"
import { ShortcutsDialog } from "./shortcuts-dialog"
import { TemplatePickerDialog } from "./template-picker-dialog"

const STORAGE_KEY = "flectone:prefix-generator:v1"
const MAX_HISTORY = 50
const MIN_BRUSH_SIZE = 1
const MAX_BRUSH_SIZE = 8
const VALID_TOOLS: readonly EditorTool[] = [
  "select",
  "pencil",
  "brush",
  "eraser",
  "fill",
  "eyedropper",
  "pan",
]
const VALID_LAYER_TYPES = new Set(["text", "rect", "image", "pixel"])

interface SavedEditorState {
  doc?: unknown
  selectedLayerId?: unknown
  activeTool?: unknown
  brushColor?: unknown
  brushSize?: unknown
}

function isEditorTool(value: unknown): value is EditorTool {
  return (
    typeof value === "string" &&
    (VALID_TOOLS as readonly string[]).includes(value)
  )
}

function isValidHexColor(value: unknown): value is string {
  return typeof value === "string" && /^#[0-9A-Fa-f]{6}$/.test(value)
}

function isValidDocument(value: unknown): value is EditorDocument {
  if (!value || typeof value !== "object") return false
  const candidate = value as Partial<EditorDocument>
  if (
    typeof candidate.width !== "number" ||
    !Number.isFinite(candidate.width) ||
    typeof candidate.height !== "number" ||
    !Number.isFinite(candidate.height) ||
    !Array.isArray(candidate.layers)
  ) {
    return false
  }
  return candidate.layers.every((layer) => {
    if (!layer || typeof layer !== "object") return false
    const l = layer as Partial<EditorLayer>
    return (
      typeof l.id === "string" &&
      typeof l.name === "string" &&
      typeof l.type === "string" &&
      VALID_LAYER_TYPES.has(l.type) &&
      typeof l.x === "number" &&
      typeof l.y === "number" &&
      typeof l.visible === "boolean" &&
      typeof l.locked === "boolean" &&
      typeof l.opacity === "number"
    )
  })
}

function normalizeDocument(doc: EditorDocument): EditorDocument {
  return {
    width: Math.max(
      MIN_CANVAS_SIZE,
      Math.min(MAX_CANVAS_WIDTH, Math.round(doc.width))
    ),
    height: Math.max(
      MIN_CANVAS_SIZE,
      Math.min(MAX_CANVAS_HEIGHT, Math.round(doc.height))
    ),
    layers: cloneDocument(doc).layers,
  }
}

function toSingleValue(value: number | readonly number[]): number {
  return Array.isArray(value) ? value[0] : (value as number)
}

function cloneDocument(doc: EditorDocument): EditorDocument {
  return {
    width: doc.width,
    height: doc.height,
    layers: doc.layers.map((layer) => {
      if (layer.type === "pixel") {
        return { ...layer, pixels: { ...layer.pixels } }
      }
      if (layer.type === "text") {
        return { ...layer, colors: [...layer.colors] }
      }
      if (layer.type === "rect") {
        return {
          ...layer,
          colors: [...layer.colors],
          borderColors: [...layer.borderColors],
        }
      }
      return { ...layer }
    }),
  }
}

export default function PrefixGenerator() {
  const t = useTranslations("FlectoneTools.PrefixGenerator")
  const masterCanvasRef = useRef<HTMLCanvasElement>(null)
  const importJsonInputRef = useRef<HTMLInputElement>(null)

  const [doc, setDoc] = useState<EditorDocument>(() => createAdminDocument())
  const [history, setHistory] = useState<EditorDocument[]>(() => [
    createAdminDocument(),
  ])
  const [historyIndex, setHistoryIndex] = useState(0)
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(
    "tpl-admin-text"
  )
  const [activeTool, setActiveTool] = useState<EditorTool>("select")
  const [brushColor, setBrushColor] = useState("#FFFFFF")
  const [brushSize, setBrushSize] = useState(1)
  const [fontsLoaded, setFontsLoaded] = useState(false)
  const [imageLoadTick, setImageLoadTick] = useState(0)
  const [renderSnapshot, setRenderSnapshot] = useState<{
    boundsMap: Map<string, LayerBounds>
    rasterMap: Map<string, RasterizedLayer>
    version: number
  }>(() => ({
    boundsMap: new Map(),
    rasterMap: new Map(),
    version: 0,
  }))
  const [imagePickerOpen, setImagePickerOpen] = useState(false)
  const [imagePickerMode, setImagePickerMode] = useState<"add" | "replace">(
    "add"
  )
  const [templatePickerOpen, setTemplatePickerOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const storageReadyRef = useRef(false)

  const docRef = useRef(doc)
  useEffect(() => {
    docRef.current = doc
  }, [doc])

  const clampBrushSize = useCallback((size: number) => {
    return Math.max(MIN_BRUSH_SIZE, Math.min(MAX_BRUSH_SIZE, Math.round(size)))
  }, [])

  useEffect(() => {
    let active = true

    queueMicrotask(() => {
      if (!active) return
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY)
        if (raw) {
          const parsed = JSON.parse(raw) as SavedEditorState
          if (isValidDocument(parsed.doc)) {
            const restored = normalizeDocument(parsed.doc)
            setDoc(restored)
            setHistory([restored])
            setHistoryIndex(0)

            if (parsed.selectedLayerId === null) {
              setSelectedLayerId(null)
            } else if (
              typeof parsed.selectedLayerId === "string" &&
              restored.layers.some((l) => l.id === parsed.selectedLayerId)
            ) {
              setSelectedLayerId(parsed.selectedLayerId)
            } else {
              setSelectedLayerId(
                restored.layers[restored.layers.length - 1]?.id ?? null
              )
            }
          }
          if (isEditorTool(parsed.activeTool)) {
            setActiveTool(parsed.activeTool)
          }
          if (isValidHexColor(parsed.brushColor)) {
            setBrushColor(parsed.brushColor)
          }
          if (
            typeof parsed.brushSize === "number" &&
            Number.isFinite(parsed.brushSize)
          ) {
            setBrushSize(clampBrushSize(parsed.brushSize))
          }
        }
      } catch {
      } finally {
        storageReadyRef.current = true
      }
    })

    return () => {
      active = false
    }
  }, [clampBrushSize])

  useEffect(() => {
    if (!storageReadyRef.current) return
    const timer = window.setTimeout(() => {
      try {
        const payload: SavedEditorState = {
          doc,
          selectedLayerId,
          activeTool,
          brushColor,
          brushSize,
        }
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
      } catch {}
    }, 150)

    return () => window.clearTimeout(timer)
  }, [doc, selectedLayerId, activeTool, brushColor, brushSize])

  const commitDocument = useCallback(
    (nextDoc: EditorDocument) => {
      const snapshot = cloneDocument(nextDoc)
      setDoc(snapshot)
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1)
        const updated = [...sliced, snapshot]
        if (updated.length > MAX_HISTORY) {
          updated.shift()
        }
        return updated
      })
      setHistoryIndex((prev) => Math.min(prev + 1, MAX_HISTORY - 1))
    },
    [historyIndex]
  )

  const handleUndo = useCallback(() => {
    if (historyIndex <= 0) return
    const nextIndex = historyIndex - 1
    const target = cloneDocument(history[nextIndex])
    setHistoryIndex(nextIndex)
    setDoc(target)
    if (
      selectedLayerId &&
      !target.layers.some((l) => l.id === selectedLayerId)
    ) {
      setSelectedLayerId(target.layers[target.layers.length - 1]?.id ?? null)
    }
  }, [history, historyIndex, selectedLayerId])

  const handleRedo = useCallback(() => {
    if (historyIndex >= history.length - 1) return
    const nextIndex = historyIndex + 1
    const target = cloneDocument(history[nextIndex])
    setHistoryIndex(nextIndex)
    setDoc(target)
  }, [history, historyIndex])

  useEffect(() => {
    let active = true
    const loadFonts = async () => {
      try {
        await Promise.all(
          AVAILABLE_FONTS.map(async (f) => {
            try {
              await document.fonts.load(`${f.defaultSize}px "${f.family}"`)
            } catch {
              await document.fonts.ready
            }
          })
        )
        await document.fonts.ready
      } finally {
        if (active) {
          setFontsLoaded(true)
        }
      }
    }
    loadFonts()
    return () => {
      active = false
    }
  }, [])

  const triggerRerender = useCallback(() => {
    setImageLoadTick((v) => v + 1)
  }, [])

  useEffect(() => {
    if (!fontsLoaded) return
    const frame = requestAnimationFrame(() => {
      const canvas = masterCanvasRef.current
      if (!canvas) return
      const { boundsMap, rasterMap } = renderDocumentToCanvas(
        doc,
        canvas,
        triggerRerender
      )
      setRenderSnapshot((prev) => ({
        boundsMap,
        rasterMap,
        version: prev.version + 1,
      }))
    })
    return () => cancelAnimationFrame(frame)
  }, [doc, fontsLoaded, imageLoadTick, triggerRerender])

  const selectedLayer = useMemo(
    () => doc.layers.find((l) => l.id === selectedLayerId) ?? null,
    [doc.layers, selectedLayerId]
  )

  const selectedBounds = selectedLayerId
    ? (renderSnapshot.boundsMap.get(selectedLayerId) ?? null)
    : null

  const updateLayerLive = useCallback(
    (id: string, patch: Partial<EditorLayer>) => {
      setDoc((prev) => ({
        ...prev,
        layers: prev.layers.map((layer) =>
          layer.id === id ? ({ ...layer, ...patch } as EditorLayer) : layer
        ),
      }))
    },
    []
  )

  const updateLayerCommitted = useCallback(
    (id: string, patch: Partial<EditorLayer>) => {
      const next: EditorDocument = {
        ...docRef.current,
        layers: docRef.current.layers.map((layer) =>
          layer.id === id ? ({ ...layer, ...patch } as EditorLayer) : layer
        ),
      }
      commitDocument(next)
    },
    [commitDocument]
  )

  const handleAddTextLayer = useCallback(() => {
    const newLayer = createTextLayer({
      name: `${t("Layers.types.text")} ${docRef.current.layers.length + 1}`,
      text: "prefix",
      x: Math.max(1, Math.floor(docRef.current.width / 2) - 14),
      y: Math.max(0, Math.floor((docRef.current.height - 6) / 2)),
    })
    commitDocument({
      ...docRef.current,
      layers: [...docRef.current.layers, newLayer],
    })
    setSelectedLayerId(newLayer.id)
    setActiveTool("select")
  }, [commitDocument, t])

  const handleAddRectLayer = useCallback(() => {
    const newLayer = createRectLayer({
      name: `${t("Layers.types.rect")} ${docRef.current.layers.length + 1}`,
      x: 0,
      y: 0,
      width: docRef.current.width,
      height: docRef.current.height,
      colors: ["#3B82F6", "#6366F1"],
      cornerCut: 1,
    })
    commitDocument({
      ...docRef.current,
      layers: [newLayer, ...docRef.current.layers],
    })
    setSelectedLayerId(newLayer.id)
    setActiveTool("select")
  }, [commitDocument, t])

  const handleAddPixelLayer = useCallback(() => {
    const newLayer = createPixelLayer({
      name: `${t("Layers.types.pixel")} ${docRef.current.layers.length + 1}`,
    })
    commitDocument({
      ...docRef.current,
      layers: [...docRef.current.layers, newLayer],
    })
    setSelectedLayerId(newLayer.id)
    setActiveTool("pencil")
  }, [commitDocument, t])

  const insertOrReplaceImage = useCallback(
    (
      src: string,
      naturalWidth: number,
      naturalHeight: number,
      label: string
    ) => {
      const current = docRef.current
      if (imagePickerMode === "replace" && selectedLayerId) {
        const target = current.layers.find((l) => l.id === selectedLayerId)
        if (target && target.type === "image") {
          const fitScale = Math.min(
            1,
            current.width / Math.max(1, naturalWidth),
            current.height / Math.max(1, naturalHeight)
          )
          const w = Math.max(1, Math.round(naturalWidth * fitScale))
          const h = Math.max(1, Math.round(naturalHeight * fitScale))
          updateLayerCommitted(selectedLayerId, {
            src,
            naturalWidth,
            naturalHeight,
            width: w,
            height: h,
            name: label,
          })
          return
        }
      }

      const fitScale = Math.min(
        1,
        (current.width - 2) / Math.max(1, naturalWidth),
        current.height / Math.max(1, naturalHeight)
      )
      const w = Math.max(1, Math.round(naturalWidth * fitScale))
      const h = Math.max(1, Math.round(naturalHeight * fitScale))
      const newLayer = createImageLayer(src, naturalWidth, naturalHeight, {
        name: label,
        width: w,
        height: h,
        x: Math.max(0, Math.floor((current.width - w) / 2)),
        y: Math.max(0, Math.floor((current.height - h) / 2)),
      })
      commitDocument({
        ...current,
        layers: [...current.layers, newLayer],
      })
      setSelectedLayerId(newLayer.id)
      setActiveTool("select")
    },
    [commitDocument, imagePickerMode, selectedLayerId, updateLayerCommitted]
  )

  const handleUploadImageFile = useCallback(
    (file: File) => {
      const reader = new FileReader()
      reader.onload = () => {
        const dataUrl = typeof reader.result === "string" ? reader.result : ""
        if (!dataUrl) return
        const img = new window.Image()
        img.onload = () => {
          const cleanName =
            file.name.replace(/\.[^/.]+$/, "").slice(0, 24) || "Image"
          insertOrReplaceImage(
            dataUrl,
            img.naturalWidth || 16,
            img.naturalHeight || 16,
            cleanName
          )
        }
        img.src = dataUrl
      }
      reader.readAsDataURL(file)
    },
    [insertOrReplaceImage]
  )

  const ensureEditablePixelLayer = useCallback(
    (
      currentDoc: EditorDocument
    ): { doc: EditorDocument; layer: PixelLayer } => {
      const selected = currentDoc.layers.find((l) => l.id === selectedLayerId)
      if (selected && selected.type === "pixel" && !selected.locked) {
        return { doc: currentDoc, layer: selected }
      }
      const existing = [...currentDoc.layers]
        .reverse()
        .find((l): l is PixelLayer => l.type === "pixel" && !l.locked)
      if (existing) {
        setSelectedLayerId(existing.id)
        return { doc: currentDoc, layer: existing }
      }
      const created = createPixelLayer({
        name: `${t("Layers.types.pixel")} ${currentDoc.layers.length + 1}`,
      })
      setSelectedLayerId(created.id)
      return {
        doc: {
          ...currentDoc,
          layers: [...currentDoc.layers, created],
        },
        layer: created,
      }
    },
    [selectedLayerId, t]
  )

  const handlePaintPixels = useCallback(
    (
      points: [number, number][],
      mode: "pencil" | "brush" | "eraser",
      commit: boolean
    ) => {
      if (commit) {
        commitDocument(docRef.current)
        return
      }
      if (points.length === 0) return

      const offsets = getBrushOffsets(
        brushSize,
        mode === "brush" ? "circle" : "square"
      )

      setDoc((prev) => {
        const { doc: baseDoc, layer } = ensureEditablePixelLayer(prev)
        const nextPixels = { ...layer.pixels }
        const color = brushColor.toUpperCase()

        for (const [cx, cy] of points) {
          for (const [ox, oy] of offsets) {
            const px = cx + ox
            const py = cy + oy
            if (
              px < 0 ||
              py < 0 ||
              px >= baseDoc.width ||
              py >= baseDoc.height
            ) {
              continue
            }
            const key = `${px - layer.x},${py - layer.y}`
            if (mode === "eraser") {
              delete nextPixels[key]
            } else {
              nextPixels[key] = color
            }
          }
        }

        return {
          ...baseDoc,
          layers: baseDoc.layers.map((l) =>
            l.id === layer.id ? { ...layer, pixels: nextPixels } : l
          ),
        }
      })
    },
    [brushColor, brushSize, commitDocument, ensureEditablePixelLayer]
  )

  const handleFloodFill = useCallback(
    (px: number, py: number) => {
      const { doc: baseDoc, layer } = ensureEditablePixelLayer(docRef.current)
      const filled = floodFillPixelLayer(
        layer,
        baseDoc.width,
        baseDoc.height,
        px,
        py,
        brushColor
      )
      commitDocument({
        ...baseDoc,
        layers: baseDoc.layers.map((l) =>
          l.id === layer.id ? { ...layer, pixels: filled } : l
        ),
      })
    },
    [brushColor, commitDocument, ensureEditablePixelLayer]
  )

  const handlePickColor = useCallback(
    (hex: string) => {
      setBrushColor(hex)
      toast.add({
        title: `${t("Messages.colorPicked")}: ${hex}`,
        type: "info",
      })
    },
    [t]
  )

  const handleMoveLayer = useCallback(
    (id: string, direction: "up" | "down") => {
      const idx = docRef.current.layers.findIndex((l) => l.id === id)
      if (idx === -1) return
      const targetIdx = direction === "up" ? idx + 1 : idx - 1
      if (targetIdx < 0 || targetIdx >= docRef.current.layers.length) return
      const nextLayers = [...docRef.current.layers]
      ;[nextLayers[idx], nextLayers[targetIdx]] = [
        nextLayers[targetIdx],
        nextLayers[idx],
      ]
      commitDocument({ ...docRef.current, layers: nextLayers })
    },
    [commitDocument]
  )

  const handleReorderLayer = useCallback(
    (fromId: string, toId: string) => {
      const list = [...docRef.current.layers]
      const fromIdx = list.findIndex((l) => l.id === fromId)
      const toIdx = list.findIndex((l) => l.id === toId)
      if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return
      const [item] = list.splice(fromIdx, 1)
      list.splice(toIdx, 0, item)
      commitDocument({ ...docRef.current, layers: list })
    },
    [commitDocument]
  )

  const handleDuplicateLayer = useCallback(
    (id: string) => {
      const idx = docRef.current.layers.findIndex((l) => l.id === id)
      if (idx === -1) return
      const copy = cloneLayer(docRef.current.layers[idx])
      copy.name = `${copy.name} copy`
      copy.x += 1
      copy.y += 1
      const nextLayers = [...docRef.current.layers]
      nextLayers.splice(idx + 1, 0, copy)
      commitDocument({ ...docRef.current, layers: nextLayers })
      setSelectedLayerId(copy.id)
    },
    [commitDocument]
  )

  const handleDeleteLayer = useCallback(
    (id: string) => {
      const nextLayers = docRef.current.layers.filter((l) => l.id !== id)
      commitDocument({ ...docRef.current, layers: nextLayers })
      if (selectedLayerId === id) {
        setSelectedLayerId(nextLayers[nextLayers.length - 1]?.id ?? null)
      }
    },
    [commitDocument, selectedLayerId]
  )

  const handleToggleVisible = useCallback(
    (id: string) => {
      const target = docRef.current.layers.find((l) => l.id === id)
      if (target) {
        updateLayerCommitted(id, { visible: !target.visible })
      }
    },
    [updateLayerCommitted]
  )

  const handleToggleLocked = useCallback(
    (id: string) => {
      const target = docRef.current.layers.find((l) => l.id === id)
      if (target) {
        updateLayerCommitted(id, { locked: !target.locked })
      }
    },
    [updateLayerCommitted]
  )

  const handleAlignLayer = useCallback(
    (
      id: string,
      alignment: "left" | "centerH" | "right" | "top" | "centerV" | "bottom"
    ) => {
      const layer = docRef.current.layers.find((l) => l.id === id)
      const bounds = renderSnapshot.boundsMap.get(id)
      if (!layer || !bounds) return
      const offsetDx = bounds.x - layer.x
      const offsetDy = bounds.y - layer.y

      let nextX = layer.x
      let nextY = layer.y

      if (alignment === "left") nextX = -offsetDx
      if (alignment === "centerH") {
        nextX = Math.floor((docRef.current.width - bounds.width) / 2) - offsetDx
      }
      if (alignment === "right") {
        nextX = docRef.current.width - bounds.width - offsetDx
      }
      if (alignment === "top") nextY = -offsetDy
      if (alignment === "centerV") {
        nextY =
          Math.floor((docRef.current.height - bounds.height) / 2) - offsetDy
      }
      if (alignment === "bottom") {
        nextY = docRef.current.height - bounds.height - offsetDy
      }

      updateLayerCommitted(id, { x: nextX, y: nextY })
    },
    [renderSnapshot.boundsMap, updateLayerCommitted]
  )

  const handleCenterLayer = useCallback(
    (id: string) => {
      const layer = docRef.current.layers.find((l) => l.id === id)
      const bounds = renderSnapshot.boundsMap.get(id)
      if (!layer || !bounds) return
      const offsetDx = bounds.x - layer.x
      const offsetDy = bounds.y - layer.y
      const nextX =
        Math.floor((docRef.current.width - bounds.width) / 2) - offsetDx
      const nextY =
        Math.floor((docRef.current.height - bounds.height) / 2) - offsetDy
      updateLayerCommitted(id, { x: nextX, y: nextY })
    },
    [renderSnapshot.boundsMap, updateLayerCommitted]
  )

  const handleClearPixelLayer = useCallback(
    (id: string) => {
      updateLayerCommitted(id, { pixels: {} })
    },
    [updateLayerCommitted]
  )

  const handleFlipPixelLayer = useCallback(
    (id: string, axis: "x" | "y") => {
      const layer = docRef.current.layers.find((l) => l.id === id)
      if (!layer || layer.type !== "pixel") return
      const entries = Object.entries(layer.pixels)
      if (entries.length === 0) return

      const coords = entries.map(([k, color]) => {
        const [x, y] = k.split(",").map(Number)
        return { x, y, color }
      })
      const minX = Math.min(...coords.map((c) => c.x))
      const maxX = Math.max(...coords.map((c) => c.x))
      const minY = Math.min(...coords.map((c) => c.y))
      const maxY = Math.max(...coords.map((c) => c.y))

      const flipped: Record<string, string> = {}
      for (const c of coords) {
        const nx = axis === "x" ? minX + (maxX - c.x) : c.x
        const ny = axis === "y" ? minY + (maxY - c.y) : c.y
        flipped[`${nx},${ny}`] = c.color
      }
      updateLayerCommitted(id, { pixels: flipped })
    },
    [updateLayerCommitted]
  )

  const handleResizeCanvas = useCallback(
    (width: number, height: number) => {
      const clampedW = Math.max(
        MIN_CANVAS_SIZE,
        Math.min(MAX_CANVAS_WIDTH, Math.round(width))
      )
      const clampedH = Math.max(
        MIN_CANVAS_SIZE,
        Math.min(MAX_CANVAS_HEIGHT, Math.round(height))
      )
      commitDocument({
        ...docRef.current,
        width: clampedW,
        height: clampedH,
      })
    },
    [commitDocument]
  )

  const handleSnapCanvasTo8px = useCallback(() => {
    const nextW = Math.min(
      MAX_CANVAS_WIDTH,
      Math.max(8, Math.ceil(docRef.current.width / 8) * 8)
    )
    const nextH = Math.min(
      MAX_CANVAS_HEIGHT,
      Math.max(8, Math.ceil(docRef.current.height / 8) * 8)
    )
    handleResizeCanvas(nextW, nextH)
  }, [handleResizeCanvas])

  const handleTrimCanvas = useCallback(() => {
    const master = masterCanvasRef.current
    if (!master) return
    const trim = computeTrimBounds(master)
    if (!trim) return

    const nextW = Math.max(MIN_CANVAS_SIZE, trim.width)
    const nextH = Math.max(MIN_CANVAS_SIZE, trim.height)
    const padX = Math.floor((nextW - trim.width) / 2)
    const padY = Math.floor((nextH - trim.height) / 2)

    const shiftedLayers = docRef.current.layers.map((layer) => ({
      ...layer,
      x: layer.x - trim.x + padX,
      y: layer.y - trim.y + padY,
    }))

    commitDocument({
      width: nextW,
      height: nextH,
      layers: shiftedLayers,
    })
  }, [commitDocument])

  const handleApplyTemplate = useCallback(
    (templateId: string) => {
      const tpl = TEMPLATE_PRESETS.find((item) => item.id === templateId)
      if (!tpl) return
      const created = tpl.create()
      commitDocument(created)
      setSelectedLayerId(created.layers[created.layers.length - 1]?.id ?? null)
    },
    [commitDocument]
  )

  const handleDownloadPng = useCallback((scale = 1) => {
    const master = masterCanvasRef.current
    if (!master) return
    const url = exportScaledCanvasDataUrl(master, scale)
    const textLayer = docRef.current.layers.find((l) => l.type === "text")
    const baseName = textLayer
      ? textLayer.text
          .toLowerCase()
          .replace(/[^a-z0-9_-]+/g, "-")
          .replace(/^-|-$/g, "") || "prefix"
      : "prefix"
    const link = document.createElement("a")
    link.download = `${baseName}${scale > 1 ? `-${scale}x` : ""}.png`
    link.href = url
    link.click()
  }, [])

  const handleCopyPng = useCallback(async () => {
    const master = masterCanvasRef.current
    if (!master) return
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        master.toBlob(resolve, "image/png")
      )
      if (!blob || !navigator.clipboard?.write) {
        throw new Error("Clipboard unsupported")
      }
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ])
      toast.add({ title: t("Messages.copiedPng"), type: "success" })
    } catch {
      toast.add({ title: t("Messages.copyFailed"), type: "error" })
    }
  }, [t])

  const handleExportProject = useCallback(() => {
    const json = JSON.stringify(docRef.current, null, 2)
    const blob = new Blob([json], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.download = "prefix-project.json"
    link.href = url
    link.click()
    URL.revokeObjectURL(url)
  }, [])

  const handleImportProject = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result)) as EditorDocument
          if (
            typeof parsed.width === "number" &&
            typeof parsed.height === "number" &&
            Array.isArray(parsed.layers)
          ) {
            commitDocument(parsed)
            setSelectedLayerId(
              parsed.layers[parsed.layers.length - 1]?.id ?? null
            )
            toast.add({ title: t("Messages.projectLoaded"), type: "success" })
          }
        } catch {
          toast.add({ title: t("Messages.invalidProject"), type: "error" })
        }
      }
      reader.readAsText(file)
      e.target.value = ""
    },
    [commitDocument, t]
  )

  const handleReset = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {}
    const fresh = createAdminDocument()
    commitDocument(fresh)
    setSelectedLayerId("tpl-admin-text")
    setActiveTool("select")
  }, [commitDocument])

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items
      if (!items) return
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile()
          if (file) {
            e.preventDefault()
            setImagePickerMode("add")
            handleUploadImageFile(file)
            toast.add({ title: t("Messages.pastedImage"), type: "info" })
          }
          break
        }
      }
    }
    window.addEventListener("paste", onPaste)
    return () => window.removeEventListener("paste", onPaste)
  }, [handleUploadImageFile, t])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const isEditingInput =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable

      const code = e.code
      const hasMod = e.ctrlKey || e.metaKey

      if (hasMod && code === "KeyZ") {
        if (isEditingInput) return
        e.preventDefault()
        if (e.shiftKey) {
          handleRedo()
        } else {
          handleUndo()
        }
        return
      }

      if (hasMod && code === "KeyY") {
        if (isEditingInput) return
        e.preventDefault()
        handleRedo()
        return
      }

      if (hasMod && code === "KeyD") {
        if (isEditingInput || !selectedLayerId) return
        e.preventDefault()
        handleDuplicateLayer(selectedLayerId)
        return
      }

      if (isEditingInput || hasMod || e.altKey) return

      if (code === "KeyV") setActiveTool("select")
      else if (code === "KeyB") setActiveTool("pencil")
      else if (code === "KeyP") setActiveTool("brush")
      else if (code === "KeyE") setActiveTool("eraser")
      else if (code === "KeyG") setActiveTool("fill")
      else if (code === "KeyI") setActiveTool("eyedropper")
      else if (code === "KeyH") setActiveTool("pan")
      else if (code === "BracketLeft") {
        e.preventDefault()
        setBrushSize((s) => clampBrushSize(s - 1))
      } else if (code === "BracketRight") {
        e.preventDefault()
        setBrushSize((s) => clampBrushSize(s + 1))
      } else if (
        (code === "Delete" || code === "Backspace") &&
        selectedLayerId
      ) {
        e.preventDefault()
        handleDeleteLayer(selectedLayerId)
      } else if (
        selectedLayerId &&
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(code)
      ) {
        const layer = docRef.current.layers.find(
          (l) => l.id === selectedLayerId
        )
        if (!layer || layer.locked) return
        e.preventDefault()
        const step = e.shiftKey ? 4 : 1
        const dx =
          code === "ArrowLeft" ? -step : code === "ArrowRight" ? step : 0
        const dy = code === "ArrowUp" ? -step : code === "ArrowDown" ? step : 0
        updateLayerCommitted(selectedLayerId, {
          x: layer.x + dx,
          y: layer.y + dy,
        })
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [
    clampBrushSize,
    handleDeleteLayer,
    handleDuplicateLayer,
    handleRedo,
    handleUndo,
    selectedLayerId,
    updateLayerCommitted,
  ])

  const tools: { id: EditorTool; icon: React.ReactNode; keyHint: string }[] = [
    { id: "select", icon: <MousePointer2 />, keyHint: "V" },
    { id: "pencil", icon: <Pencil />, keyHint: "B" },
    { id: "brush", icon: <Paintbrush />, keyHint: "P" },
    { id: "eraser", icon: <Eraser />, keyHint: "E" },
    { id: "fill", icon: <PaintBucket />, keyHint: "G" },
    { id: "eyedropper", icon: <Pipette />, keyHint: "I" },
    { id: "pan", icon: <Hand />, keyHint: "H" },
  ]

  const canUndo = historyIndex > 0
  const canRedo = historyIndex < history.length - 1

  return (
    <TooltipProvider delay={250}>
      <div className="flex w-full flex-col gap-3">
        <canvas ref={masterCanvasRef} className="hidden" />
        <input
          ref={importJsonInputRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={handleImportProject}
        />

        <div className="flex flex-col gap-2 rounded-xl border bg-card p-2 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 sm:flex-nowrap lg:contents">
            <div className="contents lg:flex lg:items-center lg:gap-1.5">
              <div className="flex w-full items-center justify-between gap-0.5 overflow-x-auto rounded-lg bg-muted-card p-0.5 sm:w-auto sm:justify-start">
                {tools.map((tool) => (
                  <EditorTooltip
                    key={tool.id}
                    label={t(`Tools.${tool.id}`)}
                    shortcut={tool.keyHint}
                  >
                    <Button
                      type="button"
                      variant={activeTool === tool.id ? "default" : "ghost"}
                      size="icon-sm"
                      onClick={() => setActiveTool(tool.id)}
                      className="shrink-0"
                    >
                      {tool.icon}
                    </Button>
                  </EditorTooltip>
                ))}
              </div>

              <Separator className="sm:hidden" />

              <div className="flex items-center gap-1.5 sm:mr-auto lg:mr-0">
                <DropdownMenu>
                  <EditorTooltip label={t("Inspector.brushColor")}>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          className="gap-1.5 px-2.5"
                        />
                      }
                    >
                      <span
                        className="size-3.5 rounded-[4px]"
                        style={{ backgroundColor: brushColor }}
                      />
                      <span className="hidden font-mono text-xs min-[360px]:inline">
                        {brushColor.toUpperCase()}
                      </span>
                    </DropdownMenuTrigger>
                  </EditorTooltip>
                  <DropdownMenuContent className="flex w-fit flex-col gap-2.5 p-3">
                    <HexColorPicker
                      color={brushColor}
                      onChange={setBrushColor}
                    />
                    <div className="grid grid-cols-8 gap-1">
                      {MINECRAFT_PALETTE.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setBrushColor(hex)}
                          className="size-5 rounded-[3px] transition hover:scale-110"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </DropdownMenuContent>
                </DropdownMenu>

                <DropdownMenu>
                  <EditorTooltip label={t("Inspector.brushSize")}>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          className="gap-1.5 px-2.5 font-mono text-xs"
                        />
                      }
                    >
                      <span className="flex size-3.5 items-center justify-center">
                        <span
                          className={cn(
                            "block bg-foreground",
                            activeTool === "brush"
                              ? "rounded-full"
                              : "rounded-[1px]"
                          )}
                          style={{
                            width: `${Math.min(12, Math.max(3, brushSize * 2))}px`,
                            height: `${Math.min(12, Math.max(3, brushSize * 2))}px`,
                          }}
                        />
                      </span>
                      <span>{brushSize}px</span>
                    </DropdownMenuTrigger>
                  </EditorTooltip>
                  <DropdownMenuContent className="flex w-48 flex-col gap-2.5 p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">
                        {t("Inspector.brushSize")}
                      </span>
                      <span className="font-mono font-medium">
                        {brushSize}×{brushSize}px
                      </span>
                    </div>
                    <Slider
                      value={[brushSize]}
                      min={MIN_BRUSH_SIZE}
                      max={MAX_BRUSH_SIZE}
                      step={1}
                      onValueChange={(v) =>
                        setBrushSize(clampBrushSize(toSingleValue(v)))
                      }
                    />
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
            <Separator
              orientation="vertical"
              className="hidden h-6 lg:block data-vertical:self-center"
            />
            <div className="flex items-center gap-0.5">
              <EditorTooltip label={t("Toolbar.undo")} shortcut="Ctrl+Z">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={!canUndo}
                  onClick={handleUndo}
                >
                  <Undo2 />
                </Button>
              </EditorTooltip>
              <EditorTooltip label={t("Toolbar.redo")} shortcut="Ctrl+Y">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={!canRedo}
                  onClick={handleRedo}
                >
                  <Redo2 />
                </Button>
              </EditorTooltip>
            </div>
          </div>
          <Separator
            orientation="vertical"
            className="hidden h-6 lg:block data-vertical:self-center"
          />
          <div className="flex items-center justify-between gap-2 border-t pt-2 lg:contents">
            <div className="flex items-center gap-1 sm:gap-2 lg:contents">
              <div className="flex items-center gap-1 sm:gap-1.5">
                <EditorTooltip label={t("Toolbar.canvasSettings")}>
                  <Button
                    type="button"
                    variant={selectedLayerId === null ? "default" : "ghost"}
                    size="icon-sm"
                    onClick={() => setSelectedLayerId(null)}
                  >
                    <Frame />
                  </Button>
                </EditorTooltip>

                <EditorTooltip label={t("Toolbar.templates")}>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="gap-1.5 px-2 sm:px-2.5"
                    onClick={() => setTemplatePickerOpen(true)}
                  >
                    <LayoutTemplate className="size-3.5" />
                    <span className="hidden sm:inline">
                      {t("Toolbar.templates")}
                    </span>
                  </Button>
                </EditorTooltip>
              </div>
              <Separator
                orientation="vertical"
                className="hidden h-6 lg:block data-vertical:self-center"
              />
              <div className="flex items-center gap-1 sm:gap-1.5">
                <DropdownMenu>
                  <EditorTooltip label={t("Toolbar.project")}>
                    <DropdownMenuTrigger
                      render={
                        <Button type="button" variant="ghost" size="icon-sm" />
                      }
                    >
                      <FolderOpen />
                    </DropdownMenuTrigger>
                  </EditorTooltip>
                  <DropdownMenuContent align="end" className="w-52">
                    <DropdownMenuItem onClick={handleExportProject}>
                      <FileDown className="size-3.5" />
                      {t("Toolbar.exportJson")}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => importJsonInputRef.current?.click()}
                    >
                      <FileUp className="size-3.5" />
                      {t("Toolbar.importJson")}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={handleReset}
                    >
                      <RotateCcw className="size-3.5" />
                      {t("reset")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <EditorTooltip label={t("Inspector.shortcutsTitle")}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setShortcutsOpen(true)}
                  >
                    <Keyboard />
                  </Button>
                </EditorTooltip>
              </div>
            </div>
            <Separator
              orientation="vertical"
              className="hidden h-6 lg:block data-vertical:self-center"
            />
            <div className="flex shrink-0 items-center">
              <Button
                type="button"
                size="sm"
                onClick={() => handleDownloadPng(1)}
                className="rounded-r-none px-2.5"
              >
                <Download className="size-3.5" />
                <span>{t("download")}</span>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      type="button"
                      size="sm"
                      className="rounded-l-none border-l border-primary-foreground/20 px-1.5"
                    />
                  }
                >
                  <ChevronDown className="size-3.5" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  <DropdownMenuItem onClick={() => handleDownloadPng(1)}>
                    <Download className="size-3.5" />
                    PNG 1x ({doc.width}×{doc.height})
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleDownloadPng(2)}>
                    <Download className="size-3.5" />
                    PNG 2x ({doc.width * 2}×{doc.height * 2})
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleDownloadPng(4)}>
                    <Download className="size-3.5" />
                    PNG 4x ({doc.width * 4}×{doc.height * 4})
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleDownloadPng(8)}>
                    <Download className="size-3.5" />
                    PNG 8x ({doc.width * 8}×{doc.height * 8})
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleCopyPng}>
                    <ClipboardCopy className="size-3.5" />
                    {t("Toolbar.copyPng")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[216px_minmax(0,1fr)_272px]">
          <LayersPanel
            layers={doc.layers}
            selectedLayerId={selectedLayerId}
            onSelectLayer={setSelectedLayerId}
            onAddTextLayer={handleAddTextLayer}
            onAddRectLayer={handleAddRectLayer}
            onOpenImagePicker={() => {
              setImagePickerMode("add")
              setImagePickerOpen(true)
            }}
            onAddPixelLayer={handleAddPixelLayer}
            onToggleVisible={handleToggleVisible}
            onToggleLocked={handleToggleLocked}
            onRenameLayer={(id, name) => updateLayerCommitted(id, { name })}
            onMoveLayer={handleMoveLayer}
            onReorderLayer={handleReorderLayer}
            onDuplicateLayer={handleDuplicateLayer}
            onDeleteLayer={handleDeleteLayer}
            onCenterLayer={handleCenterLayer}
          />

          <CanvasStage
            doc={doc}
            selectedLayerId={selectedLayerId}
            activeTool={activeTool}
            brushColor={brushColor}
            brushSize={brushSize}
            canUndo={canUndo}
            canRedo={canRedo}
            masterCanvasRef={masterCanvasRef}
            boundsMap={renderSnapshot.boundsMap}
            rasterMap={renderSnapshot.rasterMap}
            renderVersion={renderSnapshot.version}
            onSelectLayer={setSelectedLayerId}
            onUpdateLayerLive={updateLayerLive}
            onCommitDocument={commitDocument}
            onPaintPixels={handlePaintPixels}
            onFloodFill={handleFloodFill}
            onPickColor={handlePickColor}
            onDropImageFile={(file) => {
              setImagePickerMode("add")
              handleUploadImageFile(file)
            }}
            onAddTextLayer={handleAddTextLayer}
            onAddRectLayer={handleAddRectLayer}
            onOpenImagePicker={() => {
              setImagePickerMode("add")
              setImagePickerOpen(true)
            }}
            onAddPixelLayer={handleAddPixelLayer}
            onDuplicateLayer={handleDuplicateLayer}
            onDeleteLayer={handleDeleteLayer}
            onMoveLayer={handleMoveLayer}
            onToggleVisible={handleToggleVisible}
            onToggleLocked={handleToggleLocked}
            onAlignLayer={handleAlignLayer}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onTrimCanvas={handleTrimCanvas}
            onCopyPng={handleCopyPng}
            onDownloadPng={handleDownloadPng}
          />

          <LayerInspector
            doc={doc}
            selectedLayer={selectedLayer}
            selectedBounds={selectedBounds}
            brushColor={brushColor}
            brushSize={brushSize}
            onBrushColorChange={setBrushColor}
            onBrushSizeChange={(size) => setBrushSize(clampBrushSize(size))}
            onUpdateLayer={updateLayerCommitted}
            onAlignLayer={handleAlignLayer}
            onReplaceImage={() => {
              setImagePickerMode("replace")
              setImagePickerOpen(true)
            }}
            onClearPixelLayer={handleClearPixelLayer}
            onFlipPixelLayer={handleFlipPixelLayer}
            onResizeCanvas={handleResizeCanvas}
            onSnapCanvasTo8px={handleSnapCanvasTo8px}
            onTrimCanvas={handleTrimCanvas}
          />
        </div>

        <ImagePickerDialog
          open={imagePickerOpen}
          onOpenChange={setImagePickerOpen}
          onSelectImage={insertOrReplaceImage}
          onUploadFile={handleUploadImageFile}
        />

        <TemplatePickerDialog
          open={templatePickerOpen}
          onOpenChange={setTemplatePickerOpen}
          onSelectTemplate={handleApplyTemplate}
        />

        <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
      </div>
    </TooltipProvider>
  )
}
