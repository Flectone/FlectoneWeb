"use client"

import { useMemo, useState } from "react"
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  Lock,
  Plus,
  Trash2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { ansiStyleToCss, parseAnsiSegments } from "../_lib/ansi-minimessage"
import {
  getAtPath,
  getAtSegments,
  sanitizeConfigKey,
  setAtSegments,
  type PathSegment,
} from "../_lib/bundle-diff"
import type {
  JsonRecord,
  ModuleDefinition,
  PreviewKind,
  PulseConfigBundle,
} from "../_lib/bundle-types"
import {
  isPlainObject,
  parseDestination,
  parseRange,
  parseSound,
  serializeDestination,
  serializeRange,
  serializeSound,
} from "../_lib/config-adapters"
import {
  CACHE_TYPE_LABELS_EN,
  ENUM_SELECT_OPTIONS_EN,
  useEditorI18n,
} from "../_lib/editor-i18n"
import { useEditorPlatform } from "../_lib/editor-platform"
import {
  closeOpenMiniMessageTags,
  extractTrailingOpenColorTags,
  formatTicksHuman,
  type PulseActor,
  type PulseMessageContext,
} from "../_lib/minimessage-helper"
import type { DestinationValue, PermissionEntry } from "../_lib/types"
import {
  InteractiveChatNodesCanvas,
  LiveAnvilPreview,
  LiveBookPreview,
  LiveF3BrandPreview,
  LiveKickScreenPreview,
  LiveMinecraftSurfacePreview,
  LiveRightClickPreview,
  LiveSignPreview,
  reorderArray,
  useDragReorder,
} from "./minecraft-previews"
import { EditorSelect } from "./editor-select"
import { ModulePageHeader, ModuleWorkspace } from "./module-header"
import {
  AnsiMiniMessageColorField,
  CreateEntityDialog,
  DestinationPicker,
  EditorCheckbox,
  EditorSliderField,
  EditorSwitch,
  EditorToggleSliderRow,
  formatLocaleLabel,
  InspectorSection,
  KNOWN_LOCALE_LABELS,
  LocaleSwitcher,
  MinecraftItemCombobox,
  MiniMessageField,
  PermissionPicker,
  RangePicker,
  RegexField,
  RegexListField,
  SoundPicker,
  VisualMessageList,
} from "./smart-widgets"
import {
  CACHE_TYPE_LABELS,
  COLLECTION_MAP_KEYS,
  DEFAULT_BOOK_SAMPLE_EN,
  DEFAULT_BOOK_SAMPLE_RU,
  DEFAULT_SIGN_SAMPLE_EN,
  DEFAULT_SIGN_SAMPLE_RU,
  ENUM_SELECT_OPTIONS,
  EXTENSIBLE_CONFIG_MAP_KEYS,
  FIELD_UX_PRIORITY,
  findDestinationDeep,
  FIXED_DESTINATION_TYPES,
  type FlatLocItem,
  flattenLocalizationStrings,
  flattenPermissions,
  humanizeKey,
  localizeSliderSuffix,
  SLIDER_SPECS,
  SQL_SERVER_ONLY_FIELDS,
} from "../_lib/smart-field-meta"

