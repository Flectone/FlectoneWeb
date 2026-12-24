"use client"

import React, { useRef, useState } from "react"
import { useTranslations } from "next-intl"
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  CaseUpper,
  ChevronDown,
  Italic,
  RotateCcw,
  Strikethrough,
  Underline,
  X,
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
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { AVAILABLE_FONTS } from "../_lib/editor-presets"
import type { TextLayer } from "../_lib/editor-types"
import { EditorTooltip } from "./editor-tooltip"
import {
  InlineColorPicker,
  toSingleValue,
  TransformSection,
} from "./inspector-shared"
import {
  applyStyleToRange,
  getRangeStyleSummary,
  hasAnyCharStyles,
  syncTextStyles,
} from "../_lib/text-styles"

export function TextInspectorTabs({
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
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [selection, setSelection] = useState({ start: 0, end: 0 })

  const safeStart = Math.max(0, Math.min(layer.text.length, selection.start))
  const safeEnd = Math.max(
    safeStart,
    Math.min(layer.text.length, selection.end)
  )
  const hasSelection = safeEnd > safeStart
  const selectedSnippet = hasSelection
    ? layer.text.slice(safeStart, safeEnd).replace(/\n/g, " ")
    : ""
  const hasOverrides = hasAnyCharStyles(layer.charStyles)

  const rangeSummary = getRangeStyleSummary(layer, safeStart, safeEnd)
  const activeFont =
    AVAILABLE_FONTS.find((f) => f.id === rangeSummary.fontId) ??
    AVAILABLE_FONTS[0]

  const captureSelection = (el: HTMLTextAreaElement) => {
    setSelection({
      start: el.selectionStart ?? 0,
      end: el.selectionEnd ?? 0,
    })
  }

  const updateSelectionStyle = (
    patch: Partial<{
      fontId: string
      fontSize: number
      color: string | undefined
      bold: boolean
      italic: boolean
    }>
  ) => {
    const nextStyles = applyStyleToRange(
      layer.text.length,
      layer.charStyles,
      safeStart,
      safeEnd,
      patch
    )
    onChange({ charStyles: nextStyles })
  }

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
        <div className="flex flex-col gap-1.5">
          <Textarea
            ref={textareaRef}
            rows={1}
            value={layer.text}
            onSelect={(e) => captureSelection(e.currentTarget)}
            onKeyUp={(e) => captureSelection(e.currentTarget)}
            onMouseUp={(e) => captureSelection(e.currentTarget)}
            onChange={(e) => {
              const nextText = e.target.value
              const nextStyles = syncTextStyles(
                layer.text,
                nextText,
                layer.charStyles
              )
              onChange({ text: nextText, charStyles: nextStyles })
              captureSelection(e.currentTarget)
            }}
            placeholder={t("Settings.text")}
            className="max-h-20 min-h-8 resize-none overflow-y-auto py-1.5 text-xs"
          />

          {hasSelection ? (
            <div className="flex items-center justify-between gap-2 rounded-md bg-primary/15 px-2 py-1 text-[11px]">
              <span className="truncate text-foreground">
                {t("Inspector.selectedFragment")}:{" "}
                <span className="font-mono font-medium">
                  «{selectedSnippet}»
                </span>
              </span>
              <EditorTooltip label={t("Inspector.clearSelection")}>
                <button
                  type="button"
                  onClick={() => setSelection({ start: 0, end: 0 })}
                  className="shrink-0 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="size-3" />
                </button>
              </EditorTooltip>
            </div>
          ) : (
            hasOverrides && (
              <div className="flex items-center justify-between gap-2 rounded-md bg-muted-card px-2 py-1 text-[11px]">
                <span className="truncate text-muted-foreground">
                  {t("Inspector.mixedStylesActive")}
                </span>
                <button
                  type="button"
                  onClick={() => onChange({ charStyles: undefined })}
                  className="shrink-0 text-primary hover:underline"
                >
                  {t("reset")}
                </button>
              </div>
            )
          )}
        </div>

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
                onClick={() => {
                  if (hasSelection) {
                    updateSelectionStyle({
                      fontId: item.id,
                      fontSize: item.defaultSize,
                    })
                  } else {
                    onChange({
                      fontId: item.id,
                      fontSize: item.defaultSize,
                    })
                  }
                }}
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
              <span className="font-mono">{rangeSummary.fontSize}px</span>
            </FieldLabel>
            <FieldContent>
              <Slider
                value={[rangeSummary.fontSize]}
                min={activeFont.minSize}
                max={activeFont.maxSize}
                step={1}
                onValueChange={(v) => {
                  const nextSize = toSingleValue(v)
                  if (hasSelection) {
                    updateSelectionStyle({ fontSize: nextSize })
                  } else {
                    onChange({ fontSize: nextSize })
                  }
                }}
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
                variant={rangeSummary.bold ? "default" : "ghost"}
                size="icon-xs"
                onClick={() => {
                  if (hasSelection) {
                    updateSelectionStyle({ bold: !rangeSummary.bold })
                  } else {
                    onChange({ bold: !layer.bold })
                  }
                }}
              >
                <Bold />
              </Button>
            </EditorTooltip>
            <EditorTooltip label={t("Inspector.italic")}>
              <Button
                type="button"
                variant={rangeSummary.italic ? "default" : "ghost"}
                size="icon-xs"
                onClick={() => {
                  if (hasSelection) {
                    updateSelectionStyle({ italic: !rangeSummary.italic })
                  } else {
                    onChange({ italic: !layer.italic })
                  }
                }}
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

        {hasSelection && (
          <div className="flex items-center gap-1.5">
            <div className="min-w-0 flex-1">
              <InlineColorPicker
                label={t("Inspector.selectionColor")}
                color={rangeSummary.color ?? layer.colors[0] ?? "#FFFFFF"}
                onChange={(color) => updateSelectionStyle({ color })}
              />
            </div>
            {rangeSummary.color && (
              <EditorTooltip label={t("Inspector.resetSelectionColor")}>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => updateSelectionStyle({ color: undefined })}
                >
                  <RotateCcw />
                </Button>
              </EditorTooltip>
            )}
          </div>
        )}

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
