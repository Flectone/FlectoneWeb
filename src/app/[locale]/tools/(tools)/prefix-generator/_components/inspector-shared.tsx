"use client"

import React from "react"
import { useTranslations } from "next-intl"
import { HexColorPicker } from "react-colorful"
import {
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalJustifyCenter,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalJustifyCenter,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Field, FieldContent, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Slider } from "@/components/ui/slider"
import type { EditorLayer, LayerBase } from "../_lib/editor-types"
import { EditorTooltip } from "./editor-tooltip"

export function toSingleValue(value: number | readonly number[]): number {
  return Array.isArray(value) ? value[0] : (value as number)
}

export function InlineColorPicker({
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

export function TransformSection({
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
