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
import { EditorSelect, type EditorSelectOption } from "../editor-select"
import { InteractiveChatNodesCanvas } from "../minecraft-previews"
import { ModulePageHeader, ModuleWorkspace } from "../module-header"
import {
  CreateEntityDialog,
  InlineModulePermission,
  InspectorSection,
  LocaleSwitcher,
  MiniMessageField,
} from "../smart-widgets"

const CONDITION_TYPE_OPTIONS_RU: Array<EditorSelectOption<string>> = [
  { value: "STRING", label: "Текст (точное совпадение)" },
  { value: "NUMBER", label: "Число (порог ≥)" },
  { value: "PERMISSION", label: "Право доступа (true / false)" },
]

const CONDITION_TYPE_OPTIONS_EN: Array<EditorSelectOption<string>> = [
  { value: "STRING", label: "Text (exact match)" },
  { value: "NUMBER", label: "Number (threshold ≥)" },
  { value: "PERMISSION", label: "Permission (true / false)" },
]

export function FormatConditionStudio({
  bundle,
  fcolors,
  onUpdateBundle,
}: {
  bundle: PulseConfigBundle
  fcolors: Record<string, string>
  onUpdateBundle: (updater: (prev: PulseConfigBundle) => PulseConfigBundle) => void
}) {
  const { isEn, defaultConfigLang, t } = useEditorI18n()
  const [lang, setLang] = useState<string>(defaultConfigLang)
  const [selectedId, setSelectedId] = useState("player_ping")
  const [previewBranchKey, setPreviewBranchKey] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [addingBranch, setAddingBranch] = useState(false)

  const condCfgRaw = getAtPath(bundle.message, "format.condition")
  const condCfg: JsonRecord = isPlainObject(condCfgRaw) ? condCfgRaw : {}
  const enabled = Boolean(condCfg.enable ?? true)
  const valuesCfg: JsonRecord = isPlainObject(condCfg.values)
    ? (condCfg.values as JsonRecord)
    : {}
  const locValuesRaw = getAtPath(
    bundle.localizations[lang],
    "message.format.condition.values"
  )
  const locValues: JsonRecord = isPlainObject(locValuesRaw) ? locValuesRaw : {}

  const ids = Array.from(
    new Set([...Object.keys(valuesCfg), ...Object.keys(locValues)])
  )
  const activeId = ids.includes(selectedId) ? selectedId : (ids[0] ?? "player_ping")
  const activeCfg: JsonRecord = isPlainObject(valuesCfg[activeId])
    ? (valuesCfg[activeId] as JsonRecord)
    : {}
  const activeBranches: JsonRecord = isPlainObject(locValues[activeId])
    ? (locValues[activeId] as JsonRecord)
    : {}

  const condType = String(activeCfg.type ?? "STRING")
  const condValue = String(activeCfg.value ?? "")
  const branchEntries = Object.entries(activeBranches)
  const activeBranch =
    branchEntries.find(([k]) => k === previewBranchKey) ?? branchEntries[0]

  const updateCondProp = (key: string, val: unknown) => {
    onUpdateBundle((prev) => ({
      ...prev,
      message: setAtSegments(
        prev.message,
        ["format", "condition", "values", activeId, key],
        val
      ),
    }))
  }

  const updateBranch = (branchKey: string, val: string | undefined) => {
    onUpdateBundle((prev) => ({
      ...prev,
      localizations: {
        ...prev.localizations,
        [lang]: setAtSegments(
          prev.localizations[lang],
          ["message", "format", "condition", "values", activeId, branchKey],
          val
        ),
      },
    }))
  }

  const deleteCondition = (targetId: string = activeId) => {
    if (ids.length <= 1) return
    onUpdateBundle((prev) => ({
      ...prev,
      message: setAtSegments(
        prev.message,
        ["format", "condition", "values", targetId],
        undefined
      ),
      localizations: mapBundleLocalizations(prev.localizations, (_k, v) =>
        setAtSegments(
          v,
          ["message", "format", "condition", "values", targetId],
          undefined
        )
      ),
    }))
    if (targetId === activeId) {
      setSelectedId(ids.find((x) => x !== targetId) ?? "player_ping")
      setPreviewBranchKey(null)
    }
  }

  return (
    <ModuleWorkspace
      header={
        <ModulePageHeader
          title={t("formatConditionStudio.condition")}
          docsHref="/pulse/docs/message/format/condition"
          description={t("formatConditionStudio.dynamicTextSubstitutionByPlaceholder")}
          enabled={enabled}
          onToggleEnabled={(c) =>
            onUpdateBundle((prev) => ({
              ...prev,
              message: setAtSegments(
                prev.message,
                ["format", "condition", "enable"],
                c
              ),
            }))
          }
        />
      }
      previewTabs={ids.map((id) => ({ id, label: id }))}
      activePreviewTab={activeId}
      onSelectPreviewTab={(next) => {
        setSelectedId(next)
        setPreviewBranchKey(null)
      }}
      onAddPreviewTab={() => setAdding(true)}
      addPreviewTabLabel={t("formatConditionStudio.condition")}
      onDeletePreviewTab={ids.length > 1 ? deleteCondition : undefined}
      deletePreviewTabLabel={(tab) =>
        t("formatConditionStudio.deleteCondition", { label: tab.label })
      }
      previewAction={<LocaleSwitcher value={lang} onChange={setLang} availableLocales={Object.keys(bundle.localizations)} />}
      preview={
        <InteractiveChatNodesCanvas
          nodes={branchEntries.map(([bKey, bVal]) => {
            const bLabel =
              bKey === "default"
                ? t("common.default")
                : bKey === ""
                  ? '""'
                  : bKey
            return {
              id: bKey,
              label: bLabel,
              literalPrefix: `${bLabel}: `,
              rawText: `<fcolor:4>${String(bVal ?? "")}`,
              slot: "chat",
            }
          })}
          activeId={activeBranch?.[0] ?? ""}
          onSelect={setPreviewBranchKey}
          onAdd={() => setAddingBranch(true)}
          addLabel={t("common.rule")}
          onDeleteActive={
            branchEntries.length > 1 && activeBranch
              ? () => {
                  updateBranch(activeBranch[0], undefined)
                  setPreviewBranchKey(null)
                }
              : undefined
          }
          deleteLabel={t("formatConditionStudio.deleteRule")}
          fcolors={fcolors}
          bundle={bundle}
          lang={lang}
        />
      }
      previewFooter={
        activeBranch ? (
          <MiniMessageField
            label={
              activeBranch[0] === "default"
                ? t("formatConditionStudio.defaultValue")
                : t("formatConditionStudio.when", { value: activeBranch[0] })
            }
            rows={2}
            value={String(activeBranch[1] ?? "")}
            onChange={(next) => updateBranch(activeBranch[0], next)}
          />
        ) : undefined
      }
      inspector={
        <>
          <InspectorSection title={t("formatConditionStudio.check")}>
            <Field>
              <FieldLabel>{t("formatConditionStudio.checkType")}</FieldLabel>
              <EditorSelect
                ariaLabel={t("formatConditionStudio.checkType")}
                value={condType}
                options={isEn ? CONDITION_TYPE_OPTIONS_EN : CONDITION_TYPE_OPTIONS_RU}
                onChange={(v) => updateCondProp("type", v)}
              />
            </Field>
            <Field>
              <FieldLabel>
                {condType === "PERMISSION"
                  ? t("formatConditionStudio.permissionToCheck")
                  : t("formatConditionStudio.placeholderToCheck")}
              </FieldLabel>
              <Input
                value={condValue}
                onChange={(e) => updateCondProp("value", e.target.value)}
                placeholder={
                  condType === "PERMISSION"
                    ? "minecraft.admin"
                    : "%player_ping%"
                }
                className="font-mono text-sm"
              />
            </Field>
          </InspectorSection>

          <InspectorSection title={t("common.permissions")}>
            <InlineModulePermission
              bundle={bundle}
              path="message.format.condition"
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
        title={t("formatConditionStudio.newCondition")}
        description={t("formatConditionStudio.createsADynamicTag")}
        fields={[
          {
            key: "name",
            label: t("formatConditionStudio.conditionName"),
            placeholder: "vip_badge",
            mono: true,
          },
        ]}
        onSubmit={(vals) => {
          const clean = sanitizeConfigKey(vals.name ?? "")
          if (!clean) return false
          if (ids.includes(clean)) {
            toast.add({
              type: "error",
              description: t("formatConditionStudio.conditionAlreadyExists", { clean }),
            })
            return false
          }
          onUpdateBundle((prev) => ({
            ...prev,
            message: setAtSegments(
              prev.message,
              ["format", "condition", "values", clean],
              {
                type: "STRING",
                value: "%player_world%",
              }
            ),
            localizations: mapBundleLocalizations(prev.localizations, (k, v) =>
              setAtSegments(
                v,
                ["message", "format", "condition", "values", clean],
                k.startsWith("ru")
                  ? { world: "Обычный мир", default: "Другой мир" }
                  : { world: "Overworld", default: "Other world" }
              )
            ),
          }))
          setSelectedId(clean)
          setPreviewBranchKey(null)
          toast.add({
            type: "success",
            description: t("formatConditionStudio.createdCondition", { clean }),
          })
          return true
        }}
      />

      <CreateEntityDialog
        open={addingBranch}
        onOpenChange={setAddingBranch}
        title={t("formatConditionStudio.newConditionBranch")}
        description={t("formatConditionStudio.mapsAPlaceholderValueTo")}
        fields={[
          {
            key: "key",
            label: t("formatConditionStudio.valueOrThreshold"),
            placeholder: "world_nether",
            mono: true,
          },
          {
            key: "val",
            label: t("formatConditionStudio.outputText"),
            placeholder: t("formatConditionStudio.nether"),
          },
        ]}
        onSubmit={(vals) => {
          const k = (vals.key ?? "").trim()
          if (!k) return false
          updateBranch(k, (vals.val ?? "").trim() || k)
          setPreviewBranchKey(k)
          return true
        }}
      />
      {null}
    </ModuleWorkspace>
  )
}
