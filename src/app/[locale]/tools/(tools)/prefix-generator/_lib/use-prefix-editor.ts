import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import { toast } from "@/components/ui/toast"
import {
  computeTrimBounds,
  exportScaledCanvasDataUrl,
  floodFillPixelLayer,
  renderDocumentToCanvas,
  type RasterizedLayer,
} from "./canvas-renderer"
import {
  clampCanvasDimensions,
  computeAlignedPosition,
  computeCenteredPosition,
  duplicateLayerInList,
  flipPixelsAxis,
  getDownloadFilename,
  moveLayerInList,
  paintPixelsOnLayer,
  reorderLayerInList,
  trimDocumentToBounds,
  type LayerAlignment,
} from "./editor-actions"
import {
  AVAILABLE_FONTS,
  MAX_CANVAS_HEIGHT,
  MAX_CANVAS_WIDTH,
  TEMPLATE_PRESETS,
  createAdminDocument,
  createImageLayer,
  createPixelLayer,
  createRectLayer,
  createTextLayer,
} from "./editor-presets"
import {
  MAX_HISTORY,
  clampBrushSize,
  clearEditorState,
  cloneDocument,
  isEditorTool,
  isValidDocument,
  isValidHexColor,
  loadEditorState,
  normalizeDocument,
  saveEditorState,
} from "./editor-storage"
import type {
  EditorDocument,
  EditorLayer,
  EditorTool,
  LayerBounds,
  PixelLayer,
} from "./editor-types"
import { useEditorShortcuts } from "./use-editor-shortcuts"

