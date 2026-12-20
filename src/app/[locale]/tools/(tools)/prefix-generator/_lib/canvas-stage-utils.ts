import type React from "react"
import type { StageBackdrop } from "./editor-types"

export type ResizeHandle = "nw" | "ne" | "sw" | "se"

export interface DragState {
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

export const RESIZE_HANDLES: [ResizeHandle, string][] = [
  ["nw", "-top-1.5 -left-1.5 cursor-nwse-resize"],
  ["ne", "-top-1.5 -right-1.5 cursor-nesw-resize"],
  ["sw", "-bottom-1.5 -left-1.5 cursor-nesw-resize"],
  ["se", "-bottom-1.5 -right-1.5 cursor-nwse-resize"],
]

export function bresenhamLine(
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

export function getBackdropStyle(
  backdrop: StageBackdrop,
  zoom: number
): React.CSSProperties {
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
}

export function getBackdropSwatchStyle(
  mode: StageBackdrop
): React.CSSProperties {
  if (mode === "checker") {
    return {
      backgroundImage:
        "linear-gradient(45deg, #a3a3a3 25%, transparent 25%), linear-gradient(-45deg, #a3a3a3 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #a3a3a3 75%), linear-gradient(-45deg, transparent 75%, #a3a3a3 75%)",
      backgroundSize: "6px 6px",
      backgroundPosition: "0 0, 0 3px, 3px -3px, -3px 0px",
      backgroundColor: "#e5e5e5",
    }
  }
  if (mode === "dark") {
    return { backgroundColor: "#141414" }
  }
  return { backgroundColor: "#FFFFFF" }
}
