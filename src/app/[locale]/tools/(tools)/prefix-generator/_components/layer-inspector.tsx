"use client"

import React from "react"
import { useTranslations } from "next-intl"
import { HexColorPicker } from "react-colorful"
import {
  AlignCenter,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalJustifyCenter,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalJustifyCenter,
  Bold,
  CaseUpper,
  ChevronDown,
  Crop,
  Dot,
  Eraser,
  FlipHorizontal2,
  FlipVertical2,
  ImagePlus,
  Italic,
  Link2,
  Link2Off,
  Maximize2,
  RotateCcw,
  Strikethrough,
  Underline,
} from "lucide-react"
import { ColorList } from "@/components/features/color-list"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Field, FieldContent, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import {
  AVAILABLE_FONTS,
  CANVAS_PRESETS,
  MAX_CANVAS_HEIGHT,
  MAX_CANVAS_WIDTH,
  MIN_CANVAS_SIZE,
  MINECRAFT_PALETTE,
} from "./editor-presets"
import type {
  EditorDocument,
  EditorLayer,
  ImageLayer,
  LayerBase,
  LayerBounds,
  PixelLayer,
  RectLayer,
  TextLayer,
} from "./editor-types"
import { EditorTooltip } from "./editor-tooltip"

function toSingleValue(value: number | readonly number[]): number {
  return Array.isArray(value) ? value[0] : (value as number)
}

function InlineColorPicker({
  color,
  onChange,
  label,
}: {
  color: string
  onChange: (next: string) => void
  label: string
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-md bg-secondary/70 px-2.5 py-1.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <button
              type="button"
              className="flex items-center gap-1.5 rounded-sm bg-card px-2 py-0.5 font-mono text-xs transition hover:bg-muted"
            />
          }
        >
          <span
            className="size-3.5 rounded-[3px]"
            style={{ backgroundColor: color }}
          />
          <span>{color.toUpperCase()}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="flex w-fit flex-col gap-2 p-3">
          <HexColorPicker color={color} onChange={onChange} />
          <Input
            value={color}
            onChange={(e) => {
              const v = e.target.value
              if (/^#[0-9A-Fa-f]{0,6}$/.test(v)) {
                onChange(v)
              }
            }}
            className="h-7 font-mono text-xs"
          />
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

function TransformSection({
  layer,
  onUpdate,
  onAlign,
  extraTop,
  extraBottom,
}: {
  layer: EditorLayer
  onUpdate: (
    patch: Partial<Pick<LayerBase, "name" | "x" | "y" | "opacity">>
  ) => void
  onAlign: (
    alignment: "left" | "centerH" | "right" | "top" | "centerV" | "bottom"
  ) => void
  extraTop?: React.ReactNode
  extraBottom?: React.ReactNode
}) {
  const t = useTranslations("FlectoneTools.PrefixGenerator")

  return (
    <div className="flex flex-col gap-3">
      {extraTop}

      <Field>
        <FieldLabel className="text-[11px]">{t("Inspector.name")}</FieldLabel>
        <FieldContent>
          <Input
            value={layer.name}
            onChange={(e) => onUpdate({ name: e.target.value })}
            className="h-8 px-2.5 text-xs"
          />
        </FieldContent>
      </Field>

      <div className="grid grid-cols-2 gap-2">
        <Field>
          <FieldLabel className="text-[11px]">X</FieldLabel>
          <FieldContent>
            <Input
              type="number"
              value={layer.x}
              onChange={(e) =>
                onUpdate({ x: Math.round(Number(e.target.value) || 0) })
              }
              className="h-8 px-2 font-mono text-xs"
            />
          </FieldContent>
        </Field>
        <Field>
          <FieldLabel className="text-[11px]">Y</FieldLabel>
          <FieldContent>
            <Input
              type="number"
              value={layer.y}
              onChange={(e) =>
                onUpdate({ y: Math.round(Number(e.target.value) || 0) })
              }
              className="h-8 px-2 font-mono text-xs"
            />
          </FieldContent>
        </Field>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] text-muted-foreground">
          {t("Inspector.align")}
        </span>
        <div className="grid grid-cols-6 gap-1 rounded-lg bg-muted-card p-1">
          <EditorTooltip label={t("Inspector.alignLeft")}>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="w-full"
              onClick={() => onAlign("left")}
            >
              <AlignStartVertical />
            </Button>
          </EditorTooltip>
          <EditorTooltip label={t("Inspector.alignCenterH")}>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="w-full"
              onClick={() => onAlign("centerH")}
            >
              <AlignHorizontalJustifyCenter />
            </Button>
          </EditorTooltip>
          <EditorTooltip label={t("Inspector.alignRight")}>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="w-full"
              onClick={() => onAlign("right")}
            >
              <AlignEndVertical />
            </Button>
          </EditorTooltip>
          <EditorTooltip label={t("Inspector.alignTop")}>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="w-full"
              onClick={() => onAlign("top")}
            >
              <AlignStartHorizontal />
            </Button>
          </EditorTooltip>
          <EditorTooltip label={t("Inspector.alignCenterV")}>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="w-full"
              onClick={() => onAlign("centerV")}
            >
              <AlignVerticalJustifyCenter />
            </Button>
          </EditorTooltip>
          <EditorTooltip label={t("Inspector.alignBottom")}>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="w-full"
              onClick={() => onAlign("bottom")}
            >
              <AlignEndHorizontal />
            </Button>
          </EditorTooltip>
        </div>
      </div>

      <Field>
        <FieldLabel className="flex justify-between text-[11px]">
          <span>{t("Inspector.opacity")}</span>
          <span className="font-mono">{Math.round(layer.opacity * 100)}%</span>
        </FieldLabel>
        <FieldContent>
          <Slider
            value={[layer.opacity]}
            min={0}
            max={1}
            step={0.05}
            onValueChange={(v) => onUpdate({ opacity: toSingleValue(v) })}
          />
        </FieldContent>
      </Field>

      {extraBottom}
    </div>
  )
}

