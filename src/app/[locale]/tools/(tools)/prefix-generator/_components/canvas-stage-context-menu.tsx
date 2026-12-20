"use client"

import React from "react"
import { useTranslations } from "next-intl"
import {
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalJustifyCenter,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalJustifyCenter,
  ArrowDown,
  ArrowUp,
  ClipboardCopy,
  Copy,
  Crop,
  Download,
  Eye,
  EyeOff,
  ImagePlus,
  Lock,
  Maximize,
  Pencil,
  Plus,
  Redo2,
  Square,
  Trash2,
  Type,
  Undo2,
  Unlock,
} from "lucide-react"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import {
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
} from "@/components/ui/context-menu"
import type { EditorLayer } from "../_lib/editor-types"

interface CanvasStageContextMenuContentProps {
  selectedLayer: EditorLayer | null
  selectedIndex: number
  layersCount: number
  canUndo: boolean
  canRedo: boolean
  onDuplicateLayer: (id: string) => void
  onDeleteLayer: (id: string) => void
  onMoveLayer: (id: string, direction: "up" | "down") => void
  onToggleVisible: (id: string) => void
  onToggleLocked: (id: string) => void
  onAlignLayer: (
    id: string,
    alignment: "left" | "centerH" | "right" | "top" | "centerV" | "bottom"
  ) => void
  onAddTextLayer: () => void
  onAddRectLayer: () => void
  onOpenImagePicker: () => void
  onAddPixelLayer: () => void
  onUndo: () => void
  onRedo: () => void
  onFitToViewport: () => void
  onTrimCanvas: () => void
  onCopyPng: () => void
  onDownloadPng: (scale?: number) => void
}

