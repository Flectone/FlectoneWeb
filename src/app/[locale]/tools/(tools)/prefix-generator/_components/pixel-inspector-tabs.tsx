"use client"

import React from "react"
import { useTranslations } from "next-intl"
import { Eraser, FlipHorizontal2, FlipVertical2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Field, FieldContent, FieldLabel } from "@/components/ui/field"
import { Slider } from "@/components/ui/slider"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import { MINECRAFT_PALETTE } from "../_lib/editor-presets"
import type { PixelLayer } from "../_lib/editor-types"
import { EditorTooltip } from "./editor-tooltip"
import {
  InlineColorPicker,
  toSingleValue,
  TransformSection,
} from "./inspector-shared"

export function PixelInspectorTabs({
  layer,
  brushColor,
  brushSize,
  onBrushColorChange,
  onBrushSizeChange,
  onChange,
  onAlign,
  onClear,
  onFlip,
}: {
  layer: PixelLayer
  brushColor: string
  brushSize: number
  onBrushColorChange: (hex: string) => void
  onBrushSizeChange: (size: number) => void
  onChange: (patch: Partial<PixelLayer>) => void
  onAlign: (
    alignment: "left" | "centerH" | "right" | "top" | "centerV" | "bottom"
  ) => void
  onClear: () => void
  onFlip: (axis: "x" | "y") => void
}) {
  const t = useTranslations("FlectoneTools.PrefixGenerator")
  const pixelCount = Object.keys(layer.pixels).length

  return (
    <Tabs defaultValue="main" className="gap-0">
      <div className="border-b px-3 py-2">
        <TabsList className="h-8 w-full">
          <TabsTrigger value="main" className="text-xs">
            {t("Inspector.tabs.brush")}
          </TabsTrigger>
          <TabsTrigger value="layer" className="text-xs">
            {t("Inspector.tabs.layer")}
          </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent
        value="main"
        className="flex max-h-[430px] flex-col gap-3 overflow-y-auto p-3 text-xs"
      >
        <Field>
          <FieldLabel className="flex justify-between text-[11px]">
            <span>{t("Inspector.brushSize")}</span>
            <span className="font-mono">
              {brushSize}×{brushSize}px
            </span>
          </FieldLabel>
          <FieldContent>
            <Slider
              value={[brushSize]}
              min={1}
              max={8}
              step={1}
              onValueChange={(v) => onBrushSizeChange(toSingleValue(v))}
            />
          </FieldContent>
        </Field>

        <InlineColorPicker
          label={t("Inspector.brushColor")}
          color={brushColor}
          onChange={onBrushColorChange}
        />

        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] text-muted-foreground">
            {t("Inspector.mcPalette")}
          </span>
          <div className="grid grid-cols-8 gap-1">
            {MINECRAFT_PALETTE.map((hex) => (
              <EditorTooltip key={hex} label={hex}>
                <button
                  type="button"
                  onClick={() => onBrushColorChange(hex)}
                  className={cn(
                    "aspect-square rounded-[4px] transition hover:scale-110",
                    brushColor.toUpperCase() === hex.toUpperCase() &&
                      "ring-2 ring-primary ring-offset-1 ring-offset-card"
                  )}
                  style={{ backgroundColor: hex }}
                />
              </EditorTooltip>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <Button
            type="button"
            variant="secondary"
            size="xs"
            onClick={() => onFlip("x")}
            disabled={pixelCount === 0}
          >
            <FlipHorizontal2 className="size-3.5" />
            {t("Inspector.flipH")}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="xs"
            onClick={() => onFlip("y")}
            disabled={pixelCount === 0}
          >
            <FlipVertical2 className="size-3.5" />
            {t("Inspector.flipV")}
          </Button>
        </div>

        <Button
          type="button"
          variant="destructive"
          size="xs"
          onClick={onClear}
          disabled={pixelCount === 0}
        >
          <Eraser className="size-3.5" />
          {t("Inspector.clearPixels")}
        </Button>
      </TabsContent>

      <TabsContent
        value="layer"
        className="max-h-[430px] overflow-y-auto p-3 text-xs"
      >
        <TransformSection
          layer={layer}
          onUpdate={onChange}
          onAlign={onAlign}
          extraBottom={
            <div className="flex items-center justify-between rounded-md bg-muted-card px-2.5 py-1.5 text-[11px]">
              <span className="text-muted-foreground">
                {t("Inspector.pixelsCount")}
              </span>
              <span className="font-mono font-medium">{pixelCount}</span>
            </div>
          }
        />
      </TabsContent>
    </Tabs>
  )
}