export function SmartModuleView({
  def,
  bundle,
  fcolors,
  onUpdateBundle,
}: {
  def: ModuleDefinition
  bundle: PulseConfigBundle
  fcolors: Record<string, string>
  onUpdateBundle: (updater: (prev: PulseConfigBundle) => PulseConfigBundle) => void
}) {
  const { locale, isEn, defaultConfigLang, t } = useEditorI18n()
  const { isHytale } = useEditorPlatform()
  const availableLocales = Object.keys(bundle.localizations)
  const [rawPreviewLang, setPreviewLang] = useState<string>(defaultConfigLang)
  const previewLang =
    rawPreviewLang in bundle.localizations
      ? rawPreviewLang
      : (availableLocales[0] ?? defaultConfigLang)
  const [addingLanguage, setAddingLanguage] = useState(false)
  const [selectedLocId, setSelectedLocId] = useState<string | null>(null)
  const [useAltPreview, setUseAltPreview] = useState(false)
  const [newAliasMap, setNewAliasMap] = useState<Record<string, string>>({})
  const [addingMapModal, setAddingMapModal] = useState<{
    relSegments: PathSegment[]
    title: string
    isNumeric: boolean
  } | null>(null)
  const [addingReason, setAddingReason] = useState(false)
  const [addingAnswer, setAddingAnswer] = useState(false)
  const [addingVanillaMsg, setAddingVanillaMsg] = useState(false)
  const [addingVanillaRule, setAddingVanillaRule] = useState(false)
  const [selectedVanillaRuleIdx, setSelectedVanillaRuleIdx] = useState(0)
  const [newVanillaRuleKey, setNewVanillaRuleKey] = useState("")
  const [answersTab, setAnswersTab] = useState<"format" | "answers">("format")
  const [selectedAnswerIdx, setSelectedAnswerIdx] = useState(0)
  const [selectedValuesIdx, setSelectedValuesIdx] = useState(0)
  const [locSearchQuery, setLocSearchQuery] = useState("")
  const [spyPreviewKey, setSpyPreviewKey] = useState("tell")
  const [spyNewCmd, setSpyNewCmd] = useState("")
  const [spyNewCmdLabel, setSpyNewCmdLabel] = useState("")
  const [spyNewAction, setSpyNewAction] = useState("")
  const [dicePreviewKey, setDicePreviewKey] = useState<string | null>(null)
  const [diceNewKey, setDiceNewKey] = useState("")
  const [diceNewSym, setDiceNewSym] = useState("")
  const [rpsNewKey, setRpsNewKey] = useState("")
  const [rpsNewLabel, setRpsNewLabel] = useState("")
  const [selectedSubItem, setSelectedSubItem] = useState<string | null>(null)
  const [customSample, setCustomSample] = useState(() =>
    def.previewKind === "sign"
      ? isEn
        ? DEFAULT_SIGN_SAMPLE_EN
        : DEFAULT_SIGN_SAMPLE_RU
      : def.previewKind === "book"
        ? isEn
          ? DEFAULT_BOOK_SAMPLE_EN
          : DEFAULT_BOOK_SAMPLE_RU
        : ""
  )

  const configRoot = def.configFile ? bundle[def.configFile] : undefined
  const configNode = def.configPath
    ? getAtPath(configRoot, def.configPath)
    : configRoot

  const locRoot =
    bundle.localizations[previewLang] ??
    bundle.localizations[defaultConfigLang] ??
    Object.values(bundle.localizations)[0] ??
    {}
  const activeLocNode = def.localizationPath
    ? getAtPath(locRoot, def.localizationPath)
    : undefined

  const permNode = def.permissionPath
    ? getAtPath(bundle.permission, def.permissionPath)
    : undefined

  const allLocItems = useMemo(
    () => flattenLocalizationStrings(activeLocNode, def.id, [], locale),
    [activeLocNode, def.id, locale]
  )
  const permItems = useMemo(
    () => flattenPermissions(permNode, [], locale),
    [permNode, locale]
  )

  const reasonsLocObj: JsonRecord | null =
    isPlainObject(activeLocNode) &&
    isPlainObject(activeLocNode.reasons) &&
    Object.values(activeLocNode.reasons).every((v) => typeof v === "string")
      ? (activeLocNode.reasons as JsonRecord)
      : null

  const valuesArrayLoc: string[] | null =
    isPlainObject(activeLocNode) &&
    Array.isArray(activeLocNode.values) &&
    activeLocNode.values.every((v) => typeof v === "string")
      ? (activeLocNode.values as string[])
      : null

  const answersArrayLoc: string[] | null =
    isPlainObject(activeLocNode) &&
    Array.isArray(activeLocNode.answers) &&
    activeLocNode.answers.every((v) => typeof v === "string")
      ? (activeLocNode.answers as string[])
      : null

  const safeAnswerIdx =
    answersArrayLoc && answersArrayLoc.length > 0
      ? Math.min(selectedAnswerIdx, answersArrayLoc.length - 1)
      : 0

  const updateAnswersArray = (next: string[]) => {
    if (!def.localizationPath) return
    const baseSegs = def.localizationPath.split(".")
    onUpdateBundle((prev) => ({
      ...prev,
      localizations: {
        ...prev.localizations,
        [previewLang]: setAtSegments(
          prev.localizations[previewLang],
          [...baseSegs, "answers"],
          next
        ),
      },
    }))
  }

  const isSpyModule = def.id === "cmd:spy"
  const spyCategoriesObj: JsonRecord =
    isSpyModule && isPlainObject(configNode) && isPlainObject(configNode.categories)
      ? (configNode.categories as JsonRecord)
      : {}
  const spyCommandList: string[] = Array.isArray(spyCategoriesObj.command)
    ? spyCategoriesObj.command.map(String)
    : []
  const spyActionList: string[] = Array.isArray(spyCategoriesObj.action)
    ? spyCategoriesObj.action.map(String)
    : []
  const spyActionsLoc: JsonRecord =
    isSpyModule && isPlainObject(activeLocNode) && isPlainObject(activeLocNode.actions)
      ? (activeLocNode.actions as JsonRecord)
      : {}

  const isDiceModule = def.id === "cmd:dice"
  const diceSymbolsLoc: JsonRecord =
    isDiceModule && isPlainObject(activeLocNode) && isPlainObject(activeLocNode.symbols)
      ? (activeLocNode.symbols as JsonRecord)
      : {}

  const isRpsModule = def.id === "cmd:rockpaperscissors"
  const rpsStrategiesCfg: JsonRecord =
    isRpsModule && isPlainObject(configNode) && isPlainObject(configNode.strategies)
      ? (configNode.strategies as JsonRecord)
      : {}
  const rpsStrategiesLoc: JsonRecord =
    isRpsModule && isPlainObject(activeLocNode) && isPlainObject(activeLocNode.strategies)
      ? (activeLocNode.strategies as JsonRecord)
      : {}

  const rawLocItems = allLocItems.filter((item) => {
    if (reasonsLocObj && item.segments[0] === "reasons") return false
    if (valuesArrayLoc && item.segments[0] === "values") return false
    if (answersArrayLoc && item.segments[0] === "answers") return false
    if (isSpyModule && item.segments[0] === "actions") return false
    if (isDiceModule && item.segments[0] === "symbols") return false
    if (isRpsModule && item.segments[0] === "strategies") return false
    return true
  })

  const isVanillaModule = def.id === "msg:vanilla"
  const vanillaRules: JsonRecord[] =
    isVanillaModule && isPlainObject(configNode) && Array.isArray(configNode.types)
      ? (configNode.types.filter(isPlainObject) as JsonRecord[])
      : []
  const safeVanillaRuleIdx =
    vanillaRules.length > 0
      ? Math.min(selectedVanillaRuleIdx, vanillaRules.length - 1)
      : 0
  const activeVanillaRule = vanillaRules[safeVanillaRuleIdx]
  const updateVanillaRules = (nextRules: JsonRecord[]) => {
    updateConfigSegments(["types"], nextRules)
  }
  const formatVanillaRuleLabel = (rule: JsonRecord, idx: number) => {
    const rawName = typeof rule.name === "string" ? rule.name.trim() : ""
    if (rawName === "DEATH") return t("smartModuleView.deathsDeath")
    if (rawName === "ADVANCEMENT") return t("smartModuleView.advancementsAdvancement")
    if (rawName === "SLEEP") return t("smartModuleView.sleepSleep")
    if (rawName) return rawName
    const keys = Array.isArray(rule.translation_keys)
      ? rule.translation_keys.map(String)
      : []
    if (keys.some((k) => k.includes("bed"))) return t("smartModuleView.bedAndDebug")
    return t("smartModuleView.group2", { value: idx + 1 })
  }
  const trimmedSearch = locSearchQuery.trim().toLowerCase()
  const locItems =
    trimmedSearch && (isVanillaModule || rawLocItems.length > 30)
      ? rawLocItems.filter(
          (item) =>
            item.label.toLowerCase().includes(trimmedSearch) ||
            item.id.toLowerCase().includes(trimmedSearch) ||
            item.value.toLowerCase().includes(trimmedSearch)
        )
      : rawLocItems

  let primaryCollection: { key: string; entries: JsonRecord } | null = null
  if (isPlainObject(configNode)) {
    for (const key of COLLECTION_MAP_KEYS) {
      const sub = configNode[key]
      if (isPlainObject(sub) && Object.keys(sub).length > 0) {
        const firstVal = Object.values(sub)[0]
        if (isPlainObject(firstVal)) {
          primaryCollection = { key, entries: sub }
          break
        }
      }
    }
  }

  const activeCollectionKey = primaryCollection
    ? selectedSubItem && selectedSubItem in primaryCollection.entries
      ? selectedSubItem
      : Object.keys(primaryCollection.entries)[0]
    : null

  const activeLocItem =
    (selectedLocId ? locItems.find((i) => i.id === selectedLocId) : null) ??
    locItems.find(
      (i) =>
        i.segments.includes("format_true") && i.segments.includes("global")
    ) ??
    locItems.find((i) =>
      i.segments.some(
        (s) =>
          s === "format" ||
          s === "server" ||
          s === "field" ||
          s === "format_start" ||
          s === "format_move"
      )
    ) ??
    locItems.find((i) => i.segments.some((s) => s === "default" || s === "format_true")) ??
    locItems[0]

  const isKickVariant =
    def.altPreviewKind === "kick" &&
    (useAltPreview ||
      Boolean(
        activeLocItem?.segments.some(
          (s) => typeof s === "string" && s.includes("person")
        )
      ))

  const updateConfigSegments = (relSegments: PathSegment[], value: unknown) => {
    if (!def.configFile || !def.configPath) return
    const file = def.configFile
    const baseSegs = def.configPath.split(".")
    onUpdateBundle((prev) => ({
      ...prev,
      [file]: setAtSegments(prev[file], [...baseSegs, ...relSegments], value),
    }))
  }

  const updateLocValue = (item: FlatLocItem, nextVal: string) => {
    if (!def.localizationPath) return
    const baseSegs = def.localizationPath.split(".")
    onUpdateBundle((prev) => ({
      ...prev,
      localizations: {
        ...prev.localizations,
        [previewLang]: setAtSegments(
          prev.localizations[previewLang],
          [...baseSegs, ...item.segments],
          nextVal
        ),
      },
    }))
  }

  const updatePermEntry = (permSegs: string[], next: PermissionEntry) => {
    if (!def.permissionPath) return
    const baseSegs = def.permissionPath.split(".")
    const fullSegs = [...baseSegs, ...permSegs]
    onUpdateBundle((prev) => {
      const existing = getAtSegments(prev.permission, fullSegs)
      const merged = isPlainObject(existing)
        ? { ...existing, name: next.name, type: next.type }
        : { name: next.name, type: next.type }
      return {
        ...prev,
        permission: setAtSegments(prev.permission, fullSegs, merged),
      }
    })
  }

  const buildMessageContext = (
    segments: PathSegment[] = []
  ): PulseMessageContext => {
    const selfActor: PulseActor = { name: "TheFaser" }
    const otherActor: PulseActor = { name: "Flectone" }
    const locForLang = bundle.localizations[previewLang]

    const getReasonFrom = (cmdKey: string): string | undefined => {
      const reasonsNode = getAtPath(locForLang, `command.${cmdKey}.reasons`)
      if (isPlainObject(reasonsNode) && typeof reasonsNode.default === "string") {
        const trimmed = reasonsNode.default.trim()
        if (trimmed.length > 0) return trimmed
      }
      return undefined
    }

    const ownReason =
      isPlainObject(activeLocNode) &&
      isPlainObject(activeLocNode.reasons) &&
      typeof activeLocNode.reasons.default === "string" &&
      activeLocNode.reasons.default.trim().length > 0
        ? activeLocNode.reasons.default.trim()
        : undefined

    const leaf = String(segments[segments.length - 1] ?? "")
    const isErrorKey =
      leaf.startsWith("null_") ||
      leaf === "empty" ||
      leaf === "lower_weight_group" ||
      leaf.startsWith("not_") ||
      leaf.startsWith("already_")

    if (
      def.id === "cmd:warn" ||
      def.id === "cmd:unwarn" ||
      def.id === "cmd:ban" ||
      def.id === "cmd:unban" ||
      def.id === "cmd:mute" ||
      def.id === "cmd:unmute" ||
      def.id === "cmd:kick"
    ) {
      if (isErrorKey) {
        return {
          sender: selfActor,
          receiver: selfActor,
          targets: { moderator: selfActor, target: otherActor },
          reason: ownReason,
        }
      }
      return {
        sender: otherActor,
        receiver: selfActor,
        targets: { moderator: selfActor, target: otherActor },
        reason: ownReason,
      }
    }

    if (def.id === "cmd:whitelist") {
      const isListScope =
        segments.includes("global") || segments.includes("player")
      return {
        sender: isListScope || isErrorKey ? selfActor : otherActor,
        receiver: selfActor,
        targets: { moderator: selfActor, target: otherActor },
        reason: ownReason,
      }
    }

    if (
      def.id === "cmd:banlist" ||
      def.id === "cmd:mutelist" ||
      def.id === "cmd:warnlist" ||
      def.id === "cmd:ignorelist"
    ) {
      const sourceCmd = def.id.slice(4).replace(/list$/, "")
      return {
        sender: selfActor,
        receiver: selfActor,
        targets: { moderator: selfActor, target: otherActor },
        reason: getReasonFrom(sourceCmd),
      }
    }

    if (def.id === "cmd:tell" || def.id === "cmd:reply") {
      if (segments.includes("receiver")) {
        return {
          sender: otherActor,
          receiver: selfActor,
          targets: { target: selfActor, receiver: selfActor },
        }
      }
      return {
        sender: selfActor,
        receiver: selfActor,
        targets: { target: otherActor, receiver: otherActor },
      }
    }

    return {
      sender: selfActor,
      receiver: selfActor,
      targets: {
        moderator: selfActor,
        target: otherActor,
        receiver: otherActor,
        time_player: selfActor,
      },
      reason: ownReason,
    }
  }

  const renderPreview = (kind: PreviewKind) => {
    const sampleText = customSample || activeLocItem?.value || ""

    if (isKickVariant || kind === "kick") {
      const personItem =
        locItems.find((i) =>
          i.segments.some(
            (s) =>
              typeof s === "string" &&
              (s.includes("person") || s.includes("kick"))
          )
        ) ?? activeLocItem
      const handleBackFromKick =
        isKickVariant && locItems.length >= 2
          ? () => {
              setUseAltPreview(false)
              const firstChat = locItems.find(
                (i) =>
                  !i.segments.some(
                    (s) => typeof s === "string" && s.includes("person")
                  )
              )
              if (firstChat) setSelectedLocId(firstChat.id)
            }
          : undefined
      return (
        <LiveKickScreenPreview
          rawText={
            personItem?.value ??
            t("smartModuleView.youWereDisconnectedFromThe")
          }
          fcolors={fcolors}
          bundle={bundle}
          lang={previewLang}
          context={buildMessageContext(personItem?.segments ?? [])}
          onBack={handleBackFromKick}
        />
      )
    }

    if (kind === "bubble" || kind === "nameplate") {
      const realDest = isPlainObject(configNode)
        ? parseDestination(configNode.destination)
        : ({ type: "HEAD_TEXT" } as DestinationValue)
      const headDest: DestinationValue =
        realDest.type === "HEAD_TEXT"
          ? realDest
          : {
              type: "HEAD_TEXT",
              head_text: {
                distance: 40,
                scale: 1,
                background: kind === "nameplate" ? "#00000000" : "#00000040",
                has_shadow: true,
                see_through: false,
              },
            }

      const rawDisplay =
        kind === "nameplate"
          ? Array.isArray(getAtPath(activeLocNode, "values"))
            ? (getAtPath(activeLocNode, "values") as string[]).join("<br>")
            : sampleText ||
              t("smartModuleView.thefaser24Ms")
          : activeLocItem?.value || "<fcolor:3><message>"

      const modernCfg = isPlainObject(configNode)
        ? getAtPath(configNode, "destination.modern")
        : undefined
      const bubbleOptions =
        kind === "bubble" && isPlainObject(configNode)
          ? {
              maxLength: Number(configNode.max_length ?? 30),
              maxCount: Number(
                getAtPath(configNode, "destination.max_count") ?? 3
              ),
              row: Number(getAtPath(configNode, "destination.row") ?? 0),
              movable: Boolean(
                getAtPath(configNode, "destination.movable") ?? true
              ),
              offsetY: isPlainObject(modernCfg)
                ? Number(modernCfg.offset_y ?? (isHytale ? 1.8 : 0.2))
                : isHytale
                  ? 1.8
                  : 0.2,
              space: isPlainObject(modernCfg)
                ? Number(modernCfg.space ?? (isHytale ? 0.25 : 0.3))
                : isHytale
                  ? 0.25
                  : 0.3,
              animationTime: isPlainObject(modernCfg)
                ? Number(modernCfg.animation_time ?? 5)
                : 5,
              scale: isPlainObject(modernCfg)
                ? Number(modernCfg.scale ?? 1)
                : 1,
            }
          : undefined

      const updateValuesLines = (next: string[]) => {
        if (!def.localizationPath) return
        const baseSegs = def.localizationPath.split(".")
        onUpdateBundle((prev) => ({
          ...prev,
          localizations: {
            ...prev.localizations,
            [previewLang]: setAtSegments(
              prev.localizations[previewLang],
              [...baseSegs, "values"],
              next
            ),
          },
        }))
      }
      const safeValIdx =
        valuesArrayLoc && valuesArrayLoc.length > 0
          ? Math.min(selectedValuesIdx, valuesArrayLoc.length - 1)
          : 0

      return (
        <LiveMinecraftSurfacePreview
          rawText={rawDisplay}
          sampleMessage={
            customSample ||
            (isHytale
              ? previewLang.startsWith("en")
                ? "Hey everyone! Anyone up for a dungeon?"
                : "Привет! Кто пойдёт исследовать данж?"
              : previewLang.startsWith("en")
                ? "Hey everyone! Selling mending elytra!"
                : "Привет! Как дела на сервере? Продам элитры!")
          }
          destination={headDest}
          fcolors={fcolors}
          bundle={bundle}
          lang={previewLang}
          headLayerMode={kind === "nameplate" ? "nameplate" : "head_text"}
          bubbleOptions={bubbleOptions}
          interactiveLines={kind === "nameplate" ? (valuesArrayLoc ?? undefined) : undefined}
          selectedLineIdx={kind === "nameplate" ? safeValIdx : undefined}
          onSelectLine={kind === "nameplate" ? setSelectedValuesIdx : undefined}
          onReorderLine={
            kind === "nameplate" && valuesArrayLoc && valuesArrayLoc.length > 1
              ? (fromIdx, toIdx) => {
                  updateValuesLines(reorderArray(valuesArrayLoc, fromIdx, toIdx))
                  setSelectedValuesIdx(toIdx)
                }
              : undefined
          }
          onAddLine={
            kind === "nameplate" && valuesArrayLoc
              ? () => {
                  const next = [
                    ...valuesArrayLoc,
                    previewLang.startsWith("en")
                      ? "<fcolor:1>New line"
                      : "<fcolor:1>Новая строка",
                  ]
                  updateValuesLines(next)
                  setSelectedValuesIdx(next.length - 1)
                }
              : undefined
          }
          onDeleteActiveLine={
            kind === "nameplate" && valuesArrayLoc && valuesArrayLoc.length > 1
              ? () => {
                  const next = valuesArrayLoc.filter((_, i) => i !== safeValIdx)
                  updateValuesLines(next)
                  setSelectedValuesIdx(Math.max(0, safeValIdx - 1))
                }
              : undefined
          }
        />
      )
    }

    if (kind === "rightclick") {
      const dest = findDestinationDeep(configNode) ?? { type: "ACTION_BAR" }
      if (dest.type === "ACTION_BAR") {
        return (
          <LiveRightClickPreview
            rawText={sampleText || "<fcolor:1>◁ <target> ▷"}
            fcolors={fcolors}
            bundle={bundle}
            lang={previewLang}
          />
        )
      }
      return (
        <LiveMinecraftSurfacePreview
          rawText={sampleText || "<fcolor:1>◁ <target> ▷"}
          destination={dest}
          fcolors={fcolors}
          bundle={bundle}
          lang={previewLang}
        />
      )
    }

    if (kind === "object") {
      return (
        <LiveMinecraftSurfacePreview
          rawText={customSample || "<white><head:TheFaser></white> <white><sprite:blocks:block/diamond_block></white>"}
          destination={{ type: "CHAT" }}
          fcolors={fcolors}
          bundle={bundle}
          lang={previewLang}
        />
      )
    }

    if (kind === "book") {
      return (
        <LiveBookPreview
          rawText={sampleText}
          fcolors={fcolors}
          bundle={bundle}
          lang={previewLang}
        />
      )
    }
    if (kind === "sign") {
      return (
        <LiveSignPreview
          rawText={sampleText}
          fcolors={fcolors}
          bundle={bundle}
          lang={previewLang}
        />
      )
    }
    if (kind === "anvil") {
      return (
        <LiveAnvilPreview
          rawText={sampleText}
          fcolors={fcolors}
          bundle={bundle}
          lang={previewLang}
        />
      )
    }
    if (kind === "brand") {
      const vals = getAtPath(activeLocNode, "values")
      const frames = Array.isArray(vals) ? vals.map(String) : []
      const periodTicks = Number(getAtPath(configNode, "ticker.period") ?? 60)
      const safeIdx =
        frames.length > 0 ? Math.min(selectedValuesIdx, frames.length - 1) : 0
      const updateBrandFrames = (next: string[]) => {
        if (!def.localizationPath) return
        const baseSegs = def.localizationPath.split(".")
        onUpdateBundle((prev) => ({
          ...prev,
          localizations: {
            ...prev.localizations,
            [previewLang]: setAtSegments(
              prev.localizations[previewLang],
              [...baseSegs, "values"],
              next
            ),
          },
        }))
      }
      return (
        <LiveF3BrandPreview
          frames={frames}
          periodTicks={periodTicks}
          fcolors={fcolors}
          bundle={bundle}
          lang={previewLang}
          forcedFrameIdx={frames.length > 0 ? safeIdx : undefined}
          onAddFrame={() => {
            const next = [...frames, "<gradient:#6BB6FF:#A6D8FF>FlectonePulse</gradient>"]
            updateBrandFrames(next)
            setSelectedValuesIdx(next.length - 1)
          }}
          onDeleteActiveFrame={
            frames.length > 1
              ? () => {
                  const next = frames.filter((_, i) => i !== safeIdx)
                  updateBrandFrames(next)
                  setSelectedValuesIdx(Math.max(0, safeIdx - 1))
                }
              : undefined
          }
        />
      )
    }
    if (def.id === "cfg:logger" && isPlainObject(configNode)) {
      const prefix = String(configNode.prefix ?? "(FlectonePulse) ")
      const version = String(getAtPath(bundle.config, "version") ?? "1.16.0")
      const rawDescLines = Array.isArray(configNode.description)
        ? configNode.description.map((l) => String(l).replaceAll("<version>", version))
        : []
      const descLines = rawDescLines.some((l) => l.trim().length > 0)
        ? rawDescLines
        : []
      const primaryAnsi = String(configNode.primary ?? "")
      const infoAnsi = String(configNode.info ?? "")
      const warnAnsi = String(configNode.warn ?? "")
      const renderAnsiConsoleText = (levelAnsi: string, message: string) =>
        parseAnsiSegments(
          `\u001b[0m${primaryAnsi}${prefix}\u001b[0m${levelAnsi}${message}\u001b[0m`
        ).map((seg, i) => (
          <span key={i} style={ansiStyleToCss(seg.style)}>
            {seg.text}
          </span>
        ))

      return (
        <div className="fp-scroll w-full max-w-full min-w-0 overflow-x-auto rounded-lg border border-border/70 bg-[#0D1117] p-3 font-mono text-[10px] leading-snug text-[#E6EDF3] sm:p-4 sm:text-xs sm:leading-relaxed">
          <div className="mb-3 flex items-center gap-1.5 border-b border-white/10 pb-2 text-[11px] text-white/50">
            <span className="size-2.5 rounded-full bg-[#FF5F56]" />
            <span className="size-2.5 rounded-full bg-[#FFBD2E]" />
            <span className="size-2.5 rounded-full bg-[#27C93F]" />
            <span className="ml-1.5">{String(configNode.console ?? "Console")}</span>
          </div>
          <div className="space-y-0.5 whitespace-pre">
            {descLines.map((line, idx) => (
              <div key={idx}>
                <span className="text-[#8B949E]">[18:42:15 INFO]: </span>
                {renderAnsiConsoleText(infoAnsi, line)}
              </div>
            ))}
            <div className={descLines.length > 0 ? "pt-1" : undefined}>
              <span className="text-[#8B949E]">[18:42:15 INFO]: </span>
              {renderAnsiConsoleText(infoAnsi, `FlectonePulse v${version} enabled`)}
            </div>
            <div>
              <span className="text-[#D29922]">[18:42:16 WARN]: </span>
              {renderAnsiConsoleText(
                warnAnsi,
                t("smartModuleView.sampleConsoleWarningMessage")
              )}
            </div>
          </div>
        </div>
      )
    }

    if (kind === "none") return null

    let dest: DestinationValue = { type: "CHAT" }
    if (kind !== "chat") {
      const activeSub =
        primaryCollection && activeCollectionKey
          ? primaryCollection.entries[activeCollectionKey]
          : undefined
      dest =
        findDestinationDeep(activeSub) ??
        findDestinationDeep(configNode) ?? { type: "CHAT" }
    }

    const isPreviewEn = previewLang.startsWith("en")
    const getCommandAlias = (cmdKey: string): string => {
      const aliases = getAtPath(bundle.command, `${cmdKey}.aliases`)
      if (
        Array.isArray(aliases) &&
        typeof aliases[0] === "string" &&
        aliases[0].trim()
      ) {
        return aliases[0].trim()
      }
      return cmdKey
    }
    const resolveContextualCommand = (
      segments: PathSegment[],
      text: string
    ): string => {
      if (!text.includes("<command>")) return text
      const leafKey = String(segments[segments.length - 1] ?? "")
      const isPlayerScope = segments.includes("player")
      const isFooter = leafKey === "footer"
      let cmd = ""
      if (def.id === "cmd:ban") {
        cmd = `/${getCommandAlias("unban")} Flectone 1`
      } else if (def.id === "cmd:mute") {
        cmd = `/${getCommandAlias("unmute")} Flectone 1`
      } else if (def.id === "cmd:banlist") {
        cmd = isFooter
          ? `/${getCommandAlias("banlist")}${isPlayerScope ? " Flectone" : ""}`
          : `/${getCommandAlias("unban")} Flectone 1`
      } else if (def.id === "cmd:mutelist") {
        cmd = isFooter
          ? `/${getCommandAlias("mutelist")}${isPlayerScope ? " Flectone" : ""}`
          : `/${getCommandAlias("unmute")} Flectone 1`
      } else if (def.id === "cmd:warnlist") {
        cmd = isFooter
          ? `/${getCommandAlias("warnlist")}${isPlayerScope ? " Flectone" : ""}`
          : `/${getCommandAlias("unwarn")} Flectone 1`
      } else if (def.id === "cmd:whitelist") {
        cmd = isFooter
          ? `/${getCommandAlias("whitelist")} list${isPlayerScope ? " Flectone" : ""}`
          : `/${getCommandAlias("whitelist")} remove Flectone 1`
      } else if (def.id === "cmd:ignorelist") {
        cmd = isFooter
          ? `/${getCommandAlias("ignorelist")}`
          : `/${getCommandAlias("ignore")} Flectone`
      } else if (def.id === "cmd:toponline") {
        cmd = `/${getCommandAlias("toponline")}`
      } else if (def.id === "cmd:sprite") {
        cmd = `/${getCommandAlias("sprite")} blocks`
      } else if (def.id === "cmd:symbol") {
        cmd = `/${getCommandAlias("symbol")} arrows`
      } else if (def.id === "cmd:whois") {
        cmd = `/${getCommandAlias("whois")} 127.0.0.1`
      } else if (def.id === "cmd:minesweeper") {
        cmd = `/${getCommandAlias("minesweeper")}`
      } else if (def.id === "cmd:poll") {
        cmd = `/${getCommandAlias("poll")} vote`
      } else if (def.id === "cmd:tictactoe") {
        cmd = `/${getCommandAlias("tictactoe")} move`
      } else if (leafKey === "syntax") {
        cmd = getCommandAlias("ban")
      } else if (def.id.startsWith("cmd:")) {
        cmd = `/${getCommandAlias(def.id.slice(4))}`
      }
      return cmd ? text.replaceAll("<command>", cmd) : text
    }

    const wrapContextualPreview = (segments: PathSegment[], rawVal: string) => {
      if (def.id === "fmt:delete" && segments.includes("placeholder")) {
        return `${closeOpenMiniMessageTags(rawVal)}<display_name><fcolor:3>: ${
          isPreviewEn ? "Hey! Who wants to fight the dragon?" : "Привет! Кто на дракона?"
        }`
      }
      if (def.id === "fmt:translate" && segments.includes("action")) {
        const sampleText = isPreviewEn ? "Привет всем!" : "Hello everyone!"
        const resolvedAction = rawVal
          .replace("<language>", "auto")
          .replace("<language>", previewLang)
          .replaceAll("<message>", sampleText)
        return `<display_name><fcolor:3>: ${sampleText}${closeOpenMiniMessageTags(resolvedAction)}`
      }
      if (def.id === "fmt:mention" && segments.includes("format")) {
        const mentionText = closeOpenMiniMessageTags(
          rawVal
            .replaceAll("<target>", "Flectone")
            .replaceAll("<player>", "Flectone")
        )
        return isPreviewEn
          ? `<display_name><fcolor:3>: Hey ${mentionText}<fcolor:3>, let's go mining!`
          : `<display_name><fcolor:3>: Привет, ${mentionText}<fcolor:3>, пойдём в шахту!`
      }
      if (
        def.id === "fmt:swear" &&
        (segments.includes("symbol") || segments.includes("format_see"))
      ) {
        const masked = closeOpenMiniMessageTags(
          segments.includes("symbol")
            ? `${rawVal}${rawVal}${rawVal}${rawVal}`
            : rawVal
        )
        return isPreviewEn
          ? `<display_name><fcolor:3>: What a ${masked}!`
          : `<display_name><fcolor:3>: Ну ты и ${masked}!`
      }
      if (def.id === "fmt:fading" && segments.includes("symbol")) {
        return isPreviewEn
          ? `<display_name><fcolor:3>: Hello! <gray>${rawVal}${rawVal}${rawVal}`
          : `<display_name><fcolor:3>: Привет! <gray>${rawVal}${rawVal}${rawVal}`
      }
      if (
        def.id === "cmd:nickname" &&
        (segments.includes("display") || segments.includes("display_see")) &&
        isPlainObject(activeLocNode)
      ) {
        const rawDefault =
          typeof activeLocNode.default_nickname === "string"
            ? activeLocNode.default_nickname.trim()
            : ""
        const sampleNick =
          rawDefault && rawDefault !== "<player>"
            ? rawDefault
            : isPreviewEn
              ? "Traveler"
              : "Путешественник"
        return rawVal.replaceAll("<value>", sampleNick)
      }
      if (segments[segments.length - 1] === "footer" && isPlainObject(activeLocNode)) {
        const withCmd = resolveContextualCommand(segments, rawVal)
        const parentObj =
          segments.length > 1
            ? getAtSegments(activeLocNode, segments.slice(0, -1))
            : activeLocNode
        if (isPlainObject(parentObj)) {
          const headerStr =
            typeof parentObj.header === "string" ? parentObj.header : ""
          const lineStr =
            typeof parentObj.line === "string" ? parentObj.line : ""
          if (headerStr || lineStr) {
            const inherited = extractTrailingOpenColorTags(
              `${headerStr}<br>${lineStr}`
            )
            if (inherited) {
              return `${inherited}${withCmd}`
            }
          }
        }
        return withCmd
      }
      if (def.id === "fmt:names" && segments.includes("entity")) {
        return rawVal.replaceAll("<name>", isPreviewEn ? "Zombie" : "Зомби")
      }
      if (def.id === "msg:vanilla") {
        const keyStr = String(segments[segments.length - 1] ?? "")
        if (keyStr === "format_entity") {
          const entityName = isPreviewEn ? "Zombie" : "Зомби"
          return rawVal
            .replaceAll("<display_name>", "<entity_display_name>")
            .replaceAll("<name>", entityName)
            .replaceAll("<nickname>", entityName)
            .replaceAll("<player>", entityName)
        }
        if (keyStr === "commands.summon.success") {
          return rawVal.replaceAll("<argument:0>", "<vanilla_entity>")
        }
        if (keyStr === "death.attack.player" || keyStr === "death.attack.player.item") {
          return rawVal.replaceAll("<argument:1>", "<target>")
        }
        if (keyStr.startsWith("death.")) {
          return rawVal.replaceAll("<argument:1>", "<vanilla_entity>")
        }
        if (keyStr.startsWith("commands.attribute.modifier.")) {
          return rawVal.replaceAll("<argument:2>", "<vanilla_entity>")
        }
        if (keyStr.startsWith("commands.attribute.")) {
          return rawVal.replaceAll("<argument:1>", "<vanilla_entity>")
        }
        if (keyStr.startsWith("commands.ride.")) {
          return rawVal.replaceAll("<argument:1>", "<vanilla_entity>")
        }
        if (keyStr.startsWith("chat.type.advancement") || keyStr.startsWith("chat.type.achievement")) {
          return rawVal.replaceAll("<argument:1>", isPreviewEn ? "[Diamonds!]" : "[Алмазы!]")
        }
        if (keyStr === "sleep.players_sleeping") {
          return rawVal.replaceAll("<argument:0>", "3").replaceAll("<argument:1>", "5")
        }
        if (keyStr.startsWith("advMode.")) {
          return rawVal.replaceAll("<argument:0>", isPreviewEn ? "/say Hello!" : "/say Привет!")
        }
      }
      if (def.id === "cmd:flectonepulse") {
        const leafKey = String(segments[segments.length - 1] ?? "")
        const sampleUrl =
          leafKey === "format_dump"
            ? "https://pastes.dev/a1b2c3d4"
            : isPreviewEn
              ? "https://flectone.net/en/pulse/editor?session=demo"
              : "https://flectone.net/ru/pulse/editor?session=demo"
        return rawVal
          .replaceAll("<type>", "reload")
          .replaceAll("<remaining>", "2")
          .replaceAll("<limit>", "3")
          .replaceAll("<count>", "5")
          .replaceAll("<file>", "export_2026-12-24.zip")
          .replaceAll(
            "<error>",
            isPreviewEn ? "Connection timed out" : "Превышено время ожидания"
          )
          .replaceAll("<url>", sampleUrl)
          .replaceAll("<time>", isPreviewEn ? "125ms" : "125мс")
      }
      if (isSpyModule && segments.includes("format_log")) {
        const activeKey =
          spyCommandList.includes(spyPreviewKey) ||
          spyActionList.includes(spyPreviewKey)
            ? spyPreviewKey
            : (spyCommandList[0] ?? spyActionList[0] ?? "tell")
        const rawActionLabel =
          typeof spyActionsLoc[activeKey] === "string" &&
          String(spyActionsLoc[activeKey]).trim().length > 0
            ? String(spyActionsLoc[activeKey])
            : activeKey
        const sampleByKey: Record<string, string> = isPreviewEn
          ? {
              anvil: "Diamond Sword",
              book: "Travel Journal",
              sign: "Spawn Shop",
              local: "Hey everyone nearby!",
              global: "Selling mending elytra!",
              chat: "Hello everyone!",
              anon: "/anon Secret message",
            }
          : {
              anvil: "Алмазный меч",
              book: "Дневник путешествий",
              sign: "Магазин спавна",
              local: "Привет всем рядом!",
              global: "Продам элитры за 12 алмазов!",
              chat: "Всем привет!",
              anon: "/anon Секретное сообщение",
            }
        const spySampleMsg =
          sampleByKey[activeKey] ??
          (spyCommandList.includes(activeKey)
            ? isPreviewEn
              ? `/${activeKey} Flectone Hey, want to go mining?`
              : `/${activeKey} Flectone Привет, пойдём в шахту?`
            : isPreviewEn
              ? "Sample spy log message"
              : "Пример перехваченного сообщения")
        return rawVal
          .replaceAll("<action>", rawActionLabel)
          .replaceAll("<message>", spySampleMsg)
      }
      if (def.id === "cmd:whois" && isPlainObject(activeLocNode)) {
        const onlineBadge =
          typeof activeLocNode.online === "string"
            ? activeLocNode.online
            : '<hover:show_text:"<color:#98FB98>Online"><white><sprite_or:"☑":gui:icon/ping_5></white></hover>'
        return resolveContextualCommand(segments, rawVal)
          .replaceAll("<online>", onlineBadge)
          .replaceAll("<target>", "<display_name>")
          .replaceAll("<command_online>", `/${getCommandAlias("online")}`)
          .replaceAll("<command_geolocate>", `/${getCommandAlias("geolocate")}`)
          .replaceAll("<command_whitelist>", `/${getCommandAlias("whitelist")}`)
          .replaceAll("<command_warnlist>", `/${getCommandAlias("warnlist")}`)
          .replaceAll("<command_mutelist>", `/${getCommandAlias("mutelist")}`)
          .replaceAll("<command_banlist>", `/${getCommandAlias("banlist")}`)
      }
      if (def.id === "cmd:poll" && isPlainObject(activeLocNode)) {
        const statusObj = isPlainObject(activeLocNode.status)
          ? (activeLocNode.status as JsonRecord)
          : {}
        const statusRun =
          typeof statusObj.run === "string"
            ? statusObj.run
            : typeof statusObj.start === "string"
              ? statusObj.start
              : isPreviewEn
                ? "Poll #<b>42</b> is running"
                : "Идёт голосование #<b>42</b>"
        const answerTpl =
          typeof activeLocNode.answer_template === "string"
            ? activeLocNode.answer_template
            : isPreviewEn
              ? "<color:#fce303>│ <count> → <color:#4eff52><answer> [👍]<br>"
              : "<color:#fce303>│ <count> → <color:#4eff52><answer> [👍]<br>"
        const sampleAnswers = isPreviewEn
          ? [
              { num: "1", count: "12", label: "Yes" },
              { num: "2", count: "4", label: "No" },
            ]
          : [
              { num: "1", count: "12", label: "За" },
              { num: "2", count: "4", label: "Против" },
            ]
        const renderedAnswers = sampleAnswers
          .map((item) =>
            closeOpenMiniMessageTags(
              answerTpl
                .replaceAll("<count>", item.count)
                .replaceAll("<answer>", item.label)
                .replaceAll("<number>", item.num)
                .replaceAll("<id>", "42")
                .replaceAll("<command>", "/poll vote")
            )
          )
          .join("")
          .replace(/(<br>|\n)+$/i, "")

        if (segments.includes("answer_template")) {
          return rawVal
            .replaceAll("<count>", "12")
            .replaceAll("<answer>", isPreviewEn ? "Yes" : "За")
            .replaceAll("<number>", "1")
            .replaceAll("<id>", "42")
            .replaceAll("<command>", "/poll vote")
        }

        return rawVal
          .replaceAll("<status>", closeOpenMiniMessageTags(statusRun))
          .replaceAll("<answers>", renderedAnswers)
          .replaceAll("<id>", "42")
          .replaceAll("<command>", "/poll vote")
      }
      if (def.id === "cmd:minesweeper" && isPlainObject(activeLocNode)) {
        const cellObj = isPlainObject(activeLocNode.cell)
          ? (activeLocNode.cell as JsonRecord)
          : {}
        const c = (k: string, fallback: string) =>
          typeof cellObj[k] === "string" ? String(cellObj[k]) : fallback
        const lineTpl =
          typeof activeLocNode.line === "string"
            ? activeLocNode.line
            : "<padding:3><fcolor:1>| <line> <fcolor:1>|<br>"
        const seedTpl =
          typeof activeLocNode.seed === "string"
            ? activeLocNode.seed
            : "<fcolor:2>🔑"
        const flagTpl =
          typeof activeLocNode.flag_enabled === "string"
            ? activeLocNode.flag_enabled
            : "<color:#ffb74d>⚑</color:#ffb74d>"

        const maxRowRaw = isPlainObject(configNode)
          ? Number(configNode.max_row ?? 9)
          : 9
        const maxColRaw = isPlainObject(configNode)
          ? Number(configNode.max_column ?? 9)
          : 9
        const defaultMineRaw = isPlainObject(configNode)
          ? Number(configNode.default_mine ?? 10)
          : 10

        const rows = Number.isFinite(maxRowRaw)
          ? Math.max(3, Math.min(18, Math.round(maxRowRaw)))
          : 9
        const cols = Number.isFinite(maxColRaw)
          ? Math.max(3, Math.min(18, Math.round(maxColRaw)))
          : 9
        const totalCells = rows * cols
        const mineCount = Number.isFinite(defaultMineRaw)
          ? Math.max(1, Math.min(totalCells - 1, Math.round(defaultMineRaw)))
          : Math.min(10, totalCells - 1)

        const isStart = segments.includes("format_start")
        const isLose = segments.includes("format_lose")
        const isWin = segments.includes("format_win")

        const mines = Array.from({ length: rows }, () =>
          Array<boolean>(cols).fill(false)
        )
        const centerR = Math.floor(rows / 2)
        const centerC = Math.floor(cols / 2)
        let seedState = (rows * 73856093) ^ (cols * 19349663) ^ (mineCount * 83492791) ^ 0x5f3759df
        const nextRand = () => {
          seedState = (Math.imul(seedState, 1664525) + 1013904223) | 0
          return (seedState >>> 0) / 4294967296
        }
        const candidates: Array<[number, number]> = []
        for (let r = 0; r < rows; r++) {
          for (let col = 0; col < cols; col++) {
            if (Math.abs(r - centerR) <= 1 && Math.abs(col - centerC) <= 1) continue
            candidates.push([r, col])
          }
        }
        for (let idx = candidates.length - 1; idx > 0; idx--) {
          const swap = Math.floor(nextRand() * (idx + 1))
          const tmp = candidates[idx]
          candidates[idx] = candidates[swap]
          candidates[swap] = tmp
        }
        if (candidates.length < mineCount) {
          for (let r = 0; r < rows; r++) {
            for (let col = 0; col < cols; col++) {
              if (r === centerR && col === centerC) continue
              if (Math.abs(r - centerR) <= 1 && Math.abs(col - centerC) <= 1) {
                candidates.push([r, col])
              }
            }
          }
        }
        for (let m = 0; m < Math.min(mineCount, candidates.length); m++) {
          const [mr, mc] = candidates[m]
          mines[mr][mc] = true
        }

        const counts = Array.from({ length: rows }, (_, r) =>
          Array.from({ length: cols }, (_, col) => {
            let n = 0
            for (let dr = -1; dr <= 1; dr++) {
              for (let dc = -1; dc <= 1; dc++) {
                if (dr === 0 && dc === 0) continue
                const nr = r + dr
                const nc = col + dc
                if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && mines[nr][nc]) {
                  n++
                }
              }
            }
            return n
          })
        )

        const revealed = Array.from({ length: rows }, () =>
          Array<boolean>(cols).fill(false)
        )
        const flagged = Array.from({ length: rows }, () =>
          Array<boolean>(cols).fill(false)
        )

        if (!isStart) {
          if (isWin || isLose) {
            for (let r = 0; r < rows; r++) {
              for (let col = 0; col < cols; col++) {
                if (!mines[r][col]) revealed[r][col] = true
                else if (isWin) flagged[r][col] = true
              }
            }
          } else {
            const queue: Array<[number, number]> = [[centerR, centerC]]
            revealed[centerR][centerC] = true
            while (queue.length > 0) {
              const [cr, cc] = queue.shift()!
              if (counts[cr][cc] !== 0) continue
              for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                  const nr = cr + dr
                  const nc = cc + dc
                  if (
                    nr >= 0 &&
                    nr < rows &&
                    nc >= 0 &&
                    nc < cols &&
                    !revealed[nr][nc] &&
                    !mines[nr][nc]
                  ) {
                    revealed[nr][nc] = true
                    queue.push([nr, nc])
                  }
                }
              }
            }
            let flagsPlaced = 0
            for (let r = 0; r < rows && flagsPlaced < 2; r++) {
              for (let col = 0; col < cols && flagsPlaced < 2; col++) {
                if (!mines[r][col]) continue
                let touchesRevealed = false
                for (let dr = -1; dr <= 1 && !touchesRevealed; dr++) {
                  for (let dc = -1; dc <= 1; dc++) {
                    const nr = r + dr
                    const nc = col + dc
                    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && revealed[nr][nc]) {
                      touchesRevealed = true
                      break
                    }
                  }
                }
                if (touchesRevealed) {
                  flagged[r][col] = true
                  flagsPlaced++
                }
              }
            }
          }
        }

        const u = c("unknown", "⓪")
        const fl = c("flag", "⓪")
        const mn = c("mine", "⓪")
        const numFallbacks = ["⓪", "①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧"]
        const numTokens = numFallbacks.map((fb, idx) => c(`number_${idx}`, fb))

        let flaggedCount = 0
        const boardRows = Array.from({ length: rows }, (_, r) =>
          Array.from({ length: cols }, (_, col) => {
            const coord = (tpl: string) =>
              tpl
                .replaceAll("<row>", String(r + 1))
                .replaceAll("<column>", String(col + 1))
            if (isLose && mines[r][col]) return mn
            if (flagged[r][col]) {
              flaggedCount++
              return coord(fl)
            }
            if (revealed[r][col]) return numTokens[counts[r][col]] ?? numTokens[0]
            return coord(u)
          })
        )

        const remainingMines = isWin
          ? 0
          : Math.max(0, mineCount - flaggedCount)
        const renderedField = boardRows
          .map((row) => lineTpl.replaceAll("<line>", row.join("")))
          .join("")
          .replace(/(<br>|\n)+$/i, "")

        if (segments.includes("seed")) {
          return rawVal.replaceAll("<command>", "/minesweeper")
        }
        if (segments.includes("line")) {
          const sampleRow = boardRows[Math.min(centerR, boardRows.length - 1)]
          return rawVal
            .replaceAll("<line>", sampleRow.join(""))
            .replaceAll("<command>", "/minesweeper")
        }
        return rawVal
          .replaceAll("<seed>", seedTpl)
          .replaceAll("<flag>", flagTpl)
          .replaceAll("<remaining>", String(remainingMines))
          .replaceAll("<field>", renderedField)
          .replaceAll("<command>", "/minesweeper")
      }
      if (def.id === "cmd:tictactoe" && isPlainObject(activeLocNode)) {
        const symObj = isPlainObject(activeLocNode.symbol)
          ? (activeLocNode.symbol as JsonRecord)
          : {}
        const s = (k: string, fallback: string) =>
          typeof symObj[k] === "string" ? String(symObj[k]) : fallback
        const blankAt = (coord: string) =>
          s("blank", "☐")
            .replaceAll("<command>", "/tictactoe move")
            .replaceAll("%d", "1")
            .replaceAll("<move>", coord)

        const rawFieldNode = activeLocNode.field
        const fieldTpl = Array.isArray(rawFieldNode)
          ? rawFieldNode.map(String).join("<br>")
          : typeof rawFieldNode === "string"
            ? rawFieldNode
            : "<fcolor:1><br>|[#][#][#]<fcolor:1>| <title> <current_move> <br><fcolor:1>|[#][#][#]<fcolor:1>| <br>|[#][#][#]<fcolor:1>| <last_move><br>"
        const curMoveRaw =
          typeof activeLocNode.current_move === "string"
            ? activeLocNode.current_move
            : "<fcolor:2>☐ → <symbol>"
        const lastMoveRaw =
          typeof activeLocNode.last_move === "string"
            ? activeLocNode.last_move
            : isPreviewEn
              ? "<fcolor:2>Last move (<move>)"
              : "<fcolor:2>Последний ход (<move>)"

        const renderBoard = (
          tpl: string,
          cells: string[],
          title: string,
          currentMove: string,
          lastMove: string,
          moveCoord: string,
          nextSymbol: string
        ) => {
          let cellIdx = 0
          return tpl
            .replaceAll("<current_move>", currentMove)
            .replaceAll("<last_move>", lastMove)
            .replaceAll("<title>", title)
            .replaceAll("<symbol>", nextSymbol)
            .replaceAll("<move>", moveCoord)
            .replace(/\[#\]/g, () => cells[cellIdx++] ?? blankAt("1-1"))
        }

        const midGameCells = [
          s("first_remove", "<color:#ff7171>☑</color:#ff7171>"),
          blankAt("0-1"),
          s("second", "<fcolor:2>☒"),
          blankAt("1-0"),
          s("first", "<fcolor:2>☑"),
          blankAt("1-2"),
          s("second", "<fcolor:2>☒"),
          s("first", "<fcolor:2>☑"),
          blankAt("2-2"),
        ]
        const winCells = [
          s("first_win", "<color:#98FB98>☑</color:#98FB98>"),
          s("second", "<fcolor:2>☒"),
          blankAt("0-2"),
          blankAt("1-0"),
          s("first_win", "<color:#98FB98>☑</color:#98FB98>"),
          s("second", "<fcolor:2>☒"),
          blankAt("2-0"),
          blankAt("2-1"),
          s("first_win", "<color:#98FB98>☑</color:#98FB98>"),
        ]
        const drawCells = [
          s("first", "<fcolor:2>☑"),
          s("second", "<fcolor:2>☒"),
          s("first", "<fcolor:2>☑"),
          s("first", "<fcolor:2>☑"),
          s("second", "<fcolor:2>☒"),
          s("second", "<fcolor:2>☒"),
          s("second", "<fcolor:2>☒"),
          s("first", "<fcolor:2>☑"),
          s("first", "<fcolor:2>☑"),
        ]

        const leafKey = String(segments[segments.length - 1] ?? "")
        if (leafKey === "blank") {
          return rawVal
            .replaceAll("<command>", "/tictactoe move")
            .replaceAll("%d", "1")
            .replaceAll("<move>", "1-1")
        }
        if (leafKey === "current_move") {
          return rawVal.replaceAll("<symbol>", s("first", "<fcolor:2>☑"))
        }
        if (leafKey === "last_move") {
          return rawVal.replaceAll("<move>", "2-1")
        }
        if (leafKey === "field") {
          const titleTpl =
            typeof activeLocNode.format_move === "string"
              ? activeLocNode.format_move
              : isPreviewEn
                ? "<fcolor:2><target>'s turn "
                : "<fcolor:2>Ход <target> "
          return renderBoard(
            rawVal,
            midGameCells,
            titleTpl,
            curMoveRaw,
            lastMoveRaw,
            "2-1",
            s("second", "<fcolor:2>☒")
          )
        }
        if (leafKey === "format_move") {
          return renderBoard(
            fieldTpl,
            midGameCells,
            rawVal,
            curMoveRaw,
            lastMoveRaw,
            "2-1",
            s("second", "<fcolor:2>☒")
          )
        }
        if (leafKey === "format_win") {
          return renderBoard(
            fieldTpl,
            winCells,
            rawVal,
            "",
            lastMoveRaw,
            "2-2",
            s("first", "<fcolor:2>☑")
          )
        }
        if (leafKey === "format_draw") {
          return renderBoard(
            fieldTpl,
            drawCells,
            rawVal,
            "",
            lastMoveRaw,
            "2-1",
            s("first", "<fcolor:2>☑")
          )
        }
        return rawVal
          .replaceAll("<command>", "/tictactoe move")
          .replaceAll("%d", "1")
      }
      if (def.id === "cmd:dice" && isPlainObject(activeLocNode) && segments.includes("format")) {
        const syms = isPlainObject(activeLocNode.symbols)
          ? (activeLocNode.symbols as JsonRecord)
          : {}
        const numericKeys = Object.keys(syms).sort((a, b) => Number(a) - Number(b))
        const pickedKey =
          dicePreviewKey && dicePreviewKey in syms
            ? dicePreviewKey
            : (numericKeys[Math.min(2, numericKeys.length - 1)] ?? "3")
        const secondKey =
          numericKeys.find((k) => k !== pickedKey && Number(k) >= 5) ??
          numericKeys[numericKeys.length - 1] ??
          "5"
        const d1 =
          typeof syms[pickedKey] === "string"
            ? String(syms[pickedKey])
            : isHytale
              ? "3"
              : "⚂"
        const d2 =
          typeof syms[secondKey] === "string"
            ? String(syms[secondKey])
            : isHytale
              ? "5"
              : "⚄"
        const sumNum = (Number(pickedKey) || 3) + (Number(secondKey) || 5)
        return rawVal.replaceAll("<message>", `${d1} ${d2}`).replaceAll("<sum>", String(sumNum))
      }
      if (def.id === "cmd:coin" && isPlainObject(activeLocNode) && segments.includes("format")) {
        const headVal =
          typeof activeLocNode.head === "string"
            ? activeLocNode.head
            : isPreviewEn
              ? "heads"
              : "орёл"
        return rawVal.replaceAll("<result>", headVal)
      }
      if (def.id === "cmd:rockpaperscissors" && isPlainObject(activeLocNode)) {
        const strats = isPlainObject(activeLocNode.strategies)
          ? (activeLocNode.strategies as JsonRecord)
          : {}
        const stratKeys = Object.keys(strats)
        const firstVal =
          typeof strats.rock === "string"
            ? strats.rock
            : stratKeys[0] && typeof strats[stratKeys[0]] === "string"
              ? String(strats[stratKeys[0]])
              : isPreviewEn
                ? "rock"
                : "камень"
        const secondVal =
          typeof strats.scissors === "string"
            ? strats.scissors
            : stratKeys[1] && typeof strats[stratKeys[1]] === "string"
              ? String(strats[stratKeys[1]])
              : isPreviewEn
                ? "scissors"
                : "ножницы"
        return rawVal
          .replaceAll("<sender_move>", firstVal)
          .replaceAll("<receiver_move>", secondVal)
          .replaceAll("<move>", firstVal)
      }
      if (def.id === "cmd:stream" && isPlainObject(activeLocNode) && segments.includes("format_start")) {
        const urlTpl =
          typeof activeLocNode.url_template === "string"
            ? activeLocNode.url_template
            : "<color:#ff4e4e>│ <fcolor:2><url>"
        return rawVal.replaceAll(
          "<urls>",
          urlTpl.replaceAll("<url>", "https://twitch.tv/flectone")
        )
      }
      return resolveContextualCommand(segments, rawVal)
    }

    if (answersArrayLoc && answersTab === "answers") {
      return (
        <InteractiveChatNodesCanvas
          nodes={answersArrayLoc.map((ans, idx) => ({
            id: String(idx),
            label: t("smartModuleView.answer", { value: idx + 1 }),
            rawText: isHytale
              ? `<color:#9370DB>[8] <u>${ans || " "}</u>`
              : `<color:#9370DB>🔮 <u>${ans || " "}</u>`,
            slot: "chat",
          }))}
          activeId={String(safeAnswerIdx)}
          onSelect={(id) => setSelectedAnswerIdx(Number(id))}
          onReorder={
            answersArrayLoc.length > 1
              ? (fromIdx, toIdx) => {
                  updateAnswersArray(reorderArray(answersArrayLoc, fromIdx, toIdx))
                  setSelectedAnswerIdx(toIdx)
                }
              : undefined
          }
          onAdd={() => setAddingAnswer(true)}
          addLabel={t("smartModuleView.answer2")}
          onDeleteActive={
            answersArrayLoc.length > 1
              ? () => {
                  const next = answersArrayLoc.filter(
                    (_, i) => i !== safeAnswerIdx
                  )
                  updateAnswersArray(next)
                  setSelectedAnswerIdx(Math.max(0, safeAnswerIdx - 1))
                }
              : undefined
          }
          deleteLabel={t("smartModuleView.deleteAnswer", { value: safeAnswerIdx + 1 })}
          fcolors={fcolors}
          bundle={bundle}
          lang={previewLang}
        />
      )
    }

    const usesModuleDest = (segments: PathSegment[]): boolean => {
      const leaf = String(segments[segments.length - 1] ?? "")
      if (def.id === "fmt:mention") return leaf === "person"
      if (def.id === "msg:afk") return leaf !== "suffix"
      if (def.id === "cmd:tell" || def.id === "cmd:reply") {
        return leaf === "sender" || leaf === "receiver"
      }
      return leaf === "format" || leaf.startsWith("format_")
    }
    const isOverlayDestination =
      dest.type === "TITLE" ||
      dest.type === "SUBTITLE" ||
      dest.type === "ACTION_BAR" ||
      dest.type === "BOSS_BAR" ||
      dest.type === "TOAST"
    const destAssignedCount = isOverlayDestination
      ? locItems.filter((item) => usesModuleDest(item.segments)).length
      : 0
    const canUseInteractiveCanvas =
      !isKickVariant &&
      (locItems.length >= 2 || isVanillaModule) &&
      (dest.type === "CHAT" ||
        (isOverlayDestination && destAssignedCount === 1))

    if (canUseInteractiveCanvas) {
      const canDeleteVanillaKey = Boolean(
        isVanillaModule &&
          activeLocItem &&
          activeLocItem.segments[0] === "types" &&
          typeof activeLocItem.segments[1] === "string"
      )
      const activeVanillaKey = canDeleteVanillaKey
        ? String(activeLocItem?.segments[1] ?? "")
        : ""
      return (
        <InteractiveChatNodesCanvas
          nodes={locItems.map((item) => {
            const isDestNode =
              isOverlayDestination && usesModuleDest(item.segments)
            return {
              id: item.id,
              label: item.label,
              rawText: wrapContextualPreview(item.segments, item.value),
              context: buildMessageContext(item.segments),
              slot: isDestNode ? "destination" : "chat",
            }
          })}
          destination={isOverlayDestination ? dest : undefined}
          activeId={activeLocItem?.id ?? locItems[0]?.id ?? ""}
          onSelect={(nextId) => {
            setSelectedLocId(nextId)
            const picked = locItems.find((i) => i.id === nextId)
            if (picked && def.altPreviewKind === "kick") {
              setUseAltPreview(
                picked.segments.some(
                  (s) => typeof s === "string" && s.includes("person")
                )
              )
            }
          }}
          onAdd={isVanillaModule ? () => setAddingVanillaMsg(true) : undefined}
          addLabel={t("smartModuleView.message")}
          onDeleteActive={
            canDeleteVanillaKey
              ? () => {
                  onUpdateBundle((prev) => {
                    const nextLocs: PulseConfigBundle["localizations"] = {
                      ...prev.localizations,
                    }
                    for (const locKey of Object.keys(nextLocs)) {
                      nextLocs[locKey] = setAtSegments(
                        nextLocs[locKey],
                        ["message", "vanilla", "types", activeVanillaKey],
                        undefined
                      )
                    }
                    const curRulesRaw = getAtPath(prev.message, "vanilla.types")
                    const nextMessage = Array.isArray(curRulesRaw)
                      ? setAtSegments(
                          prev.message,
                          ["vanilla", "types"],
                          curRulesRaw.map((r) => {
                            if (!isPlainObject(r) || !Array.isArray(r.translation_keys)) {
                              return r
                            }
                            return {
                              ...r,
                              translation_keys: r.translation_keys.filter(
                                (k) => String(k) !== activeVanillaKey
                              ),
                            }
                          })
                        )
                      : prev.message
                    return {
                      ...prev,
                      message: nextMessage,
                      localizations: nextLocs,
                    }
                  })
                  setSelectedLocId(null)
                }
              : undefined
          }
          deleteLabel={
            activeVanillaKey
              ? t("smartModuleView.delete2", { activeVanillaKey })
              : undefined
          }
          fcolors={fcolors}
          bundle={bundle}
          lang={previewLang}
        />
      )
    }

    const rawResolvedWithAnswer =
      answersArrayLoc && answersArrayLoc[safeAnswerIdx] !== undefined
        ? sampleText.replaceAll("<answer>", answersArrayLoc[safeAnswerIdx])
        : sampleText

    const previewRawText = activeLocItem
      ? wrapContextualPreview(activeLocItem.segments, rawResolvedWithAnswer)
      : def.id === "fmt:fixation"
        ? (() => {
            const raw = (
              customSample ||
              (isPreviewEn ? "hello how is everyone doing" : "привет как дела на сервере")
            ).trim()
            const cap = Boolean(getAtPath(configNode, "start_with_capital_letter") ?? true)
            const dot = Boolean(getAtPath(configNode, "end_with_dot") ?? true)
            let out = raw
            if (cap && out.length > 0) out = out[0].toUpperCase() + out.slice(1)
            if (dot && out.length > 0 && !/[.!?]$/.test(out)) out += "."
            return `<display_name><fcolor:3>: <fcolor:4>${out}`
          })()
        : def.id === "fmt:world"
          ? (() => {
              const valsObj = getAtPath(configNode, "values")
              const colorStr =
                isPlainObject(valsObj)
                  ? String(
                      valsObj.normal ??
                        valsObj.overworld ??
                        Object.values(valsObj)[0] ??
                        "<green>"
                    )
                  : "<green>"
              return isHytale
                ? `${colorStr}[*] <display_name><fcolor:3>: <fcolor:4>${
                    isPreviewEn ? "Hello from this world!" : "Привет из этого мира!"
                  }`
                : `${colorStr}● <display_name><fcolor:3>: <fcolor:4>${
                    isPreviewEn ? "Hello from this dimension!" : "Привет из этого измерения!"
                  }`
            })()
          : sampleText ||
            `<fcolor:2>${def.title}: <fcolor:1>${t("smartModuleView.sampleMessage")}`

    const effectiveDest: DestinationValue =
      def.id === "fmt:mention" && activeLocItem?.segments.includes("format")
        ? { type: "CHAT" }
        : dest

    return (
      <LiveMinecraftSurfacePreview
        rawText={previewRawText}
        destination={effectiveDest}
        context={buildMessageContext(activeLocItem?.segments ?? [])}
        fcolors={fcolors}
        bundle={bundle}
        lang={previewLang}
      />
    )
  }

  const dbType =
    def.id === "cfg:database" && isPlainObject(configNode)
      ? String(configNode.type ?? "SQLITE").toUpperCase()
      : ""
  const isEmbeddedDb = dbType === "SQLITE" || dbType === "H2"

  const renderSmartFields = (
    obj: JsonRecord,
    prefixSegments: PathSegment[] = [],
    skipKeys?: Set<string>
  ) => {
    const loggerFieldOrder: Record<string, number> = {
      primary: 1,
      info: 2,
      warn: 3,
      prefix: 4,
      console: 5,
      filter: 6,
    }
    const visibleEntries = Object.entries(obj)
      .filter(([key]) => {
        if (key === "enable" && prefixSegments.length === 0) return false
        if (
          def.id === "cfg:logger" &&
          prefixSegments.length === 0 &&
          (key === "description" || key === "filter")
        )
          return false
        if (def.id === "cmd:spy" && prefixSegments.length === 0 && key === "categories")
          return false
        if (
          def.id === "cmd:rockpaperscissors" &&
          prefixSegments.length === 0 &&
          key === "strategies"
        )
          return false
        if (skipKeys?.has(key)) return false
        if (isEmbeddedDb && SQL_SERVER_ONLY_FIELDS.has(key)) return false
        return true
      })
      .sort(([a], [b]) => {
        if (def.id === "cfg:logger" && prefixSegments.length === 0) {
          return (loggerFieldOrder[a] ?? 50) - (loggerFieldOrder[b] ?? 50)
        }
        return (FIELD_UX_PRIORITY[a] ?? 50) - (FIELD_UX_PRIORITY[b] ?? 50)
      })

    const mainEntries = visibleEntries

    const boolEntries = mainEntries.filter(([, v]) => typeof v === "boolean")
    const toggleEntries = mainEntries.filter(
      ([k, v]) =>
        (k === "sound" || k === "cooldown" || k === "ticker") &&
        isPlainObject(v)
    )
    const nestedEntries = mainEntries.filter(
      ([k, v]) =>
        isPlainObject(v) &&
        k !== "destination" &&
        k !== "sound" &&
        k !== "cooldown" &&
        k !== "ticker"
    )
    const primaryEntries = mainEntries.filter(
      ([k, v]) =>
        typeof v !== "boolean" &&
        !(
          isPlainObject(v) &&
          k !== "destination"
        )
    )

    const renderSingleEntry = (key: string, val: unknown) => {
      const relSegments: PathSegment[] = [...prefixSegments, key]
      const relKey = relSegments.join(".")

      if (key === "destination" && isPlainObject(val)) {
        const rawType = String(val.type ?? "CHAT")
        if (FIXED_DESTINATION_TYPES.has(rawType)) {
          const fixedLabels: Record<string, string> = {
            BRAND: "Brand (F3)",
            TAB_HEADER: "Header TAB",
            TAB_FOOTER: "Footer TAB",
          }
          return (
            <div
              key={relKey}
              className="flex items-center justify-between gap-2 text-sm"
            >
              <span className="text-muted-foreground">{t("common.destination")}</span>
              <span className="font-medium text-foreground">
                {fixedLabels[rawType] ?? rawType}
              </span>
            </div>
          )
        }
        return (
          <DestinationPicker
            key={relKey}
            value={parseDestination(val)}
            onChange={(next) =>
              updateConfigSegments(
                relSegments,
                serializeDestination(next, val)
              )
            }
          />
        )
      }

      if (key === "range") {
        return (
          <RangePicker
            key={relKey}
            value={parseRange(val)}
            onChange={(next) =>
              updateConfigSegments(relSegments, serializeRange(next))
            }
          />
        )
      }

      if (key === "sound" && isPlainObject(val)) {
        const inlineSoundPerm =
          prefixSegments.length === 0 ? soundPerm : undefined
        return (
          <SoundPicker
            key={relKey}
            value={parseSound(val)}
            onChange={(next) =>
              updateConfigSegments(relSegments, serializeSound(next))
            }
          >
            {inlineSoundPerm && (
              <PermissionPicker
                label={t("common.soundPermission")}
                value={inlineSoundPerm.entry}
                onChange={(next) =>
                  updatePermEntry(inlineSoundPerm.segments, next)
                }
              />
            )}
          </SoundPicker>
        )
      }

      if ((key === "cooldown" || key === "ticker") && isPlainObject(val)) {
        const durKey = key === "cooldown" ? "duration" : "period"
        const ticks = Number(val[durKey] ?? 60)
        const enabled = Boolean(val.enable)
        const inlineCooldownPerm =
          key === "cooldown" && prefixSegments.length === 0
            ? cooldownPerm
            : undefined
        return (
          <div key={relKey} className="space-y-3">
            <EditorToggleSliderRow
              label={
                key === "cooldown"
                  ? t("common.cooldown")
                  : t("common.ticker")
              }
              checked={enabled}
              displayValue={formatTicksHuman(ticks, locale)}
              min={5}
              max={1200}
              step={5}
              value={Math.min(1200, ticks)}
              onCheckedChange={(c) =>
                updateConfigSegments(relSegments, {
                  ...val,
                  enable: c,
                  [durKey]: ticks,
                })
              }
              onValueChange={(n) =>
                updateConfigSegments(relSegments, {
                  ...val,
                  enable: true,
                  [durKey]: n,
                })
              }
            />
            {inlineCooldownPerm && (
              <PermissionPicker
                label={t("smartModuleView.cooldownBypass")}
                value={inlineCooldownPerm.entry}
                onChange={(next) =>
                  updatePermEntry(inlineCooldownPerm.segments, next)
                }
              />
            )}
          </div>
        )
      }

      if (key === "aliases" && Array.isArray(val)) {
        const list = val.map(String)
        const draft = newAliasMap[relKey] ?? ""
        const addAlias = () => {
          const clean = draft.trim().replace(/^\//, "")
          if (!clean || list.includes(clean)) return
          updateConfigSegments(relSegments, [...list, clean])
          setNewAliasMap((prev) => ({ ...prev, [relKey]: "" }))
        }
        return (
          <Field key={relKey}>
            <FieldLabel>{humanizeKey(key, locale)}</FieldLabel>
            <div className="flex flex-wrap gap-1.5">
              {list.map((alias) => (
                <span
                  key={alias}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border/70 bg-muted/50 px-2 py-0.5 font-mono text-sm"
                >
                  /{alias}
                  {list.length > 1 && (
                    <button
                      type="button"
                      aria-label={t("smartModuleView.removeAlias", { alias })}
                      className="cursor-pointer opacity-60 hover:opacity-100"
                      onClick={() =>
                        updateConfigSegments(
                          relSegments,
                          list.filter((a) => a !== alias)
                        )
                      }
                    >
                      ×
                    </button>
                  )}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2 pt-1">
              <Input
                value={draft}
                onChange={(e) =>
                  setNewAliasMap((prev) => ({
                    ...prev,
                    [relKey]: e.target.value,
                  }))
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    addAlias()
                  }
                }}
                placeholder={t("smartModuleView.newAlias")}
                className="min-w-0 flex-1 font-mono text-sm"
              />
              <Button
                type="button"
                size="icon"
                variant="outline"
                className="shrink-0"
                aria-label={t("smartModuleView.addAlias")}
                onClick={addAlias}
              >
                <Plus className="size-4" />
              </Button>
            </div>
          </Field>
        )
      }

      if (typeof val === "boolean") {
        if (key === "enable") {
          return (
            <EditorSwitch
              key={relKey}
              label={humanizeKey(key, locale)}
              checked={val}
              onCheckedChange={(c) => updateConfigSegments(relSegments, c)}
            />
          )
        }
        return (
          <EditorCheckbox
            key={relKey}
            label={humanizeKey(key, locale)}
            checked={val}
            onCheckedChange={(c) => updateConfigSegments(relSegments, c)}
          />
        )
      }

      if (typeof val === "number") {
        const spec = SLIDER_SPECS[`${def.id}.${key}`] ?? SLIDER_SPECS[key]
        if (spec) {
          const effMin = Math.min(spec.min, val)
          const effMax = Math.max(spec.max, val)
          const formattedVal = spec.formatHumanTicks
            ? formatTicksHuman(val, locale)
            : `${Number.isInteger(spec.step) ? val : val.toFixed(2)}${localizeSliderSuffix(spec.suffix, locale)}`
          return (
            <EditorSliderField
              key={relKey}
              label={humanizeKey(key, locale)}
              displayValue={formattedVal}
              min={effMin}
              max={effMax}
              step={spec.step}
              value={val}
              onValueChange={(n) => updateConfigSegments(relSegments, n)}
            />
          )
        }
        return (
          <Field key={relKey}>
            <FieldLabel>
              {def.id === "cfg:database" && key === "max_size"
                ? t("smartModuleView.maxConnections")
                : humanizeKey(key, locale)}
            </FieldLabel>
            <Input
              type="number"
              value={val}
              onChange={(e) => {
                const raw = e.target.value
                if (raw === "" || raw === "-") return
                const parsed = Number(raw)
                if (!Number.isNaN(parsed)) {
                  updateConfigSegments(relSegments, parsed)
                }
              }}
              className="font-mono"
            />
          </Field>
        )
      }

      if (typeof val === "string") {
        const enumSource = isEn ? ENUM_SELECT_OPTIONS_EN : ENUM_SELECT_OPTIONS
        const enumOpts =
          def.id === "cfg:language" && key === "type"
            ? availableLocales.map((code) => ({
                value: code,
                label: formatLocaleLabel(code),
              }))
            : (enumSource[`${def.id}.${key}`] ?? enumSource[`*.${key}`])
        if (enumOpts) {
          const withCurrent = enumOpts.some((o) => o.value === val)
            ? enumOpts
            : [...enumOpts, { value: val, label: val }]
          return (
            <Field key={relKey}>
              <FieldLabel>{humanizeKey(key, locale)}</FieldLabel>
              <EditorSelect
                ariaLabel={humanizeKey(key, locale)}
                value={val}
                options={withCurrent}
                onChange={(next) => updateConfigSegments(relSegments, next)}
              />
            </Field>
          )
        }
        if (val === "__FP_SECRET_UNCHANGED__") {
          return (
            <Field key={relKey}>
              <FieldLabel className="flex items-center gap-1.5">
                <Lock className="size-3.5 text-primary" />
                {humanizeKey(key, locale)}
              </FieldLabel>
              <Input
                disabled
                value={t("common.hiddenStoredOnServer")}
                className="max-w-sm"
              />
            </Field>
          )
        }
        if (
          def.id === "cfg:logger" &&
          (key === "primary" || key === "info" || key === "warn")
        ) {
          return (
            <AnsiMiniMessageColorField
              key={relKey}
              label={humanizeKey(key, locale)}
              value={val}
              onChange={(nextAnsi) => updateConfigSegments(relSegments, nextAnsi)}
            />
          )
        }
        if (
          key === "icon" ||
          key === "material" ||
          key.endsWith("_material")
        ) {
          return (
            <Field key={relKey}>
              <FieldLabel>{humanizeKey(key, locale)}</FieldLabel>
              <MinecraftItemCombobox
                value={val}
                onChange={(next) => updateConfigSegments(relSegments, next)}
              />
            </Field>
          )
        }
        const isRegexField =
          key === "disallowed_input" ||
          key === "allowed_input" ||
          key === "name_pattern" ||
          key.includes("regex") ||
          key.includes("pattern") ||
          prefixSegments.includes("triggers")

        if (isRegexField) {
          const triggerHint =
            isPlainObject(obj) && typeof obj.trigger === "string"
              ? obj.trigger
              : "@"
          const isFullMatch =
            key === "disallowed_input" || key === "allowed_input"
          return (
            <RegexField
              key={relKey}
              label={humanizeKey(key, locale)}
              value={val}
              triggerValue={triggerHint}
              matchMode={isFullMatch ? "matches" : "find"}
              defaultSample={
                key === "allowed_input"
                  ? "TheFaser_123"
                  : key === "disallowed_input"
                    ? t("smartModuleView.helloEveryone")
                    : t("smartModuleView.heyThefaserOk3")
              }
              onChange={(next) => updateConfigSegments(relSegments, next)}
            />
          )
        }

        return (
          <Field key={relKey}>
            <FieldLabel>{humanizeKey(key, locale)}</FieldLabel>
            <Input
              value={val}
              onChange={(e) =>
                updateConfigSegments(relSegments, e.target.value)
              }
              className="font-mono"
            />
          </Field>
        )
      }

      if (Array.isArray(val) && val.every((x) => typeof x === "string")) {
        const items = val as string[]
        if (def.id === "fmt:swear" && key === "trigger") {
          return (
            <RegexListField
              key={relKey}
              label={humanizeKey(key, locale)}
              values={items}
              onChange={(next) => updateConfigSegments(relSegments, next)}
            />
          )
        }
        const lowerKey = key.toLowerCase()
        const isMultilineProse =
          lowerKey === "description" ||
          lowerKey === "lore" ||
          lowerKey === "lines" ||
          lowerKey === "lists" ||
          items.some(
            (s) => s.length > 34 || s.includes("<") || s.includes("\n")
          )

        if (isMultilineProse) {
          return (
            <Field key={relKey}>
              <div className="flex items-center justify-between gap-2">
                <FieldLabel>{humanizeKey(key, locale)}</FieldLabel>
                <span className="text-sm text-muted-foreground">
                  {t("smartModuleView.lines3", { itemsCount: items.length })}
                </span>
              </div>
              <Textarea
                rows={Math.max(3, Math.min(10, items.length + 1))}
                value={items.join("\n")}
                onChange={(e) =>
                  updateConfigSegments(relSegments, e.target.value.split("\n"))
                }
                className="font-mono text-sm leading-relaxed"
              />
            </Field>
          )
        }

        const draft = newAliasMap[relKey] ?? ""
        const addChip = () => {
          const clean = draft.trim()
          if (!clean || items.includes(clean)) return
          updateConfigSegments(relSegments, [...items, clean])
          setNewAliasMap((prev) => ({ ...prev, [relKey]: "" }))
        }
        return (
          <Field key={relKey}>
            <div className="flex items-center justify-between gap-2">
              <FieldLabel>{humanizeKey(key, locale)}</FieldLabel>
              <span className="text-sm text-muted-foreground">
                {t("smartModuleView.items3", { itemsCount: items.length })}
              </span>
            </div>
            {items.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {items.map((chip, idx) => (
                  <span
                    key={`${chip}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-md border border-border/70 bg-muted/50 px-2 py-0.5 font-mono text-sm"
                  >
                    <span>{chip}</span>
                    <button
                      type="button"
                      aria-label={t("smartModuleView.remove3", { chip })}
                      className="cursor-pointer opacity-60 hover:opacity-100"
                      onClick={() =>
                        updateConfigSegments(
                          relSegments,
                          items.filter((_, i) => i !== idx)
                        )
                      }
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
            <div className="flex items-center gap-2 pt-0.5">
              <Input
                value={draft}
                onChange={(e) =>
                  setNewAliasMap((prev) => ({
                    ...prev,
                    [relKey]: e.target.value,
                  }))
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    addChip()
                  }
                }}
                placeholder={t("common.add")}
                className="min-w-0 flex-1 font-mono text-sm"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={addChip}
              >
                <Plus className="size-4" />
              </Button>
            </div>
          </Field>
        )
      }

      if (isPlainObject(val)) {
        const subEntries = Object.entries(val)

        const isScalarMap =
          EXTENSIBLE_CONFIG_MAP_KEYS.has(key) &&
          subEntries.every(
            ([, v]) => typeof v === "string" || typeof v === "number"
          )

        if (isScalarMap) {
          const isNumericMap =
            subEntries.length > 0 &&
            subEntries.every(([, v]) => typeof v === "number")

          return (
            <div key={relKey} className="space-y-3 border-t pt-4">
              <span className="block text-sm font-medium text-foreground">
                {humanizeKey(key, locale)}
              </span>
              <div className="space-y-2.5">
                {subEntries.map(([entryKey, entryVal]) => (
                  <div key={entryKey} className="space-y-1">
                    <span className="block truncate font-mono text-xs text-muted-foreground">
                      {entryKey}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Input
                        type={typeof entryVal === "number" ? "number" : "text"}
                        value={String(entryVal ?? "")}
                        onChange={(e) =>
                          updateConfigSegments(
                            [...relSegments, entryKey],
                            typeof entryVal === "number"
                              ? Number(e.target.value) || 0
                              : e.target.value
                          )
                        }
                        className="font-mono text-sm"
                      />
                      {subEntries.length > 1 && entryKey !== "default" && (
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          className="shrink-0 text-muted-foreground hover:text-destructive"
                          aria-label={t("smartModuleView.remove2", { entryKey })}
                          onClick={() =>
                            updateConfigSegments(
                              [...relSegments, entryKey],
                              undefined
                            )
                          }
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="w-full"
                onClick={() =>
                  setAddingMapModal({
                    relSegments,
                    title: humanizeKey(key, locale),
                    isNumeric: isNumericMap,
                  })
                }
              >
                <Plus className="size-4" />
                {t("common.add")}
              </Button>
            </div>
          )
        }

        if (subEntries.length === 0) return null

        if (typeof val.enable === "boolean") {
          const subEnabled = val.enable
          const otherSubEntries = subEntries.filter(([k]) => k !== "enable")
          return (
            <div key={relKey} className="space-y-3.5 pt-2">
              <EditorSwitch
                label={
                  <span className="font-medium text-foreground">
                    {humanizeKey(key, locale)}
                  </span>
                }
                checked={subEnabled}
                onCheckedChange={(c) =>
                  updateConfigSegments([...relSegments, "enable"], c)
                }
              />
              {otherSubEntries.length > 0 && (
                <div
                  aria-disabled={!subEnabled}
                  className={cn(
                    "space-y-4 transition-opacity",
                    !subEnabled && "pointer-events-none opacity-40 select-none"
                  )}
                >
                  {renderSmartFields(val, relSegments, new Set(["enable"]))}
                </div>
              )}
            </div>
          )
        }

        return (
          <div key={relKey} className="space-y-4 pt-2">
            <div className="text-sm font-medium text-foreground">
              {humanizeKey(key, locale)}
            </div>
            <div className="space-y-4">
              {renderSmartFields(val, relSegments)}
            </div>
          </div>
        )
      }

      return null
    }

    const isSliderKey = (k: string, v: unknown) =>
      typeof v === "number" &&
      Boolean(SLIDER_SPECS[`${def.id}.${k}`] ?? SLIDER_SPECS[k])

    const sliderEntries = primaryEntries.filter(([k, v]) => isSliderKey(k, v))
    const compactInputs = primaryEntries.filter(
      ([k, v]) =>
        !isSliderKey(k, v) &&
        k !== "range" &&
        k !== "destination" &&
        (typeof v === "number" ||
          (typeof v === "string" &&
            !k.includes("regex") &&
            !k.includes("pattern") &&
            k !== "disallowed_input" &&
            k !== "allowed_input" &&
            k !== "name_pattern"))
    )
    const fullWidthPrimary = primaryEntries.filter(
      (entry) => !sliderEntries.includes(entry) && !compactInputs.includes(entry)
    )

    if (def.id === "cfg:logger" && prefixSegments.length === 0) {
      return (
        <div className="space-y-4">
          {mainEntries.map(([k, v]) => renderSingleEntry(k, v))}
        </div>
      )
    }

    return (
      <>
        {fullWidthPrimary.map(([k, v]) => renderSingleEntry(k, v))}

        {sliderEntries.length > 0 && (
          <div className="space-y-4">
            {sliderEntries.map(([k, v]) => renderSingleEntry(k, v))}
          </div>
        )}

        {compactInputs.length > 0 && (
          <div className="space-y-4">
            {compactInputs.map(([k, v]) => renderSingleEntry(k, v))}
          </div>
        )}

        {boolEntries.length > 0 && (
          <div className="space-y-2.5">
            {boolEntries.map(([k, v]) => renderSingleEntry(k, v))}
          </div>
        )}

        {toggleEntries.map(([k, v]) => renderSingleEntry(k, v))}

        {nestedEntries.map(([k, v]) => renderSingleEntry(k, v))}
      </>
    )
  }

  const hasEnableToggle =
    isPlainObject(configNode) && typeof configNode.enable === "boolean"
  const isEnabled = hasEnableToggle ? Boolean(configNode.enable) : true
  const previewNode = renderPreview(def.previewKind)

  const needsSampleInput =
    def.previewKind === "anvil" ||
    def.previewKind === "sign" ||
    def.previewKind === "book" ||
    def.previewKind === "bubble" ||
    def.previewKind === "object"

  const activeCollectionObj =
    primaryCollection && activeCollectionKey
      ? primaryCollection.entries[activeCollectionKey]
      : null

  const topToggleKeys = new Set(["sound", "cooldown", "ticker"])
  const activeSettingsTarget =
    primaryCollection && activeCollectionKey && isPlainObject(activeCollectionObj)
      ? {
          obj: activeCollectionObj,
          prefix: [primaryCollection.key, activeCollectionKey] as PathSegment[],
        }
      : isPlainObject(configNode)
        ? { obj: configNode, prefix: [] as PathSegment[] }
        : null

  const topSoundRaw =
    activeSettingsTarget && isPlainObject(activeSettingsTarget.obj.sound)
      ? activeSettingsTarget.obj.sound
      : null
  const topCooldownRaw =
    activeSettingsTarget && isPlainObject(activeSettingsTarget.obj.cooldown)
      ? activeSettingsTarget.obj.cooldown
      : null
  const topTickerRaw =
    activeSettingsTarget && isPlainObject(activeSettingsTarget.obj.ticker)
      ? activeSettingsTarget.obj.ticker
      : null

  const hasMainParams =
    Boolean(activeSettingsTarget) &&
    Object.keys(activeSettingsTarget!.obj).some(
      (k) =>
        k !== "enable" &&
        !topToggleKeys.has(k) &&
        !(isEmbeddedDb && SQL_SERVER_ONLY_FIELDS.has(k))
    )

  const extraTopConfigKeys =
    primaryCollection && isPlainObject(configNode)
      ? Object.keys(configNode).filter(
          (k) => k !== "enable" && k !== primaryCollection.key
        )
      : []

  const soundPerm = permItems.find(
    (p) => p.segments[p.segments.length - 1] === "sound"
  )
  const cooldownPerm = permItems.find(
    (p) => p.segments[p.segments.length - 1] === "cooldown_bypass"
  )
  const remainingPerms = permItems.filter((p) => {
    if (topSoundRaw && soundPerm && p === soundPerm) return false
    if (topCooldownRaw && cooldownPerm && p === cooldownPerm) return false
    return true
  })

  const hasInspectorContent = Boolean(
    (primaryCollection &&
      activeCollectionKey &&
      Object.keys(primaryCollection.entries).length > 1) ||
      hasMainParams ||
      extraTopConfigKeys.length > 0 ||
      topCooldownRaw ||
      topTickerRaw ||
      topSoundRaw ||
      remainingPerms.length > 0
  )

  const selectMessage = (nextId: string) => {
    setSelectedLocId(nextId)
    const picked = locItems.find((i) => i.id === nextId)
    if (picked && def.altPreviewKind === "kick") {
      setUseAltPreview(
        picked.segments.some(
          (s) => typeof s === "string" && s.includes("person")
        )
      )
    }
  }

  const inspectorNode = hasInspectorContent ? (
    <>
      {primaryCollection &&
        activeCollectionKey &&
        Object.keys(primaryCollection.entries).length > 1 && (
          <InspectorSection title={t("smartModuleView.settingsGroup")}>
            <EditorSelect
              ariaLabel={t("smartModuleView.selectSettingsGroup")}
              value={activeCollectionKey}
              options={Object.keys(primaryCollection.entries).map((k) => ({
                value: k,
                label:
                  (isEn ? CACHE_TYPE_LABELS_EN[k] : CACHE_TYPE_LABELS[k]) ??
                  humanizeKey(k, locale),
              }))}
              onChange={setSelectedSubItem}
            />
          </InspectorSection>
        )}

      {(hasMainParams || extraTopConfigKeys.length > 0) &&
        activeSettingsTarget && (
          <InspectorSection title={t("common.settings")}>
            {renderSmartFields(
              activeSettingsTarget.obj,
              activeSettingsTarget.prefix,
              topToggleKeys
            )}
            {extraTopConfigKeys.length > 0 &&
              isPlainObject(configNode) &&
              renderSmartFields(
                configNode,
                [],
                new Set([primaryCollection!.key])
              )}
          </InspectorSection>
        )}

      {topCooldownRaw && activeSettingsTarget && (
        <InspectorSection
          title={t("common.cooldown")}
          checked={Boolean(topCooldownRaw.enable)}
          onCheckedChange={(c) =>
            updateConfigSegments([...activeSettingsTarget.prefix, "cooldown"], {
              ...topCooldownRaw,
              enable: c,
              duration: Number(topCooldownRaw.duration ?? 60),
            })
          }
        >
          <EditorSliderField
            label={t("common.duration")}
            displayValue={formatTicksHuman(
              Number(topCooldownRaw.duration ?? 60),
              locale
            )}
            min={5}
            max={1200}
            step={5}
            value={Math.min(1200, Number(topCooldownRaw.duration ?? 60))}
            onValueChange={(n) =>
              updateConfigSegments(
                [...activeSettingsTarget.prefix, "cooldown"],
                { ...topCooldownRaw, enable: true, duration: n }
              )
            }
          />
          {cooldownPerm && (
            <PermissionPicker
              label={t("common.bypassPermission")}
              value={cooldownPerm.entry}
              onChange={(next) => updatePermEntry(cooldownPerm.segments, next)}
            />
          )}
        </InspectorSection>
      )}

      {topTickerRaw && activeSettingsTarget && (
        <InspectorSection
          title={t("common.refresh")}
          checked={Boolean(topTickerRaw.enable)}
          onCheckedChange={(c) =>
            updateConfigSegments([...activeSettingsTarget.prefix, "ticker"], {
              ...topTickerRaw,
              enable: c,
              period: Number(topTickerRaw.period ?? 60),
            })
          }
        >
          <EditorSliderField
            label={t("common.interval")}
            displayValue={formatTicksHuman(Number(topTickerRaw.period ?? 60), locale)}
            min={5}
            max={1200}
            step={5}
            value={Math.min(1200, Number(topTickerRaw.period ?? 60))}
            onValueChange={(n) =>
              updateConfigSegments([...activeSettingsTarget.prefix, "ticker"], {
                ...topTickerRaw,
                enable: true,
                period: n,
              })
            }
          />
        </InspectorSection>
      )}

      {topSoundRaw && activeSettingsTarget && (
        <SoundPicker
          asInspectorSection
          value={parseSound(topSoundRaw)}
          onChange={(next) =>
            updateConfigSegments(
              [...activeSettingsTarget.prefix, "sound"],
              serializeSound(next)
            )
          }
        >
          {soundPerm && (
            <PermissionPicker
              label={t("common.soundPermission")}
              value={soundPerm.entry}
              onChange={(next) => updatePermEntry(soundPerm.segments, next)}
            />
          )}
        </SoundPicker>
      )}

      {remainingPerms.length > 0 && (
        <InspectorSection title={t("common.permissions")}>
          {remainingPerms.map((p) => (
            <PermissionPicker
              key={p.segments.join(".") || "main"}
              label={p.label}
              value={p.entry}
              onChange={(next) => updatePermEntry(p.segments, next)}
            />
          ))}
        </InspectorSection>
      )}

      {isVanillaModule && (
        <InspectorSection
          title={t("smartModuleView.ruleGroups")}
          action={
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="gap-1.5"
              onClick={() => setAddingVanillaRule(true)}
            >
              <Plus className="size-3.5" />
              {t("smartModuleView.group")}
            </Button>
          }
        >
          {vanillaRules.length > 0 && activeVanillaRule && (() => {
            const ruleKeys = Array.isArray(activeVanillaRule.translation_keys)
              ? activeVanillaRule.translation_keys.map(String)
              : []
            const patchActiveRule = (patch: JsonRecord) => {
              const next = vanillaRules.map((r, i) =>
                i === safeVanillaRuleIdx ? { ...r, ...patch } : r
              )
              updateVanillaRules(next)
            }
            const addKeyToRule = () => {
              const clean = newVanillaRuleKey.trim()
              if (!clean || ruleKeys.includes(clean)) return
              patchActiveRule({ translation_keys: [...ruleKeys, clean] })
              setNewVanillaRuleKey("")
            }
            return (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <EditorSelect
                      ariaLabel={t("smartModuleView.ruleGroup")}
                      value={String(safeVanillaRuleIdx)}
                      options={vanillaRules.map((r, idx) => ({
                        value: String(idx),
                        label: formatVanillaRuleLabel(r, idx),
                      }))}
                      onChange={(nextIdx) =>
                        setSelectedVanillaRuleIdx(Number(nextIdx))
                      }
                    />
                  </div>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    className="shrink-0 text-muted-foreground hover:text-destructive"
                    aria-label={t("smartModuleView.deleteRuleGroup")}
                    onClick={() => {
                      const next = vanillaRules.filter(
                        (_, i) => i !== safeVanillaRuleIdx
                      )
                      updateVanillaRules(next)
                      setSelectedVanillaRuleIdx(
                        Math.max(0, safeVanillaRuleIdx - 1)
                      )
                    }}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>

                <Field>
                  <FieldLabel>{t("smartModuleView.groupName")}</FieldLabel>
                  <Input
                    value={String(activeVanillaRule.name ?? "")}
                    onChange={(e) => patchActiveRule({ name: e.target.value })}
                    placeholder="DEATH, SLEEP, CUSTOM"
                    className="font-mono text-sm"
                  />
                </Field>

                <DestinationPicker
                  value={parseDestination(activeVanillaRule.destination)}
                  onChange={(next) =>
                    patchActiveRule({ destination: serializeDestination(next) })
                  }
                />

                <RangePicker
                  value={parseRange(activeVanillaRule.range ?? "PLAYER")}
                  onChange={(next) =>
                    patchActiveRule({ range: serializeRange(next) })
                  }
                />

                <EditorCheckbox
                  label={t("smartModuleView.broadcastToAllPlayers")}
                  checked={Boolean(activeVanillaRule.multi_message)}
                  onCheckedChange={(checked) =>
                    patchActiveRule({ multi_message: checked })
                  }
                />

                <SoundPicker
                  value={parseSound(activeVanillaRule.sound)}
                  onChange={(next) =>
                    patchActiveRule({ sound: serializeSound(next) })
                  }
                />

                <Field>
                  <div className="flex items-center justify-between gap-2">
                    <FieldLabel>{t("smartModuleView.translationKeys")}</FieldLabel>
                    <span className="text-xs text-muted-foreground">
                      {t("smartModuleView.items", { ruleKeysCount: ruleKeys.length })}
                    </span>
                  </div>
                  {ruleKeys.length > 0 && (
                    <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto rounded-lg border border-border/50 bg-background/40 p-2">
                      {ruleKeys.map((rk, rIdx) => (
                        <span
                          key={`${rk}-${rIdx}`}
                          className="inline-flex items-center gap-1 rounded-md border border-border/70 bg-muted/50 px-2 py-0.5 font-mono text-xs"
                        >
                          <span className="max-w-44 truncate">{rk}</span>
                          <button
                            type="button"
                            aria-label={t("smartModuleView.remove", { rk })}
                            className="cursor-pointer opacity-60 hover:opacity-100"
                            onClick={() =>
                              patchActiveRule({
                                translation_keys: ruleKeys.filter(
                                  (_, idx) => idx !== rIdx
                                ),
                              })
                            }
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center gap-2 pt-0.5">
                    <Input
                      value={newVanillaRuleKey}
                      onChange={(e) => setNewVanillaRuleKey(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault()
                          addKeyToRule()
                        }
                      }}
                      placeholder="death.attack.custom"
                      className="min-w-0 flex-1 font-mono text-sm"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={addKeyToRule}
                    >
                      <Plus className="size-4" />
                    </Button>
                  </div>
                </Field>
              </div>
            )
          })()}

          {vanillaRules.length === 0 && (
            <p className="text-sm text-muted-foreground">
              {t("smartModuleView.noRuleGroupsYetClick")}
            </p>
          )}
        </InspectorSection>
      )}

      {def.id === "cfg:language" && (
        <InspectorSection
          title={t("smartModuleView.localizations")}
          action={
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="gap-1.5"
              onClick={() => setAddingLanguage(true)}
            >
              <Plus className="size-3.5" />
              {t("smartModuleView.addLanguage")}
            </Button>
          }
        >
          <div className="space-y-2">
            {availableLocales.map((code) => {
              const currentDefault = String(getAtPath(configNode, "type") ?? "")
              const isDefault = currentDefault === code
              const friendly = KNOWN_LOCALE_LABELS[code.toLowerCase()]
              return (
                <div
                  key={code}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-background/60 px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium text-foreground">
                        {friendly ?? code}
                      </span>
                      <span className="font-mono text-xs text-muted-foreground">
                        {code}
                      </span>
                      {isDefault && (
                        <span className="rounded bg-primary/15 px-1.5 py-0.5 text-xs font-medium text-primary">
                          {t("smartModuleView.default")}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {!isDefault && (
                      <Button
                        type="button"
                        size="xs"
                        variant="ghost"
                        className="text-xs text-muted-foreground hover:text-foreground"
                        onClick={() => updateConfigSegments(["type"], code)}
                      >
                        {t("smartModuleView.setAsDefault")}
                      </Button>
                    )}
                    {availableLocales.length > 1 && (
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="ghost"
                        className="text-muted-foreground hover:text-destructive"
                        aria-label={t("smartModuleView.deleteLanguage", { code })}
                        onClick={() => {
                          onUpdateBundle((prev) => {
                            const nextLocs = { ...prev.localizations }
                            delete nextLocs[code]
                            const fallbackLocale =
                              Object.keys(nextLocs)[0] ?? "en_us"
                            const curType = String(
                              getAtPath(prev.config, "language.type") ?? ""
                            )
                            return {
                              ...prev,
                              config:
                                curType === code
                                  ? setAtSegments(
                                      prev.config,
                                      ["language", "type"],
                                      fallbackLocale
                                    )
                                  : prev.config,
                              localizations: nextLocs,
                            }
                          })
                        }}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          <CreateEntityDialog
            open={addingLanguage}
            onOpenChange={setAddingLanguage}
            title={t("smartModuleView.addLanguage")}
            description={t("smartModuleView.createsANewLocalizationsYml")}
            fields={[
              {
                key: "code",
                label: t("smartModuleView.languageCode"),
                placeholder: "uk_ua, de_de, pl_pl, custom",
                mono: true,
                required: true,
              },
              {
                key: "base",
                label: t("smartModuleView.copyMessagesFrom"),
                defaultValue: availableLocales.includes(defaultConfigLang)
                  ? defaultConfigLang
                  : (availableLocales[0] ?? "en_us"),
                options: availableLocales.map((code) => ({
                  value: code,
                  label: formatLocaleLabel(code),
                })),
              },
            ]}
            submitLabel={t("common.add")}
            onSubmit={(vals) => {
              const cleanCode = sanitizeConfigKey(
                (vals.code ?? "").trim().replace(/\.yml$/i, ""),
                { allowHyphen: true }
              )
              if (!cleanCode || cleanCode in bundle.localizations) {
                return false
              }
              const baseCode = vals.base || availableLocales[0] || "ru_ru"
              onUpdateBundle((prev) => {
                const sourceLoc =
                  prev.localizations[baseCode] ??
                  Object.values(prev.localizations)[0] ??
                  {}
                const cloned = JSON.parse(JSON.stringify(sourceLoc)) as JsonRecord
                return {
                  ...prev,
                  localizations: {
                    ...prev.localizations,
                    [cleanCode]: cloned,
                  },
                }
              })
              return true
            }}
          />
        </InspectorSection>
      )}
    </>
  ) : undefined

  const usesDirectChatCanvas =
    def.previewKind !== "none" &&
    def.previewKind !== "kick" &&
    def.previewKind !== "tab" &&
    def.previewKind !== "sidebar" &&
    def.previewKind !== "motd" &&
    def.previewKind !== "bubble" &&
    def.previewKind !== "nameplate" &&
    def.previewKind !== "rightclick" &&
    def.previewKind !== "animation" &&
    def.previewKind !== "object" &&
    def.previewKind !== "book" &&
    def.previewKind !== "sign" &&
    def.previewKind !== "anvil" &&
    def.previewKind !== "brand" &&
    def.previewKind !== "serverlink" &&
    def.previewKind !== "telegram" &&
    def.previewKind !== "twitch" &&
    !isKickVariant &&
    (() => {
      const destType =
        findDestinationDeep(activeCollectionObj ?? configNode)?.type ?? "CHAT"
      if (destType === "CHAT") return true
      if (
        destType === "TITLE" ||
        destType === "SUBTITLE" ||
        destType === "ACTION_BAR" ||
        destType === "BOSS_BAR" ||
        destType === "TOAST"
      ) {
        const destCount = locItems.filter((item) => {
          const leaf = String(item.segments[item.segments.length - 1] ?? "")
          if (def.id === "fmt:mention") return leaf === "person"
          if (def.id === "msg:afk") return leaf !== "suffix"
          if (def.id === "cmd:tell" || def.id === "cmd:reply") {
            return leaf === "sender" || leaf === "receiver"
          }
          return leaf === "format" || leaf.startsWith("format_")
        }).length
        return destCount === 1
      }
      return false
    })() &&
    (locItems.length >= 2 || isVanillaModule)

  const hasLargeLocSearch = Boolean(
    previewNode && (isVanillaModule || rawLocItems.length > 30)
  )

  const isBrandWithFrames = Boolean(
    def.previewKind === "brand" && valuesArrayLoc && valuesArrayLoc.length > 0
  )
  const isNameplateWithLines = Boolean(
    def.previewKind === "nameplate" && valuesArrayLoc && valuesArrayLoc.length > 0
  )
  const safeValuesIdx =
    valuesArrayLoc && valuesArrayLoc.length > 0
      ? Math.min(selectedValuesIdx, valuesArrayLoc.length - 1)
      : 0

  const updateValuesArray = (next: string[]) => {
    if (!def.localizationPath) return
    const baseSegs = def.localizationPath.split(".")
    onUpdateBundle((prev) => ({
      ...prev,
      localizations: {
        ...prev.localizations,
        [previewLang]: setAtSegments(
          prev.localizations[previewLang],
          [...baseSegs, "values"],
          next
        ),
      },
    }))
  }
  const valuesListDnd = useDragReorder(
    valuesArrayLoc && valuesArrayLoc.length > 1
      ? (fromIdx, toIdx) =>
          updateValuesArray(reorderArray(valuesArrayLoc, fromIdx, toIdx))
      : undefined
  )

  const isSettingsOnlyCenter = Boolean(
    !previewNode &&
      !activeLocItem &&
      !valuesArrayLoc &&
      !reasonsLocObj &&
      hasInspectorContent
  )

  const suppressKickTabs = Boolean(isKickVariant && locItems.length >= 2)

  return (
    <ModuleWorkspace
      header={
        <ModulePageHeader
          title={def.title}
          description={def.description}
          docsHref={def.docsHref}
          enabled={hasEnableToggle ? isEnabled : undefined}
          onToggleEnabled={
            hasEnableToggle
              ? (c) => updateConfigSegments(["enable"], c)
              : undefined
          }
        />
      }
      previewTabs={
        answersArrayLoc
          ? [
              { id: "format", label: t("smartModuleView.format") },
              { id: "answers", label: t("smartModuleView.answers") },
            ]
          : isBrandWithFrames && valuesArrayLoc
            ? valuesArrayLoc.map((_, idx) => ({
                id: String(idx),
                label: t("common.frame", { value: idx + 1 }),
              }))
            : previewNode &&
                locItems.length > 1 &&
                !usesDirectChatCanvas &&
                !hasLargeLocSearch &&
                !suppressKickTabs
              ? locItems.map((item) => ({ id: item.id, label: item.label }))
              : undefined
      }
      activePreviewTab={
        answersArrayLoc
          ? answersTab
          : isBrandWithFrames
            ? String(safeValuesIdx)
            : activeLocItem?.id
      }
      onSelectPreviewTab={(id) => {
        if (answersArrayLoc) {
          setAnswersTab(id as "format" | "answers")
        } else if (isBrandWithFrames) {
          setSelectedValuesIdx(Number(id))
        } else {
          selectMessage(id)
        }
      }}
      previewTitle={
        def.id === "cfg:logger"
          ? t("smartModuleView.serverConsoleAnsi")
          : isNameplateWithLines
            ? t("common.nameplate")
            : previewNode &&
                !answersArrayLoc &&
                !isBrandWithFrames &&
                (locItems.length <= 1 ||
                  usesDirectChatCanvas ||
                  hasLargeLocSearch ||
                  suppressKickTabs)
              ? (activeLocItem?.label ?? t("smartModuleView.inGamePreview"))
              : undefined
      }
      previewAction={
        previewNode &&
        (allLocItems.length > 0 ||
          def.altPreviewKind ||
          def.previewKind === "anvil" ||
          def.previewKind === "book" ||
          def.previewKind === "sign") ? (
          <LocaleSwitcher value={previewLang} onChange={setPreviewLang} availableLocales={availableLocales} />
        ) : undefined
      }
      preview={previewNode}
      previewFooter={
        def.id === "cfg:logger" && isPlainObject(configNode) ? (
          (() => {
            const descLines = Array.isArray(configNode.description)
              ? configNode.description.map(String)
              : []
            const filterLines = Array.isArray(configNode.filter)
              ? configNode.filter.map(String)
              : []
            return (
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-foreground">
                      {t("common.description")}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {descLines.length} {t("smartModuleView.lines2")}
                    </span>
                  </div>
                  <Textarea
                    rows={Math.max(6, Math.min(12, descLines.length || 9))}
                    wrap="off"
                    value={descLines.join("\n")}
                    onChange={(e) =>
                      updateConfigSegments(
                        ["description"],
                        e.target.value.split(/\r?\n/)
                      )
                    }
                    className="fp-scroll overflow-x-auto font-mono text-xs leading-relaxed whitespace-pre"
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-foreground">
                      {t("smartModuleView.filter")}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {filterLines.length} {t("smartModuleView.lines2")}
                    </span>
                  </div>
                  <Textarea
                    rows={Math.max(4, Math.min(10, filterLines.length || 6))}
                    wrap="off"
                    value={filterLines.join("\n")}
                    onChange={(e) =>
                      updateConfigSegments(
                        ["filter"],
                        e.target.value.split(/\r?\n/)
                      )
                    }
                    className="fp-scroll overflow-x-auto font-mono text-xs leading-relaxed whitespace-pre"
                  />
                </div>
              </div>
            )
          })()
        ) : def.previewKind === "sign" ? (
          <div className="space-y-1.5">
            <Textarea
              rows={4}
              value={customSample}
              onChange={(e) => {
                const lines = e.target.value.split(/\r?\n/)
                setCustomSample(lines.slice(0, 4).join("\n"))
              }}
              placeholder={t("smartModuleView.line1Line2Line")}
              className="resize-none font-mono text-sm leading-relaxed"
            />
            <p className="text-sm text-muted-foreground">
              {t("smartModuleView.pressEnterForTheNext")}
            </p>
          </div>
        ) : def.previewKind === "book" ? (
          <Textarea
            rows={4}
            value={customSample}
            onChange={(e) => setCustomSample(e.target.value)}
            placeholder={t("smartModuleView.enterBookText")}
            className="resize-none font-mono text-sm leading-relaxed"
          />
        ) : answersArrayLoc && answersTab === "answers" ? (
          <MiniMessageField
            label={t("smartModuleView.answer", { value: safeAnswerIdx + 1 })}
            rows={2}
            value={answersArrayLoc[safeAnswerIdx] ?? ""}
            onChange={(nextVal) => {
              const copy = [...answersArrayLoc]
              copy[safeAnswerIdx] = nextVal
              updateAnswersArray(copy)
            }}
          />
        ) : (isNameplateWithLines || isBrandWithFrames) && valuesArrayLoc ? (
          <div className="space-y-2.5">
            {isNameplateWithLines && valuesArrayLoc.length > 1 && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-foreground">
                  {t("smartModuleView.line", { value: safeValuesIdx + 1 })}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    disabled={safeValuesIdx === 0}
                    aria-label={t("common.moveUp")}
                    onClick={() => {
                      const copy = [...valuesArrayLoc]
                      ;[copy[safeValuesIdx - 1], copy[safeValuesIdx]] = [
                        copy[safeValuesIdx],
                        copy[safeValuesIdx - 1],
                      ]
                      updateValuesArray(copy)
                      setSelectedValuesIdx(safeValuesIdx - 1)
                    }}
                  >
                    <ArrowUp className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    disabled={safeValuesIdx === valuesArrayLoc.length - 1}
                    aria-label={t("common.moveDown")}
                    onClick={() => {
                      const copy = [...valuesArrayLoc]
                      ;[copy[safeValuesIdx + 1], copy[safeValuesIdx]] = [
                        copy[safeValuesIdx],
                        copy[safeValuesIdx + 1],
                      ]
                      updateValuesArray(copy)
                      setSelectedValuesIdx(safeValuesIdx + 1)
                    }}
                  >
                    <ArrowDown className="size-3.5" />
                  </Button>
                </div>
              </div>
            )}
            <MiniMessageField
              rows={2}
              value={valuesArrayLoc[safeValuesIdx] ?? ""}
              onChange={(nextVal) => {
                const copy = [...valuesArrayLoc]
                copy[safeValuesIdx] = nextVal
                updateValuesArray(copy)
              }}
            />
          </div>
        ) : needsSampleInput ||
          def.id === "fmt:fixation" ||
          activeLocItem ||
          hasLargeLocSearch ? (
          <div className="space-y-3">
            {hasLargeLocSearch && (
              <Input
                value={locSearchQuery}
                onChange={(e) => setLocSearchQuery(e.target.value)}
                placeholder={t("smartModuleView.searchMessageByTextOr")}
                className="text-sm"
              />
            )}
            {(needsSampleInput || def.id === "fmt:fixation") && (
              <Input
                value={customSample}
                onChange={(e) => setCustomSample(e.target.value)}
                placeholder={t("smartModuleView.sampleTextForPreview")}
                className="text-sm"
              />
            )}
            {activeLocItem && (
              <MiniMessageField
                label={hasLargeLocSearch ? activeLocItem.label : undefined}
                rows={3}
                value={activeLocItem.value}
                onChange={(next) => updateLocValue(activeLocItem, next)}
              />
            )}
          </div>
        ) : undefined
      }
      inspector={isSettingsOnlyCenter ? undefined : inspectorNode}
    >
      {isSettingsOnlyCenter && inspectorNode && (
        <div className="divide-y divide-border/50 overflow-hidden rounded-xl border border-border/60 bg-card/30">
          {inspectorNode}
        </div>
      )}

      {isSpyModule &&
        (() => {
          const updateSpyCategory = (
            catKey: "command" | "action",
            nextList: string[]
          ) => {
            updateConfigSegments(["categories", catKey], nextList)
          }

          const updateSpyActionLabel = (
            key: string,
            val: string | undefined
          ) => {
            if (!def.localizationPath) return
            const baseSegs = def.localizationPath.split(".")
            onUpdateBundle((prev) => ({
              ...prev,
              localizations: {
                ...prev.localizations,
                [previewLang]: setAtSegments(
                  prev.localizations[previewLang],
                  [...baseSegs, "actions", key],
                  val
                ),
              },
            }))
          }

          const chatTypesRaw = getAtPath(bundle.message, "chat.types")
          const chatChannelNames = isPlainObject(chatTypesRaw)
            ? Object.keys(chatTypesRaw)
            : ["local", "global"]

          const builtinActions: Array<{
            key: string
            ru: string
            en: string
            defaultRu: string
            defaultEn: string
          }> = [
            {
              key: "anvil",
              ru: "Наковальня",
              en: "Anvil",
              defaultRu: "название предмета",
              defaultEn: "item name",
            },
            {
              key: "book",
              ru: "Книги",
              en: "Books",
              defaultRu: "текст книги",
              defaultEn: "book text",
            },
            {
              key: "sign",
              ru: "Таблички",
              en: "Signs",
              defaultRu: "текст таблички",
              defaultEn: "sign text",
            },
            {
              key: "chat",
              ru: "Ванильный чат",
              en: "Vanilla chat",
              defaultRu: "чат",
              defaultEn: "chat",
            },
            ...chatChannelNames.map((ch) => ({
              key: ch,
              ru:
                ch === "local"
                  ? "Локальный чат"
                  : ch === "global"
                    ? "Глобальный чат"
                    : `Чат «${ch}»`,
              en:
                ch === "local"
                  ? "Local chat"
                  : ch === "global"
                    ? "Global chat"
                    : `Chat "${ch}"`,
              defaultRu:
                ch === "local"
                  ? "локальный чат"
                  : ch === "global"
                    ? "глобальный чат"
                    : ch,
              defaultEn:
                ch === "local"
                  ? "local chat"
                  : ch === "global"
                    ? "global chat"
                    : ch,
            })),
          ]

          const toggleSpyAction = (
            key: string,
            defaultRu?: string,
            defaultEn?: string
          ) => {
            if (spyActionList.includes(key)) {
              updateSpyCategory(
                "action",
                spyActionList.filter((x) => x !== key)
              )
            } else {
              updateSpyCategory("action", [...spyActionList, key])
              setSpyPreviewKey(key)
              if (
                defaultRu &&
                defaultEn &&
                typeof spyActionsLoc[key] !== "string"
              ) {
                updateSpyActionLabel(
                  key,
                  previewLang.startsWith("en") ? defaultEn : defaultRu
                )
              }
            }
          }

          const addSpyCommand = () => {
            const clean = spyNewCmd
              .trim()
              .replace(/^\/+/, "")
              .toLowerCase()
              .replace(/\s+/g, "")
            if (!clean) return
            if (!spyCommandList.includes(clean)) {
              updateSpyCategory("command", [...spyCommandList, clean])
            }
            const labelTrim = spyNewCmdLabel.trim()
            if (labelTrim) {
              updateSpyActionLabel(clean, labelTrim)
            }
            setSpyPreviewKey(clean)
            setSpyNewCmd("")
            setSpyNewCmdLabel("")
          }

          const addCustomSpyAction = () => {
            const clean = spyNewAction.trim().toLowerCase().replace(/\s+/g, "_")
            if (!clean) return
            if (!spyActionList.includes(clean)) {
              updateSpyCategory("action", [...spyActionList, clean])
            }
            setSpyPreviewKey(clean)
            setSpyNewAction("")
          }

          return (
            <div className="space-y-4">
              <div className="space-y-3 rounded-xl border border-border/60 bg-card/30 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-medium text-foreground">
                      {t("smartModuleView.trackedActionsAndChats")}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t("smartModuleView.chooseWhichPlayerActionsTo")}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-muted-foreground">
                    {spyActionList.length}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {builtinActions.map((item) => {
                    const active = spyActionList.includes(item.key)
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() =>
                          toggleSpyAction(item.key, item.defaultRu, item.defaultEn)
                        }
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                          active
                            ? "border-primary/60 bg-primary/15 text-foreground"
                            : "border-border/70 bg-background/40 text-muted-foreground hover:border-border hover:text-foreground"
                        }`}
                      >
                        <span
                          className={`size-1.5 rounded-full ${
                            active ? "bg-primary" : "bg-muted-foreground/40"
                          }`}
                        />
                        <span>{isEn ? item.en : item.ru}</span>
                        <span className="font-mono text-[11px] opacity-60">
                          {item.key}
                        </span>
                      </button>
                    )
                  })}
                </div>

                {spyActionList.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {spyActionList.map((actKey) => (
                      <div
                        key={actKey}
                        className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 transition-colors ${
                          spyPreviewKey === actKey
                            ? "border-primary/50 bg-primary/5"
                            : "border-border/60 bg-background/40"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSpyPreviewKey(actKey)}
                          className="w-28 shrink-0 truncate text-left font-mono text-xs font-medium text-foreground hover:text-primary"
                        >
                          {actKey}
                        </button>
                        <span className="text-xs text-muted-foreground">→</span>
                        <Input
                          value={
                            typeof spyActionsLoc[actKey] === "string"
                              ? String(spyActionsLoc[actKey])
                              : ""
                          }
                          onFocus={() => setSpyPreviewKey(actKey)}
                          onChange={(e) =>
                            updateSpyActionLabel(
                              actKey,
                              e.target.value || undefined
                            )
                          }
                          placeholder={t("smartModuleView.logLabelDefault2", { actKey })}
                          className="h-8 flex-1 text-sm"
                        />
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          className="shrink-0 text-muted-foreground hover:text-destructive"
                          aria-label={t("smartModuleView.stopTracking")}
                          onClick={() => toggleSpyAction(actKey)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                <form
                  className="flex gap-2 pt-1"
                  onSubmit={(e) => {
                    e.preventDefault()
                    addCustomSpyAction()
                  }}
                >
                  <Input
                    value={spyNewAction}
                    onChange={(e) => setSpyNewAction(e.target.value)}
                    placeholder={t("smartModuleView.customChatOrActionKey")}
                    className="h-8 flex-1 font-mono text-xs"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    variant="outline"
                    disabled={!spyNewAction.trim()}
                    className="h-8"
                  >
                    <Plus className="size-3.5" />
                    {t("common.add")}
                  </Button>
                </form>
              </div>

              <div className="space-y-3 rounded-xl border border-border/60 bg-card/30 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-medium text-foreground">
                      {t("smartModuleView.trackedCommands")}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t("smartModuleView.commandsMonitoredBySpyMode")}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-muted-foreground">
                    {spyCommandList.length}
                  </span>
                </div>

                {spyCommandList.length > 0 && (
                  <div className="space-y-1.5">
                    {spyCommandList.map((cmdKey) => (
                      <div
                        key={cmdKey}
                        className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 transition-colors ${
                          spyPreviewKey === cmdKey
                            ? "border-primary/50 bg-primary/5"
                            : "border-border/60 bg-background/40"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSpyPreviewKey(cmdKey)}
                          className="w-28 shrink-0 truncate text-left font-mono text-xs font-medium text-foreground hover:text-primary"
                        >
                          /{cmdKey}
                        </button>
                        <span className="text-xs text-muted-foreground">→</span>
                        <Input
                          value={
                            typeof spyActionsLoc[cmdKey] === "string"
                              ? String(spyActionsLoc[cmdKey])
                              : ""
                          }
                          onFocus={() => setSpyPreviewKey(cmdKey)}
                          onChange={(e) =>
                            updateSpyActionLabel(
                              cmdKey,
                              e.target.value || undefined
                            )
                          }
                          placeholder={t("smartModuleView.logLabelDefault", { cmdKey })}
                          className="h-8 flex-1 text-sm"
                        />
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          className="shrink-0 text-muted-foreground hover:text-destructive"
                          aria-label={t("smartModuleView.removeCommand")}
                          onClick={() =>
                            updateSpyCategory(
                              "command",
                              spyCommandList.filter((x) => x !== cmdKey)
                            )
                          }
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                <form
                  className="flex flex-col gap-2 pt-1 sm:flex-row"
                  onSubmit={(e) => {
                    e.preventDefault()
                    addSpyCommand()
                  }}
                >
                  <Input
                    value={spyNewCmd}
                    onChange={(e) => setSpyNewCmd(e.target.value)}
                    placeholder={t("smartModuleView.commandEGHelpop")}
                    className="h-8 font-mono text-xs sm:w-44"
                  />
                  <Input
                    value={spyNewCmdLabel}
                    onChange={(e) => setSpyNewCmdLabel(e.target.value)}
                    placeholder={t("smartModuleView.logLabelOptional")}
                    className="h-8 flex-1 text-xs"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    variant="outline"
                    disabled={!spyNewCmd.trim()}
                    className="h-8 shrink-0"
                  >
                    <Plus className="size-3.5" />
                    {t("common.add")}
                  </Button>
                </form>
              </div>
            </div>
          )
        })()}

      {isDiceModule &&
        def.localizationPath &&
        (() => {
          const baseSegs = def.localizationPath.split(".")
          const minVal = isPlainObject(configNode)
            ? Math.floor(Number(configNode.min ?? 1))
            : 1
          const maxVal = isPlainObject(configNode)
            ? Math.floor(Number(configNode.max ?? 6))
            : 6
          const faceKeys = Object.keys(diceSymbolsLoc).sort((a, b) => {
            const na = Number(a)
            const nb = Number(b)
            if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb
            return a.localeCompare(b)
          })
          const missingFaces: number[] = []
          if (
            !Number.isNaN(minVal) &&
            !Number.isNaN(maxVal) &&
            maxVal >= minVal &&
            maxVal - minVal <= 100
          ) {
            for (let n = minVal; n <= maxVal; n++) {
              if (!(String(n) in diceSymbolsLoc)) missingFaces.push(n)
            }
          }
          const highestNumeric = faceKeys.reduce((acc, k) => {
            const n = Number(k)
            return !Number.isNaN(n) ? Math.max(acc, n) : acc
          }, Math.max(0, minVal - 1))
          const suggestedNextKey = String(
            missingFaces[0] ?? highestNumeric + 1
          )

          const setDiceSymbol = (
            key: string,
            val: string | undefined,
            allLocales = false
          ) => {
            onUpdateBundle((prev) => {
              if (allLocales) {
                const nextLocs: PulseConfigBundle["localizations"] = {
                  ...prev.localizations,
                }
                for (const locKey of Object.keys(nextLocs)) {
                  nextLocs[locKey] = setAtSegments(
                    nextLocs[locKey],
                    [...baseSegs, "symbols", key],
                    val
                  )
                }
                return { ...prev, localizations: nextLocs }
              }
              return {
                ...prev,
                localizations: {
                  ...prev.localizations,
                  [previewLang]: setAtSegments(
                    prev.localizations[previewLang],
                    [...baseSegs, "symbols", key],
                    val
                  ),
                },
              }
            })
          }

          const addMissingDiceFaces = () => {
            if (missingFaces.length === 0) return
            onUpdateBundle((prev) => {
              const nextLocs: PulseConfigBundle["localizations"] = {
                ...prev.localizations,
              }
              for (const locKey of Object.keys(nextLocs)) {
                let updated = nextLocs[locKey]
                for (const n of missingFaces) {
                  const existing = getAtSegments(updated, [
                    ...baseSegs,
                    "symbols",
                    String(n),
                  ])
                  if (existing === undefined) {
                    updated = setAtSegments(
                      updated,
                      [...baseSegs, "symbols", String(n)],
                      String(n)
                    )
                  }
                }
                nextLocs[locKey] = updated
              }
              return { ...prev, localizations: nextLocs }
            })
            setDicePreviewKey(String(missingFaces[0]))
          }

          const addCustomDiceFace = () => {
            const key = (diceNewKey.trim() || suggestedNextKey).replace(
              /\s+/g,
              ""
            )
            if (!key) return
            const sym = diceNewSym.trim() || key
            setDiceSymbol(key, sym, true)
            setDicePreviewKey(key)
            setDiceNewKey("")
            setDiceNewSym("")
          }

          return (
            <div className="space-y-3 rounded-xl border border-border/60 bg-card/30 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-medium text-foreground">
                    {t("smartModuleView.diceFacesSymbols")}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {t("smartModuleView.symbolOrTextRenderedFor", { minVal, maxVal })}
                  </p>
                </div>
                <span className="font-mono text-xs text-muted-foreground">
                  {faceKeys.length}
                </span>
              </div>

              {missingFaces.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2">
                  <span className="text-xs text-foreground">
                    {t("smartModuleView.limitGoesUpToMissing", { maxVal, value: missingFaces.slice(0, 8).join(", "), value2: missingFaces.length > 8 ? "..." : "" })}
                  </span>
                  <Button
                    type="button"
                    size="xs"
                    onClick={addMissingDiceFaces}
                  >
                    <Plus className="size-3.5" />
                    {t("smartModuleView.addMissing", { missingFacesCount: missingFaces.length })}
                  </Button>
                </div>
              )}

              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {faceKeys.map((fKey) => (
                  <div
                    key={fKey}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 transition-colors ${
                      dicePreviewKey === fKey
                        ? "border-primary/50 bg-primary/5"
                        : "border-border/60 bg-background/40"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setDicePreviewKey(fKey)}
                      className="w-10 shrink-0 text-left font-mono text-xs font-medium text-foreground hover:text-primary"
                    >
                      #{fKey}
                    </button>
                    <Input
                      value={String(diceSymbolsLoc[fKey] ?? "")}
                      onFocus={() => setDicePreviewKey(fKey)}
                      onChange={(e) => setDiceSymbol(fKey, e.target.value)}
                      className="h-8 flex-1 font-mono text-sm"
                    />
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      className="shrink-0 text-muted-foreground hover:text-destructive"
                      aria-label={t("smartModuleView.deleteFace", { fKey })}
                      onClick={() => setDiceSymbol(fKey, undefined, true)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                ))}
              </div>

              <form
                className="flex flex-col gap-2 pt-1 sm:flex-row"
                onSubmit={(e) => {
                  e.preventDefault()
                  addCustomDiceFace()
                }}
              >
                <Input
                  value={diceNewKey}
                  onChange={(e) => setDiceNewKey(e.target.value)}
                  placeholder={t("smartModuleView.numberEG", { suggestedNextKey })}
                  className="h-8 font-mono text-xs sm:w-36"
                />
                <Input
                  value={diceNewSym}
                  onChange={(e) => setDiceNewSym(e.target.value)}
                  placeholder={t("smartModuleView.symbolOrTextDefault", { suggestedNextKey })}
                  className="h-8 flex-1 font-mono text-xs"
                />
                <Button
                  type="submit"
                  size="sm"
                  variant="outline"
                  className="h-8 shrink-0"
                >
                  <Plus className="size-3.5" />
                  {t("smartModuleView.addFace")}
                </Button>
              </form>
            </div>
          )
        })()}

      {isRpsModule &&
        def.localizationPath &&
        (() => {
          const baseSegs = def.localizationPath.split(".")
          const stratKeys = Array.from(
            new Set([
              ...Object.keys(rpsStrategiesCfg),
              ...Object.keys(rpsStrategiesLoc),
            ])
          )

          const setRpsLabel = (
            key: string,
            val: string | undefined,
            allLocales = false
          ) => {
            onUpdateBundle((prev) => {
              if (allLocales) {
                const nextLocs: PulseConfigBundle["localizations"] = {
                  ...prev.localizations,
                }
                for (const locKey of Object.keys(nextLocs)) {
                  nextLocs[locKey] = setAtSegments(
                    nextLocs[locKey],
                    [...baseSegs, "strategies", key],
                    val
                  )
                }
                return { ...prev, localizations: nextLocs }
              }
              return {
                ...prev,
                localizations: {
                  ...prev.localizations,
                  [previewLang]: setAtSegments(
                    prev.localizations[previewLang],
                    [...baseSegs, "strategies", key],
                    val
                  ),
                },
              }
            })
          }

          const toggleBeats = (key: string, target: string) => {
            const cur = Array.isArray(rpsStrategiesCfg[key])
              ? (rpsStrategiesCfg[key] as unknown[]).map(String)
              : []
            const next = cur.includes(target)
              ? cur.filter((x) => x !== target)
              : [...cur, target]
            updateConfigSegments(["strategies", key], next)
          }

          const addRpsStrategy = () => {
            const cleanKey = sanitizeConfigKey(rpsNewKey, {
              allowHyphen: true,
            })
            if (!cleanKey) return
            const label = rpsNewLabel.trim() || cleanKey
            onUpdateBundle((prev) => {
              const nextLocs: PulseConfigBundle["localizations"] = {
                ...prev.localizations,
              }
              for (const locKey of Object.keys(nextLocs)) {
                nextLocs[locKey] = setAtSegments(
                  nextLocs[locKey],
                  [...baseSegs, "strategies", cleanKey],
                  label
                )
              }
              const nextCommand =
                def.configFile === "command" && def.configPath
                  ? setAtSegments(
                      prev.command,
                      [...def.configPath.split("."), "strategies", cleanKey],
                      []
                    )
                  : prev.command
              return {
                ...prev,
                command: nextCommand,
                localizations: nextLocs,
              }
            })
            setRpsNewKey("")
            setRpsNewLabel("")
          }

          const deleteRpsStrategy = (key: string) => {
            onUpdateBundle((prev) => {
              const nextLocs: PulseConfigBundle["localizations"] = {
                ...prev.localizations,
              }
              for (const locKey of Object.keys(nextLocs)) {
                nextLocs[locKey] = setAtSegments(
                  nextLocs[locKey],
                  [...baseSegs, "strategies", key],
                  undefined
                )
              }
              let nextCommand = prev.command
              if (def.configFile === "command" && def.configPath) {
                const pathSegs = def.configPath.split(".")
                nextCommand = setAtSegments(
                  nextCommand,
                  [...pathSegs, "strategies", key],
                  undefined
                )
                for (const other of stratKeys) {
                  if (other === key) continue
                  const beats = Array.isArray(rpsStrategiesCfg[other])
                    ? (rpsStrategiesCfg[other] as unknown[])
                        .map(String)
                        .filter((x) => x !== key)
                    : undefined
                  if (beats) {
                    nextCommand = setAtSegments(
                      nextCommand,
                      [...pathSegs, "strategies", other],
                      beats
                    )
                  }
                }
              }
              return {
                ...prev,
                command: nextCommand,
                localizations: nextLocs,
              }
            })
          }

          return (
            <div className="space-y-3 rounded-xl border border-border/60 bg-card/30 p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-medium text-foreground">
                    {t("smartModuleView.strategiesMoves")}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {t("smartModuleView.moveDisplayNamesAndWhich")}
                  </p>
                </div>
                <span className="font-mono text-xs text-muted-foreground">
                  {stratKeys.length}
                </span>
              </div>

              <div className="space-y-2">
                {stratKeys.map((sKey) => {
                  const beats = Array.isArray(rpsStrategiesCfg[sKey])
                    ? (rpsStrategiesCfg[sKey] as unknown[]).map(String)
                    : []
                  const others = stratKeys.filter((o) => o !== sKey)
                  return (
                    <div
                      key={sKey}
                      className="space-y-2 rounded-lg border border-border/60 bg-background/40 p-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-24 shrink-0 truncate font-mono text-xs font-medium text-foreground">
                          {sKey}
                        </span>
                        <Input
                          value={String(rpsStrategiesLoc[sKey] ?? "")}
                          onChange={(e) => setRpsLabel(sKey, e.target.value)}
                          placeholder={sKey}
                          className="h-8 flex-1 text-sm"
                        />
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          className="shrink-0 text-muted-foreground hover:text-destructive"
                          aria-label={t("smartModuleView.delete", { sKey })}
                          onClick={() => deleteRpsStrategy(sKey)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                      {others.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs text-muted-foreground">
                            {t("smartModuleView.beats")}
                          </span>
                          {others.map((oKey) => {
                            const active = beats.includes(oKey)
                            return (
                              <button
                                key={oKey}
                                type="button"
                                onClick={() => toggleBeats(sKey, oKey)}
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs transition-colors ${
                                  active
                                    ? "border-primary/60 bg-primary/15 text-foreground"
                                    : "border-border/70 text-muted-foreground hover:text-foreground"
                                }`}
                              >
                                <span
                                  className={`size-1.5 rounded-full ${
                                    active
                                      ? "bg-primary"
                                      : "bg-muted-foreground/40"
                                  }`}
                                />
                                <span>
                                  {String(rpsStrategiesLoc[oKey] ?? oKey)}
                                </span>
                              </button>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

              <form
                className="flex flex-col gap-2 pt-1 sm:flex-row"
                onSubmit={(e) => {
                  e.preventDefault()
                  addRpsStrategy()
                }}
              >
                <Input
                  value={rpsNewKey}
                  onChange={(e) => setRpsNewKey(e.target.value)}
                  placeholder={t("smartModuleView.keyEGLizard")}
                  className="h-8 font-mono text-xs sm:w-40"
                />
                <Input
                  value={rpsNewLabel}
                  onChange={(e) => setRpsNewLabel(e.target.value)}
                  placeholder={t("smartModuleView.nameEGLizard")}
                  className="h-8 flex-1 text-xs"
                />
                <Button
                  type="submit"
                  size="sm"
                  variant="outline"
                  disabled={!rpsNewKey.trim()}
                  className="h-8 shrink-0"
                >
                  <Plus className="size-3.5" />
                  {t("common.add")}
                </Button>
              </form>
            </div>
          )
        })()}

      {activeLocItem && !previewNode && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-foreground">
              {activeLocItem.label}
            </span>
            <LocaleSwitcher value={previewLang} onChange={setPreviewLang} availableLocales={availableLocales} />
          </div>
          <MiniMessageField
            rows={3}
            value={activeLocItem.value}
            onChange={(next) => updateLocValue(activeLocItem, next)}
          />
        </div>
      )}

      {activeLocItem && locItems.length > 1 && !previewNode && (
        <VisualMessageList
          items={locItems.map((item) => ({
            id: item.id,
            label: item.label,
            value: item.value,
          }))}
          activeId={activeLocItem.id}
          onSelect={selectMessage}
        />
      )}

      {valuesArrayLoc &&
        def.localizationPath &&
        !isNameplateWithLines &&
        !isBrandWithFrames && (
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-foreground">
              {t("smartModuleView.lines")}
              <span className="ml-1.5 font-normal text-muted-foreground">
                {valuesArrayLoc.length}
              </span>
            </h2>
            <div className="space-y-2">
              {valuesArrayLoc.map((line, idx) => {
                const indicator = valuesListDnd.getIndicatorPosition(idx)
                const isDragging = valuesListDnd.dragIdx === idx
                return (
                  <div
                    key={idx}
                    {...valuesListDnd.getItemProps(idx)}
                    className={cn(
                      "relative flex items-center gap-2 rounded-md transition-opacity",
                      isDragging && "opacity-35"
                    )}
                  >
                    {indicator === "before" && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 -top-1 z-20 h-[2px] rounded-full bg-primary"
                      />
                    )}
                    {indicator === "after" && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 -bottom-1 z-20 h-[2px] rounded-full bg-primary"
                      />
                    )}
                    {valuesListDnd.enabled && (
                      <GripVertical
                        aria-hidden="true"
                        className="size-4 shrink-0 cursor-grab text-muted-foreground/70 active:cursor-grabbing"
                      />
                    )}
                    <span className="w-8 shrink-0 font-mono text-sm text-muted-foreground">
                      #{idx + 1}
                    </span>
                    <Input
                      value={line}
                      onChange={(e) => {
                        const copy = [...valuesArrayLoc]
                        copy[idx] = e.target.value
                        updateValuesArray(copy)
                      }}
                      className="flex-1 font-mono text-sm"
                    />
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      disabled={valuesArrayLoc.length <= 1}
                      className="text-destructive hover:text-destructive"
                      aria-label={t("common.deleteLine")}
                      onClick={() =>
                        updateValuesArray(
                          valuesArrayLoc.filter((_, i) => i !== idx)
                        )
                      }
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                )
              })}
            </div>
          </section>
        )}

      <CreateEntityDialog
        open={addingAnswer}
        onOpenChange={setAddingAnswer}
        title={t("smartModuleView.newAnswer")}
        description={t("smartModuleView.addsANewAnswerOption")}
        fields={[
          {
            key: "text",
            label: t("smartModuleView.answerText"),
            placeholder: t("smartModuleView.theStarsSayYes"),
          },
        ]}
        onSubmit={(vals) => {
          if (!answersArrayLoc || !def.localizationPath) return false
          const text = (vals.text ?? "").trim()
          if (!text) return false
          const baseSegs = def.localizationPath.split(".")
          onUpdateBundle((prev) => {
            const nextLocs: PulseConfigBundle["localizations"] = {
              ...prev.localizations,
            }
            for (const locKey of Object.keys(nextLocs)) {
              const curArr = getAtPath(
                nextLocs[locKey],
                `${def.localizationPath}.answers`
              )
              const list = Array.isArray(curArr) ? curArr.map(String) : []
              nextLocs[locKey] = setAtSegments(
                nextLocs[locKey],
                [...baseSegs, "answers"],
                [...list, text]
              )
            }
            return { ...prev, localizations: nextLocs }
          })
          setSelectedAnswerIdx(answersArrayLoc.length)
          return true
        }}
      />

      {isVanillaModule && (
        <>
          <CreateEntityDialog
            open={addingVanillaMsg}
            onOpenChange={setAddingVanillaMsg}
            title={t("smartModuleView.addMessage")}
            description={t("smartModuleView.addsATranslationKeyTo")}
            fields={[
              {
                key: "key",
                label: t("smartModuleView.translationKey"),
                placeholder: "death.attack.custom, chat.type.custom, commands.custom",
                mono: true,
                required: true,
              },
              {
                key: "text",
                label: t("common.messageText"),
                defaultValue: "<fcolor:1><argument:0>",
              },
              ...(vanillaRules.length > 0
                ? [
                    {
                      key: "ruleIdx",
                      label: t("smartModuleView.ruleGroup"),
                      defaultValue: "none",
                      options: [
                        { value: "none", label: t("smartModuleView.noGroup") },
                        ...vanillaRules.map((r, idx) => ({
                          value: String(idx),
                          label: formatVanillaRuleLabel(r, idx),
                        })),
                      ],
                    },
                  ]
                : []),
            ]}
            submitLabel={t("common.add")}
            onSubmit={(vals) => {
              const cleanKey = (vals.key ?? "").trim()
              if (!cleanKey) return false
              const textVal =
                (vals.text ?? "").trim() || "<fcolor:1><argument:0>"
              const ruleIdxNum =
                vals.ruleIdx && vals.ruleIdx !== "none"
                  ? Number(vals.ruleIdx)
                  : -1

              onUpdateBundle((prev) => {
                const nextLocs: PulseConfigBundle["localizations"] = {
                  ...prev.localizations,
                }
                for (const locKey of Object.keys(nextLocs)) {
                  nextLocs[locKey] = setAtSegments(
                    nextLocs[locKey],
                    ["message", "vanilla", "types", cleanKey],
                    textVal
                  )
                }
                let nextMessage = prev.message
                if (ruleIdxNum >= 0) {
                  const curRulesRaw = getAtPath(prev.message, "vanilla.types")
                  if (Array.isArray(curRulesRaw) && isPlainObject(curRulesRaw[ruleIdxNum])) {
                    const nextRules = curRulesRaw.map((r, idx) => {
                      if (idx !== ruleIdxNum || !isPlainObject(r)) return r
                      const prevKeys = Array.isArray(r.translation_keys)
                        ? r.translation_keys.map(String)
                        : []
                      if (prevKeys.includes(cleanKey)) return r
                      return {
                        ...r,
                        translation_keys: [...prevKeys, cleanKey],
                      }
                    })
                    nextMessage = setAtSegments(
                      prev.message,
                      ["vanilla", "types"],
                      nextRules
                    )
                  }
                }
                return {
                  ...prev,
                  message: nextMessage,
                  localizations: nextLocs,
                }
              })

              setLocSearchQuery("")
              setSelectedLocId(`types / ${cleanKey}`)
              return true
            }}
          />

          <CreateEntityDialog
            open={addingVanillaRule}
            onOpenChange={setAddingVanillaRule}
            title={t("smartModuleView.newRuleGroup")}
            description={t("smartModuleView.groupsTranslationKeysSharingA")}
            fields={[
              {
                key: "name",
                label: t("smartModuleView.groupName"),
                placeholder: "CUSTOM_DEATH, BOSS",
                mono: true,
                required: true,
              },
              {
                key: "firstKey",
                label: t("smartModuleView.firstTranslationKey"),
                placeholder: "death.attack.custom",
                mono: true,
              },
            ]}
            submitLabel={t("common.create")}
            onSubmit={(vals) => {
              const name = (vals.name ?? "").trim()
              if (!name) return false
              const firstKey = (vals.firstKey ?? "").trim()
              const nextRule: JsonRecord = {
                name,
                multi_message: true,
                range: "SERVER",
                destination: { type: "CHAT" },
                translation_keys: firstKey ? [firstKey] : [],
              }
              const nextRules = [...vanillaRules, nextRule]
              updateVanillaRules(nextRules)
              setSelectedVanillaRuleIdx(nextRules.length - 1)
              return true
            }}
          />
        </>
      )}

      <CreateEntityDialog
        open={Boolean(addingMapModal)}
        onOpenChange={(open) => {
          if (!open) setAddingMapModal(null)
        }}
        title={
          addingMapModal
            ? t("smartModuleView.add", { title: addingMapModal.title })
            : t("smartModuleView.addEntry")
        }
        description={t("smartModuleView.newKeyValuePairIn")}
        fields={[
          {
            key: "key",
            label: t("smartModuleView.key"),
            placeholder: "default / vip / 3",
            mono: true,
          },
          {
            key: "value",
            label: addingMapModal?.isNumeric
              ? t("smartModuleView.valueNumber")
              : t("smartModuleView.value"),
            placeholder: addingMapModal?.isNumeric
              ? "3600"
              : t("smartModuleView.value"),
            mono: true,
          },
        ]}
        onSubmit={(vals) => {
          if (!addingMapModal) return false
          const cleanKey = (vals.key ?? "").trim()
          if (!cleanKey) return false
          const parsedVal = addingMapModal.isNumeric
            ? Number(vals.value) || 0
            : (vals.value ?? "")
          updateConfigSegments([...addingMapModal.relSegments, cleanKey], parsedVal)
          setAddingMapModal(null)
          return true
        }}
      />

      {reasonsLocObj && def.localizationPath && (() => {
        const reasonEntries = Object.entries(reasonsLocObj)
        const baseSegs = def.localizationPath.split(".")
        const setReason = (key: string, val: string | undefined) => {
          onUpdateBundle((prev) => ({
            ...prev,
            localizations: {
              ...prev.localizations,
              [previewLang]: setAtSegments(
                prev.localizations[previewLang],
                [...baseSegs, "reasons", key],
                val
              ),
            },
          }))
        }
        const addReasonFromDialog = (vals: Record<string, string>) => {
          const cleanKey = sanitizeConfigKey(vals.key ?? "", {
            allowHyphen: true,
          })
          if (!cleanKey) return false
          const text =
            (vals.text ?? "").trim() ||
            t("smartModuleView.serverRuleViolation")
          onUpdateBundle((prev) => {
            const nextLocs: PulseConfigBundle["localizations"] = {
              ...prev.localizations,
            }
            for (const locKey of Object.keys(nextLocs)) {
              nextLocs[locKey] = setAtSegments(
                nextLocs[locKey],
                [...baseSegs, "reasons", cleanKey],
                text
              )
            }
            return { ...prev, localizations: nextLocs }
          })
          return true
        }

        return (
          <section className="space-y-3 border-t border-border/60 pt-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-foreground">
                {t("smartModuleView.reasons")}
                <span className="ml-1.5 font-normal text-muted-foreground">
                  {reasonEntries.length}
                </span>
              </h2>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setAddingReason(true)}
              >
                <Plus className="size-4" />
                {t("smartModuleView.addReason")}
              </Button>
            </div>
            <div className="space-y-2">
              {reasonEntries.map(([rKey, rVal]) => (
                <div
                  key={rKey}
                  className="flex flex-col gap-2 sm:flex-row sm:items-center"
                >
                  <span className="w-28 shrink-0 truncate font-mono text-sm text-muted-foreground">
                    {rKey === "default" ? t("common.default") : rKey}
                  </span>
                  <Input
                    value={String(rVal ?? "")}
                    onChange={(e) => setReason(rKey, e.target.value)}
                    className="flex-1 text-sm"
                  />
                  {rKey !== "default" && (
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      className="shrink-0 text-destructive hover:text-destructive"
                      aria-label={t("smartModuleView.deleteReason", { rKey })}
                      onClick={() => setReason(rKey, undefined)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  )}
                </div>
              ))}
            </div>

            <CreateEntityDialog
              open={addingReason}
              onOpenChange={setAddingReason}
              title={t("smartModuleView.newReason")}
              description={t("smartModuleView.addsThisReasonToAll")}
              fields={[
                {
                  key: "key",
                  label: t("smartModuleView.reasonKey"),
                  placeholder: "grief, spam, cheats",
                  mono: true,
                },
                {
                  key: "text",
                  label: t("smartModuleView.reasonText"),
                  placeholder: t("smartModuleView.serverRuleViolation"),
                },
              ]}
              onSubmit={addReasonFromDialog}
            />
          </section>
        )
      })()}

      {!activeLocItem &&
        !valuesArrayLoc &&
        !reasonsLocObj &&
        !hasInspectorContent && (
          <div className="rounded-xl border border-border/60 bg-card/40 px-4 py-5 text-sm text-muted-foreground">
            {isEnabled
              ? t("smartModuleView.moduleIsEnabledAndWorks", { title: def.title })
              : t("smartModuleView.moduleIsDisabledToggleThe", { title: def.title })}
          </div>
        )}
    </ModuleWorkspace>
  )
}
