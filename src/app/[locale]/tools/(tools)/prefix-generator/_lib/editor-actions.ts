import {
  MAX_CANVAS_HEIGHT,
  MAX_CANVAS_WIDTH,
  MIN_CANVAS_SIZE,
  cloneLayer,
  getBrushOffsets,
} from "./editor-presets"
import type {
  EditorDocument,
  EditorLayer,
  LayerBounds,
  PixelLayer,
} from "./editor-types"

export type LayerAlignment =
  "left" | "centerH" | "right" | "top" | "centerV" | "bottom"

export function moveLayerInList(
  layers: EditorLayer[],
  id: string,
  direction: "up" | "down"
): EditorLayer[] | null {
  const idx = layers.findIndex((l) => l.id === id)
  if (idx === -1) return null
  const targetIdx = direction === "up" ? idx + 1 : idx - 1
  if (targetIdx < 0 || targetIdx >= layers.length) return null
  const next = [...layers]
  ;[next[idx], next[targetIdx]] = [next[targetIdx], next[idx]]
  return next
}

export function reorderLayerInList(
  layers: EditorLayer[],
  fromId: string,
  toId: string
): EditorLayer[] | null {
  const next = [...layers]
  const fromIdx = next.findIndex((l) => l.id === fromId)
  const toIdx = next.findIndex((l) => l.id === toId)
  if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return null
  const [item] = next.splice(fromIdx, 1)
  next.splice(toIdx, 0, item)
  return next
}

export function duplicateLayerInList(
  layers: EditorLayer[],
  id: string
): { layers: EditorLayer[]; copyId: string } | null {
  const idx = layers.findIndex((l) => l.id === id)
  if (idx === -1) return null
  const copy = cloneLayer(layers[idx])
  copy.name = `${copy.name} copy`
  copy.x += 1
  copy.y += 1
  const next = [...layers]
  next.splice(idx + 1, 0, copy)
  return { layers: next, copyId: copy.id }
}

export function computeAlignedPosition(
  layer: EditorLayer,
  bounds: LayerBounds,
  canvasWidth: number,
  canvasHeight: number,
  alignment: LayerAlignment
): { x: number; y: number } {
  const offsetDx = bounds.x - layer.x
  const offsetDy = bounds.y - layer.y

  let x = layer.x
  let y = layer.y

  if (alignment === "left") x = -offsetDx
  if (alignment === "centerH") {
    x = Math.floor((canvasWidth - bounds.width) / 2) - offsetDx
  }
  if (alignment === "right") {
    x = canvasWidth - bounds.width - offsetDx
  }
  if (alignment === "top") y = -offsetDy
  if (alignment === "centerV") {
    y = Math.floor((canvasHeight - bounds.height) / 2) - offsetDy
  }
  if (alignment === "bottom") {
    y = canvasHeight - bounds.height - offsetDy
  }

  return { x, y }
}

export function computeCenteredPosition(
  layer: EditorLayer,
  bounds: LayerBounds,
  canvasWidth: number,
  canvasHeight: number
): { x: number; y: number } {
  const offsetDx = bounds.x - layer.x
  const offsetDy = bounds.y - layer.y
  return {
    x: Math.floor((canvasWidth - bounds.width) / 2) - offsetDx,
    y: Math.floor((canvasHeight - bounds.height) / 2) - offsetDy,
  }
}

export function paintPixelsOnLayer(
  layer: PixelLayer,
  canvasWidth: number,
  canvasHeight: number,
  points: [number, number][],
  mode: "pencil" | "brush" | "eraser",
  brushColor: string,
  brushSize: number
): Record<string, string> {
  const offsets = getBrushOffsets(
    brushSize,
    mode === "brush" ? "circle" : "square"
  )
  const nextPixels = { ...layer.pixels }
  const color = brushColor.toUpperCase()

  for (const [cx, cy] of points) {
    for (const [ox, oy] of offsets) {
      const px = cx + ox
      const py = cy + oy
      if (px < 0 || py < 0 || px >= canvasWidth || py >= canvasHeight) {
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

  return nextPixels
}

export function flipPixelsAxis(
  pixels: Record<string, string>,
  axis: "x" | "y"
): Record<string, string> | null {
  const entries = Object.entries(pixels)
  if (entries.length === 0) return null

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
  return flipped
}

export function clampCanvasDimensions(
  width: number,
  height: number
): { width: number; height: number } {
  return {
    width: Math.max(
      MIN_CANVAS_SIZE,
      Math.min(MAX_CANVAS_WIDTH, Math.round(width))
    ),
    height: Math.max(
      MIN_CANVAS_SIZE,
      Math.min(MAX_CANVAS_HEIGHT, Math.round(height))
    ),
  }
}

export function trimDocumentToBounds(
  doc: EditorDocument,
  trim: LayerBounds
): EditorDocument {
  const nextW = Math.max(MIN_CANVAS_SIZE, trim.width)
  const nextH = Math.max(MIN_CANVAS_SIZE, trim.height)
  const padX = Math.floor((nextW - trim.width) / 2)
  const padY = Math.floor((nextH - trim.height) / 2)

  return {
    width: nextW,
    height: nextH,
    layers: doc.layers.map((layer) => ({
      ...layer,
      x: layer.x - trim.x + padX,
      y: layer.y - trim.y + padY,
    })),
  }
}

export function getDownloadFilename(
  doc: EditorDocument,
  scale: number
): string {
  const textLayer = doc.layers.find((l) => l.type === "text")
  const baseName = textLayer
    ? textLayer.text
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, "-")
        .replace(/^-|-$/g, "") || "prefix"
    : "prefix"
  return `${baseName}${scale > 1 ? `-${scale}x` : ""}.png`
}
