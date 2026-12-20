"use client"

import React from "react"
import { useTranslations } from "next-intl"
import { HexColorPicker } from "react-colorful"
import {
  ChevronDown,
  ClipboardCopy,
  Download,
  Eraser,
  FileDown,
  FileUp,
  FolderOpen,
  Frame,
  Hand,
  Keyboard,
  LayoutTemplate,
  MousePointer2,
  Paintbrush,
  PaintBucket,
  Pencil,
  Pipette,
  Redo2,
  RotateCcw,
  Undo2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import { cn } from "@/lib/utils"
import { MINECRAFT_PALETTE } from "../_lib/editor-presets"
import {
  MAX_BRUSH_SIZE,
  MIN_BRUSH_SIZE,
  clampBrushSize,
} from "../_lib/editor-storage"
import { EditorTooltip } from "./editor-tooltip"
import type { EditorTool } from "../_lib/editor-types"

function toSingleValue(value: number | readonly number[]): number {
  return Array.isArray(value) ? value[0] : (value as number)
}

interface EditorToolbarProps {
  activeTool: EditorTool
  brushColor: string
  brushSize: number
  canvasWidth: number
  canvasHeight: number
  isCanvasSelected: boolean
  canUndo: boolean
  canRedo: boolean
  onSelectTool: (tool: EditorTool) => void
  onBrushColorChange: (color: string) => void
  onBrushSizeChange: (size: number) => void
  onUndo: () => void
  onRedo: () => void
  onOpenCanvasSettings: () => void
  onOpenTemplates: () => void
  onExportProject: () => void
  onImportProjectClick: () => void
  onReset: () => void
  onOpenShortcuts: () => void
  onDownloadPng: (scale: number) => void
  onCopyPng: () => void
}

export function EditorToolbar({
  activeTool,
  brushColor,
  brushSize,
  canvasWidth,
  canvasHeight,
  isCanvasSelected,
  canUndo,
  canRedo,
  onSelectTool,
  onBrushColorChange,
  onBrushSizeChange,
  onUndo,
  onRedo,
  onOpenCanvasSettings,
  onOpenTemplates,
  onExportProject,
  onImportProjectClick,
  onReset,
  onOpenShortcuts,
  onDownloadPng,
  onCopyPng,
}: EditorToolbarProps) {
  const t = useTranslations("FlectoneTools.PrefixGenerator")

  const tools: { id: EditorTool; icon: React.ReactNode; keyHint: string }[] = [
    { id: "select", icon: <MousePointer2 />, keyHint: "V" },
    { id: "pencil", icon: <Pencil />, keyHint: "B" },
    { id: "brush", icon: <Paintbrush />, keyHint: "P" },
    { id: "eraser", icon: <Eraser />, keyHint: "E" },
    { id: "fill", icon: <PaintBucket />, keyHint: "G" },
    { id: "eyedropper", icon: <Pipette />, keyHint: "I" },
    { id: "pan", icon: <Hand />, keyHint: "H" },
  ]

  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-card p-2 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap items-center justify-between gap-2 sm:flex-nowrap lg:contents">
        <div className="contents lg:flex lg:items-center lg:gap-1.5">
          <div className="flex w-full items-center justify-between gap-0.5 overflow-x-auto rounded-lg bg-muted-card p-0.5 sm:w-auto sm:justify-start">
            {tools.map((tool) => (
              <EditorTooltip
                key={tool.id}
                label={t(`Tools.${tool.id}`)}
                shortcut={tool.keyHint}
              >
                <Button
                  type="button"
                  variant={activeTool === tool.id ? "default" : "ghost"}
                  size="icon-sm"
                  onClick={() => onSelectTool(tool.id)}
                  className="shrink-0"
                >
                  {tool.icon}
                </Button>
              </EditorTooltip>
            ))}
          </div>

          <Separator className="sm:hidden" />

          <div className="flex items-center gap-1.5 sm:mr-auto lg:mr-0">
            <DropdownMenu>
              <EditorTooltip label={t("Inspector.brushColor")}>
                <DropdownMenuTrigger
                  render={
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="gap-1.5 px-2.5"
                    />
                  }
                >
                  <span
                    className="size-3.5 rounded-[4px]"
                    style={{ backgroundColor: brushColor }}
                  />
                  <span className="hidden font-mono text-xs min-[360px]:inline">
                    {brushColor.toUpperCase()}
                  </span>
                </DropdownMenuTrigger>
              </EditorTooltip>
              <DropdownMenuContent className="flex w-fit flex-col gap-2.5 p-3">
                <HexColorPicker
                  color={brushColor}
                  onChange={onBrushColorChange}
                />
                <div className="grid grid-cols-8 gap-1">
                  {MINECRAFT_PALETTE.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => onBrushColorChange(hex)}
                      className="size-5 rounded-[3px] transition hover:scale-110"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <EditorTooltip label={t("Inspector.brushSize")}>
                <DropdownMenuTrigger
                  render={
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="gap-1.5 px-2.5 font-mono text-xs"
                    />
                  }
                >
                  <span className="flex size-3.5 items-center justify-center">
                    <span
                      className={cn(
                        "block bg-foreground",
                        activeTool === "brush"
                          ? "rounded-full"
                          : "rounded-[1px]"
                      )}
                      style={{
                        width: `${Math.min(12, Math.max(3, brushSize * 2))}px`,
                        height: `${Math.min(12, Math.max(3, brushSize * 2))}px`,
                      }}
                    />
                  </span>
                  <span>{brushSize}px</span>
                </DropdownMenuTrigger>
              </EditorTooltip>
              <DropdownMenuContent className="flex w-48 flex-col gap-2.5 p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    {t("Inspector.brushSize")}
                  </span>
                  <span className="font-mono font-medium">
                    {brushSize}×{brushSize}px
                  </span>
                </div>
                <Slider
                  value={[brushSize]}
                  min={MIN_BRUSH_SIZE}
                  max={MAX_BRUSH_SIZE}
                  step={1}
                  onValueChange={(v) =>
                    onBrushSizeChange(clampBrushSize(toSingleValue(v)))
                  }
                />
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        <Separator
          orientation="vertical"
          className="hidden h-6 lg:block data-vertical:self-center"
        />
        <div className="flex items-center gap-0.5">
          <EditorTooltip label={t("Toolbar.undo")} shortcut="Ctrl+Z">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={!canUndo}
              onClick={onUndo}
            >
              <Undo2 />
            </Button>
          </EditorTooltip>
          <EditorTooltip label={t("Toolbar.redo")} shortcut="Ctrl+Y">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={!canRedo}
              onClick={onRedo}
            >
              <Redo2 />
            </Button>
          </EditorTooltip>
        </div>
      </div>
      <Separator
        orientation="vertical"
        className="hidden h-6 lg:block data-vertical:self-center"
      />
      <div className="flex items-center justify-between gap-2 border-t pt-2 lg:contents">
        <div className="flex items-center gap-1 sm:gap-2 lg:contents">
          <div className="flex items-center gap-1 sm:gap-1.5">
            <EditorTooltip label={t("Toolbar.canvasSettings")}>
              <Button
                type="button"
                variant={isCanvasSelected ? "default" : "ghost"}
                size="icon-sm"
                onClick={onOpenCanvasSettings}
              >
                <Frame />
              </Button>
            </EditorTooltip>

            <EditorTooltip label={t("Toolbar.templates")}>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="gap-1.5 px-2 sm:px-2.5"
                onClick={onOpenTemplates}
              >
                <LayoutTemplate className="size-3.5" />
                <span className="hidden sm:inline">
                  {t("Toolbar.templates")}
                </span>
              </Button>
            </EditorTooltip>
          </div>
          <Separator
            orientation="vertical"
            className="hidden h-6 lg:block data-vertical:self-center"
          />
          <div className="flex items-center gap-1 sm:gap-1.5">
            <DropdownMenu>
              <EditorTooltip label={t("Toolbar.project")}>
                <DropdownMenuTrigger
                  render={
                    <Button type="button" variant="ghost" size="icon-sm" />
                  }
                >
                  <FolderOpen />
                </DropdownMenuTrigger>
              </EditorTooltip>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem onClick={onExportProject}>
                  <FileDown className="size-3.5" />
                  {t("Toolbar.exportJson")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={onImportProjectClick}>
                  <FileUp className="size-3.5" />
                  {t("Toolbar.importJson")}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onClick={onReset}>
                  <RotateCcw className="size-3.5" />
                  {t("reset")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <EditorTooltip label={t("Inspector.shortcutsTitle")}>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={onOpenShortcuts}
              >
                <Keyboard />
              </Button>
            </EditorTooltip>
          </div>
        </div>
        <Separator
          orientation="vertical"
          className="hidden h-6 lg:block data-vertical:self-center"
        />
        <div className="flex shrink-0 items-center">
          <Button
            type="button"
            size="sm"
            onClick={() => onDownloadPng(1)}
            className="rounded-r-none px-2.5"
          >
            <Download className="size-3.5" />
            <span>{t("download")}</span>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  size="sm"
                  className="rounded-l-none border-l border-primary-foreground/20 px-1.5"
                />
              }
            >
              <ChevronDown className="size-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              {[1, 2, 4, 8].map((scale) => (
                <DropdownMenuItem
                  key={scale}
                  onClick={() => onDownloadPng(scale)}
                >
                  <Download className="size-3.5" />
                  PNG {scale}x ({canvasWidth * scale}×{canvasHeight * scale})
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={onCopyPng}>
                <ClipboardCopy className="size-3.5" />
                {t("Toolbar.copyPng")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  )
}
