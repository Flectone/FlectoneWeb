"use client"

import React from "react"
import { useTranslations } from "next-intl"
import {
  FlipHorizontal2,
  FlipVertical2,
  ImagePlus,
  Link2,
  Link2Off,
  Maximize2,
  RotateCcw,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Field, FieldContent, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { ImageLayer } from "../_lib/editor-types"
import { EditorTooltip } from "./editor-tooltip"
import { InlineColorPicker, TransformSection } from "./inspector-shared"

export function ImageInspectorTabs({
  layer,
  canvasWidth,
  canvasHeight,
  onChange,
  onAlign,
  onReplaceImage,
}: {
  layer: ImageLayer
  canvasWidth: number
  canvasHeight: number
  onChange: (patch: Partial<ImageLayer>) => void
  onAlign: (
    alignment: "left" | "centerH" | "right" | "top" | "centerV" | "bottom"
  ) => void
  onReplaceImage: () => void
}) {
  const t = useTranslations("FlectoneTools.PrefixGenerator")

  const handleWidthChange = (val: number) => {
    const w = Math.max(1, Math.min(256, Math.round(val)))
    if (layer.lockAspectRatio && layer.naturalWidth > 0) {
      const h = Math.max(
        1,
        Math.round((w * layer.naturalHeight) / layer.naturalWidth)
      )
      onChange({ width: w, height: h })
    } else {
      onChange({ width: w })
    }
  }

  const handleHeightChange = (val: number) => {
    const h = Math.max(1, Math.min(128, Math.round(val)))
    if (layer.lockAspectRatio && layer.naturalHeight > 0) {
      const w = Math.max(
        1,
        Math.round((h * layer.naturalWidth) / layer.naturalHeight)
      )
      onChange({ width: w, height: h })
    } else {
      onChange({ height: h })
    }
  }

  return (
    <Tabs defaultValue="main" className="gap-0">
      <div className="border-b px-3 py-2">
        <TabsList className="h-8 w-full">
          <TabsTrigger value="main" className="text-xs">
            {t("Inspector.tabs.image")}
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
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={onReplaceImage}
        >
          <ImagePlus className="size-3.5" />
          {t("Inspector.replaceImage")}
        </Button>

        <div className="grid grid-cols-2 gap-1.5">
          <Button
            type="button"
            variant={layer.flipX ? "default" : "secondary"}
            size="xs"
            onClick={() => onChange({ flipX: !layer.flipX })}
          >
            <FlipHorizontal2 className="size-3.5" />
            {t("Inspector.flipH")}
          </Button>
          <Button
            type="button"
            variant={layer.flipY ? "default" : "secondary"}
            size="xs"
            onClick={() => onChange({ flipY: !layer.flipY })}
          >
            <FlipVertical2 className="size-3.5" />
            {t("Inspector.flipV")}
          </Button>
        </div>

        <div className="flex flex-col gap-2.5 rounded-lg bg-muted-card p-2.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="image-crisp-alpha"
              className="cursor-pointer text-xs"
            >
              {t("Inspector.crispAlpha")}
            </label>
            <Switch
              id="image-crisp-alpha"
              size="sm"
              checked={layer.pixelateThreshold}
              onCheckedChange={(checked) =>
                onChange({ pixelateThreshold: Boolean(checked) })
              }
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="image-tint-toggle"
              className="cursor-pointer text-xs"
            >
              {t("Inspector.tint")}
            </label>
            <Switch
              id="image-tint-toggle"
              size="sm"
              checked={layer.tintEnabled}
              onCheckedChange={(checked) =>
                onChange({ tintEnabled: Boolean(checked) })
              }
            />
          </div>

          {layer.tintEnabled && (
            <InlineColorPicker
              label={t("Inspector.tintColor")}
              color={layer.tintColor}
              onChange={(tintColor) => onChange({ tintColor })}
            />
          )}
        </div>
      </TabsContent>

      <TabsContent
        value="layer"
        className="max-h-[430px] overflow-y-auto p-3 text-xs"
      >
        <TransformSection
          layer={layer}
          onUpdate={onChange}
          onAlign={onAlign}
          extraTop={
            <div className="flex flex-col gap-2">
              <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-1.5">
                <Field>
                  <FieldLabel className="text-[11px]">
                    {t("Canvas.width")}
                  </FieldLabel>
                  <FieldContent>
                    <Input
                      type="number"
                      min={1}
                      max={256}
                      value={layer.width}
                      onChange={(e) =>
                        handleWidthChange(Number(e.target.value) || 1)
                      }
                      className="h-8 font-mono text-xs"
                    />
                  </FieldContent>
                </Field>
                <EditorTooltip label={t("Inspector.lockRatio")}>
                  <Button
                    type="button"
                    variant={layer.lockAspectRatio ? "default" : "ghost"}
                    size="icon-xs"
                    onClick={() =>
                      onChange({ lockAspectRatio: !layer.lockAspectRatio })
                    }
                    className="mb-1"
                  >
                    {layer.lockAspectRatio ? <Link2 /> : <Link2Off />}
                  </Button>
                </EditorTooltip>
                <Field>
                  <FieldLabel className="text-[11px]">
                    {t("Canvas.height")}
                  </FieldLabel>
                  <FieldContent>
                    <Input
                      type="number"
                      min={1}
                      max={128}
                      value={layer.height}
                      onChange={(e) =>
                        handleHeightChange(Number(e.target.value) || 1)
                      }
                      className="h-8 font-mono text-xs"
                    />
                  </FieldContent>
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <Button
                  type="button"
                  variant="secondary"
                  size="xs"
                  onClick={() =>
                    onChange({
                      width: layer.naturalWidth,
                      height: layer.naturalHeight,
                    })
                  }
                >
                  <RotateCcw className="size-3" />
                  {t("Inspector.nativeSize")}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="xs"
                  onClick={() => {
                    const ratio =
                      layer.naturalWidth / Math.max(1, layer.naturalHeight)
                    const targetH = canvasHeight
                    const targetW = Math.max(1, Math.round(targetH * ratio))
                    if (targetW <= canvasWidth) {
                      onChange({ width: targetW, height: targetH })
                    } else {
                      onChange({
                        width: canvasWidth,
                        height: Math.max(1, Math.round(canvasWidth / ratio)),
                      })
                    }
                  }}
                >
                  <Maximize2 className="size-3" />
                  {t("Inspector.fitCanvas")}
                </Button>
              </div>
            </div>
          }
        />
      </TabsContent>
    </Tabs>
  )
}
