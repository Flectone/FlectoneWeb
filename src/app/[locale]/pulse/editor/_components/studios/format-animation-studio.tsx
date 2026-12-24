"use client"

import { useState } from "react"
import { ColorList } from "@/components/features/color-list"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { toast } from "@/components/ui/toast"
import { hexToRgb, rgbToHex } from "../../_lib/ansi-minimessage"
import {
  getAtPath,
  mapBundleLocalizations,
  sanitizeConfigKey,
  setAtSegments,
} from "../../_lib/bundle-diff"
import type { JsonRecord, PulseConfigBundle } from "../../_lib/bundle-types"
import { isPlainObject } from "../../_lib/config-adapters"
import { useEditorI18n } from "../../_lib/editor-i18n"
import { LiveAnimationPreview } from "../minecraft-previews"
import { ModulePageHeader, ModuleWorkspace } from "../module-header"
import {
  CreateEntityDialog,
  EditorCheckbox,
  EditorSegmented,
  EditorSliderField,
  InlineModulePermission,
  InspectorSection,
  LocaleSwitcher,
} from "../smart-widgets"

function buildGradientFrames(
  text: string,
  colors: string[],
  gradientLength: number,
  charsPerColor: number,
  direction: "ltr" | "rtl"
): string[] {
  if (!text) return [""]
  const safeColors = colors.length > 0 ? colors : ["#a6dbff", "#5faefa"]
  const len = Math.max(2, gradientLength)
  const fullGradient: string[] = []

  if (safeColors.length === 1) {
    for (let i = 0; i < len; i++) fullGradient.push(safeColors[0])
  } else {
    const stepsPerSeg = Math.max(2, Math.floor(len / safeColors.length))
    for (let i = 0; i < safeColors.length; i++) {
      const [r1, g1, b1] = hexToRgb(safeColors[i]) ?? [0, 0, 0]
      const [r2, g2, b2] =
        hexToRgb(safeColors[(i + 1) % safeColors.length]) ?? [0, 0, 0]
      for (let s = 0; s < stepsPerSeg - 1; s++) {
        const t = stepsPerSeg <= 1 ? 0 : s / (stepsPerSeg - 1)
        fullGradient.push(
          rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t)
        )
      }
    }
    while (fullGradient.length < len && fullGradient.length > 0) {
      fullGradient.push(fullGradient[fullGradient.length - 1])
    }
  }

  const frames: string[] = []
  const total = fullGradient.length
  const step = Math.max(1, charsPerColor)
  for (let f = 0; f < total; f++) {
    let offset = f % total
    if (direction === "rtl") offset = (total - offset) % total
    const shifted = [...fullGradient.slice(-offset), ...fullGradient.slice(0, -offset)]
    let out = ""
    for (let i = 0; i < text.length; i++) {
      const c = shifted[Math.floor(i / step) % shifted.length]
      out += `<${c}>${text[i]}`
    }
    frames.push(out)
  }
  return frames
}

function extractPlainTextFromFrame(frame: string): string {
  const stripped = frame.replace(/<[^>]+>/g, "").trim()
  return stripped || "FlectonePulse"
}

