"use client"

import React, { useMemo } from "react"
import { cn } from "@/lib/utils"
import type { EditorTool, LayerBounds } from "../_lib/editor-types"
import { getBrushOffsets } from "../_lib/editor-presets"
import { RESIZE_HANDLES, type ResizeHandle } from "../_lib/canvas-stage-utils"

interface CanvasStageOverlaysProps {
  zoom: number
  showPixelGrid: boolean
  showTileGrid: boolean
  selectedBounds: LayerBounds | null
  effectiveTool: EditorTool
  canResizeSelected: boolean
  hoverPixel: [number, number] | null
  brushColor: string
  brushSize: number
  onResizePointerDown: (
    e: React.PointerEvent<HTMLDivElement>,
    handle: ResizeHandle
  ) => void
}

export function CanvasStageOverlays({
  zoom,
  showPixelGrid,
  showTileGrid,
  selectedBounds,
  effectiveTool,
  canResizeSelected,
  hoverPixel,
  brushColor,
  brushSize,
  onResizePointerDown,
}: CanvasStageOverlaysProps) {
  const hoverBrushFootprint =
    effectiveTool === "pencil" || effectiveTool === "eraser" ? brushSize : 1
  const hoverOffset = Math.floor(hoverBrushFootprint / 2)
  const roundBrushOffsets = useMemo(
    () => getBrushOffsets(brushSize, "circle"),
    [brushSize]
  )

  return (
    <>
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
            {canResizeSelected &&
              RESIZE_HANDLES.map(([handle, posClass]) => (
                <div
                  key={handle}
                  onPointerDown={(ev) => onResizePointerDown(ev, handle)}
                  className={cn(
                    "pointer-events-auto absolute size-2.5 rounded-[2px] border border-primary bg-background shadow-xs",
                    posClass
                  )}
                />
              ))}
          </div>
        )}

      {hoverPixel &&
        effectiveTool === "brush" &&
        roundBrushOffsets.map(([ox, oy]) => (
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
    </>
  )
}
