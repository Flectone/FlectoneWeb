"use client"

import {
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import {
  Award,
  Bell,
  Compass,
  Copy,
  Globe,
  KeyRound,
  Loader2,
  MessageSquare,
  Network,
  Play,
  Radio,
  Sparkles,
  Subtitles,
  Type,
  User,
  Volume2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { copyTextToClipboard } from "../../_lib/clipboard"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Slider } from "@/components/ui/slider"
import { toast } from "@/components/ui/toast"
import { getAtPath, setAtPath } from "../../_lib/bundle-diff"
import type { PulseConfigBundle } from "../../_lib/bundle-types"
import { isPlainObject } from "../../_lib/config-adapters"
import { DEFAULT_DESTINATIONS } from "../../_lib/default-state"
import { useEditorI18n } from "../../_lib/editor-i18n"
import { useEditorPlatform } from "../../_lib/editor-platform"
import {
  formatItemForConfig,
  normalizeItemId,
  VERIFIED_MINECRAFT_ITEMS,
  type MinecraftItemEntry,
} from "../../_lib/minecraft-items"
import {
  loadMinecraftSoundsCatalog,
  playMinecraftSound,
  type SoundCatalogItem,
} from "../../_lib/minecraft-sounds"
import { formatTicksHuman } from "../../_lib/minimessage-helper"
import type {
  BossBarColor,
  BossBarOverlay,
  DestinationType,
  DestinationValue,
  PermissionEntry,
  PermissionType,
  RangeType,
  RangeValue,
  SoundValue,
  ToastStyle,
} from "../../_lib/types"
import { EditorSelect, type EditorSelectOption } from "../editor-select"
import { MinecraftItemSprite } from "../minecraft-previews"
import { EditorColorPicker, normalizeHex8 } from "./color-widgets"
import { EditorCheckbox, EditorSliderField, EditorSwitch, InspectorSection } from "./editor-primitives"

const RANGE_SELECT_OPTIONS: Array<EditorSelectOption<RangeType>> = [
  {
    value: "BLOCKS",
    label: "Радиус в блоках",
    icon: <Compass className="size-4" />,
  },
  {
    value: "WORLD_NAME",
    label: "Текущий мир",
    icon: <Globe className="size-4" />,
  },
  {
    value: "WORLD_TYPE",
    label: "Тип мира",
    icon: <Globe className="size-4" />,
  },
  {
    value: "SERVER",
    label: "Весь сервер",
    icon: <Radio className="size-4" />,
  },
  {
    value: "PROXY",
    label: "Вся сеть",
    icon: <Network className="size-4" />,
  },
  {
    value: "PLAYER",
    label: "Только игроку",
    icon: <User className="size-4" />,
  },
  {
    value: "PERMISSION",
    label: "По праву доступа",
    icon: <KeyRound className="size-4" />,
  },
]

const RANGE_SELECT_OPTIONS_EN: Array<EditorSelectOption<RangeType>> = [
  { value: "BLOCKS", label: "Block radius", icon: <Compass className="size-4" /> },
  { value: "WORLD_NAME", label: "Current world", icon: <Globe className="size-4" /> },
  { value: "WORLD_TYPE", label: "World type", icon: <Globe className="size-4" /> },
  { value: "SERVER", label: "Whole server", icon: <Radio className="size-4" /> },
  { value: "PROXY", label: "Whole network", icon: <Network className="size-4" /> },
  { value: "PLAYER", label: "Player only", icon: <User className="size-4" /> },
  { value: "PERMISSION", label: "By permission", icon: <KeyRound className="size-4" /> },
]

export function RangePicker({
  value,
  onChange,
}: {
  value: RangeValue
  onChange: (next: RangeValue) => void
}) {
  const { isEn, t } = useEditorI18n()
  const rangeOptions = isEn ? RANGE_SELECT_OPTIONS_EN : RANGE_SELECT_OPTIONS

  return (
    <Field>
      <FieldLabel>{t("gamePickers.deliveryRange")}</FieldLabel>
      <div className="flex flex-col gap-2.5">
        <EditorSelect
          ariaLabel={t("gamePickers.deliveryRange")}
          value={value.type}
          options={rangeOptions}
          onChange={(type) =>
            onChange({
              type,
              blocks: type === "BLOCKS" ? (value.blocks ?? 100) : undefined,
              permission:
                type === "PERMISSION"
                  ? (value.permission ?? "flectonepulse.range.custom")
                  : undefined,
            })
          }
        />

        {value.type === "BLOCKS" && (
          <div className="space-y-2.5 pt-0.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">
                {t("gamePickers.radius")}
              </span>
              <div className="flex items-center gap-1.5">
                <Input
                  type="number"
                  min={1}
                  value={value.blocks ?? 100}
                  onChange={(e) =>
                    onChange({
                      type: "BLOCKS",
                      blocks: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="h-7 w-20 shrink-0 font-mono text-sm"
                />
                <span className="shrink-0 text-sm text-muted-foreground">
                  {t("gamePickers.blocks")}
                </span>
              </div>
            </div>
            <Slider
              min={5}
              max={500}
              step={5}
              value={[Math.min(500, value.blocks ?? 100)]}
              onValueChange={(vals) => {
                const n = Array.isArray(vals) ? vals[0] : vals
                onChange({ type: "BLOCKS", blocks: Number(n) })
              }}
            />
          </div>
        )}

        {value.type === "PERMISSION" && (
          <Input
            value={value.permission ?? ""}
            onChange={(e) =>
              onChange({ type: "PERMISSION", permission: e.target.value })
            }
            placeholder="flectonepulse.chat.staff"
            className="font-mono"
          />
        )}
      </div>
    </Field>
  )
}

export function MinecraftItemCombobox({
  value,
  onChange,
  placeholder,
}: {
  value: string
  onChange: (next: string) => void
  placeholder?: string
}) {
  const { isEn, t } = useEditorI18n()
  const effectivePlaceholder =
    placeholder ??
    t("gamePickers.searchItemDiamondBellDye")
  const canonical = normalizeItemId(value)

  const items = useMemo(() => {
    const exists = VERIFIED_MINECRAFT_ITEMS.some((i) => i.id === canonical)
    if (exists) return VERIFIED_MINECRAFT_ITEMS
    const shortName = canonical.replace(/^minecraft:/, "")
    return [
      { id: canonical, shortName, label: isEn ? "Current" : "Текущий" },
      ...VERIFIED_MINECRAFT_ITEMS,
    ]
  }, [canonical, isEn])

  const selectedEntry = useMemo(
    () => items.find((i) => i.id === canonical) ?? items[0],
    [items, canonical]
  )

  return (
    <div className="flex items-center gap-2">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-md border border-input bg-transparent shadow-xs dark:bg-input/30">
        <MinecraftItemSprite material={canonical} size={22} />
      </div>
      <div className="min-w-0 flex-1">
        <Combobox<MinecraftItemEntry>
          items={items}
          value={selectedEntry}
          itemToStringLabel={(item) => item?.shortName ?? ""}
          itemToStringValue={(item) => item?.id ?? ""}
          isItemEqualToValue={(a, b) => a.id === b.id}
          filter={(item, query) => {
            const q = query.trim().toLowerCase().replace(/^minecraft:/, "")
            if (!q) return true
            return (
              item.shortName.includes(q) ||
              item.label.toLowerCase().includes(q)
            )
          }}
          limit={60}
          onValueChange={(next) => {
            if (next) {
              onChange(formatItemForConfig(next.id, value))
            }
          }}
        >
          <ComboboxInput
            placeholder={effectivePlaceholder}
            className="w-full font-mono text-sm"
          />
          <ComboboxContent>
            <ComboboxEmpty>
              {t("gamePickers.itemNotFound")}
            </ComboboxEmpty>
            <ComboboxList>
              {(item: MinecraftItemEntry) => (
                <ComboboxItem key={item.id} value={item}>
                  <MinecraftItemSprite material={item.id} size={20} />
                  <span className="truncate font-mono text-sm">
                    {item.shortName}
                  </span>
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </div>
    </div>
  )
}

const DESTINATION_SELECT_OPTIONS: Array<EditorSelectOption<DestinationType>> = [
  {
    value: "CHAT",
    label: "Чат",
    icon: <MessageSquare className="size-4" />,
  },
  {
    value: "ACTION_BAR",
    label: "Action Bar",
    icon: <Subtitles className="size-4" />,
  },
  {
    value: "TITLE",
    label: "Title",
    icon: <Type className="size-4" />,
  },
  {
    value: "SUBTITLE",
    label: "Subtitle",
    icon: <Type className="size-4" />,
  },
  {
    value: "BOSS_BAR",
    label: "BossBar",
    icon: <Sparkles className="size-4" />,
  },
  {
    value: "TOAST",
    label: "Toast",
    icon: <Award className="size-4" />,
  },
  {
    value: "HEAD_TEXT",
    label: "Над головой",
    icon: <Bell className="size-4" />,
  },
]

const TOAST_STYLE_OPTIONS: Array<EditorSelectOption<ToastStyle>> = [
  { value: "TASK", label: "Задача" },
  { value: "GOAL", label: "Цель" },
  { value: "CHALLENGE", label: "Испытание" },
]

const BOSS_COLOR_OPTIONS: Array<EditorSelectOption<BossBarColor>> = [
  { value: "BLUE", label: "Синий", swatchColor: "#3B82F6" },
  { value: "PURPLE", label: "Фиолетовый", swatchColor: "#A855F7" },
  { value: "GREEN", label: "Зелёный", swatchColor: "#22C55E" },
  { value: "RED", label: "Красный", swatchColor: "#EF4444" },
  { value: "YELLOW", label: "Жёлтый", swatchColor: "#EAB308" },
  { value: "PINK", label: "Розовый", swatchColor: "#EC4899" },
  { value: "WHITE", label: "Белый", swatchColor: "#F8FAFC" },
]

const BOSS_OVERLAY_OPTIONS: Array<EditorSelectOption<BossBarOverlay>> = [
  { value: "PROGRESS", label: "Сплошная" },
  { value: "NOTCHED_6", label: "6 делений" },
  { value: "NOTCHED_10", label: "10 делений" },
  { value: "NOTCHED_12", label: "12 делений" },
  { value: "NOTCHED_20", label: "20 делений" },
]

const DESTINATION_SELECT_OPTIONS_EN: Array<EditorSelectOption<DestinationType>> = [
  { value: "CHAT", label: "Chat", icon: <MessageSquare className="size-4" /> },
  { value: "ACTION_BAR", label: "Action Bar", icon: <Subtitles className="size-4" /> },
  { value: "TITLE", label: "Title", icon: <Type className="size-4" /> },
  { value: "SUBTITLE", label: "Subtitle", icon: <Type className="size-4" /> },
  { value: "BOSS_BAR", label: "BossBar", icon: <Sparkles className="size-4" /> },
  { value: "TOAST", label: "Toast", icon: <Award className="size-4" /> },
  { value: "HEAD_TEXT", label: "Above Head", icon: <Bell className="size-4" /> },
]

const TOAST_STYLE_OPTIONS_EN: Array<EditorSelectOption<ToastStyle>> = [
  { value: "TASK", label: "Task" },
  { value: "GOAL", label: "Goal" },
  { value: "CHALLENGE", label: "Challenge" },
]

const BOSS_COLOR_OPTIONS_EN: Array<EditorSelectOption<BossBarColor>> = [
  { value: "BLUE", label: "Blue", swatchColor: "#3B82F6" },
  { value: "PURPLE", label: "Purple", swatchColor: "#A855F7" },
  { value: "GREEN", label: "Green", swatchColor: "#22C55E" },
  { value: "RED", label: "Red", swatchColor: "#EF4444" },
  { value: "YELLOW", label: "Yellow", swatchColor: "#EAB308" },
  { value: "PINK", label: "Pink", swatchColor: "#EC4899" },
  { value: "WHITE", label: "White", swatchColor: "#F8FAFC" },
]

const BOSS_OVERLAY_OPTIONS_EN: Array<EditorSelectOption<BossBarOverlay>> = [
  { value: "PROGRESS", label: "Solid" },
  { value: "NOTCHED_6", label: "6 notches" },
  { value: "NOTCHED_10", label: "10 notches" },
  { value: "NOTCHED_12", label: "12 notches" },
  { value: "NOTCHED_20", label: "20 notches" },
]

export function DestinationPicker({
  value,
  onChange,
}: {
  value: DestinationValue
  onChange: (next: DestinationValue) => void
}) {
  const { locale, isEn, t } = useEditorI18n()
  const { isHytale } = useEditorPlatform()
  const baseDestOptions = isEn
    ? DESTINATION_SELECT_OPTIONS_EN
    : DESTINATION_SELECT_OPTIONS
  const destOptions = isHytale
    ? baseDestOptions.filter(
        (opt) => opt.value !== "BOSS_BAR" || opt.value === value.type
      )
    : baseDestOptions
  const toastStyleOpts = isEn ? TOAST_STYLE_OPTIONS_EN : TOAST_STYLE_OPTIONS
  const bossColorOpts = isEn ? BOSS_COLOR_OPTIONS_EN : BOSS_COLOR_OPTIONS
  const bossOverlayOpts = isEn ? BOSS_OVERLAY_OPTIONS_EN : BOSS_OVERLAY_OPTIONS

  return (
    <Field>
      <FieldLabel>{t("common.destination")}</FieldLabel>

      <EditorSelect
        ariaLabel={t("common.destination")}
        value={value.type}
        options={destOptions}
        onChange={(type) => onChange({ ...DEFAULT_DESTINATIONS[type] })}
      />

      {value.type === "TOAST" && (
        <div className="space-y-3 pt-1">
          <Field>
            <FieldLabel>
              {isHytale
                ? t("gamePickers.notificationIcon")
                : t("gamePickers.toastIcon")}
            </FieldLabel>
            {isHytale ? (
              <Input
                value={value.toast?.icon ?? ""}
                onChange={(e) =>
                  onChange({
                    ...value,
                    toast: {
                      icon: e.target.value,
                      style: value.toast?.style ?? "TASK",
                    },
                  })
                }
                placeholder="Ingredient_Stick"
                className="font-mono text-xs"
              />
            ) : (
              <MinecraftItemCombobox
                value={value.toast?.icon ?? "minecraft:bell"}
                onChange={(nextIcon) =>
                  onChange({
                    ...value,
                    toast: {
                      icon: nextIcon,
                      style: value.toast?.style ?? "TASK",
                    },
                  })
                }
              />
            )}
          </Field>
          {!isHytale && (
            <Field>
              <FieldLabel>{t("gamePickers.frame")}</FieldLabel>
              <EditorSelect
                ariaLabel={t("gamePickers.toastFrame")}
                value={value.toast?.style ?? "TASK"}
                options={toastStyleOpts}
                onChange={(style) =>
                  onChange({
                    ...value,
                    toast: {
                      icon: value.toast?.icon ?? "minecraft:bell",
                      style,
                    },
                  })
                }
              />
            </Field>
          )}
          <Field>
            <FieldLabel>
              {isHytale
                ? t("gamePickers.descriptionBottom")
                : t("common.title")}
            </FieldLabel>
            <Input
              value={value.subtext ?? ""}
              onChange={(e) => onChange({ ...value, subtext: e.target.value })}
              placeholder={t("gamePickers.emptyDefault")}
            />
          </Field>
        </div>
      )}

      {value.type === "BOSS_BAR" && (
        <div className="space-y-3.5 pt-1">
          <Field>
            <FieldLabel>{t("gamePickers.barColor")}</FieldLabel>
            <EditorSelect
              ariaLabel={t("gamePickers.bossbarColor")}
              value={value.boss_bar?.color ?? "BLUE"}
              options={bossColorOpts}
              onChange={(color) =>
                onChange({
                  ...value,
                  boss_bar: {
                    duration: value.boss_bar?.duration ?? 100,
                    health: value.boss_bar?.health ?? 1,
                    overlay: value.boss_bar?.overlay ?? "PROGRESS",
                    color,
                  },
                })
              }
            />
          </Field>
          <Field>
            <FieldLabel>{t("gamePickers.overlay")}</FieldLabel>
            <EditorSelect
              ariaLabel={t("gamePickers.bossbarOverlay")}
              value={value.boss_bar?.overlay ?? "PROGRESS"}
              options={bossOverlayOpts}
              onChange={(overlay) =>
                onChange({
                  ...value,
                  boss_bar: {
                    duration: value.boss_bar?.duration ?? 100,
                    health: value.boss_bar?.health ?? 1,
                    color: value.boss_bar?.color ?? "BLUE",
                    overlay,
                  },
                })
              }
            />
          </Field>

          <EditorSliderField
            label={t("gamePickers.barFill")}
            displayValue={`${Math.round((value.boss_bar?.health ?? 1) * 100)}%`}
            min={5}
            max={100}
            step={5}
            value={Math.round((value.boss_bar?.health ?? 1) * 100)}
            onValueChange={(n) =>
              onChange({
                ...value,
                boss_bar: {
                  duration: value.boss_bar?.duration ?? 100,
                  color: value.boss_bar?.color ?? "BLUE",
                  overlay: value.boss_bar?.overlay ?? "PROGRESS",
                  health: n / 100,
                },
              })
            }
          />
          <EditorSliderField
            label={t("gamePickers.displayDuration")}
            displayValue={formatTicksHuman(value.boss_bar?.duration ?? 100, locale)}
            min={20}
            max={600}
            step={20}
            value={value.boss_bar?.duration ?? 100}
            onValueChange={(n) =>
              onChange({
                ...value,
                boss_bar: {
                  health: value.boss_bar?.health ?? 1,
                  color: value.boss_bar?.color ?? "BLUE",
                  overlay: value.boss_bar?.overlay ?? "PROGRESS",
                  duration: n,
                },
              })
            }
          />
        </div>
      )}

      {(value.type === "TITLE" || value.type === "SUBTITLE") && (
        <div className="space-y-3.5 pt-1">
          <Field>
            <FieldLabel>{t("gamePickers.subtitle")}</FieldLabel>
            <Input
              value={value.subtext ?? ""}
              onChange={(e) => onChange({ ...value, subtext: e.target.value })}
              placeholder={t("gamePickers.welcome")}
              className="font-mono"
            />
          </Field>
          {(
            [
              { key: "fade_in", label: t("gamePickers.fadeIn"), max: 100 },
              { key: "stay", label: t("gamePickers.stay"), max: 300 },
              { key: "fade_out", label: t("gamePickers.fadeOut"), max: 100 },
            ] as const
          ).map((tf) => (
            <EditorSliderField
              key={tf.key}
              label={tf.label}
              displayValue={formatTicksHuman(value.times?.[tf.key] ?? 20, locale)}
              min={0}
              max={tf.max}
              step={5}
              value={Math.min(tf.max, value.times?.[tf.key] ?? 20)}
              onValueChange={(n) =>
                onChange({
                  ...value,
                  times: {
                    fade_in: value.times?.fade_in ?? 10,
                    stay: value.times?.stay ?? 60,
                    fade_out: value.times?.fade_out ?? 10,
                    [tf.key]: n,
                  },
                })
              }
            />
          ))}
        </div>
      )}

      {value.type === "ACTION_BAR" && (
        <div className="pt-1">
          <EditorSliderField
            label={t("gamePickers.displayTime")}
            displayValue={formatTicksHuman(value.times?.stay ?? 40, locale)}
            min={10}
            max={200}
            step={10}
            value={value.times?.stay ?? 40}
            onValueChange={(n) =>
              onChange({
                ...value,
                times: { fade_in: 0, stay: n, fade_out: 0 },
              })
            }
          />
        </div>
      )}

      {value.type === "HEAD_TEXT" && (() => {
        const ht = {
          distance: value.head_text?.distance ?? 40,
          scale: value.head_text?.scale ?? 1,
          background: value.head_text?.background ?? "#00000040",
          has_shadow: value.head_text?.has_shadow ?? true,
          see_through: value.head_text?.see_through ?? false,
          offset_x: value.head_text?.offset_x ?? 0,
          offset_y: value.head_text?.offset_y ?? (isHytale ? 1.8 : 0),
          offset_z: value.head_text?.offset_z ?? 0,
          space: value.head_text?.space ?? (isHytale ? 0.25 : 0.3),
          animation_time: value.head_text?.animation_time ?? 5,
          billboard: value.head_text?.billboard ?? ("CENTER" as const),
          visible_to_self: value.head_text?.visible_to_self ?? false,
          hide_when_sneaking: value.head_text?.hide_when_sneaking ?? false,
          max_count: value.head_text?.max_count ?? 3,
          scale_with_player: value.head_text?.scale_with_player ?? true,
        }
        const patchHead = (patch: Partial<typeof ht>) =>
          onChange({ ...value, head_text: { ...ht, ...patch } })

        return (
          <div className="space-y-4 pt-2">
            <div className="space-y-3.5">
              <EditorSliderField
                label={t("common.height")}
                displayValue={`${ht.offset_y >= 0 ? `+${ht.offset_y.toFixed(2)}` : ht.offset_y.toFixed(2)} ${t("gamePickers.blocks")}`}
                min={isHytale ? 0 : -100}
                max={isHytale ? 350 : 200}
                step={5}
                value={Math.round(ht.offset_y * 100)}
                onValueChange={(n) =>
                  patchHead({ offset_y: Number((n / 100).toFixed(2)) })
                }
              />

              {!isHytale && (
                <>
                  <EditorSliderField
                    label={t("gamePickers.scale")}
                    displayValue={`${ht.scale.toFixed(2)}x`}
                    min={50}
                    max={200}
                    step={5}
                    value={Math.round(ht.scale * 100)}
                    onValueChange={(n) =>
                      patchHead({ scale: Number((n / 100).toFixed(2)) })
                    }
                  />

                  <EditorSliderField
                    label={t("gamePickers.distance")}
                    displayValue={`${ht.distance} ${t("gamePickers.blocks")}`}
                    min={5}
                    max={100}
                    step={5}
                    value={ht.distance}
                    onValueChange={(n) => patchHead({ distance: n })}
                  />
                </>
              )}

              <EditorSliderField
                label={t("gamePickers.lineSpacing")}
                displayValue={ht.space.toFixed(2)}
                min={0}
                max={100}
                step={5}
                value={Math.round(ht.space * 100)}
                onValueChange={(n) =>
                  patchHead({ space: Number((n / 100).toFixed(2)) })
                }
              />
            </div>

            {!isHytale && (() => {
              const normalizedBg = normalizeHex8(ht.background, "#00000040")
              const hexRgb = normalizedBg.slice(0, 7)
              const alphaHex = normalizedBg.slice(7, 9)
              const opacityPct = Math.round(
                (parseInt(alphaHex, 16) / 255) * 100
              )
              const setBg = (nextRgb: string, nextPct: number) => {
                const a = Math.round(
                  (Math.max(0, Math.min(100, nextPct)) / 100) * 255
                )
                  .toString(16)
                  .padStart(2, "0")
                  .toUpperCase()
                patchHead({ background: `${nextRgb}${a}` })
              }

              return (
                <div className="space-y-4">
                  <EditorSliderField
                    label={t("gamePickers.backgroundOpacity")}
                    displayValue={`${opacityPct}%`}
                    min={0}
                    max={100}
                    step={1}
                    value={opacityPct}
                    onValueChange={(pct) => setBg(hexRgb, pct)}
                  />
                  <Field>
                    <FieldLabel>{t("gamePickers.backgroundColor")}</FieldLabel>
                    <EditorColorPicker
                      alpha
                      ariaLabel={t("gamePickers.textBackgroundColor")}
                      value={normalizedBg}
                      onChange={(nextHex8) => patchHead({ background: nextHex8 })}
                    />
                  </Field>
                  <Field>
                    <FieldLabel>{t("gamePickers.billboardMode")}</FieldLabel>
                    <EditorSelect
                      ariaLabel={t("gamePickers.billboardMode")}
                      value={ht.billboard}
                      options={[
                        { value: "CENTER", label: t("gamePickers.alwaysFacePlayer") },
                        { value: "VERTICAL", label: t("gamePickers.horizontalOnly") },
                        { value: "HORIZONTAL", label: t("gamePickers.verticalOnly") },
                        { value: "FIXED", label: t("gamePickers.fixed") },
                      ]}
                      onChange={(billboard) =>
                        patchHead({
                          billboard: billboard as typeof ht.billboard,
                        })
                      }
                    />
                  </Field>
                </div>
              )
            })()}

            <div className="space-y-2.5">
              {!isHytale && (
                <>
                  <EditorCheckbox
                    label={t("gamePickers.textShadow")}
                    checked={ht.has_shadow}
                    onCheckedChange={(checked) => patchHead({ has_shadow: checked })}
                  />
                  <EditorCheckbox
                    label={t("gamePickers.seeThroughBlocks")}
                    checked={ht.see_through}
                    onCheckedChange={(checked) => patchHead({ see_through: checked })}
                  />
                  <EditorCheckbox
                    label={t("gamePickers.visibleToSelf")}
                    checked={ht.visible_to_self}
                    onCheckedChange={(checked) =>
                      patchHead({ visible_to_self: checked })
                    }
                  />
                </>
              )}
              <EditorCheckbox
                label={t("gamePickers.hideWhenSneaking")}
                checked={ht.hide_when_sneaking}
                onCheckedChange={(checked) =>
                  patchHead({ hide_when_sneaking: checked })
                }
              />
              {!isHytale && (
                <EditorCheckbox
                  label={t("gamePickers.scaleWithPlayer")}
                  checked={ht.scale_with_player}
                  onCheckedChange={(checked) =>
                    patchHead({ scale_with_player: checked })
                  }
                />
              )}
            </div>
          </div>
        )
      })()}
    </Field>
  )
}

const PERMISSION_SELECT_OPTIONS: Array<EditorSelectOption<PermissionType>> = [
  { value: "TRUE", label: "Все игроки" },
  { value: "OP", label: "Только OP" },
  { value: "FALSE", label: "Только по праву" },
  { value: "NOT_OP", label: "Все, кроме OP" },
]

const PERMISSION_SELECT_OPTIONS_EN: Array<EditorSelectOption<PermissionType>> = [
  { value: "TRUE", label: "All players" },
  { value: "OP", label: "OP only" },
  { value: "FALSE", label: "By permission" },
  { value: "NOT_OP", label: "Everyone except OP" },
]

export function PermissionPicker({
  label,
  value,
  onChange,
}: {
  label: string
  value: PermissionEntry
  onChange: (next: PermissionEntry) => void
}) {
  const { isEn, t } = useEditorI18n()
  const permOpts = isEn
    ? PERMISSION_SELECT_OPTIONS_EN
    : PERMISSION_SELECT_OPTIONS

  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>

      <div className="space-y-2">
        <EditorSelect
          ariaLabel={t("gamePickers.accessMode", { label })}
          value={value.type}
          options={permOpts}
          onChange={(type) => onChange({ ...value, type })}
        />

        <InputGroup>
          <InputGroupInput
            value={value.name}
            onChange={(e) => onChange({ ...value, name: e.target.value })}
            className="font-mono text-sm"
          />
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              size="icon-xs"
              aria-label={t("gamePickers.copyPermission")}
              onClick={() => {
                void copyTextToClipboard(value.name)
                  .then(() =>
                    toast.add({
                      type: "success",
                      description: t("gamePickers.copied", { name: value.name }),
                    })
                  )
                  .catch(() =>
                    toast.add({
                      type: "error",
                      description: t("gamePickers.failedToCopyPermission"),
                    })
                  )
              }}
            >
              <Copy />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </div>
    </Field>
  )
}

export function InlineModulePermission({
  bundle,
  path,
  label,
  onUpdateBundle,
}: {
  bundle: PulseConfigBundle
  path: string
  label?: string
  onUpdateBundle: (updater: (prev: PulseConfigBundle) => PulseConfigBundle) => void
}) {
  const { t } = useEditorI18n()
  const effectiveLabel = label ?? t("common.moduleAccess")
  const raw = getAtPath(bundle.permission, path)
  if (!isPlainObject(raw) || typeof raw.name !== "string") return null
  const entry: PermissionEntry = {
    name: String(raw.name),
    type: String(raw.type ?? "TRUE") as PermissionType,
  }
  return (
    <PermissionPicker
      label={effectiveLabel}
      value={entry}
      onChange={(next) =>
        onUpdateBundle((prev) => ({
          ...prev,
          permission: setAtPath(prev.permission, path, {
            ...raw,
            name: next.name,
            type: next.type,
          }),
        }))
      }
    />
  )
}

const SOUND_MIXER_CATEGORY_OPTIONS: Array<EditorSelectOption<string>> = [
  { value: "MASTER", label: "Общая громкость" },
  { value: "PLAYER", label: "Игроки" },
  { value: "BLOCK", label: "Блоки" },
  { value: "AMBIENT", label: "Окружение" },
  { value: "NEUTRAL", label: "Мирные существа" },
  { value: "HOSTILE", label: "Враждебные существа" },
  { value: "MUSIC", label: "Музыка" },
  { value: "RECORD", label: "Пластинки" },
  { value: "WEATHER", label: "Погода" },
  { value: "VOICE", label: "Голос" },
]

const SOUND_MIXER_CATEGORY_OPTIONS_EN: Array<EditorSelectOption<string>> = [
  { value: "MASTER", label: "Master volume" },
  { value: "PLAYER", label: "Players" },
  { value: "BLOCK", label: "Blocks" },
  { value: "AMBIENT", label: "Ambient" },
  { value: "NEUTRAL", label: "Friendly creatures" },
  { value: "HOSTILE", label: "Hostile creatures" },
  { value: "MUSIC", label: "Music" },
  { value: "RECORD", label: "Jukebox / Note Blocks" },
  { value: "WEATHER", label: "Weather" },
  { value: "VOICE", label: "Voice" },
]

export function SoundPicker({
  value,
  onChange,
  title,
  asInspectorSection = false,
  children,
}: {
  value: SoundValue
  onChange: (next: SoundValue) => void
  title?: string
  asInspectorSection?: boolean
  children?: ReactNode
}) {
  const { isEn, t } = useEditorI18n()
  const effectiveTitle = title ?? t("gamePickers.sound")
  const soundCategoryOpts = isEn
    ? SOUND_MIXER_CATEGORY_OPTIONS_EN
    : SOUND_MIXER_CATEGORY_OPTIONS
  const [catalog, setCatalog] = useState<SoundCatalogItem[]>([])
  const [catalogError, setCatalogError] = useState(false)
  const [playingId, setPlayingId] = useState<string | null>(null)
  const playTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (playTimerRef.current) clearTimeout(playTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (!value.enable || catalog.length > 0) return
    let active = true
    loadMinecraftSoundsCatalog()
      .then((res) => {
        if (active) {
          setCatalog(res.items)
          setCatalogError(false)
        }
      })
      .catch(() => {
        if (active) setCatalogError(true)
      })
    return () => {
      active = false
    }
  }, [value.enable, catalog.length])

  const loadingCatalog = value.enable && catalog.length === 0 && !catalogError

  const allSoundItems = useMemo(() => {
    const normalized = value.name.startsWith("minecraft:")
      ? value.name
      : `minecraft:${value.name}`
    const exists = catalog.some((i) => i.id === normalized)
    if (exists || !value.name) return catalog
    const shortName = normalized.replace(/^minecraft:/, "")
    return [
      { id: normalized, shortName, category: shortName.split(".")[0] ?? "other" },
      ...catalog,
    ]
  }, [catalog, value.name])

  const selectedSound = useMemo(() => {
    const normalized = value.name.startsWith("minecraft:")
      ? value.name
      : `minecraft:${value.name}`
    return (
      allSoundItems.find((i) => i.id === normalized) ?? {
        id: normalized,
        shortName: normalized.replace(/^minecraft:/, ""),
        category: "entity",
      }
    )
  }, [allSoundItems, value.name])

  const handlePlay = async (
    soundId: string,
    vol = value.volume,
    pit = value.pitch
  ) => {
    setPlayingId(soundId)
    try {
      await playMinecraftSound(soundId, vol, pit)
    } catch {
      toast.add({
        type: "error",
        description: t("gamePickers.failedToPlay", { soundId }),
      })
    } finally {
      if (playTimerRef.current) clearTimeout(playTimerRef.current)
      playTimerRef.current = setTimeout(
        () => setPlayingId((curr) => (curr === soundId ? null : curr)),
        300
      )
    }
  }

  const soundControls = (
    <div className="space-y-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <div className="min-w-0">
          <Combobox<SoundCatalogItem>
            items={allSoundItems}
            value={selectedSound}
            itemToStringLabel={(item) => item?.shortName ?? ""}
            itemToStringValue={(item) => item?.id ?? ""}
            isItemEqualToValue={(a, b) => a.id === b.id}
            filter={(item, query) => {
              const q = query.trim().toLowerCase().replace(/^minecraft:/, "")
              if (!q) return true
              return item.shortName.toLowerCase().includes(q)
            }}
            limit={80}
            onValueChange={(next) => {
              if (next) {
                onChange({ ...value, name: next.id })
                void handlePlay(next.id)
              }
            }}
          >
            <ComboboxInput
              placeholder={t("gamePickers.searchSoundPlingChimeLevelup")}
              className="w-full font-mono text-sm"
            />
            <ComboboxContent>
              {loadingCatalog ? (
                <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" />
                  {t("gamePickers.loadingSounds")}
                </div>
              ) : (
                <>
                  <ComboboxEmpty>
                    {t("gamePickers.soundNotFound")}
                  </ComboboxEmpty>
                  <ComboboxList>
                    {(item: SoundCatalogItem) => (
                      <ComboboxItem key={item.id} value={item}>
                        <Volume2 className="size-3.5 text-muted-foreground" />
                        <span className="min-w-0 flex-1 truncate font-mono text-sm">
                          {item.shortName}
                        </span>
                      </ComboboxItem>
                    )}
                  </ComboboxList>
                </>
              )}
            </ComboboxContent>
          </Combobox>
        </div>

        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={t("gamePickers.previewSound")}
          onClick={() => void handlePlay(value.name)}
          disabled={playingId === value.name}
        >
          {playingId === value.name ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Play className="size-4" />
          )}
        </Button>
      </div>

      <EditorSliderField
        label={t("gamePickers.volume")}
        displayValue={value.volume.toFixed(2)}
        min={5}
        max={200}
        step={5}
        value={Math.round(value.volume * 100)}
        onValueChange={(n) => onChange({ ...value, volume: n / 100 })}
      />
      <EditorSliderField
        label={t("gamePickers.pitch")}
        displayValue={value.pitch.toFixed(2)}
        min={10}
        max={200}
        step={5}
        value={Math.round(value.pitch * 100)}
        onValueChange={(n) => onChange({ ...value, pitch: n / 100 })}
      />

      <Field>
        <FieldLabel>{t("gamePickers.volumeCategory")}</FieldLabel>
        <EditorSelect
          ariaLabel={t("gamePickers.minecraftVolumeCategory")}
          value={value.category || "MASTER"}
          options={soundCategoryOpts}
          onChange={(category) => onChange({ ...value, category })}
        />
      </Field>

      {children}
    </div>
  )

  if (asInspectorSection) {
    return (
      <InspectorSection
        title={effectiveTitle}
        checked={value.enable}
        onCheckedChange={(enable) => onChange({ ...value, enable })}
      >
        {soundControls}
      </InspectorSection>
    )
  }

  return (
    <div className="space-y-4 [overflow-anchor:none]">
      <EditorSwitch
        label={effectiveTitle}
        checked={value.enable}
        onCheckedChange={(enable) => onChange({ ...value, enable })}
      />
      {value.enable && soundControls}
    </div>
  )
}
