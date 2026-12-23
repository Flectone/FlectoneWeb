"use client"

import { useState } from "react"
import { Copy } from "lucide-react"
import { Button } from "@/components/ui/button"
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
import { copyTextToClipboard } from "../../_lib/clipboard"
import { EditorSelect, type EditorSelectOption } from "../editor-select"
import { InteractiveChatNodesCanvas } from "../minecraft-previews"
import { ModulePageHeader, ModuleWorkspace } from "../module-header"
import {
  CreateEntityDialog,
  EditorSliderField,
  InlineModulePermission,
  InspectorSection,
  LocaleSwitcher,
} from "../smart-widgets"

const PADDING_TYPE_OPTIONS_RU: EditorSelectOption[] = [
  { value: "LEFT", label: "Слева (LEFT)" },
  { value: "RIGHT", label: "Справа (RIGHT)" },
  { value: "CENTER", label: "По центру (CENTER)" },
  { value: "CENTER_LEFT", label: "По центру, больше слева" },
  { value: "CENTER_RIGHT", label: "По центру, больше справа" },
]

const PADDING_TYPE_OPTIONS_EN: EditorSelectOption[] = [
  { value: "LEFT", label: "Left (LEFT)" },
  { value: "RIGHT", label: "Right (RIGHT)" },
  { value: "CENTER", label: "Center (CENTER)" },
  { value: "CENTER_LEFT", label: "Center left (CENTER_LEFT)" },
  { value: "CENTER_RIGHT", label: "Center right (CENTER_RIGHT)" },
]

