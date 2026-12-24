"use client"

import { useState } from "react"
import { FieldLabel } from "@/components/ui/field"
import { toast } from "@/components/ui/toast"
import {
  getAtPath,
  mapBundleLocalizations,
  sanitizeConfigKey,
  setAtSegments,
} from "../../_lib/bundle-diff"
import type { JsonRecord, PulseConfigBundle } from "../../_lib/bundle-types"
import {
  isPlainObject,
  parseDestination,
  parseRange,
  parseSound,
  serializeDestination,
  serializeRange,
  serializeSound,
} from "../../_lib/config-adapters"
import { useEditorI18n } from "../../_lib/editor-i18n"
import { escapeRegexLiteral } from "../../_lib/java-regex"
import { formatTicksHuman } from "../../_lib/minimessage-helper"
import {
  InteractiveChatNodesCanvas,
  LiveMinecraftSurfacePreview,
} from "../minecraft-previews"
import { ModulePageHeader, ModuleWorkspace } from "../module-header"
import {
  CreateEntityDialog,
  DestinationPicker,
  EditorChipList,
  EditorSegmented,
  EditorSliderField,
  InlineModulePermission,
  InspectorSection,
  LocaleSwitcher,
  MiniMessageField,
  RangePicker,
  RegexField,
  SoundPicker,
} from "../smart-widgets"
import { unescapeRegexLiteral } from "./format-replacement-studio"

function extractKeywordList(regex: string): string[] | null {
  const m = regex.match(/^(?:\(\?i\))?(?:\\b)?\(([^()]+)\)(?:\\b)?$/)
  if (!m) return null
  const parts = m[1].split("|").map((p) => p.trim()).filter(Boolean)
  if (parts.length === 0) return null
  const ok = parts.every((p) => !/[*+?^${}()[\]]/.test(p.replace(/\\./g, "")))
  return ok ? parts.map(unescapeRegexLiteral) : null
}

function compileKeywordList(words: string[]): string {
  if (words.length === 0) return ""
  return `(?i)\\b(${words.map(escapeRegexLiteral).join("|")})\\b`
}

