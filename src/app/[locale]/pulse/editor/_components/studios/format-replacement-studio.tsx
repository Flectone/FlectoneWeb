"use client"

import { useState } from "react"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { toast } from "@/components/ui/toast"
import {
  getAtPath,
  mapBundleLocalizations,
  sanitizeConfigKey,
  setAtSegments,
} from "../../_lib/bundle-diff"
import type { JsonRecord, PulseConfigBundle } from "../../_lib/bundle-types"
import { isPlainObject } from "../../_lib/config-adapters"
import { useEditorI18n } from "../../_lib/editor-i18n"
import { useEditorPlatform } from "../../_lib/editor-platform"
import { escapeRegexLiteral } from "../../_lib/java-regex"
import { type EditorSelectOption } from "../editor-select"
import { InteractiveChatNodesCanvas } from "../minecraft-previews"
import { ModulePageHeader, ModuleWorkspace } from "../module-header"
import {
  CreateEntityDialog,
  EditorSegmented,
  InlineModulePermission,
  InspectorSection,
  LocaleSwitcher,
  MiniMessageField,
  RegexField,
} from "../smart-widgets"

type ReplacementCategory = "emoji" | "placeholders" | "media" | "markdown"

const REPLACEMENT_CATEGORY_OPTIONS_RU: Array<
  EditorSelectOption<ReplacementCategory>
> = [
  { value: "emoji", label: "Смайлики" },
  { value: "placeholders", label: "Плейсхолдеры" },
  { value: "media", label: "Ссылки и фото" },
  { value: "markdown", label: "Разметка текста" },
]

const REPLACEMENT_CATEGORY_OPTIONS_EN: Array<
  EditorSelectOption<ReplacementCategory>
> = [
  { value: "emoji", label: "Emojis" },
  { value: "placeholders", label: "Placeholders" },
  { value: "media", label: "Links & images" },
  { value: "markdown", label: "Text markup" },
]

const REPLACEMENT_META: Record<
  string,
  { label: string; labelEn: string; category: ReplacementCategory; sample: string; sampleEn?: string }
> = {
  smile: { label: "Улыбка :)", labelEn: "Smile :)", category: "emoji", sample: ":)" },
  big_smile: { label: "Широкая улыбка :D", labelEn: "Big smile :D", category: "emoji", sample: ":D" },
  sad: { label: "Грусть :(", labelEn: "Sad :(", category: "emoji", sample: ":(" },
  ok_hand: { label: "ОК :ok:", labelEn: "OK :ok:", category: "emoji", sample: ":ok:" },
  thumbs_up: { label: "Лайк :+1:", labelEn: "Thumbs up :+1:", category: "emoji", sample: ":+1:" },
  thumbs_down: { label: "Дизлайк :-1:", labelEn: "Thumbs down :-1:", category: "emoji", sample: ":-1:" },
  cool_smile: { label: "Крутой :cool:", labelEn: "Cool :cool:", category: "emoji", sample: ":cool:" },
  cool_glasses: { label: "В очках B)", labelEn: "Shades B)", category: "emoji", sample: "B)" },
  clown: { label: "Клоун :clown:", labelEn: "Clown :clown:", category: "emoji", sample: ":clown:" },
  heart: { label: "Сердце <3", labelEn: "Heart <3", category: "emoji", sample: "<3" },
  laughing: { label: "Смех XD", labelEn: "Laughing XD", category: "emoji", sample: "XD" },
  confused: { label: "Смущение %)", labelEn: "Confused %)", category: "emoji", sample: "%)" },
  happy: { label: "Радость =D", labelEn: "Happy =D", category: "emoji", sample: "=D" },
  angry: { label: "Злость >:(", labelEn: "Angry >:(", category: "emoji", sample: ">:(" },
  ascii_idk: { label: "Пожатие плечами :idk:", labelEn: "Shrug :idk:", category: "emoji", sample: ":idk:" },
  ascii_angry: { label: "Стол :angry:", labelEn: "Table flip :angry:", category: "emoji", sample: ":angry:" },
  ascii_happy: { label: "Ура :happy:", labelEn: "Cheer :happy:", category: "emoji", sample: ":happy:" },
  ping: { label: "Пинг %ping%", labelEn: "Ping %ping%", category: "placeholders", sample: "%ping%" },
  tps: { label: "TPS %tps%", labelEn: "TPS %tps%", category: "placeholders", sample: "%tps%" },
  online: { label: "Онлайн %online%", labelEn: "Online %online%", category: "placeholders", sample: "%online%" },
  coords: { label: "Координаты %coords%", labelEn: "Coords %coords%", category: "placeholders", sample: "%coords%" },
  stats: { label: "Статистика %stats%", labelEn: "Stats %stats%", category: "placeholders", sample: "%stats%" },
  skin: { label: "Скин %skin%", labelEn: "Skin %skin%", category: "placeholders", sample: "%skin%" },
  item: { label: "Предмет в руке %item%", labelEn: "Held item %item%", category: "placeholders", sample: "%item%" },
  url: { label: "Ссылки (https://...)", labelEn: "Links (https://...)", category: "media", sample: "https://flectone.net" },
  image: { label: "Картинки по ссылке", labelEn: "Images from URL", category: "media", sample: "https://imgur.com/demo.png" },
  spoiler: { label: "Спойлер ||текст||", labelEn: "Spoiler ||text||", category: "markdown", sample: "||секрет||", sampleEn: "||secret||" },
  bold: { label: "Жирный **текст**", labelEn: "Bold **text**", category: "markdown", sample: "**важно**", sampleEn: "**important**" },
  italic: { label: "Курсив *текст*", labelEn: "Italic *text*", category: "markdown", sample: "*курсив*", sampleEn: "*italic*" },
  underline: { label: "Подчёркнутый __текст__", labelEn: "Underline __text__", category: "markdown", sample: "__линия__", sampleEn: "__line__" },
  obfuscated: { label: "Скрытый ??текст??", labelEn: "Obfuscated ??text??", category: "markdown", sample: "??магия??", sampleEn: "??magic??" },
  strikethrough: { label: "Зачёркнутый ~~текст~~", labelEn: "Strikethrough ~~text~~", category: "markdown", sample: "~~старое~~", sampleEn: "~~old~~" },
}