export function FormatPaddingStudio({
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
  const [selectedId, setSelectedId] = useState<string>("")
  const [sampleText, setSampleText] = useState(isEn ? "Hello!" : "Привет!")
  const [adding, setAdding] = useState(false)

  const cfgRaw = getAtPath(bundle.message, "format.padding")
  const cfg: JsonRecord = isPlainObject(cfgRaw) ? cfgRaw : {}
  const enabled = Boolean(cfg.enable ?? true)
  const maxLength = Math.max(1, Number(cfg.max_length ?? 512))
  const cfgValues: JsonRecord = isPlainObject(cfg.values)
    ? (cfg.values as JsonRecord)
    : {}

  const locRaw = getAtPath(
    bundle.localizations[lang],
    "message.format.padding.values"
  )
  const locValues: JsonRecord = isPlainObject(locRaw) ? locRaw : {}

  const presetKeys = Array.from(
    new Set([...Object.keys(cfgValues), ...Object.keys(locValues)])
  )
  const activeKey =
    selectedId && presetKeys.includes(selectedId)
      ? selectedId
      : (presetKeys[0] ?? "")

  const activeCfg: JsonRecord = isPlainObject(cfgValues[activeKey])
    ? (cfgValues[activeKey] as JsonRecord)
    : {}
  const activeLoc: JsonRecord = isPlainObject(locValues[activeKey])
    ? (locValues[activeKey] as JsonRecord)
    : {}

  const activeType = String(activeCfg.type ?? "CENTER")
  const activeLength = Math.max(0, Number(activeCfg.length ?? 5))
  const activeStart = String(activeLoc.start ?? "")
  const activeSymbol = String(activeLoc.symbol ?? " ")
  const activeEnd = String(activeLoc.end ?? "")

  const updateCfg = (segs: string[], val: unknown) => {
    onUpdateBundle((prev) => ({
      ...prev,
      message: setAtSegments(prev.message, ["format", "padding", ...segs], val),
    }))
  }

  const updateLocField = (key: string, field: "start" | "symbol" | "end", val: string) => {
    onUpdateBundle((prev) => ({
      ...prev,
      localizations: {
        ...prev.localizations,
        [lang]: setAtSegments(
          prev.localizations[lang],
          ["message", "format", "padding", "values", key, field],
          val
        ),
      },
    }))
  }

  const deletePreset = (key: string) => {
    onUpdateBundle((prev) => ({
      ...prev,
      message: setAtSegments(
        prev.message,
        ["format", "padding", "values", key],
        undefined
      ),
      permission: setAtSegments(
        prev.permission,
        ["message", "format", "padding", "values", key],
        undefined
      ),
      localizations: mapBundleLocalizations(prev.localizations, (_k, v) =>
        setAtSegments(
          v,
          ["message", "format", "padding", "values", key],
          undefined
        )
      ),
    }))
    setSelectedId("")
  }

  const tagUsage = activeKey
    ? `<padding:${activeKey}:${sampleText || (isEn ? "text" : "текст")}>`
    : `<padding:CENTER:6:${sampleText || (isEn ? "text" : "текст")}>`

  return (
    <ModuleWorkspace
      header={
        <ModulePageHeader
          title={t("formatPaddingStudio.padding")}
          docsHref="/pulse/docs/message/format/padding"
          description={t("formatPaddingStudio.paddingAndFramingPresetsFor")}
          enabled={enabled}
          onToggleEnabled={(c) => updateCfg(["enable"], c)}
        />
      }
      previewTitle={
        activeKey
          ? t("formatPaddingStudio.preset2", { activeKey })
          : t("formatPaddingStudio.paddingPreview")
      }
      previewAction={
        <LocaleSwitcher
          value={lang}
          onChange={setLang}
          availableLocales={Object.keys(bundle.localizations)}
        />
      }
      preview={
        <InteractiveChatNodesCanvas
          nodes={
            presetKeys.length > 0
              ? presetKeys.map((k) => ({
                  id: k,
                  label: k,
                  rawText: `<display_name><fcolor:3>: <fcolor:4><padding:${k}:${sampleText || (isEn ? "Hello!" : "Привет!")}>`,
                }))
              : [
                  {
                    id: "__empty",
                    label: t("formatPaddingStudio.sample"),
                    rawText: `<display_name><fcolor:3>: <fcolor:4><padding:CENTER:6:${sampleText || (isEn ? "Hello!" : "Привет!")}>`,
                  },
                ]
          }
          activeId={activeKey || "__empty"}
          onSelect={(id) => {
            if (id !== "__empty") setSelectedId(id)
          }}
          onAdd={() => setAdding(true)}
          addLabel={t("formatPaddingStudio.preset")}
          onDeleteActive={activeKey ? () => deletePreset(activeKey) : undefined}
          deleteLabel={
            activeKey
              ? t("formatPaddingStudio.delete", { activeKey })
              : undefined
          }
          fcolors={fcolors}
          bundle={bundle}
          lang={lang}
        />
      }
      previewFooter={
        activeKey ? (
          <div className="space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="flex flex-1 items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/35 px-3 py-1.5">
                <code className="truncate font-mono text-xs text-foreground">
                  {tagUsage}
                </code>
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  aria-label={t("formatPaddingStudio.copyTag")}
                  onClick={() => {
                    void copyTextToClipboard(tagUsage)
                      .then(() =>
                        toast.add({
                          type: "success",
                          description: t("formatPaddingStudio.tagCopied"),
                        })
                      )
                      .catch(() =>
                        toast.add({
                          type: "error",
                          description: t("formatPaddingStudio.failedToCopyTag"),
                        })
                      )
                  }}
                >
                  <Copy className="size-3.5" />
                </Button>
              </div>
              <Input
                value={sampleText}
                onChange={(e) => setSampleText(e.target.value)}
                placeholder={t("formatPaddingStudio.sampleText")}
                className="h-8 text-sm sm:w-44"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Field>
                <FieldLabel>{t("formatPaddingStudio.start")}</FieldLabel>
                <Input
                  value={activeStart}
                  onChange={(e) =>
                    updateLocField(activeKey, "start", e.target.value)
                  }
                  placeholder={t("formatPaddingStudio.eG")}
                  className="font-mono text-sm"
                />
              </Field>
              <Field>
                <FieldLabel>{t("formatPaddingStudio.fillSymbol")}</FieldLabel>
                <Input
                  value={activeSymbol}
                  onChange={(e) =>
                    updateLocField(activeKey, "symbol", e.target.value)
                  }
                  placeholder={t("formatPaddingStudio.spaceOr")}
                  className="font-mono text-sm"
                />
              </Field>
              <Field>
                <FieldLabel>{t("formatPaddingStudio.end")}</FieldLabel>
                <Input
                  value={activeEnd}
                  onChange={(e) =>
                    updateLocField(activeKey, "end", e.target.value)
                  }
                  placeholder={t("formatPaddingStudio.eG")}
                  className="font-mono text-sm"
                />
              </Field>
            </div>
          </div>
        ) : undefined
      }
      inspector={
        <>
          {activeKey && (
            <InspectorSection title={activeKey}>
              <Field>
                <FieldLabel>{t("formatPaddingStudio.alignment")}</FieldLabel>
                <EditorSelect
                  ariaLabel={t("formatPaddingStudio.paddingAlignment")}
                  value={activeType}
                  options={
                    isEn ? PADDING_TYPE_OPTIONS_EN : PADDING_TYPE_OPTIONS_RU
                  }
                  onChange={(v) =>
                    updateCfg(["values", activeKey, "type"], v)
                  }
                />
              </Field>
              <EditorSliderField
                label={t("formatPaddingStudio.length")}
                displayValue={`${activeLength}`}
                value={Math.min(64, activeLength)}
                min={0}
                max={64}
                step={1}
                onValueChange={(v) =>
                  updateCfg(["values", activeKey, "length"], v)
                }
              />
              <InlineModulePermission
                bundle={bundle}
                path={`message.format.padding.values.${activeKey}`}
                label={t("formatPaddingStudio.presetPermission")}
                onUpdateBundle={onUpdateBundle}
              />
            </InspectorSection>
          )}

          <InspectorSection title={t("common.moduleSettings")}>
            <EditorSliderField
              label={t("formatPaddingStudio.maxPaddingLength")}
              displayValue={`${maxLength} ${t("formatPaddingStudio.chars")}`}
              value={Math.min(1024, maxLength)}
              min={1}
              max={1024}
              step={8}
              onValueChange={(v) => updateCfg(["max_length"], v)}
            />
          </InspectorSection>

          <InspectorSection title={t("common.permissions")}>
            <InlineModulePermission
              bundle={bundle}
              path="message.format.padding"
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
        title={t("formatPaddingStudio.newPaddingPreset")}
        description={t("formatPaddingStudio.createsANamedPresetFor")}
        fields={[
          {
            key: "name",
            label: t("formatPaddingStudio.presetName"),
            placeholder: "banner_center",
            mono: true,
          },
          {
            key: "symbol",
            label: t("formatPaddingStudio.fillSymbol"),
            placeholder: "-",
            mono: true,
          },
        ]}
        onSubmit={(vals) => {
          const clean = sanitizeConfigKey(vals.name ?? "")
          if (!clean || presetKeys.includes(clean)) return false
          const sym = vals.symbol || "-"
          onUpdateBundle((prev) => ({
            ...prev,
            message: setAtSegments(
              prev.message,
              ["format", "padding", "values", clean],
              { type: "CENTER", length: 6 }
            ),
            permission: setAtSegments(
              prev.permission,
              ["message", "format", "padding", "values", clean],
              {
                name: `flectonepulse.module.message.format.padding.${clean}`,
                type: "TRUE",
              }
            ),
            localizations: mapBundleLocalizations(prev.localizations, (_k, v) =>
              setAtSegments(
                v,
                ["message", "format", "padding", "values", clean],
                { symbol: sym, start: "", end: "" }
              )
            ),
          }))
          setSelectedId(clean)
          toast.add({
            type: "success",
            description: t("formatPaddingStudio.presetCreated", { clean }),
          })
          return true
        }}
      />
      {null}
    </ModuleWorkspace>
  )
}