function extractSeedColorsFromFrame(frame: string): string[] {
  const matches = frame.match(/#[0-9a-fA-F]{6}/g)
  if (!matches || matches.length === 0) return ["#a6dbff", "#5faefa"]
  const unique = Array.from(new Set(matches.map((m) => m.toLowerCase())))
  if (unique.length === 1) return [unique[0], "#5faefa"]
  return [unique[0], unique[Math.floor(unique.length / 2)]]
}

export function FormatAnimationStudio({
  bundle,
  fcolors,
  onUpdateBundle,
}: {
  bundle: PulseConfigBundle
  fcolors: Record<string, string>
  onUpdateBundle: (updater: (prev: PulseConfigBundle) => PulseConfigBundle) => void
}) {
  const { defaultConfigLang, t } = useEditorI18n()
  const [lang, setLang] = useState<string>(defaultConfigLang)
  const [selectedId, setSelectedId] = useState("flectonepulse")
  const [adding, setAdding] = useState(false)

  const animCfgRaw = getAtPath(bundle.message, "format.animation")
  const animCfg: JsonRecord = isPlainObject(animCfgRaw) ? animCfgRaw : {}
  const enabled = Boolean(animCfg.enable ?? true)
  const valuesCfg: JsonRecord = isPlainObject(animCfg.values)
    ? (animCfg.values as JsonRecord)
    : {}
  const locValuesRaw = getAtPath(
    bundle.localizations[lang],
    "message.format.animation.values"
  )
  const locValues: JsonRecord = isPlainObject(locValuesRaw) ? locValuesRaw : {}

  const ids = Array.from(
    new Set([...Object.keys(valuesCfg), ...Object.keys(locValues)])
  )
  const activeId = ids.includes(selectedId) ? selectedId : (ids[0] ?? "flectonepulse")

  const activeCfg: JsonRecord = isPlainObject(valuesCfg[activeId])
    ? (valuesCfg[activeId] as JsonRecord)
    : {}
  const intervalTicks = Math.max(1, Number(activeCfg.interval ?? 5))
  const isRaw = Boolean(activeCfg.raw ?? false)

  const frames: string[] = Array.isArray(locValues[activeId])
    ? (locValues[activeId] as unknown[]).map(String)
    : ["<gradient:#A6D8FF:#4DA6FF>FlectonePulse</gradient>"]

  const genKey = `${activeId}:${lang}`
  const [genState, setGenState] = useState<{
    forKey: string
    text: string
    colors: string[]
    gradientLength: number
    charsPerColor: number
    direction: "ltr" | "rtl"
  }>(() => ({
    forKey: genKey,
    text: extractPlainTextFromFrame(frames[0] ?? "FlectonePulse"),
    colors: extractSeedColorsFromFrame(frames[0] ?? ""),
    gradientLength: Math.max(6, frames.length),
    charsPerColor: 1,
    direction: "ltr",
  }))

  const activeGen =
    genState.forKey === genKey
      ? genState
      : {
          forKey: genKey,
          text: extractPlainTextFromFrame(frames[0] ?? "FlectonePulse"),
          colors: extractSeedColorsFromFrame(frames[0] ?? ""),
          gradientLength: Math.max(6, frames.length),
          charsPerColor: 1,
          direction: "ltr" as const,
        }

  const updateFrames = (next: string[]) => {
    onUpdateBundle((prev) => ({
      ...prev,
      localizations: {
        ...prev.localizations,
        [lang]: setAtSegments(
          prev.localizations[lang],
          ["message", "format", "animation", "values", activeId],
          next
        ),
      },
    }))
  }

  const applyGenerator = (
    patch: Partial<Omit<typeof activeGen, "forKey">>
  ) => {
    const next = { ...activeGen, ...patch, forKey: genKey }
    setGenState(next)
    const generated = buildGradientFrames(
      next.text,
      next.colors,
      next.gradientLength,
      next.charsPerColor,
      next.direction
    )
    updateFrames(generated)
  }

  const updateAnimProp = (key: string, val: unknown) => {
    onUpdateBundle((prev) => ({
      ...prev,
      message: setAtSegments(
        prev.message,
        ["format", "animation", "values", activeId, key],
        val
      ),
    }))
  }

  const deleteAnimation = (targetId: string = activeId) => {
    if (ids.length <= 1) return
    onUpdateBundle((prev) => ({
      ...prev,
      message: setAtSegments(
        prev.message,
        ["format", "animation", "values", targetId],
        undefined
      ),
      localizations: mapBundleLocalizations(prev.localizations, (_k, v) =>
        setAtSegments(
          v,
          ["message", "format", "animation", "values", targetId],
          undefined
        )
      ),
    }))
    if (targetId === activeId) {
      setSelectedId(ids.find((x) => x !== targetId) ?? "flectonepulse")
    }
  }

  return (
    <ModuleWorkspace
      header={
        <ModulePageHeader
          title={t("common.animation")}
          docsHref="/pulse/docs/message/format/animation"
          description={t("formatAnimationStudio.animatedGradientTextForTab")}
          enabled={enabled}
          onToggleEnabled={(c) =>
            onUpdateBundle((prev) => ({
              ...prev,
              message: setAtSegments(
                prev.message,
                ["format", "animation", "enable"],
                c
              ),
            }))
          }
        />
      }
      previewTabs={ids.map((id) => ({ id, label: id }))}
      activePreviewTab={activeId}
      onSelectPreviewTab={setSelectedId}
      onAddPreviewTab={() => setAdding(true)}
      addPreviewTabLabel={t("common.animation")}
      onDeletePreviewTab={ids.length > 1 ? deleteAnimation : undefined}
      deletePreviewTabLabel={(tab) =>
        t("formatAnimationStudio.deleteAnimation", { label: tab.label })
      }
      previewAction={<LocaleSwitcher value={lang} onChange={setLang} availableLocales={Object.keys(bundle.localizations)} />}
      preview={
        <LiveAnimationPreview
          frames={frames}
          intervalTicks={intervalTicks}
          fcolors={fcolors}
          bundle={bundle}
          lang={lang}
        />
      }
      previewFooter={
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel>{t("formatAnimationStudio.animationText")}</FieldLabel>
              <Input
                value={activeGen.text}
                onChange={(e) => applyGenerator({ text: e.target.value })}
                placeholder="FlectonePulse"
              />
            </Field>
            <Field>
              <FieldLabel>{t("formatAnimationStudio.direction")}</FieldLabel>
              <EditorSegmented
                ariaLabel={t("formatAnimationStudio.animationDirection")}
                fullWidth
                value={activeGen.direction}
                onChange={(dir) => applyGenerator({ direction: dir })}
                items={[
                  { id: "ltr", label: t("formatAnimationStudio.right") },
                  { id: "rtl", label: t("formatAnimationStudio.left") },
                ]}
              />
            </Field>
          </div>

          <div className="min-w-0">
            <ColorList
              colors={activeGen.colors}
              onChange={(colors) => applyGenerator({ colors })}
              label={t("formatAnimationStudio.gradientColors")}
            />
          </div>
        </div>
      }
      inspector={
        <>
          <InspectorSection title={t("formatAnimationStudio.waveSettings")}>
            <EditorSliderField
              label={t("common.interval")}
              displayValue={t("formatAnimationStudio.ms", { value: intervalTicks * 50 })}
              min={1}
              max={40}
              step={1}
              value={Math.min(40, intervalTicks)}
              onValueChange={(n) => updateAnimProp("interval", Math.max(1, n))}
            />
            <EditorSliderField
              label={t("formatAnimationStudio.waveLength")}
              displayValue={t("formatAnimationStudio.frames", { gradientLength: activeGen.gradientLength })}
              min={4}
              max={40}
              step={1}
              value={activeGen.gradientLength}
              onValueChange={(n) => applyGenerator({ gradientLength: n })}
            />
            <EditorSliderField
              label={t("formatAnimationStudio.charsPerColor")}
              displayValue={activeGen.charsPerColor}
              min={1}
              max={10}
              step={1}
              value={activeGen.charsPerColor}
              onValueChange={(n) => applyGenerator({ charsPerColor: n })}
            />
            <EditorCheckbox
              label={t("formatAnimationStudio.skipMinimessageParsing")}
              checked={isRaw}
              onCheckedChange={(c) => updateAnimProp("raw", c)}
            />
          </InspectorSection>

          <InspectorSection title={t("common.permissions")}>
            <InlineModulePermission
              bundle={bundle}
              path="message.format.animation"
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
        title={t("formatAnimationStudio.newAnimation")}
        description={t("formatAnimationStudio.createsAnTagWithA")}
        fields={[
          {
            key: "name",
            label: t("formatAnimationStudio.tagName"),
            placeholder: "server_logo",
            mono: true,
          },
        ]}
        onSubmit={(vals) => {
          const clean = sanitizeConfigKey(vals.name ?? "")
          if (!clean) return false
          if (ids.includes(clean)) {
            toast.add({
              type: "error",
              description: t("formatAnimationStudio.animationAlreadyExists", { clean }),
            })
            return false
          }
          const sampleFrames = buildGradientFrames(
            clean,
            ["#a6dbff", "#5faefa"],
            Math.max(8, clean.length * 2),
            1,
            "ltr"
          )
          onUpdateBundle((prev) => ({
            ...prev,
            message: setAtSegments(
              prev.message,
              ["format", "animation", "values", clean],
              { raw: false, interval: 2 }
            ),
            localizations: mapBundleLocalizations(prev.localizations, (_k, v) =>
              setAtSegments(
                v,
                ["message", "format", "animation", "values", clean],
                sampleFrames
              )
            ),
          }))
          setSelectedId(clean)
          toast.add({
            type: "success",
            description: t("formatAnimationStudio.createdAnimation", { clean }),
          })
          return true
        }}
      />
      {null}
    </ModuleWorkspace>
  )
}
