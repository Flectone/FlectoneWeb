"use client"

import { useState } from "react"
import { ArrowDown, ArrowUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { getAtPath, setAtSegments } from "../../_lib/bundle-diff"
import type { JsonRecord, PulseConfigBundle } from "../../_lib/bundle-types"
import {
  isPlainObject as isObj,
  normalizeStringFrames as normalizeFrames,
} from "../../_lib/config-adapters"
import { useEditorI18n } from "../../_lib/editor-i18n"
import { useEditorPlatform } from "../../_lib/editor-platform"
import { formatTicksHuman } from "../../_lib/minimessage-helper"
import { LiveSidebarPreview, reorderArray } from "../minecraft-previews"
import { ModulePageHeader, ModuleWorkspace } from "../module-header"
import {
  EditorCheckbox,
  EditorSliderField,
  InlineModulePermission,
  InspectorSection,
  LocaleSwitcher,
  MiniMessageField,
} from "../smart-widgets"

export function BundleSidebarStudio({
  bundle,
  fcolors,
  onUpdateBundle,
}: {
  bundle: PulseConfigBundle
  fcolors: Record<string, string>
  onUpdateBundle: (updater: (prev: PulseConfigBundle) => PulseConfigBundle) => void
}) {
  const { locale, defaultConfigLang, t } = useEditorI18n()
  const { isHytale } = useEditorPlatform()
  const [lang, setLang] = useState<string>(defaultConfigLang)
  const [frameIdx, setFrameIdx] = useState(0)
  const [selectedLineIdx, setSelectedLineIdx] = useState<number>(1)

  const sbCfg = getAtPath(bundle.message, "sidebar")
  const sbObj: JsonRecord = isObj(sbCfg) ? sbCfg : {}
  const sbEnabled = Boolean(sbObj.enable)
  const ticker = isObj(sbObj.ticker) ? sbObj.ticker : {}
  const period = Number(ticker.period ?? 100)
  const hytaleWidth = Number(sbObj.width ?? 250)
  const hytaleHeight = Number(sbObj.height ?? 300)
  const hytaleTop = Number(sbObj.top ?? 300)
  const hytaleRight = Number(sbObj.right ?? 5)
  const hytaleLabelTop = Number(sbObj.label_top ?? 0)
  const hytaleLabelLeft = Number(sbObj.label_left ?? 4)
  const hytaleBackground = String(sbObj.background ?? "#1E1E1E60")

  const frames = normalizeFrames(
    getAtPath(bundle.localizations[lang], "message.sidebar.values")
  )
  const safeFrameIdx =
    frames.length > 0 ? Math.min(frameIdx, frames.length - 1) : 0
  const lines = frames[safeFrameIdx] ?? [" ", "<fcolor:1>FlectonePulse"]
  const safeLineIdx = Math.min(selectedLineIdx, Math.max(0, lines.length - 1))

  const updateFrames = (nextFrames: string[][]) => {
    onUpdateBundle((prev) => ({
      ...prev,
      localizations: {
        ...prev.localizations,
        [lang]: setAtSegments(
          prev.localizations[lang],
          ["message", "sidebar", "values"],
          nextFrames
        ),
      },
    }))
  }

  const updateLines = (nextLines: string[]) => {
    const copy = [...frames]
    copy[safeFrameIdx] = nextLines
    updateFrames(copy)
  }

  const updateSbCfg = (segs: string[], val: unknown) => {
    onUpdateBundle((prev) => ({
      ...prev,
      message: setAtSegments(prev.message, ["sidebar", ...segs], val),
    }))
  }

  return (
    <ModuleWorkspace
      header={
        <ModulePageHeader
          title={t("sidebarStudio.sidebar")}
          docsHref="/pulse/docs/message/sidebar"
          description={t("sidebarStudio.rightHandInGameScoreboard")}
          enabled={sbEnabled}
          onToggleEnabled={(c) => updateSbCfg(["enable"], c)}
        />
      }
      previewTabs={frames.map((_, idx) => ({
        id: String(idx),
        label: t("common.frame", { value: idx + 1 }),
      }))}
      activePreviewTab={String(safeFrameIdx)}
      onSelectPreviewTab={(id) => {
        setFrameIdx(Number(id))
        setSelectedLineIdx(1)
      }}
      onAddPreviewTab={() => {
        const next = [
          ...frames,
          [
            " ",
            lang.startsWith("ru")
              ? "<fcolor:1>Онлайн <replacement:online>"
              : "<fcolor:1>Online <replacement:online>",
            " ",
            "<fcolor:2>FlectonePulse",
          ],
        ]
        updateFrames(next)
        setFrameIdx(next.length - 1)
      }}
      addPreviewTabLabel={t("common.frame2")}
      onDeletePreviewTab={
        frames.length > 1
          ? (tabId) => {
              const delIdx = Number(tabId)
              const next = frames.filter((_, i) => i !== delIdx)
              updateFrames(next)
              if (delIdx < safeFrameIdx) {
                setFrameIdx(safeFrameIdx - 1)
              } else if (delIdx === safeFrameIdx) {
                setFrameIdx(Math.max(0, safeFrameIdx - 1))
              }
            }
          : undefined
      }
      deletePreviewTabLabel={(tab) =>
        t("common.delete2", { label: tab.label })
      }
      previewAction={<LocaleSwitcher value={lang} onChange={setLang} availableLocales={Object.keys(bundle.localizations)} />}
      preview={
        <LiveSidebarPreview
          frames={frames}
          background={isHytale ? hytaleBackground : undefined}
          hytaleLayout={
            isHytale
              ? {
                  width: hytaleWidth,
                  height: hytaleHeight,
                  top: hytaleTop,
                  right: hytaleRight,
                  labelTop: hytaleLabelTop,
                  labelLeft: hytaleLabelLeft,
                }
              : undefined
          }
          periodTicks={period}
          fcolors={fcolors}
          bundle={bundle}
          lang={lang}
          forcedFrameIdx={safeFrameIdx}
          selectedLineIdx={safeLineIdx}
          onSelectLine={(idx) => setSelectedLineIdx(idx)}
          onReorderLine={
            lines.length > 1
              ? (fromIdx, toIdx) => {
                  updateLines(reorderArray(lines, fromIdx, toIdx))
                  setSelectedLineIdx(toIdx)
                }
              : undefined
          }
          onAddLine={
            lines.length < 16
              ? () => {
                  const next = [...lines, " "]
                  updateLines(next)
                  setSelectedLineIdx(next.length - 1)
                }
              : undefined
          }
          onDeleteActiveLine={
            lines.length > 1
              ? () => {
                  const copy = lines.filter((_, i) => i !== safeLineIdx)
                  updateLines(copy)
                  setSelectedLineIdx(Math.max(0, safeLineIdx - 1))
                }
              : undefined
          }
        />
      }
      previewFooter={
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-foreground">
              {safeLineIdx === 0 && !isHytale
                ? t("common.title")
                : t("sidebarStudio.line", { safeLineIdx: isHytale ? safeLineIdx + 1 : safeLineIdx })}
            </span>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                disabled={safeLineIdx === 0}
                aria-label={t("common.moveUp")}
                onClick={() => {
                  const copy = [...lines]
                  ;[copy[safeLineIdx - 1], copy[safeLineIdx]] = [
                    copy[safeLineIdx],
                    copy[safeLineIdx - 1],
                  ]
                  updateLines(copy)
                  setSelectedLineIdx(safeLineIdx - 1)
                }}
              >
                <ArrowUp className="size-3.5" />
              </Button>
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                disabled={safeLineIdx === lines.length - 1}
                aria-label={t("common.moveDown")}
                onClick={() => {
                  const copy = [...lines]
                  ;[copy[safeLineIdx + 1], copy[safeLineIdx]] = [
                    copy[safeLineIdx],
                    copy[safeLineIdx + 1],
                  ]
                  updateLines(copy)
                  setSelectedLineIdx(safeLineIdx + 1)
                }}
              >
                <ArrowDown className="size-3.5" />
              </Button>
            </div>
          </div>
          <MiniMessageField
            rows={2}
            value={(lines[safeLineIdx] ?? "") === " " ? "" : (lines[safeLineIdx] ?? "")}
            onChange={(nextVal) => {
              const copy = [...lines]
              copy[safeLineIdx] = nextVal === "" ? " " : nextVal
              updateLines(copy)
            }}
          />
        </div>
      }
      inspector={
        <>
          <InspectorSection title={t("common.settings")}>
            <EditorCheckbox
              label={t("common.randomizeFrames")}
              checked={Boolean(isObj(sbCfg) ? sbCfg.random : true)}
              onCheckedChange={(c) => updateSbCfg(["random"], c)}
            />
            <EditorSliderField
              label={t("common.frameInterval")}
              displayValue={formatTicksHuman(period, locale)}
              min={10}
              max={600}
              step={10}
              value={Math.min(600, period)}
              onValueChange={(n) =>
                updateSbCfg(["ticker"], {
                  ...ticker,
                  enable: true,
                  period: n,
                })
              }
            />
          </InspectorSection>

          {isHytale && (
            <InspectorSection title={t("sidebarStudio.hudLayoutBackground")}>
              <Field>
                <FieldLabel>{t("sidebarStudio.backgroundRrggbbaa")}</FieldLabel>
                <div className="flex items-center gap-2">
                  <span
                    className="size-8 shrink-0 rounded-md border border-border/80"
                    style={{ backgroundColor: hytaleBackground }}
                  />
                  <Input
                    value={hytaleBackground}
                    onChange={(e) => updateSbCfg(["background"], e.target.value)}
                    placeholder="#1E1E1E60"
                    className="font-mono text-xs"
                  />
                </div>
              </Field>
              <div className="grid grid-cols-2 gap-2.5">
                <Field>
                  <FieldLabel>{t("sidebarStudio.width")}</FieldLabel>
                  <Input
                    type="number"
                    min={80}
                    max={800}
                    value={hytaleWidth}
                    onChange={(e) =>
                      updateSbCfg(["width"], Number(e.target.value) || 250)
                    }
                    className="font-mono text-xs"
                  />
                </Field>
                <Field>
                  <FieldLabel>{t("common.height")}</FieldLabel>
                  <Input
                    type="number"
                    min={60}
                    max={1000}
                    value={hytaleHeight}
                    onChange={(e) =>
                      updateSbCfg(["height"], Number(e.target.value) || 300)
                    }
                    className="font-mono text-xs"
                  />
                </Field>
                <Field>
                  <FieldLabel>{t("sidebarStudio.topOffset")}</FieldLabel>
                  <Input
                    type="number"
                    min={0}
                    max={1000}
                    value={hytaleTop}
                    onChange={(e) =>
                      updateSbCfg(["top"], Number(e.target.value) || 0)
                    }
                    className="font-mono text-xs"
                  />
                </Field>
                <Field>
                  <FieldLabel>{t("sidebarStudio.rightOffset")}</FieldLabel>
                  <Input
                    type="number"
                    min={0}
                    max={400}
                    value={hytaleRight}
                    onChange={(e) =>
                      updateSbCfg(["right"], Number(e.target.value) || 0)
                    }
                    className="font-mono text-xs"
                  />
                </Field>
                <Field>
                  <FieldLabel>{t("sidebarStudio.labelTop")}</FieldLabel>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={hytaleLabelTop}
                    onChange={(e) =>
                      updateSbCfg(["label_top"], Number(e.target.value) || 0)
                    }
                    className="font-mono text-xs"
                  />
                </Field>
                <Field>
                  <FieldLabel>{t("sidebarStudio.labelLeft")}</FieldLabel>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={hytaleLabelLeft}
                    onChange={(e) =>
                      updateSbCfg(["label_left"], Number(e.target.value) || 0)
                    }
                    className="font-mono text-xs"
                  />
                </Field>
              </div>
            </InspectorSection>
          )}

          <InspectorSection title={t("common.permissions")}>
            <InlineModulePermission
              bundle={bundle}
              path="message.sidebar"
              label={t("sidebarStudio.viewSidebarPermission")}
              onUpdateBundle={onUpdateBundle}
            />
          </InspectorSection>
        </>
      }
    />
  )
}