export function FormatQuestionAnswerStudio({
  bundle,
  fcolors,
  onUpdateBundle,
}: {
  bundle: PulseConfigBundle
  fcolors: Record<string, string>
  onUpdateBundle: (updater: (prev: PulseConfigBundle) => PulseConfigBundle) => void
}) {
  const { locale, defaultConfigLang, t } = useEditorI18n()
  const [lang, setLang] = useState<string>(defaultConfigLang)
  const [selectedId, setSelectedId] = useState("server")
  const [targetMode, setTargetMode] = useState<"words" | "regex">("words")
  const [adding, setAdding] = useState(false)

  const qaCfgRaw = getAtPath(bundle.message, "format.question_answer")
  const qaCfg: JsonRecord = isPlainObject(qaCfgRaw) ? qaCfgRaw : {}
  const enabled = Boolean(qaCfg.enable ?? false)
  const questionsCfg: JsonRecord = isPlainObject(qaCfg.questions)
    ? (qaCfg.questions as JsonRecord)
    : {}
  const locQuestionsRaw = getAtPath(
    bundle.localizations[lang],
    "message.format.question_answer.questions"
  )
  const locQuestions: JsonRecord = isPlainObject(locQuestionsRaw)
    ? locQuestionsRaw
    : {}

  const ids = Array.from(
    new Set([...Object.keys(questionsCfg), ...Object.keys(locQuestions)])
  )
  const activeId = ids.includes(selectedId) ? selectedId : (ids[0] ?? "server")
  const activeCfg: JsonRecord = isPlainObject(questionsCfg[activeId])
    ? (questionsCfg[activeId] as JsonRecord)
    : {}

  const answerText = String(locQuestions[activeId] ?? "")
  const targetRegex = String(activeCfg.target ?? "")
  const dest = parseDestination(activeCfg.destination)
  const range = parseRange(activeCfg.range ?? "PLAYER")
  const snd = parseSound(activeCfg.sound)
  const cooldown = isPlainObject(activeCfg.cooldown)
    ? activeCfg.cooldown
    : { enable: false, duration: 60 }

  const updateQField = (field: string, val: unknown) => {
    onUpdateBundle((prev) => ({
      ...prev,
      message: setAtSegments(
        prev.message,
        ["format", "question_answer", "questions", activeId, field],
        val
      ),
    }))
  }

  const deleteQuestion = (targetId: string = activeId) => {
    if (ids.length <= 1) return
    onUpdateBundle((prev) => ({
      ...prev,
      message: setAtSegments(
        prev.message,
        ["format", "question_answer", "questions", targetId],
        undefined
      ),
      localizations: mapBundleLocalizations(prev.localizations, (_k, v) =>
        setAtSegments(
          v,
          ["message", "format", "question_answer", "questions", targetId],
          undefined
        )
      ),
    }))
    if (targetId === activeId) {
      setSelectedId(ids.find((x) => x !== targetId) ?? "server")
    }
  }

  return (
    <ModuleWorkspace
      header={
        <ModulePageHeader
          title={t("formatQaStudio.questionAnswer")}
          docsHref="/pulse/docs/message/format/questionanswer"
          description={t("formatQaStudio.automaticRepliesToFrequentPlayer")}
          enabled={enabled}
          onToggleEnabled={(c) =>
            onUpdateBundle((prev) => ({
              ...prev,
              message: setAtSegments(
                prev.message,
                ["format", "question_answer", "enable"],
                c
              ),
            }))
          }
        />
      }
      previewTitle={
        dest.type === "CHAT"
          ? t("formatQaStudio.rule", { activeId })
          : undefined
      }
      previewTabs={
        dest.type !== "CHAT"
          ? ids.map((id) => ({ id, label: id }))
          : undefined
      }
      activePreviewTab={dest.type !== "CHAT" ? activeId : undefined}
      onSelectPreviewTab={dest.type !== "CHAT" ? setSelectedId : undefined}
      onAddPreviewTab={dest.type !== "CHAT" ? () => setAdding(true) : undefined}
      addPreviewTabLabel={t("common.rule")}
      onDeletePreviewTab={
        dest.type !== "CHAT" && ids.length > 1 ? deleteQuestion : undefined
      }
      deletePreviewTabLabel={(tab) =>
        t("formatQaStudio.deleteRule2", { label: tab.label })
      }
      previewAction={<LocaleSwitcher value={lang} onChange={setLang} availableLocales={Object.keys(bundle.localizations)} />}
      preview={
        dest.type === "CHAT" ? (
          <InteractiveChatNodesCanvas
            nodes={ids.map((id) => ({
              id,
              label: id,
              rawText: String(
                locQuestions[id] ??
                  t("formatQaStudio.automaticServerReply")
              ),
              slot: "chat",
            }))}
            activeId={activeId}
            onSelect={setSelectedId}
            onAdd={() => setAdding(true)}
            addLabel={t("common.rule")}
            onDeleteActive={ids.length > 1 ? deleteQuestion : undefined}
            deleteLabel={t("formatQaStudio.deleteRule", { activeId })}
            fcolors={fcolors}
            bundle={bundle}
            lang={lang}
          />
        ) : (
          <LiveMinecraftSurfacePreview
            rawText={
              answerText ||
              t("formatQaStudio.automaticServerReply")
            }
            destination={dest}
            fcolors={fcolors}
            bundle={bundle}
            lang={lang}
          />
        )
      }
      previewFooter={
        <MiniMessageField
          rows={2}
          value={answerText}
          onChange={(next) =>
            onUpdateBundle((prev) => ({
              ...prev,
              localizations: {
                ...prev.localizations,
                [lang]: setAtSegments(
                  prev.localizations[lang],
                  ["message", "format", "question_answer", "questions", activeId],
                  next
                ),
              },
            }))
          }
        />
      }
      inspector={
        <>
          <InspectorSection title={t("common.trigger")}>
            {(() => {
              const parsedWords = extractKeywordList(targetRegex)
              const effectiveMode: "words" | "regex" =
                parsedWords !== null || !targetRegex.trim() ? targetMode : "regex"
              const words = parsedWords ?? []

              return (
                <div className="space-y-3">
                  {(parsedWords !== null || !targetRegex.trim()) && (
                    <div className="flex items-center justify-between gap-2">
                      <FieldLabel>{t("formatQaStudio.mode")}</FieldLabel>
                      <EditorSegmented
                        ariaLabel={t("formatQaStudio.triggerWordsMode")}
                        value={effectiveMode}
                        onChange={setTargetMode}
                        items={[
                          { id: "words", label: t("formatQaStudio.words") },
                          { id: "regex", label: "Regex" },
                        ]}
                      />
                    </div>
                  )}

                  {effectiveMode === "words" ? (
                    <EditorChipList
                      label={t("formatQaStudio.triggerWords")}
                      items={words}
                      placeholder={t("formatQaStudio.addWord")}
                      onChange={(nextWords) =>
                        updateQField("target", compileKeywordList(nextWords))
                      }
                    />
                  ) : (
                    <RegexField
                      key={activeId}
                      label="Regex"
                      value={targetRegex}
                      defaultSample={t("formatQaStudio.whatIsFlectonepulse")}
                      onChange={(next) => updateQField("target", next)}
                    />
                  )}
                </div>
              )
            })()}
          </InspectorSection>

          <InspectorSection title={t("common.delivery")}>
            <RangePicker
              value={range}
              onChange={(r) => updateQField("range", serializeRange(r))}
            />
            <DestinationPicker
              value={dest}
              onChange={(d) =>
                updateQField(
                  "destination",
                  serializeDestination(d, activeCfg.destination)
                )
              }
            />
          </InspectorSection>

          <InspectorSection
            title={t("common.cooldown")}
            checked={Boolean(cooldown.enable)}
            onCheckedChange={(c) =>
              updateQField("cooldown", {
                enable: c,
                duration: Number(cooldown.duration ?? 60),
              })
            }
          >
            <EditorSliderField
              label={t("common.duration")}
              displayValue={formatTicksHuman(Number(cooldown.duration ?? 60), locale)}
              min={20}
              max={1200}
              step={20}
              value={Math.min(1200, Number(cooldown.duration ?? 60))}
              onValueChange={(n) =>
                updateQField("cooldown", { enable: true, duration: n })
              }
            />
          </InspectorSection>

          <SoundPicker
            asInspectorSection
            value={snd}
            onChange={(s) => updateQField("sound", serializeSound(s))}
          />

          <InspectorSection title={t("common.permissions")}>
            <InlineModulePermission
              bundle={bundle}
              path="message.format.question_answer"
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
        title={t("formatQaStudio.newQARule")}
        description={t("formatQaStudio.serverAutomaticallyRepliesWhenA")}
        fields={[
          {
            key: "name",
            label: t("formatQaStudio.ruleKey"),
            placeholder: "donate, ip, rules",
            mono: true,
          },
        ]}
        onSubmit={(vals) => {
          const clean = sanitizeConfigKey(vals.name ?? "")
          if (!clean) return false
          if (ids.includes(clean)) {
            toast.add({
              type: "error",
              description: t("formatQaStudio.ruleAlreadyExists", { clean }),
            })
            return false
          }
          onUpdateBundle((prev) => ({
            ...prev,
            message: setAtSegments(
              prev.message,
              ["format", "question_answer", "questions", clean],
              {
                range: "PLAYER",
                destination: { type: "CHAT" },
                cooldown: { enable: false },
                sound: { enable: false },
                target: `(?i)\\b(${clean})\\b`,
              }
            ),
            localizations: mapBundleLocalizations(prev.localizations, (k, v) =>
              setAtSegments(
                v,
                ["message", "format", "question_answer", "questions", clean],
                k.startsWith("ru")
                  ? "<fcolor:2>[Вопрос-Ответ] @<player><fcolor:1>, ответ сервера!"
                  : "<fcolor:2>[Q&A] @<player><fcolor:1>, server answer!"
              )
            ),
          }))
          setSelectedId(clean)
          toast.add({
            type: "success",
            description: t("formatQaStudio.ruleCreated", { clean }),
          })
          return true
        }}
      />
      {null}
    </ModuleWorkspace>
  )
}