export function unescapeRegexLiteral(s: string): string {
  return s.replace(/\\([.*+?^${}()|[\]\\])/g, "$1")
}

function extractSimpleTriggerWord(regex: string): string | null {
  const m = regex.match(/^\(\?<!\\\\\)\(\?<!\\S\)(.*)\(\?!\\S\)$/)
  if (!m) return null
  const inner = m[1]
  const strippedEscapes = inner.replace(/\\./g, "")
  if (/[*+?^${}()|[\]]/.test(strippedEscapes)) return null
  return unescapeRegexLiteral(inner)
}

export function FormatReplacementStudio({
  bundle,
  fcolors,
  onUpdateBundle,
}: {
  bundle: PulseConfigBundle
  fcolors: Record<string, string>
  onUpdateBundle: (updater: (prev: PulseConfigBundle) => PulseConfigBundle) => void
}) {
  const { isEn, defaultConfigLang, t } = useEditorI18n()
  const { isHytale } = useEditorPlatform()
  const [lang, setLang] = useState<string>(defaultConfigLang)
  const [category, setCategory] = useState<ReplacementCategory>(
    isHytale ? "placeholders" : "emoji"
  )
  const [selectedKey, setSelectedKey] = useState("heart")
  const [triggerMode, setTriggerMode] = useState<"word" | "regex">("word")
  const [adding, setAdding] = useState(false)

  const repCfgRaw = getAtPath(bundle.message, "format.replacement")
  const repCfg: JsonRecord = isPlainObject(repCfgRaw) ? repCfgRaw : {}
  const enabled = Boolean(repCfg.enable ?? true)
  const triggers: JsonRecord = isPlainObject(repCfg.triggers)
    ? (repCfg.triggers as JsonRecord)
    : {}

  const locRepRaw = getAtPath(
    bundle.localizations[lang],
    "message.format.replacement"
  )
  const locRep: JsonRecord = isPlainObject(locRepRaw) ? locRepRaw : {}
  const locValues: JsonRecord = isPlainObject(locRep.values)
    ? (locRep.values as JsonRecord)
    : {}

  const allKeys = Array.from(
    new Set([...Object.keys(triggers), ...Object.keys(locValues)])
  )
  const catKeys = allKeys.filter(
    (k) => (REPLACEMENT_META[k]?.category ?? "emoji") === category
  )
  const activeKey = catKeys.includes(selectedKey)
    ? selectedKey
    : (catKeys[0] ?? allKeys[0] ?? "")

  const activeTrigger = String(triggers[activeKey] ?? "")
  const activeOutput = String(locValues[activeKey] ?? "")
  const activeMeta = REPLACEMENT_META[activeKey]
  const getRepLabel = (k: string) =>
    REPLACEMENT_META[k]
      ? isEn
        ? REPLACEMENT_META[k].labelEn
        : REPLACEMENT_META[k].label
      : k
  const getRepSample = (k: string) =>
    REPLACEMENT_META[k]
      ? isEn
        ? (REPLACEMENT_META[k].sampleEn ?? REPLACEMENT_META[k].sample)
        : REPLACEMENT_META[k].sample
      : k

  const deleteReplacement = () => {
    if (!activeKey) return
    const nextFallback =
      catKeys.find((k) => k !== activeKey) ??
      allKeys.find((k) => k !== activeKey) ??
      ""
    onUpdateBundle((prev) => ({
      ...prev,
      message: setAtSegments(
        prev.message,
        ["format", "replacement", "triggers", activeKey],
        undefined
      ),
      localizations: mapBundleLocalizations(prev.localizations, (_k, v) =>
        setAtSegments(
          v,
          ["message", "format", "replacement", "values", activeKey],
          undefined
        )
      ),
    }))
    setSelectedKey(nextFallback)
    toast.add({
      type: "success",
      description: t("formatReplacementStudio.replacementDeleted", { activeKey }),
    })
  }

  return (
    <ModuleWorkspace
      header={
        <ModulePageHeader
          title={t("formatReplacementStudio.replacement")}
          docsHref="/pulse/docs/message/format/replacement"
          description={t("formatReplacementStudio.automaticReplacementOfEmojisPlaceholders")}
          enabled={enabled}
          onToggleEnabled={(c) =>
            onUpdateBundle((prev) => ({
              ...prev,
              message: setAtSegments(
                prev.message,
                ["format", "replacement", "enable"],
                c
              ),
            }))
          }
        />
      }
      previewTabs={(isEn
        ? REPLACEMENT_CATEGORY_OPTIONS_EN
        : REPLACEMENT_CATEGORY_OPTIONS_RU
      ).map((o) => ({
        id: o.value,
        label:
          isHytale && o.value === "emoji"
            ? t("formatReplacementStudio.custom")
            : o.label,
      }))}
      activePreviewTab={category}
      onSelectPreviewTab={(v) => setCategory(v as ReplacementCategory)}
      previewAction={<LocaleSwitcher value={lang} onChange={setLang} availableLocales={Object.keys(bundle.localizations)} />}
      preview={
        <InteractiveChatNodesCanvas
          nodes={catKeys.map((k) => {
            const rawOut = String(locValues[k] ?? "")
            const valueSample =
              k === "ping"
                ? "24"
                : k === "tps"
                  ? "20.0"
                  : k === "online"
                    ? "42"
                    : "100"
            const spoilerMask = String(
              locRep.spoiler_symbol ?? (isHytale ? "-" : "█")
            ).repeat(6)
            const resolvedOut = rawOut
              .replaceAll("<value>", valueSample)
              .replaceAll("<ping>", "24")
              .replaceAll("<tps>", "20.0")
              .replaceAll("<online>", "42")
              .replaceAll("<x>", "128")
              .replaceAll("<y>", "64")
              .replaceAll("<z>", "-42")
              .replaceAll("<hp>", "20")
              .replaceAll("<armor>", "16")
              .replaceAll("<attack>", "7")
              .replaceAll("<exp>", "32")
              .replaceAll("<food>", "20")
              .replaceAll("<domain>", "flectone.net")
              .replaceAll("<symbols>", spoilerMask)
              .replaceAll(
                "<message_1>",
                k === "item"
                  ? lang.startsWith("en")
                    ? isHytale
                      ? "Iron Sword"
                      : "Netherite Sword"
                    : isHytale
                      ? "Железный меч"
                      : "Незеритовый меч"
                  : lang.startsWith("en")
                    ? "Sample text"
                    : "Пример текста"
              )
              .replace(/<message_(\d+)>/g, (_, n: string) =>
                lang.startsWith("en") ? `Text ${n}` : `Текст ${n}`
              )
            const sample = getRepSample(k)
            const arrow = isHytale ? "=>" : "→"
            return {
              id: k,
              label: getRepLabel(k),
              prefixMiniMessage: "<display_name><fcolor:3>: ",
              literalPrefix: `${sample} ${arrow} `,
              rawText: resolvedOut,
              slot: "chat",
            }
          })}
          activeId={activeKey}
          onSelect={setSelectedKey}
          onAdd={() => setAdding(true)}
          addLabel={t("formatReplacementStudio.replacement")}
          onDeleteActive={
            catKeys.length > 0 && activeKey ? deleteReplacement : undefined
          }
          deleteLabel={t("formatReplacementStudio.deleteReplacement", { activeKey })}
          fcolors={fcolors}
          bundle={bundle}
          lang={lang}
        />
      }
      previewFooter={
        <MiniMessageField
          label={getRepLabel(activeKey)}
          rows={2}
          value={activeOutput}
          onChange={(next) =>
            onUpdateBundle((prev) => ({
              ...prev,
              localizations: {
                ...prev.localizations,
                [lang]: setAtSegments(
                  prev.localizations[lang],
                  ["message", "format", "replacement", "values", activeKey],
                  next
                ),
              },
            }))
          }
        />
      }
      inspector={
        <>
          <InspectorSection title={t("common.rule")}>
            {(() => {
              const simpleWord = extractSimpleTriggerWord(activeTrigger)
              const effectiveMode: "word" | "regex" =
                simpleWord !== null ? triggerMode : "regex"
              const updateTrigger = (nextRegex: string) =>
                onUpdateBundle((prev) => ({
                  ...prev,
                  message: setAtSegments(
                    prev.message,
                    ["format", "replacement", "triggers", activeKey],
                    nextRegex
                  ),
                }))

              return (
                <div className="space-y-3">
                  {simpleWord !== null && (
                    <div className="flex items-center justify-between gap-2">
                      <FieldLabel>{t("formatReplacementStudio.playerInput")}</FieldLabel>
                      <EditorSegmented
                        ariaLabel={t("formatReplacementStudio.triggerMode")}
                        value={effectiveMode}
                        onChange={setTriggerMode}
                        items={[
                          { id: "word", label: t("formatReplacementStudio.text") },
                          { id: "regex", label: "Regex" },
                        ]}
                      />
                    </div>
                  )}

                  {effectiveMode === "word" && simpleWord !== null ? (
                    <Input
                      value={simpleWord}
                      onChange={(e) => {
                        const word = e.target.value
                        updateTrigger(
                          `(?<!\\\\)(?<!\\S)${escapeRegexLiteral(word)}(?!\\S)`
                        )
                      }}
                      placeholder={t("formatReplacementStudio.forExampleOr3")}
                      className="font-mono text-sm"
                    />
                  ) : (
                    <RegexField
                      key={activeKey}
                      label={
                        simpleWord === null
                          ? t("formatReplacementStudio.searchPattern")
                          : "Regex"
                      }
                      value={activeTrigger}
                      defaultSample={(() => {
                        const sample = isEn
                          ? (activeMeta?.sampleEn ?? activeMeta?.sample ?? ":)")
                          : (activeMeta?.sample ?? ":)")
                        return t("formatReplacementStudio.heyHowAreYou", { sample })
                      })()}
                      onChange={updateTrigger}
                    />
                  )}
                </div>
              )
            })()}

            {activeKey === "spoiler" && (
              <Field>
                <FieldLabel>{t("formatReplacementStudio.spoilerMaskSymbol")}</FieldLabel>
                <Input
                  value={String(locRep.spoiler_symbol ?? (isHytale ? "-" : "█"))}
                  onChange={(e) =>
                    onUpdateBundle((prev) => ({
                      ...prev,
                      localizations: {
                        ...prev.localizations,
                        [lang]: setAtSegments(
                          prev.localizations[lang],
                          ["message", "format", "replacement", "spoiler_symbol"],
                          e.target.value
                        ),
                      },
                    }))
                  }
                  className="max-w-28 font-mono"
                />
              </Field>
            )}
          </InspectorSection>

          <InspectorSection title={t("common.permissions")}>
            <InlineModulePermission
              bundle={bundle}
              path="message.format.replacement"
              label={t("common.moduleAccess")}
              onUpdateBundle={onUpdateBundle}
            />
          </InspectorSection>
        </>
      }
    >
      <CreateEntityDialog
        open={adding}
        onOpenChange={setAdding}
        title={t("formatReplacementStudio.newReplacement")}
        description={t("formatReplacementStudio.automaticallyReplacesAWordOr")}
        fields={[
          {
            key: "key",
            label: t("formatReplacementStudio.key"),
            placeholder: isHytale ? "gg" : "fire",
            mono: true,
          },
          {
            key: "word",
            label: t("formatReplacementStudio.playerInput"),
            placeholder: isHytale ? ":gg:" : ":fire:",
            mono: true,
          },
          {
            key: "output",
            label: t("formatReplacementStudio.replaceWith"),
            placeholder: isHytale ? "[GG]" : "🔥",
          },
        ]}
        onSubmit={(vals) => {
          const cleanKey = sanitizeConfigKey(vals.key ?? "")
          const word = (vals.word ?? "").trim()
          const output = (vals.output ?? "").trim()
          if (!cleanKey || !word || !output) {
            toast.add({
              type: "error",
              description: t("formatReplacementStudio.fillInAllThreeFields"),
            })
            return false
          }
          const regex = `(?<!\\\\)(?<!\\S)${escapeRegexLiteral(word)}(?!\\S)`
          onUpdateBundle((prev) => ({
            ...prev,
            message: setAtSegments(
              prev.message,
              ["format", "replacement", "triggers", cleanKey],
              regex
            ),
            localizations: mapBundleLocalizations(prev.localizations, (_k, v) =>
              setAtSegments(
                v,
                ["message", "format", "replacement", "values", cleanKey],
                output
              )
            ),
          }))
          setCategory("emoji")
          setSelectedKey(cleanKey)
          toast.add({
            type: "success",
            description: t("formatReplacementStudio.replacementCreated", { cleanKey }),
          })
          return true
        }}
      />
      {null}
    </ModuleWorkspace>
  )
}
