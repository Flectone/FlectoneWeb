"use client"

import { useState } from "react"
import { Plus, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"
import type { PulseConfigBundle } from "../_lib/bundle-types"
import { useEditorI18n } from "../_lib/editor-i18n"
import { InteractiveChatNodesCanvas } from "./minecraft-previews"
import { ModulePageHeader, ModuleWorkspace } from "./module-header"
import {
  CreateEntityDialog,
  EditorColorPicker,
  InlineModulePermission,
  InspectorSection,
  MiniMessageField,
} from "./smart-widgets"

interface DefaultFColorTheme {
  id: string
  name: string
  nameEn: string
  c1: string
  c2: string
  swatch: string
}

const DEFAULT_FLECTONE_THEMES: DefaultFColorTheme[] = [
  {
    id: "white",
    name: "Белый",
    nameEn: "White",
    c1: "<gradient:#F5F9FF:#E6F0FF>",
    c2: "<gradient:#D4E4FF:#B8D2FF>",
    swatch: "linear-gradient(90deg, #F5F9FF, #B8D2FF)",
  },
  {
    id: "light_gray",
    name: "Светло-серый",
    nameEn: "Light gray",
    c1: "<gradient:#E0E3E6:#C8CCD0>",
    c2: "<gradient:#B5B9BD:#9DA2A6>",
    swatch: "linear-gradient(90deg, #E0E3E6, #9DA2A6)",
  },
  {
    id: "gray",
    name: "Серый",
    nameEn: "Gray",
    c1: "<gradient:#6B7378:#535A5F>",
    c2: "<gradient:#4A5054:#3A3F42>",
    swatch: "linear-gradient(90deg, #6B7378, #3A3F42)",
  },
  {
    id: "black",
    name: "Чёрный",
    nameEn: "Black",
    c1: "<gradient:#2E3133:#1F2123>",
    c2: "<gradient:#17191A:#0D0E0F>",
    swatch: "linear-gradient(90deg, #2E3133, #0D0E0F)",
  },
  {
    id: "brown",
    name: "Коричневый",
    nameEn: "Brown",
    c1: "<gradient:#A67C52:#8C6A4A>",
    c2: "<gradient:#7A5A40:#634A34>",
    swatch: "linear-gradient(90deg, #A67C52, #634A34)",
  },
  {
    id: "red",
    name: "Красный",
    nameEn: "Red",
    c1: "<gradient:#FF6B6B:#E74C4C>",
    c2: "<gradient:#D63E3E:#C12B2B>",
    swatch: "linear-gradient(90deg, #FF6B6B, #C12B2B)",
  },
  {
    id: "orange",
    name: "Оранжевый",
    nameEn: "Orange",
    c1: "<gradient:#FFB347:#FF9A1F>",
    c2: "<gradient:#FF8C00:#E67E00>",
    swatch: "linear-gradient(90deg, #FFB347, #E67E00)",
  },
  {
    id: "yellow",
    name: "Жёлтый",
    nameEn: "Yellow",
    c1: "<gradient:#FFF689:#FFEE57>",
    c2: "<gradient:#FFE83D:#FFD900>",
    swatch: "linear-gradient(90deg, #FFF689, #FFD900)",
  },
  {
    id: "lime",
    name: "Лаймовый",
    nameEn: "Lime",
    c1: "<gradient:#C1FF72:#A2F55F>",
    c2: "<gradient:#8EE53F:#7ACC29>",
    swatch: "linear-gradient(90deg, #C1FF72, #7ACC29)",
  },
  {
    id: "green",
    name: "Зелёный",
    nameEn: "Green",
    c1: "<gradient:#77DD77:#5DC75D>",
    c2: "<gradient:#4BB54B:#3AA33A>",
    swatch: "linear-gradient(90deg, #77DD77, #3AA33A)",
  },
  {
    id: "cyan",
    name: "Бирюзовый",
    nameEn: "Cyan",
    c1: "<gradient:#7FE5F0:#5FD9E8>",
    c2: "<gradient:#3ECFDF:#2AB7C9>",
    swatch: "linear-gradient(90deg, #7FE5F0, #2AB7C9)",
  },
  {
    id: "light_blue",
    name: "Голубой",
    nameEn: "Light blue",
    c1: "<gradient:#A6D8FF:#8CC8FF>",
    c2: "<gradient:#6BB6FF:#4DA6FF>",
    swatch: "linear-gradient(90deg, #A6D8FF, #4DA6FF)",
  },
  {
    id: "blue",
    name: "Синий",
    nameEn: "Blue",
    c1: "<gradient:#7AA7FF:#5D8EFF>",
    c2: "<gradient:#3A75FF:#1F5AFF>",
    swatch: "linear-gradient(90deg, #7AA7FF, #1F5AFF)",
  },
  {
    id: "purple",
    name: "Фиолетовый",
    nameEn: "Purple",
    c1: "<gradient:#C792EA:#B77DDA>",
    c2: "<gradient:#A368C7:#8A4DBF>",
    swatch: "linear-gradient(90deg, #C792EA, #8A4DBF)",
  },
  {
    id: "magenta",
    name: "Пурпурный",
    nameEn: "Magenta",
    c1: "<gradient:#FF9CEE:#FF7AE3>",
    c2: "<gradient:#FF5CD9:#FF3DCF>",
    swatch: "linear-gradient(90deg, #FF9CEE, #FF3DCF)",
  },
  {
    id: "pink",
    name: "Розовый",
    nameEn: "Pink",
    c1: "<gradient:#FFB6D9:#FF9BC8>",
    c2: "<gradient:#FF80B7:#FF66A6>",
    swatch: "linear-gradient(90deg, #FFB6D9, #FF66A6)",
  },
]

const SLOT_DESCRIPTIONS_RU: Record<string, string> = {
  "1": "Основной цвет",
  "2": "Акцент и ник",
  "3": "Локальный чат",
  "4": "Глобальный чат",
}

const SLOT_DESCRIPTIONS_EN: Record<string, string> = {
  "1": "Primary color",
  "2": "Accent and nickname",
  "3": "Local chat",
  "4": "Global chat",
}

function extractHexStops(raw: string): string[] {
  const matches = raw.match(/#[0-9a-fA-F]{6}\b/g)
  if (!matches || matches.length === 0) return []
  return matches.map((h) => h.toUpperCase())
}

function formatHexStops(stops: string[]): string {
  if (stops.length === 0) return ""
  if (stops.length === 1) return `<${stops[0]}>`
  return `<gradient:${stops.join(":")}>`
}

export function PaletteStudio({
  fcolors,
  enabled,
  bundle,
  onUpdateBundle,
  onToggleEnable,
  onChangeFColor,
  onChangeFColors,
  onAddSlot,
  onDeleteSlot,
}: {
  fcolors: Record<string, string>
  enabled: boolean
  bundle: PulseConfigBundle
  onUpdateBundle: (updater: (prev: PulseConfigBundle) => PulseConfigBundle) => void
  onToggleEnable: (next: boolean) => void
  onChangeFColor: (slot: string, value: string) => void
  onChangeFColors: (updates: Record<string, string>) => void
  onAddSlot: (slot: string, value: string) => void
  onDeleteSlot: (slot: string) => void
}) {
  const { isEn, defaultConfigLang, t } = useEditorI18n()
  const slotDescs = isEn ? SLOT_DESCRIPTIONS_EN : SLOT_DESCRIPTIONS_RU
  const slots = Object.keys(fcolors)
  const [selectedSlot, setSelectedSlot] = useState(slots[0] ?? "1")
  const [addingSlot, setAddingSlot] = useState(false)
  const activeSlot = slots.includes(selectedSlot) ? selectedSlot : (slots[0] ?? "1")
  const currentVal = fcolors[activeSlot] ?? ""

  const nextSuggestedSlot = String(
    Math.max(0, ...slots.map((k) => Number(k) || 0)) + 1
  )

  const hexStops = extractHexStops(currentVal)
  const updateHexStops = (nextStops: string[]) => {
    onChangeFColor(activeSlot, formatHexStops(nextStops))
  }

  return (
    <ModuleWorkspace
      header={
        <ModulePageHeader
          title={t("paletteStudio.colors")}
          docsHref="/pulse/docs/message/format/fcolor"
          description={t("paletteStudio.paletteOfTagsForColors")}
          enabled={enabled}
          onToggleEnabled={onToggleEnable}
        />
      }
      previewTitle={
        slotDescs[activeSlot]
          ? `<fcolor:${activeSlot}> ${slotDescs[activeSlot].toLowerCase()}`
          : `<fcolor:${activeSlot}>`
      }
      preview={
        <InteractiveChatNodesCanvas
          nodes={slots.map((slot) => ({
            id: slot,
            label: `<fcolor:${slot}>`,
            rawText: `<fcolor:${slot}>${
              slotDescs[slot] ?? t("paletteStudio.color", { slot })
            }, ${t("paletteStudio.flectonepulseSampleText")}</fcolor:${slot}>`,
            slot: "chat",
          }))}
          activeId={activeSlot}
          onSelect={setSelectedSlot}
          onAdd={() => setAddingSlot(true)}
          addLabel={t("paletteStudio.addColor")}
          onDeleteActive={
            slots.length > 1
              ? () => {
                  const fallback = slots.find((s) => s !== activeSlot) ?? "1"
                  onDeleteSlot(activeSlot)
                  setSelectedSlot(fallback)
                }
              : undefined
          }
          deleteLabel={t("paletteStudio.delete", { activeSlot })}
          fcolors={fcolors}
          bundle={bundle}
          lang={defaultConfigLang}
          extraPreviewLine={t("paletteStudio.gThefaserHelloServer")}
        />
      }
      previewFooter={
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {hexStops.map((hex, idx) => (
              <div
                key={idx}
                className="inline-flex items-center gap-1.5 rounded-md border border-border/70 bg-background/60 px-2 py-1"
              >
                <EditorColorPicker
                  compact
                  ariaLabel={t("paletteStudio.pickColor", { value: idx + 1 })}
                  value={hex}
                  onChange={(nextHex) => {
                    const copy = [...hexStops]
                    copy[idx] = nextHex
                    updateHexStops(copy)
                  }}
                />
                <span className="font-mono text-xs text-foreground">{hex}</span>
                <button
                  type="button"
                  aria-label={t("paletteStudio.removeColor", { hex })}
                  onClick={() =>
                    updateHexStops(hexStops.filter((_, i) => i !== idx))
                  }
                  className="cursor-pointer text-muted-foreground transition hover:text-destructive"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ))}
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={() => {
                const nextColor = hexStops.length === 0 ? "#6BB6FF" : "#A6D8FF"
                updateHexStops([...hexStops, nextColor])
              }}
            >
              <Plus className="size-3.5" />
              {hexStops.length === 1
                ? t("paletteStudio.gradient")
                : t("paletteStudio.addColor")}
            </Button>
          </div>

          <MiniMessageField
            rows={2}
            value={currentVal}
            onChange={(nextVal) => onChangeFColor(activeSlot, nextVal)}
          />
        </div>
      }
      inspector={
        <>
          <InspectorSection title={t("paletteStudio.presetThemes")}>
            <div className="grid grid-cols-2 gap-2">
              {DEFAULT_FLECTONE_THEMES.map((theme) => {
                const isSelected =
                  fcolors["1"] === theme.c1 && fcolors["2"] === theme.c2
                return (
                  <button
                    key={theme.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() =>
                      onChangeFColors({ "1": theme.c1, "2": theme.c2 })
                    }
                    className={cn(
                      "flex cursor-pointer flex-col gap-1.5 rounded-lg border p-2 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
                      isSelected
                        ? "border-primary bg-accent/50 ring-1 ring-primary/40"
                        : "border-border/70 bg-card/50 hover:border-foreground/25"
                    )}
                  >
                    <span
                      className="h-3 w-full rounded-xs ring-1 ring-foreground/10"
                      style={{ background: theme.swatch }}
                    />
                    <span className="truncate text-xs font-medium text-foreground">
                      {isEn ? theme.nameEn : theme.name}
                    </span>
                  </button>
                )
              })}
            </div>
          </InspectorSection>

          <InspectorSection title={t("common.permissions")}>
            <InlineModulePermission
              bundle={bundle}
              path="message.format.fcolor"
              label={t("common.moduleAccess")}
              onUpdateBundle={onUpdateBundle}
            />
          </InspectorSection>
        </>
      }
    >
      <CreateEntityDialog
        open={addingSlot}
        onOpenChange={setAddingSlot}
        title={t("paletteStudio.newSlot")}
        description={t("paletteStudio.createsANewPaletteSlot")}
        fields={[
          {
            key: "slot",
            label: t("paletteStudio.slotNumberOrKey"),
            placeholder: nextSuggestedSlot,
            mono: true,
          },
          {
            key: "value",
            label: t("paletteStudio.colorOrGradient"),
            placeholder: "<gradient:#6BB6FF:#A6D8FF>",
            mono: true,
          },
        ]}
        onSubmit={(vals) => {
          const cleanSlot = (vals.slot ?? "").trim() || nextSuggestedSlot
          if (slots.includes(cleanSlot)) {
            toast.add({
              type: "error",
              description: t("paletteStudio.slotAlreadyExists", { cleanSlot }),
            })
            return false
          }
          const rawVal = (vals.value ?? "").trim() || "<#6BB6FF>"
          const normalizedVal = /^#[0-9a-fA-F]{6}$/.test(rawVal)
            ? `<${rawVal.toUpperCase()}>`
            : rawVal
          onAddSlot(cleanSlot, normalizedVal)
          setSelectedSlot(cleanSlot)
          return true
        }}
      />
      {null}
    </ModuleWorkspace>
  )
}
