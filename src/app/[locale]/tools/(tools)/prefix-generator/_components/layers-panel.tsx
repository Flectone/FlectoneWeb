"use client"

import React, { useState } from "react"
import { useTranslations } from "next-intl"
import {
  AlignCenterHorizontal,
  ArrowDown,
  ArrowUp,
  Copy,
  Dot,
  Eye,
  EyeOff,
  Grid2x2,
  GripVertical,
  Image as ImageIcon,
  ImagePlus,
  Lock,
  Pencil,
  PenLine,
  Square,
  Trash2,
  Type,
  Unlock,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { EditorLayer } from "../_lib/editor-types"
import { EditorTooltip } from "./editor-tooltip"

interface LayersPanelProps {
  layers: EditorLayer[]
  selectedLayerId: string | null
  onSelectLayer: (id: string | null) => void
  onAddTextLayer: () => void
  onAddRectLayer: () => void
  onOpenImagePicker: () => void
  onAddPixelLayer: () => void
  onToggleVisible: (id: string) => void
  onToggleLocked: (id: string) => void
  onRenameLayer: (id: string, name: string) => void
  onMoveLayer: (id: string, direction: "up" | "down") => void
  onReorderLayer: (fromId: string, toId: string) => void
  onDuplicateLayer: (id: string) => void
  onDeleteLayer: (id: string) => void
  onCenterLayer: (id: string) => void
}

function LayerPreviewBadge({ layer }: { layer: EditorLayer }) {
  if (layer.type === "text") {
    return (
      <div
        className="flex size-6 shrink-0 items-center justify-center rounded-sm bg-muted text-xs font-bold"
        style={{ color: layer.colors[0] ?? "#ffffff" }}
      >
        <Type className="size-3.5" />
      </div>
    )
  }

  if (layer.type === "rect") {
    const bg =
      layer.fillEnabled && layer.colors.length > 0
        ? layer.colors.length === 1
          ? layer.colors[0]
          : `linear-gradient(${layer.gradientAngle + 90}deg, ${layer.colors.join(", ")})`
        : "transparent"
    return (
      <div
        className="flex size-6 shrink-0 items-center justify-center rounded-sm bg-muted"
        style={{
          background: layer.fillEnabled ? bg : undefined,
        }}
      >
        {!layer.fillEnabled && (
          <Square className="size-3.5 text-muted-foreground" />
        )}
      </div>
    )
  }

  if (layer.type === "image") {
    return (
      <div className="flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-muted">
        <ImageIcon className="size-3.5 text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="flex size-6 shrink-0 items-center justify-center rounded-sm bg-muted">
      <Grid2x2 className="size-3.5 text-muted-foreground" />
    </div>
  )
}

export function LayersPanel({
  layers,
  selectedLayerId,
  onSelectLayer,
  onAddTextLayer,
  onAddRectLayer,
  onOpenImagePicker,
  onAddPixelLayer,
  onToggleVisible,
  onToggleLocked,
  onRenameLayer,
  onMoveLayer,
  onReorderLayer,
  onDuplicateLayer,
  onDeleteLayer,
  onCenterLayer,
}: LayersPanelProps) {
  const t = useTranslations("FlectoneTools.PrefixGenerator")
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState("")
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const [dragOverId, setDragOverId] = useState<string | null>(null)

  const displayLayers = [...layers].reverse()
  const selectedIndex = selectedLayerId
    ? layers.findIndex((l) => l.id === selectedLayerId)
    : -1

  const startRename = (layer: EditorLayer) => {
    setEditingId(layer.id)
    setEditingName(layer.name)
  }

  const commitRename = () => {
    if (editingId) {
      const trimmed = editingName.trim()
      if (trimmed) {
        onRenameLayer(editingId, trimmed)
      }
      setEditingId(null)
    }
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border bg-card">
      <div className="flex items-center justify-between border-b bg-muted-card/60 px-3 py-2">
        <span className="text-xs font-bold tracking-wide uppercase">
          {t("Layers.title")}
        </span>
        <span className="font-mono text-[11px] text-muted-foreground">
          {layers.length}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-1 border-b p-2">
        <EditorTooltip label={t("Layers.addText")}>
          <Button
            type="button"
            variant="secondary"
            size="xs"
            onClick={onAddTextLayer}
            className="h-11 flex-col gap-0.5 px-1"
          >
            <Type className="size-3.5" />
            <span className="text-[10px] leading-none">
              {t("Layers.textShort")}
            </span>
          </Button>
        </EditorTooltip>

        <EditorTooltip label={t("Layers.addRect")}>
          <Button
            type="button"
            variant="secondary"
            size="xs"
            onClick={onAddRectLayer}
            className="h-11 flex-col gap-0.5 px-1"
          >
            <Square className="size-3.5" />
            <span className="text-[10px] leading-none">
              {t("Layers.rectShort")}
            </span>
          </Button>
        </EditorTooltip>

        <EditorTooltip label={t("Layers.addImage")}>
          <Button
            type="button"
            variant="secondary"
            size="xs"
            onClick={onOpenImagePicker}
            className="h-11 flex-col gap-0.5 px-1"
          >
            <ImagePlus className="size-3.5" />
            <span className="text-[10px] leading-none">
              {t("Layers.imageShort")}
            </span>
          </Button>
        </EditorTooltip>

        <EditorTooltip label={t("Layers.addPixel")}>
          <Button
            type="button"
            variant="secondary"
            size="xs"
            onClick={onAddPixelLayer}
            className="h-11 flex-col gap-0.5 px-1"
          >
            <Pencil className="size-3.5" />
            <span className="text-[10px] leading-none">
              {t("Layers.pixelShort")}
            </span>
          </Button>
        </EditorTooltip>
      </div>

      <ContextMenu>
        <ContextMenuTrigger
          render={
            <div
              className="flex max-h-[340px] min-h-[180px] flex-1 flex-col gap-1 overflow-y-auto p-2"
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  onSelectLayer(null)
                }
              }}
            />
          }
        >
          {displayLayers.length === 0 ? (
            <div className="flex flex-1 items-center justify-center p-4 text-center text-xs text-muted-foreground">
              {t("Layers.empty")}
            </div>
          ) : (
            displayLayers.map((layer) => {
              const isSelected = layer.id === selectedLayerId
              const isEditing = layer.id === editingId
              const layerIdx = layers.findIndex((l) => l.id === layer.id)

              return (
                <ContextMenu key={layer.id}>
                  <ContextMenuTrigger
                    render={
                      <div
                        draggable={!isEditing}
                        onContextMenu={() => onSelectLayer(layer.id)}
                        onDragStart={() => setDraggedId(layer.id)}
                        onDragOver={(e) => {
                          e.preventDefault()
                          if (draggedId && draggedId !== layer.id) {
                            setDragOverId(layer.id)
                          }
                        }}
                        onDragLeave={() => {
                          if (dragOverId === layer.id) {
                            setDragOverId(null)
                          }
                        }}
                        onDrop={(e) => {
                          e.preventDefault()
                          if (draggedId && draggedId !== layer.id) {
                            onReorderLayer(draggedId, layer.id)
                          }
                          setDraggedId(null)
                          setDragOverId(null)
                        }}
                        onDragEnd={() => {
                          setDraggedId(null)
                          setDragOverId(null)
                        }}
                        onClick={() => onSelectLayer(layer.id)}
                        onDoubleClick={() => startRename(layer)}
                        className={cn(
                          "group flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs transition select-none",
                          isSelected
                            ? "bg-primary/15 text-foreground"
                            : "bg-muted-card/50 text-foreground/85 hover:bg-muted-card",
                          !layer.visible && "opacity-55",
                          dragOverId === layer.id &&
                            "border-t-2 border-t-primary"
                        )}
                      />
                    }
                  >
                    <GripVertical className="size-3.5 shrink-0 cursor-grab text-muted-foreground/60" />

                    <LayerPreviewBadge layer={layer} />

                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <Input
                          autoFocus
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onBlur={commitRename}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") commitRename()
                            if (e.key === "Escape") setEditingId(null)
                          }}
                          onClick={(e) => e.stopPropagation()}
                          className="h-6 px-1.5 text-xs"
                        />
                      ) : (
                        <div className="truncate leading-tight font-medium">
                          {layer.name}
                        </div>
                      )}
                      <div className="flex items-center truncate text-[10px] text-muted-foreground">
                        {layer.type === "text" ? (
                          <span className="truncate">
                            {layer.text.replace(/\n/g, " ")}
                          </span>
                        ) : (
                          <>
                            <span className="truncate">
                              {t(`Layers.types.${layer.type}`)}
                            </span>
                            <Dot className="size-3 shrink-0" />
                            <span className="shrink-0">
                              {layer.x},{layer.y}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div
                      className="flex shrink-0 items-center gap-0.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <EditorTooltip label={t("Layers.toggleVisibility")}>
                        <button
                          type="button"
                          onClick={() => onToggleVisible(layer.id)}
                          className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                          {layer.visible ? (
                            <Eye className="size-3.5" />
                          ) : (
                            <EyeOff className="size-3.5" />
                          )}
                        </button>
                      </EditorTooltip>
                      <EditorTooltip label={t("Layers.toggleLock")}>
                        <button
                          type="button"
                          onClick={() => onToggleLocked(layer.id)}
                          className={cn(
                            "rounded p-1 hover:bg-muted hover:text-foreground",
                            layer.locked
                              ? "text-primary"
                              : "text-muted-foreground opacity-70"
                          )}
                        >
                          {layer.locked ? (
                            <Lock className="size-3.5" />
                          ) : (
                            <Unlock className="size-3.5" />
                          )}
                        </button>
                      </EditorTooltip>
                    </div>
                  </ContextMenuTrigger>

                  <ContextMenuContent className="w-52">
                    <ContextMenuGroup>
                      <ContextMenuLabel className="truncate">
                        {layer.name}
                      </ContextMenuLabel>
                      <ContextMenuItem onClick={() => startRename(layer)}>
                        <PenLine />
                        {t("ContextMenu.rename")}
                      </ContextMenuItem>
                      <ContextMenuItem
                        onClick={() => onDuplicateLayer(layer.id)}
                      >
                        <Copy />
                        {t("Layers.duplicate")}
                        <ContextMenuShortcut>
                          <KbdGroup>
                            <Kbd>Ctrl</Kbd>
                            <Kbd>D</Kbd>
                          </KbdGroup>
                        </ContextMenuShortcut>
                      </ContextMenuItem>
                      <ContextMenuItem onClick={() => onCenterLayer(layer.id)}>
                        <AlignCenterHorizontal />
                        {t("ContextMenu.centerOnCanvas")}
                      </ContextMenuItem>
                    </ContextMenuGroup>

                    <ContextMenuSeparator />

                    <ContextMenuItem
                      disabled={layerIdx === layers.length - 1}
                      onClick={() => onMoveLayer(layer.id, "up")}
                    >
                      <ArrowUp />
                      {t("Layers.moveUp")}
                    </ContextMenuItem>
                    <ContextMenuItem
                      disabled={layerIdx <= 0}
                      onClick={() => onMoveLayer(layer.id, "down")}
                    >
                      <ArrowDown />
                      {t("Layers.moveDown")}
                    </ContextMenuItem>

                    <ContextMenuSeparator />

                    <ContextMenuItem onClick={() => onToggleVisible(layer.id)}>
                      {layer.visible ? <EyeOff /> : <Eye />}
                      {layer.visible
                        ? t("ContextMenu.hideLayer")
                        : t("ContextMenu.showLayer")}
                    </ContextMenuItem>
                    <ContextMenuItem onClick={() => onToggleLocked(layer.id)}>
                      {layer.locked ? <Unlock /> : <Lock />}
                      {layer.locked
                        ? t("ContextMenu.unlockLayer")
                        : t("ContextMenu.lockLayer")}
                    </ContextMenuItem>

                    <ContextMenuSeparator />

                    <ContextMenuItem
                      variant="destructive"
                      onClick={() => onDeleteLayer(layer.id)}
                    >
                      <Trash2 />
                      {t("Layers.delete")}
                      <ContextMenuShortcut>
                        <Kbd>Del</Kbd>
                      </ContextMenuShortcut>
                    </ContextMenuItem>
                  </ContextMenuContent>
                </ContextMenu>
              )
            })
          )}
        </ContextMenuTrigger>

        <ContextMenuContent className="w-48">
          <ContextMenuGroup>
            <ContextMenuLabel>{t("ContextMenu.addLayer")}</ContextMenuLabel>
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
          </ContextMenuGroup>
        </ContextMenuContent>
      </ContextMenu>

      <div className="flex items-center justify-between gap-1 border-t bg-muted-card/40 px-2 py-1.5">
        <div className="flex items-center gap-1">
          <EditorTooltip label={t("Layers.moveUp")}>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              disabled={!selectedLayerId || selectedIndex === layers.length - 1}
              onClick={() =>
                selectedLayerId && onMoveLayer(selectedLayerId, "up")
              }
            >
              <ArrowUp />
            </Button>
          </EditorTooltip>
          <EditorTooltip label={t("Layers.moveDown")}>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              disabled={!selectedLayerId || selectedIndex <= 0}
              onClick={() =>
                selectedLayerId && onMoveLayer(selectedLayerId, "down")
              }
            >
              <ArrowDown />
            </Button>
          </EditorTooltip>
        </div>
        <div className="flex items-center gap-1">
          <EditorTooltip label={t("Layers.duplicate")} shortcut="Ctrl+D">
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              disabled={!selectedLayerId}
              onClick={() =>
                selectedLayerId && onDuplicateLayer(selectedLayerId)
              }
            >
              <Copy />
            </Button>
          </EditorTooltip>
          <EditorTooltip label={t("Layers.delete")} shortcut="Del">
            <Button
              type="button"
              variant="destructive"
              size="icon-xs"
              disabled={!selectedLayerId}
              onClick={() => selectedLayerId && onDeleteLayer(selectedLayerId)}
            >
              <Trash2 />
            </Button>
          </EditorTooltip>
        </div>
      </div>
    </div>
  )
}
