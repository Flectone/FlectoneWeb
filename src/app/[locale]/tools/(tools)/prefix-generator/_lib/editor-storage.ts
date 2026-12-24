import {
  MAX_CANVAS_HEIGHT,
  MAX_CANVAS_WIDTH,
  MIN_CANVAS_SIZE,
} from "./editor-presets"
import type { EditorDocument, EditorLayer, EditorTool } from "./editor-types"
import { cloneCharStyles } from "./text-styles"

export const STORAGE_KEY = "flectone:prefix-generator:v1"
export const MAX_HISTORY = 50
export const MIN_BRUSH_SIZE = 1
export const MAX_BRUSH_SIZE = 8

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

export interface SavedEditorState {
  doc?: unknown
  selectedLayerId?: unknown
  activeTool?: unknown
  brushColor?: unknown
  brushSize?: unknown
}

export function clampBrushSize(size: number): number {
  return Math.max(MIN_BRUSH_SIZE, Math.min(MAX_BRUSH_SIZE, Math.round(size)))
}

export function cloneDocument(doc: EditorDocument): EditorDocument {
  return {
    width: doc.width,
    height: doc.height,
    layers: doc.layers.map((layer) => {
      if (layer.type === "pixel") {
        return { ...layer, pixels: { ...layer.pixels } }
      }
      if (layer.type === "text") {
        return {
          ...layer,
          colors: [...layer.colors],
          charStyles: cloneCharStyles(layer.charStyles),
        }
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

export function isEditorTool(value: unknown): value is EditorTool {
  return (
    typeof value === "string" &&
    (VALID_TOOLS as readonly string[]).includes(value)
  )
}

export function isValidHexColor(value: unknown): value is string {
  return typeof value === "string" && /^#[0-9A-Fa-f]{6}$/.test(value)
}

export function isValidDocument(value: unknown): value is EditorDocument {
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

export function normalizeDocument(doc: EditorDocument): EditorDocument {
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

export function loadEditorState(): SavedEditorState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as SavedEditorState
  } catch {
    return null
  }
}

export function saveEditorState(payload: SavedEditorState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  } catch {}
}

export function clearEditorState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {}
}