interface LayerInspectorProps {
  doc: EditorDocument
  selectedLayer: EditorLayer | null
  selectedBounds: LayerBounds | null
  brushColor: string
  brushSize: number
  onBrushColorChange: (hex: string) => void
  onBrushSizeChange: (size: number) => void
  onUpdateLayer: (id: string, patch: Partial<EditorLayer>) => void
  onAlignLayer: (
    id: string,
    alignment: "left" | "centerH" | "right" | "top" | "centerV" | "bottom"
  ) => void
  onReplaceImage: () => void
  onClearPixelLayer: (id: string) => void
  onFlipPixelLayer: (id: string, axis: "x" | "y") => void
  onResizeCanvas: (width: number, height: number) => void
  onSnapCanvasTo8px: () => void
  onTrimCanvas: () => void
}

export function LayerInspector({
  doc,
  selectedLayer,
  selectedBounds,
  brushColor,
  brushSize,
  onBrushColorChange,
  onBrushSizeChange,
  onUpdateLayer,
  onAlignLayer,
  onReplaceImage,
  onClearPixelLayer,
  onFlipPixelLayer,
  onResizeCanvas,
  onSnapCanvasTo8px,
  onTrimCanvas,
}: LayerInspectorProps) {
  const t = useTranslations("FlectoneTools.PrefixGenerator")

  if (!selectedLayer) {
    return (
      <div className="flex flex-col overflow-hidden rounded-xl border bg-card">
        <div className="flex items-center justify-between border-b bg-muted-card/60 px-3 py-2">
          <span className="text-xs font-bold tracking-wide uppercase">
            {t("Inspector.canvasTitle")}
          </span>
          <span className="font-mono text-[11px] text-muted-foreground">
            {doc.width}×{doc.height}px
          </span>
        </div>

        <div className="flex flex-col gap-3.5 p-3 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <Field>
              <FieldLabel className="text-[11px]">
                {t("Canvas.width")}
              </FieldLabel>
              <FieldContent>
                <Input
                  type="number"
                  min={MIN_CANVAS_SIZE}
                  max={MAX_CANVAS_WIDTH}
                  value={doc.width}
                  onChange={(e) => {
                    const val = Math.max(
                      MIN_CANVAS_SIZE,
                      Math.min(MAX_CANVAS_WIDTH, Number(e.target.value) || 8)
                    )
                    onResizeCanvas(val, doc.height)
                  }}
                  className="h-8 font-mono text-xs"
                />
              </FieldContent>
            </Field>
            <Field>
              <FieldLabel className="text-[11px]">
                {t("Canvas.height")}
              </FieldLabel>
              <FieldContent>
                <Input
                  type="number"
                  min={MIN_CANVAS_SIZE}
                  max={MAX_CANVAS_HEIGHT}
                  value={doc.height}
                  onChange={(e) => {
                    const val = Math.max(
                      MIN_CANVAS_SIZE,
                      Math.min(MAX_CANVAS_HEIGHT, Number(e.target.value) || 8)
                    )
                    onResizeCanvas(doc.width, val)
                  }}
                  className="h-8 font-mono text-xs"
                />
              </FieldContent>
            </Field>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] text-muted-foreground">
              {t("Canvas.presets")}
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {CANVAS_PRESETS.map((preset) => (
                <Button
                  key={preset.id}
                  type="button"
                  variant={
                    doc.width === preset.width && doc.height === preset.height
                      ? "default"
                      : "secondary"
                  }
                  size="xs"
                  onClick={() => onResizeCanvas(preset.width, preset.height)}
                  className="justify-between px-2"
                >
                  <span className="truncate">
                    {t(`Canvas.presetNames.${preset.labelKey}`)}
                  </span>
                  <span className="font-mono opacity-75">
                    {preset.width}×{preset.height}
                  </span>
                </Button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Button
              type="button"
              variant="secondary"
              size="xs"
              onClick={onSnapCanvasTo8px}
            >
              {t("Canvas.snap8px")}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="xs"
              onClick={onTrimCanvas}
            >
              <Crop className="size-3.5" />
              {t("Canvas.trimTransparent")}
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border bg-card">
      <div className="flex items-center justify-between border-b bg-muted-card/60 px-3 py-2">
        <div className="flex min-w-0 items-center">
          <span className="shrink-0 text-xs font-bold tracking-wide uppercase">
            {t(`Layers.types.${selectedLayer.type}`)}
          </span>
          <Dot className="size-4 shrink-0 text-muted-foreground" />
          <span className="truncate text-[11px] text-muted-foreground">
            {selectedLayer.name}
          </span>
        </div>
        {selectedBounds && (
          <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
            {selectedBounds.width}×{selectedBounds.height}
          </span>
        )}
      </div>

      {selectedLayer.type === "text" && (
        <TextInspectorTabs
          key={selectedLayer.type}
          layer={selectedLayer}
          onChange={(patch) => onUpdateLayer(selectedLayer.id, patch)}
          onAlign={(a) => onAlignLayer(selectedLayer.id, a)}
        />
      )}

      {selectedLayer.type === "rect" && (
        <RectInspectorTabs
          key={selectedLayer.type}
          layer={selectedLayer}
          canvasWidth={doc.width}
          canvasHeight={doc.height}
          onChange={(patch) => onUpdateLayer(selectedLayer.id, patch)}
          onAlign={(a) => onAlignLayer(selectedLayer.id, a)}
        />
      )}

      {selectedLayer.type === "image" && (
        <ImageInspectorTabs
          key={selectedLayer.type}
          layer={selectedLayer}
          canvasWidth={doc.width}
          canvasHeight={doc.height}
          onChange={(patch) => onUpdateLayer(selectedLayer.id, patch)}
          onAlign={(a) => onAlignLayer(selectedLayer.id, a)}
          onReplaceImage={onReplaceImage}
        />
      )}

      {selectedLayer.type === "pixel" && (
        <PixelInspectorTabs
          key={selectedLayer.type}
          layer={selectedLayer}
          brushColor={brushColor}
          brushSize={brushSize}
          onBrushColorChange={onBrushColorChange}
          onBrushSizeChange={onBrushSizeChange}
          onChange={(patch) => onUpdateLayer(selectedLayer.id, patch)}
          onAlign={(a) => onAlignLayer(selectedLayer.id, a)}
          onClear={() => onClearPixelLayer(selectedLayer.id)}
          onFlip={(axis) => onFlipPixelLayer(selectedLayer.id, axis)}
        />
      )}
    </div>
  )
}

function TextInspectorTabs({
  layer,
  onChange,
  onAlign,
}: {
  layer: TextLayer
  onChange: (patch: Partial<TextLayer>) => void
  onAlign: (
    alignment: "left" | "centerH" | "right" | "top" | "centerV" | "bottom"
  ) => void
}) {
  const t = useTranslations("FlectoneTools.PrefixGenerator")
  const activeFont =
    AVAILABLE_FONTS.find((f) => f.id === layer.fontId) ?? AVAILABLE_FONTS[0]

  return (
    <Tabs defaultValue="main" className="gap-0">
      <div className="border-b px-3 py-2">
        <TabsList className="h-8 w-full">
          <TabsTrigger value="main" className="text-xs">
            {t("Inspector.tabs.text")}
          </TabsTrigger>
          <TabsTrigger value="effects" className="text-xs">
            {t("Inspector.tabs.effects")}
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
        <Textarea
          rows={1}
          value={layer.text}
          onChange={(e) => onChange({ text: e.target.value })}
          placeholder={t("Settings.text")}
          className="max-h-20 min-h-8 resize-none overflow-y-auto py-1.5 text-xs"
        />

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="w-full justify-between px-2.5 text-xs"
              />
            }
          >
            <span className="truncate">{activeFont.label}</span>
            <ChevronDown className="size-3.5 opacity-60" />
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56">
            {AVAILABLE_FONTS.map((item) => (
              <DropdownMenuItem
                key={item.id}
                onClick={() =>
                  onChange({
                    fontId: item.id,
                    fontSize: item.defaultSize,
                  })
                }
              >
                {item.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="grid grid-cols-2 gap-2.5">
          <Field>
            <FieldLabel className="flex justify-between text-[11px]">
              <span>{t("Inspector.fontSize")}</span>
              <span className="font-mono">{layer.fontSize}px</span>
            </FieldLabel>
            <FieldContent>
              <Slider
                value={[layer.fontSize]}
                min={activeFont.minSize}
                max={activeFont.maxSize}
                step={1}
                onValueChange={(v) => onChange({ fontSize: toSingleValue(v) })}
              />
            </FieldContent>
          </Field>

          <Field>
            <FieldLabel className="flex justify-between text-[11px]">
              <span>{t("Inspector.letterSpacing")}</span>
              <span className="font-mono">{layer.letterSpacing}px</span>
            </FieldLabel>
            <FieldContent>
              <Slider
                value={[layer.letterSpacing]}
                min={-2}
                max={6}
                step={1}
                onValueChange={(v) =>
                  onChange({ letterSpacing: toSingleValue(v) })
                }
              />
            </FieldContent>
          </Field>
        </div>

        <div className="flex items-center justify-between gap-1 rounded-lg bg-muted-card p-1">
          <div className="flex items-center gap-0.5">
            <EditorTooltip label={t("Inspector.bold")}>
              <Button
                type="button"
                variant={layer.bold ? "default" : "ghost"}
                size="icon-xs"
                onClick={() => onChange({ bold: !layer.bold })}
              >
                <Bold />
              </Button>
            </EditorTooltip>
            <EditorTooltip label={t("Inspector.italic")}>
              <Button
                type="button"
                variant={layer.italic ? "default" : "ghost"}
                size="icon-xs"
                onClick={() => onChange({ italic: !layer.italic })}
              >
                <Italic />
              </Button>
            </EditorTooltip>
            <EditorTooltip label={t("Inspector.underline")}>
              <Button
                type="button"
                variant={layer.underline ? "default" : "ghost"}
                size="icon-xs"
                onClick={() => onChange({ underline: !layer.underline })}
              >
                <Underline />
              </Button>
            </EditorTooltip>
            <EditorTooltip label={t("Inspector.strikethrough")}>
              <Button
                type="button"
                variant={layer.strikethrough ? "default" : "ghost"}
                size="icon-xs"
                onClick={() =>
                  onChange({ strikethrough: !layer.strikethrough })
                }
              >
                <Strikethrough />
              </Button>
            </EditorTooltip>
            <EditorTooltip label={t("Inspector.uppercase")}>
              <Button
                type="button"
                variant={layer.uppercase ? "default" : "ghost"}
                size="icon-xs"
                onClick={() => onChange({ uppercase: !layer.uppercase })}
              >
                <CaseUpper />
              </Button>
            </EditorTooltip>
          </div>

          <Separator
            orientation="vertical"
            className="h-4 data-vertical:self-center"
          />

          <div className="flex items-center gap-0.5">
            <EditorTooltip label={t("Inspector.alignLeft")}>
              <Button
                type="button"
                variant={layer.align === "left" ? "default" : "ghost"}
                size="icon-xs"
                onClick={() => onChange({ align: "left" })}
              >
                <AlignLeft />
              </Button>
            </EditorTooltip>
            <EditorTooltip label={t("Inspector.alignCenterH")}>
              <Button
                type="button"
                variant={layer.align === "center" ? "default" : "ghost"}
                size="icon-xs"
                onClick={() => onChange({ align: "center" })}
              >
                <AlignCenter />
              </Button>
            </EditorTooltip>
            <EditorTooltip label={t("Inspector.alignRight")}>
              <Button
                type="button"
                variant={layer.align === "right" ? "default" : "ghost"}
                size="icon-xs"
                onClick={() => onChange({ align: "right" })}
              >
                <AlignRight />
              </Button>
            </EditorTooltip>
          </div>
        </div>

        <ColorList
          colors={layer.colors}
          onChange={(colors) => onChange({ colors })}
          label={t("Settings.colors")}
          maxColors={5}
        />

        {layer.colors.length > 1 && (
          <Field>
            <FieldLabel className="flex justify-between text-[11px]">
              <span>{t("Settings.gradientAngle")}</span>
              <span className="font-mono">{layer.gradientAngle}°</span>
            </FieldLabel>
            <FieldContent>
              <Slider
                value={[layer.gradientAngle]}
                min={0}
                max={360}
                step={15}
                onValueChange={(v) =>
                  onChange({ gradientAngle: toSingleValue(v) })
                }
              />
            </FieldContent>
          </Field>
        )}
      </TabsContent>

      <TabsContent
        value="effects"
        className="flex max-h-[430px] flex-col gap-3 overflow-y-auto p-3 text-xs"
      >
        <div className="flex flex-col gap-2.5 rounded-lg bg-muted-card p-2.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="text-shadow-toggle"
              className="cursor-pointer font-medium"
            >
              {t("Settings.textShadow")}
            </label>
            <Switch
              id="text-shadow-toggle"
              size="sm"
              checked={layer.shadowEnabled}
              onCheckedChange={(checked) =>
                onChange({ shadowEnabled: Boolean(checked) })
              }
            />
          </div>

          {layer.shadowEnabled && (
            <div className="flex flex-col gap-2.5">
              <InlineColorPicker
                label={t("Settings.shadowColor")}
                color={layer.shadowColor}
                onChange={(shadowColor) => onChange({ shadowColor })}
              />
              <div className="grid grid-cols-2 gap-2">
                <Field>
                  <FieldLabel className="flex justify-between text-[11px]">
                    <span>X</span>
                    <span className="font-mono">
                      {layer.shadowOffsetX > 0 ? "+" : ""}
                      {layer.shadowOffsetX}px
                    </span>
                  </FieldLabel>
                  <FieldContent>
                    <Slider
                      value={[layer.shadowOffsetX]}
                      min={-6}
                      max={6}
                      step={1}
                      onValueChange={(v) =>
                        onChange({ shadowOffsetX: toSingleValue(v) })
                      }
                    />
                  </FieldContent>
                </Field>
                <Field>
                  <FieldLabel className="flex justify-between text-[11px]">
                    <span>Y</span>
                    <span className="font-mono">
                      {layer.shadowOffsetY > 0 ? "+" : ""}
                      {layer.shadowOffsetY}px
                    </span>
                  </FieldLabel>
                  <FieldContent>
                    <Slider
                      value={[layer.shadowOffsetY]}
                      min={-6}
                      max={6}
                      step={1}
                      onValueChange={(v) =>
                        onChange({ shadowOffsetY: toSingleValue(v) })
                      }
                    />
                  </FieldContent>
                </Field>
              </div>
              <Field>
                <FieldLabel className="flex justify-between text-[11px]">
                  <span>{t("Settings.shadowOpacity")}</span>
                  <span className="font-mono">
                    {Math.round(layer.shadowOpacity * 100)}%
                  </span>
                </FieldLabel>
                <FieldContent>
                  <Slider
                    value={[layer.shadowOpacity]}
                    min={0}
                    max={1}
                    step={0.05}
                    onValueChange={(v) =>
                      onChange({ shadowOpacity: toSingleValue(v) })
                    }
                  />
                </FieldContent>
              </Field>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2.5 rounded-lg bg-muted-card p-2.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="text-outline-toggle"
              className="cursor-pointer font-medium"
            >
              {t("Inspector.pixelOutline")}
            </label>
            <Switch
              id="text-outline-toggle"
              size="sm"
              checked={layer.outlineEnabled}
              onCheckedChange={(checked) =>
                onChange({ outlineEnabled: Boolean(checked) })
              }
            />
          </div>

          {layer.outlineEnabled && (
            <div className="flex flex-col gap-2">
              <InlineColorPicker
                label={t("Settings.strokeColor")}
                color={layer.outlineColor}
                onChange={(outlineColor) => onChange({ outlineColor })}
              />
              <div className="grid grid-cols-2 gap-1.5">
                <Button
                  type="button"
                  size="xs"
                  variant={
                    layer.outlineMode === "4-way" ? "default" : "secondary"
                  }
                  onClick={() => onChange({ outlineMode: "4-way" })}
                >
                  {t("Inspector.outline4")}
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant={
                    layer.outlineMode === "8-way" ? "default" : "secondary"
                  }
                  onClick={() => onChange({ outlineMode: "8-way" })}
                >
                  {t("Inspector.outline8")}
                </Button>
              </div>
            </div>
          )}
        </div>
      </TabsContent>

      <TabsContent
        value="layer"
        className="max-h-[430px] overflow-y-auto p-3 text-xs"
      >
        <TransformSection layer={layer} onUpdate={onChange} onAlign={onAlign} />
      </TabsContent>
    </Tabs>
  )
}

function RectInspectorTabs({
  layer,
  canvasWidth,
  canvasHeight,
  onChange,
  onAlign,
}: {
  layer: RectLayer
  canvasWidth: number
  canvasHeight: number
  onChange: (patch: Partial<RectLayer>) => void
  onAlign: (
    alignment: "left" | "centerH" | "right" | "top" | "centerV" | "bottom"
  ) => void
}) {
  const t = useTranslations("FlectoneTools.PrefixGenerator")

  return (
    <Tabs defaultValue="main" className="gap-0">
      <div className="border-b px-3 py-2">
        <TabsList className="h-8 w-full">
          <TabsTrigger value="main" className="text-xs">
            {t("Inspector.tabs.style")}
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
            <span>{t("Inspector.cornerCut")}</span>
            <span className="font-mono">{layer.cornerCut}px</span>
          </FieldLabel>
          <FieldContent>
            <Slider
              value={[layer.cornerCut]}
              min={0}
              max={6}
              step={1}
              onValueChange={(v) => onChange({ cornerCut: toSingleValue(v) })}
            />
          </FieldContent>
        </Field>

        <div className="flex flex-col gap-2 rounded-lg bg-muted-card p-2.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="rect-fill-toggle"
              className="cursor-pointer font-medium"
            >
              {t("Inspector.fill")}
            </label>
            <Switch
              id="rect-fill-toggle"
              size="sm"
              checked={layer.fillEnabled}
              onCheckedChange={(checked) =>
                onChange({ fillEnabled: Boolean(checked) })
              }
            />
          </div>

          {layer.fillEnabled && (
            <div className="flex flex-col gap-2">
              <ColorList
                colors={layer.colors}
                onChange={(colors) => onChange({ colors })}
                label={t("Settings.background")}
                maxColors={5}
              />
              {layer.colors.length > 1 && (
                <Field>
                  <FieldLabel className="flex justify-between text-[11px]">
                    <span>{t("Settings.gradientAngle")}</span>
                    <span className="font-mono">{layer.gradientAngle}°</span>
                  </FieldLabel>
                  <FieldContent>
                    <Slider
                      value={[layer.gradientAngle]}
                      min={0}
                      max={360}
                      step={15}
                      onValueChange={(v) =>
                        onChange({ gradientAngle: toSingleValue(v) })
                      }
                    />
                  </FieldContent>
                </Field>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2 rounded-lg bg-muted-card p-2.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="rect-border-toggle"
              className="cursor-pointer font-medium"
            >
              {t("Settings.stroke")}
            </label>
            <Switch
              id="rect-border-toggle"
              size="sm"
              checked={layer.borderEnabled}
              onCheckedChange={(checked) =>
                onChange({ borderEnabled: Boolean(checked) })
              }
            />
          </div>

          {layer.borderEnabled && (
            <div className="flex flex-col gap-2">
              <ColorList
                colors={layer.borderColors}
                onChange={(borderColors) => onChange({ borderColors })}
                label={t("Settings.strokeColor")}
                maxColors={5}
              />
              {layer.borderColors.length > 1 && (
                <Field>
                  <FieldLabel className="flex justify-between text-[11px]">
                    <span>{t("Settings.gradientAngle")}</span>
                    <span className="font-mono">
                      {layer.borderGradientAngle}°
                    </span>
                  </FieldLabel>
                  <FieldContent>
                    <Slider
                      value={[layer.borderGradientAngle]}
                      min={0}
                      max={360}
                      step={15}
                      onValueChange={(v) =>
                        onChange({ borderGradientAngle: toSingleValue(v) })
                      }
                    />
                  </FieldContent>
                </Field>
              )}

              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="rect-border-same"
                  className="cursor-pointer text-[11px]"
                >
                  {t("Settings.same")}
                </label>
                <Switch
                  id="rect-border-same"
                  size="sm"
                  checked={layer.borderSame}
                  onCheckedChange={(checked) =>
                    onChange({ borderSame: Boolean(checked) })
                  }
                />
              </div>

              {layer.borderSame ? (
                <Field>
                  <FieldLabel className="flex justify-between text-[11px]">
                    <span>{t("Settings.thicknessStroke")}</span>
                    <span className="font-mono">{layer.borderTop}px</span>
                  </FieldLabel>
                  <FieldContent>
                    <Slider
                      value={[layer.borderTop]}
                      min={1}
                      max={8}
                      step={1}
                      onValueChange={(v) => {
                        const val = toSingleValue(v)
                        onChange({
                          borderTop: val,
                          borderRight: val,
                          borderBottom: val,
                          borderLeft: val,
                        })
                      }}
                    />
                  </FieldContent>
                </Field>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ["borderTop", "up"],
                      ["borderRight", "right"],
                      ["borderBottom", "bottom"],
                      ["borderLeft", "left"],
                    ] as const
                  ).map(([key, labelKey]) => (
                    <Field key={key}>
                      <FieldLabel className="flex justify-between text-[11px]">
                        <span>{t(`Settings.${labelKey}`)}</span>
                        <span className="font-mono">{layer[key]}px</span>
                      </FieldLabel>
                      <FieldContent>
                        <Slider
                          value={[layer[key]]}
                          min={0}
                          max={8}
                          step={1}
                          onValueChange={(v) =>
                            onChange({ [key]: toSingleValue(v) })
                          }
                        />
                      </FieldContent>
                    </Field>
                  ))}
                </div>
              )}
            </div>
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
              <div className="grid grid-cols-2 gap-2">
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
                        onChange({
                          width: Math.max(
                            1,
                            Math.round(Number(e.target.value) || 1)
                          ),
                        })
                      }
                      className="h-8 font-mono text-xs"
                    />
                  </FieldContent>
                </Field>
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
                        onChange({
                          height: Math.max(
                            1,
                            Math.round(Number(e.target.value) || 1)
                          ),
                        })
                      }
                      className="h-8 font-mono text-xs"
                    />
                  </FieldContent>
                </Field>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="xs"
                onClick={() =>
                  onChange({
                    x: 0,
                    y: 0,
                    width: canvasWidth,
                    height: canvasHeight,
                  })
                }
              >
                <Maximize2 className="size-3.5" />
                {t("Inspector.fitCanvas")}
              </Button>
            </div>
          }
        />
      </TabsContent>
    </Tabs>
  )
}

function ImageInspectorTabs({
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

function PixelInspectorTabs({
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