export function usePrefixEditor() {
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

  useEffect(() => {
    let active = true

    queueMicrotask(() => {
      if (!active) return
      try {
        const parsed = loadEditorState()
        if (parsed) {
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
      } finally {
        storageReadyRef.current = true
      }
    })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!storageReadyRef.current) return
    const timer = window.setTimeout(() => {
      saveEditorState({
        doc,
        selectedLayerId,
        activeTool,
        brushColor,
        brushSize,
      })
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
      commitDocument({
        ...docRef.current,
        layers: docRef.current.layers.map((layer) =>
          layer.id === id ? ({ ...layer, ...patch } as EditorLayer) : layer
        ),
      })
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
          updateLayerCommitted(selectedLayerId, {
            src,
            naturalWidth,
            naturalHeight,
            width: Math.max(1, Math.round(naturalWidth * fitScale)),
            height: Math.max(1, Math.round(naturalHeight * fitScale)),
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

      setDoc((prev) => {
        const { doc: baseDoc, layer } = ensureEditablePixelLayer(prev)
        const nextPixels = paintPixelsOnLayer(
          layer,
          baseDoc.width,
          baseDoc.height,
          points,
          mode,
          brushColor,
          brushSize
        )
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
      const nextLayers = moveLayerInList(docRef.current.layers, id, direction)
      if (nextLayers) commitDocument({ ...docRef.current, layers: nextLayers })
    },
    [commitDocument]
  )

  const handleReorderLayer = useCallback(
    (fromId: string, toId: string) => {
      const nextLayers = reorderLayerInList(docRef.current.layers, fromId, toId)
      if (nextLayers) commitDocument({ ...docRef.current, layers: nextLayers })
    },
    [commitDocument]
  )

  const handleDuplicateLayer = useCallback(
    (id: string) => {
      const result = duplicateLayerInList(docRef.current.layers, id)
      if (!result) return
      commitDocument({ ...docRef.current, layers: result.layers })
      setSelectedLayerId(result.copyId)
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
      if (target) updateLayerCommitted(id, { visible: !target.visible })
    },
    [updateLayerCommitted]
  )

  const handleToggleLocked = useCallback(
    (id: string) => {
      const target = docRef.current.layers.find((l) => l.id === id)
      if (target) updateLayerCommitted(id, { locked: !target.locked })
    },
    [updateLayerCommitted]
  )

  const handleAlignLayer = useCallback(
    (id: string, alignment: LayerAlignment) => {
      const layer = docRef.current.layers.find((l) => l.id === id)
      const bounds = renderSnapshot.boundsMap.get(id)
      if (!layer || !bounds) return
      const pos = computeAlignedPosition(
        layer,
        bounds,
        docRef.current.width,
        docRef.current.height,
        alignment
      )
      updateLayerCommitted(id, pos)
    },
    [renderSnapshot.boundsMap, updateLayerCommitted]
  )

  const handleCenterLayer = useCallback(
    (id: string) => {
      const layer = docRef.current.layers.find((l) => l.id === id)
      const bounds = renderSnapshot.boundsMap.get(id)
      if (!layer || !bounds) return
      const pos = computeCenteredPosition(
        layer,
        bounds,
        docRef.current.width,
        docRef.current.height
      )
      updateLayerCommitted(id, pos)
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
      const flipped = flipPixelsAxis(layer.pixels, axis)
      if (flipped) updateLayerCommitted(id, { pixels: flipped })
    },
    [updateLayerCommitted]
  )

  const handleResizeCanvas = useCallback(
    (width: number, height: number) => {
      const dims = clampCanvasDimensions(width, height)
      commitDocument({ ...docRef.current, ...dims })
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
    commitDocument(trimDocumentToBounds(docRef.current, trim))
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
    const link = document.createElement("a")
    link.download = getDownloadFilename(docRef.current, scale)
    link.href = exportScaledCanvasDataUrl(master, scale)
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
    const blob = new Blob([JSON.stringify(docRef.current, null, 2)], {
      type: "application/json",
    })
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
          const parsed = JSON.parse(String(reader.result))
          if (isValidDocument(parsed)) {
            const restored = normalizeDocument(parsed)
            commitDocument(restored)
            setSelectedLayerId(
              restored.layers[restored.layers.length - 1]?.id ?? null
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
    clearEditorState()
    const fresh = createAdminDocument()
    commitDocument(fresh)
    setSelectedLayerId("tpl-admin-text")
    setActiveTool("select")
  }, [commitDocument])

  const openImagePicker = useCallback((mode: "add" | "replace") => {
    setImagePickerMode(mode)
    setImagePickerOpen(true)
  }, [])

  const handleDropOrPasteImage = useCallback(
    (file: File) => {
      setImagePickerMode("add")
      handleUploadImageFile(file)
    },
    [handleUploadImageFile]
  )

  useEditorShortcuts({
    docRef,
    selectedLayerId,
    pastedImageMessage: t("Messages.pastedImage"),
    onSetTool: setActiveTool,
    onChangeBrushSize: setBrushSize,
    onUndo: handleUndo,
    onRedo: handleRedo,
    onDuplicateLayer: handleDuplicateLayer,
    onDeleteLayer: handleDeleteLayer,
    onUpdateLayer: updateLayerCommitted,
    onPasteImageFile: handleDropOrPasteImage,
  })

  return {
    masterCanvasRef,
    importJsonInputRef,
    doc,
    selectedLayerId,
    selectedLayer,
    selectedBounds,
    activeTool,
    brushColor,
    brushSize,
    renderSnapshot,
    canUndo: historyIndex > 0,
    canRedo: historyIndex < history.length - 1,
    imagePickerOpen,
    templatePickerOpen,
    shortcutsOpen,
    setSelectedLayerId,
    setActiveTool,
    setBrushColor,
    setBrushSize,
    setImagePickerOpen,
    setTemplatePickerOpen,
    setShortcutsOpen,
    openImagePicker,
    commitDocument,
    handleUndo,
    handleRedo,
    updateLayerLive,
    updateLayerCommitted,
    handleAddTextLayer,
    handleAddRectLayer,
    handleAddPixelLayer,
    insertOrReplaceImage,
    handleUploadImageFile,
    handleDropOrPasteImage,
    handlePaintPixels,
    handleFloodFill,
    handlePickColor,
    handleMoveLayer,
    handleReorderLayer,
    handleDuplicateLayer,
    handleDeleteLayer,
    handleToggleVisible,
    handleToggleLocked,
    handleAlignLayer,
    handleCenterLayer,
    handleClearPixelLayer,
    handleFlipPixelLayer,
    handleResizeCanvas,
    handleSnapCanvasTo8px,
    handleTrimCanvas,
    handleApplyTemplate,
    handleDownloadPng,
    handleCopyPng,
    handleExportProject,
    handleImportProject,
    handleReset,
  }
}