export function CanvasStageContextMenuContent({
  selectedLayer,
  selectedIndex,
  layersCount,
  canUndo,
  canRedo,
  onDuplicateLayer,
  onDeleteLayer,
  onMoveLayer,
  onToggleVisible,
  onToggleLocked,
  onAlignLayer,
  onAddTextLayer,
  onAddRectLayer,
  onOpenImagePicker,
  onAddPixelLayer,
  onUndo,
  onRedo,
  onFitToViewport,
  onTrimCanvas,
  onCopyPng,
  onDownloadPng,
}: CanvasStageContextMenuContentProps) {
  const t = useTranslations("FlectoneTools.PrefixGenerator")

  return (
    <ContextMenuContent className="w-56">
      {selectedLayer && (
        <>
          <ContextMenuGroup>
            <ContextMenuLabel className="truncate">
              {selectedLayer.name}
            </ContextMenuLabel>
            <ContextMenuItem onClick={() => onDuplicateLayer(selectedLayer.id)}>
              <Copy />
              {t("Layers.duplicate")}
              <ContextMenuShortcut>
                <KbdGroup>
                  <Kbd>Ctrl</Kbd>
                  <Kbd>D</Kbd>
                </KbdGroup>
              </ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuSub>
              <ContextMenuSubTrigger>
                <AlignHorizontalJustifyCenter className="mr-2 size-4" />
                {t("Inspector.align")}
              </ContextMenuSubTrigger>
              <ContextMenuSubContent className="w-48">
                <ContextMenuItem
                  onClick={() => onAlignLayer(selectedLayer.id, "left")}
                >
                  <AlignStartVertical />
                  {t("Inspector.alignLeft")}
                </ContextMenuItem>
                <ContextMenuItem
                  onClick={() => onAlignLayer(selectedLayer.id, "centerH")}
                >
                  <AlignHorizontalJustifyCenter />
                  {t("Inspector.alignCenterH")}
                </ContextMenuItem>
                <ContextMenuItem
                  onClick={() => onAlignLayer(selectedLayer.id, "right")}
                >
                  <AlignEndVertical />
                  {t("Inspector.alignRight")}
                </ContextMenuItem>
                <ContextMenuSeparator />
                <ContextMenuItem
                  onClick={() => onAlignLayer(selectedLayer.id, "top")}
                >
                  <AlignStartHorizontal />
                  {t("Inspector.alignTop")}
                </ContextMenuItem>
                <ContextMenuItem
                  onClick={() => onAlignLayer(selectedLayer.id, "centerV")}
                >
                  <AlignVerticalJustifyCenter />
                  {t("Inspector.alignCenterV")}
                </ContextMenuItem>
                <ContextMenuItem
                  onClick={() => onAlignLayer(selectedLayer.id, "bottom")}
                >
                  <AlignEndHorizontal />
                  {t("Inspector.alignBottom")}
                </ContextMenuItem>
              </ContextMenuSubContent>
            </ContextMenuSub>
            <ContextMenuItem
              disabled={selectedIndex === layersCount - 1}
              onClick={() => onMoveLayer(selectedLayer.id, "up")}
            >
              <ArrowUp />
              {t("Layers.moveUp")}
            </ContextMenuItem>
            <ContextMenuItem
              disabled={selectedIndex <= 0}
              onClick={() => onMoveLayer(selectedLayer.id, "down")}
            >
              <ArrowDown />
              {t("Layers.moveDown")}
            </ContextMenuItem>
            <ContextMenuItem onClick={() => onToggleVisible(selectedLayer.id)}>
              {selectedLayer.visible ? <EyeOff /> : <Eye />}
              {selectedLayer.visible
                ? t("ContextMenu.hideLayer")
                : t("ContextMenu.showLayer")}
            </ContextMenuItem>
            <ContextMenuItem onClick={() => onToggleLocked(selectedLayer.id)}>
              {selectedLayer.locked ? <Unlock /> : <Lock />}
              {selectedLayer.locked
                ? t("ContextMenu.unlockLayer")
                : t("ContextMenu.lockLayer")}
            </ContextMenuItem>
            <ContextMenuItem
              variant="destructive"
              onClick={() => onDeleteLayer(selectedLayer.id)}
            >
              <Trash2 />
              {t("Layers.delete")}
              <ContextMenuShortcut>
                <Kbd>Del</Kbd>
              </ContextMenuShortcut>
            </ContextMenuItem>
          </ContextMenuGroup>
          <ContextMenuSeparator />
        </>
      )}

      <ContextMenuSub>
        <ContextMenuSubTrigger>
          <Plus className="mr-2 size-4" />
          {t("ContextMenu.addLayer")}
        </ContextMenuSubTrigger>
        <ContextMenuSubContent className="w-48">
          <ContextMenuItem onClick={onAddTextLayer}>
            <Type />
            {t("Layers.addText")}
          </ContextMenuItem>
          <ContextMenuItem onClick={onAddRectLayer}>
            <Square />
            {t("Layers.addRect")}
          </ContextMenuItem>
          <ContextMenuItem onClick={onOpenImagePicker}>
            <ImagePlus />
            {t("Layers.addImage")}
          </ContextMenuItem>
          <ContextMenuItem onClick={onAddPixelLayer}>
            <Pencil />
            {t("Layers.addPixel")}
          </ContextMenuItem>
        </ContextMenuSubContent>
      </ContextMenuSub>

      <ContextMenuItem disabled={!canUndo} onClick={onUndo}>
        <Undo2 />
        {t("Toolbar.undo")}
        <ContextMenuShortcut>
          <KbdGroup>
            <Kbd>Ctrl</Kbd>
            <Kbd>Z</Kbd>
          </KbdGroup>
        </ContextMenuShortcut>
      </ContextMenuItem>
      <ContextMenuItem disabled={!canRedo} onClick={onRedo}>
        <Redo2 />
        {t("Toolbar.redo")}
        <ContextMenuShortcut>
          <KbdGroup>
            <Kbd>Ctrl</Kbd>
            <Kbd>Y</Kbd>
          </KbdGroup>
        </ContextMenuShortcut>
      </ContextMenuItem>

      <ContextMenuSeparator />

      <ContextMenuItem onClick={onFitToViewport}>
        <Maximize />
        {t("Canvas.fitView")}
      </ContextMenuItem>
      <ContextMenuItem onClick={onTrimCanvas}>
        <Crop />
        {t("Canvas.trimTransparent")}
      </ContextMenuItem>

      <ContextMenuSeparator />

      <ContextMenuItem onClick={onCopyPng}>
        <ClipboardCopy />
        {t("Toolbar.copyPng")}
      </ContextMenuItem>
      <ContextMenuItem onClick={() => onDownloadPng(1)}>
        <Download />
        {t("download")}
      </ContextMenuItem>
    </ContextMenuContent>
  )
}
