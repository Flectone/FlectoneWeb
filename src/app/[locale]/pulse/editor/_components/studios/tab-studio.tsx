"use client"

import { useState } from "react"
import { getAtPath, setAtSegments } from "../../_lib/bundle-diff"
import type { JsonRecord, PulseConfigBundle } from "../../_lib/bundle-types"
import {
  isPlainObject as isObj,
  normalizeStringFrames as normalizeFrames,
} from "../../_lib/config-adapters"
import { useEditorI18n } from "../../_lib/editor-i18n"
import { formatTicksHuman } from "../../_lib/minimessage-helper"
import { LiveTabPreview } from "../minecraft-previews"
import { ModulePageHeader, ModuleWorkspace } from "../module-header"
import {
  EditorCheckbox,
  EditorSegmented,
  EditorSliderField,
  EditorSwitch,
  InlineModulePermission,
  InspectorSection,
  LocaleSwitcher,
  MiniMessageField,
} from "../smart-widgets"

export function BundleTabStudio({
  bundle,
  fcolors,
  onUpdateBundle,
}: {
  bundle: PulseConfigBundle
  fcolors: Record<string, string>
  onUpdateBundle: (updater: (prev: PulseConfigBundle) => PulseConfigBundle) => void
}) {
  const { locale, isEn, defaultConfigLang, t } = useEditorI18n()
  const [section, setSection] = useState<"header" | "player" | "footer">("header")
  const [lang, setLang] = useState<string>(defaultConfigLang)
  const [onlineMode, setOnlineMode] = useState(true)
  const [headerFrameIdx, setHeaderFrameIdx] = useState(0)
  const [footerFrameIdx, setFooterFrameIdx] = useState(0)

  const tabCfg = getAtPath(bundle.message, "tab")
  const tabEnabled = isObj(tabCfg) ? Boolean(tabCfg.enable ?? true) : true
  const headerCfg =
    isObj(tabCfg) && isObj(tabCfg.header) ? (tabCfg.header as JsonRecord) : {}
  const footerCfg =
    isObj(tabCfg) && isObj(tabCfg.footer) ? (tabCfg.footer as JsonRecord) : {}
  const plnCfg =
    isObj(tabCfg) && isObj(tabCfg.playerlistname)
      ? (tabCfg.playerlistname as JsonRecord)
      : {}

  const headerLists = normalizeFrames(
    getAtPath(bundle.localizations[lang], "message.tab.header.lists")
  )
  const footerLists = normalizeFrames(
    getAtPath(bundle.localizations[lang], "message.tab.footer.lists")
  )
  const playerFormat = String(
    getAtPath(bundle.localizations[lang], "message.tab.playerlistname.format") ??
      ""
  )

  const safeHIdx =
    headerLists.length > 0 ? Math.min(headerFrameIdx, headerLists.length - 1) : 0
  const safeFIdx =
    footerLists.length > 0 ? Math.min(footerFrameIdx, footerLists.length - 1) : 0

  const headerFramesJoined = headerLists.map((lines) => lines.join("\n"))
  const footerFramesJoined = footerLists.map((lines) => lines.join("\n"))

  const updateSectionLists = (
    part: "header" | "footer",
    nextFrames: string[][]
  ) => {
    onUpdateBundle((prev) => ({
      ...prev,
      localizations: {
        ...prev.localizations,
        [lang]: setAtSegments(
          prev.localizations[lang],
          ["message", "tab", part, "lists"],
          nextFrames
        ),
      },
    }))
  }

  const updateTabCfg = (segs: string[], val: unknown) => {
    onUpdateBundle((prev) => ({
      ...prev,
      message: setAtSegments(prev.message, ["tab", ...segs], val),
    }))
  }

  const activeLists = section === "header" ? headerLists : footerLists
  const activeFrameIdx = section === "header" ? safeHIdx : safeFIdx
  const setActiveFrameIdx =
    section === "header" ? setHeaderFrameIdx : setFooterFrameIdx
  const activeFrameLines = activeLists[activeFrameIdx] ?? [""]

  const activePartCfg = section === "header" ? headerCfg : footerCfg
  const activePartTicker = isObj(activePartCfg.ticker)
    ? activePartCfg.ticker
    : {}
  const activePartPeriod = Number(activePartTicker.period ?? 100)

  return (
    <ModuleWorkspace
      header={
        <ModulePageHeader
          title={t("tabStudio.tabList")}
          docsHref="/pulse/docs/message/tab"
          description={t("tabStudio.customizeTabHeaderPlayerList")}
          enabled={tabEnabled}
          onToggleEnabled={(c) => updateTabCfg(["enable"], c)}
        />
      }
      previewTabs={
        section !== "player"
          ? activeLists.map((_, idx) => ({
              id: String(idx),
              label: `${section === "header" ? "Header" : "Footer"} ${idx + 1}`,
            }))
          : undefined
      }
      activePreviewTab={section !== "player" ? String(activeFrameIdx) : undefined}
      onSelectPreviewTab={
        section !== "player"
          ? (id) => setActiveFrameIdx(Number(id))
          : undefined
      }
      onAddPreviewTab={
        section !== "player"
          ? () => {
              const next = [...activeLists, ["<fcolor:2>FlectonePulse"]]
              updateSectionLists(section, next)
              setActiveFrameIdx(next.length - 1)
            }
          : undefined
      }
      addPreviewTabLabel={t("common.frame2")}
      onDeletePreviewTab={
        section !== "player" && activeLists.length > 1
          ? (tabId) => {
              const delIdx = Number(tabId)
              const next = activeLists.filter((_, i) => i !== delIdx)
              updateSectionLists(section, next)
              if (delIdx < activeFrameIdx) {
                setActiveFrameIdx(activeFrameIdx - 1)
              } else if (delIdx === activeFrameIdx) {
                setActiveFrameIdx(Math.max(0, activeFrameIdx - 1))
              }
            }
          : undefined
      }
      deletePreviewTabLabel={(tab) =>
        t("common.delete2", { label: tab.label })
      }
      previewTitle={section === "player" ? "TAB Player List" : undefined}
      previewAction={
        <div className="flex items-center gap-1.5">
          <EditorSegmented
            ariaLabel={t("common.tabMode")}
            value={onlineMode ? "online" : "offline"}
            onChange={(v) => setOnlineMode(v === "online")}
            items={[
              { id: "online", label: "Online" },
              { id: "offline", label: "Offline" },
            ]}
          />
          <LocaleSwitcher value={lang} onChange={setLang} availableLocales={Object.keys(bundle.localizations)} />
        </div>
      }
      preview={
        <LiveTabPreview
          headerFrames={headerCfg.enable === false ? [""] : headerFramesJoined}
          footerFrames={footerCfg.enable === false ? [""] : footerFramesJoined}
          playerFormat={plnCfg.enable === false ? undefined : playerFormat}
          periodTicks={activePartPeriod}
          fcolors={fcolors}
          bundle={bundle}
          lang={lang}
          onlineMode={onlineMode}
          activeSection={section}
          onSelectSection={setSection}
          forcedFrameIdx={
            section === "header"
              ? safeHIdx
              : section === "footer"
                ? safeFIdx
                : null
          }
        />
      }
      previewFooter={
        section === "player" ? (
          <div className="space-y-3">
            <MiniMessageField
              rows={2}
              value={playerFormat}
              onChange={(next) =>
                onUpdateBundle((prev) => ({
                  ...prev,
                  localizations: {
                    ...prev.localizations,
                    [lang]: setAtSegments(
                      prev.localizations[lang],
                      ["message", "tab", "playerlistname", "format"],
                      next
                    ),
                  },
                }))
              }
            />
            <p className="text-sm text-muted-foreground">
              {isEn ? (
                <>
                  In <strong>Online</strong> mode Minecraft draws the head on the left automatically, while in <strong>Offline</strong> mode it is added by{" "}
                  <code>&lt;player_head_or:&apos;&apos;&gt;</code>.
                </>
              ) : (
                <>
                  В режиме <strong>Online</strong> Minecraft сам рисует голову слева, а
                  в <strong>Offline</strong> её добавляет тег{" "}
                  <code>&lt;player_head_or:&apos;&apos;&gt;</code>.
                </>
              )}
            </p>
          </div>
        ) : (
          <MiniMessageField
            rows={4}
            newlineMode="newline"
            value={activeFrameLines.join("\n")}
            onChange={(text) => {
              const next = [...activeLists]
              next[activeFrameIdx] = text.split("\n")
              updateSectionLists(section, next)
            }}
          />
        )
      }
      inspector={
        section === "player" ? (
          <>
            <InspectorSection title={t("tabStudio.playerRow")}>
              <EditorSwitch
                label={t("tabStudio.enablePlayerFormat")}
                checked={Boolean(plnCfg.enable ?? true)}
                onCheckedChange={(c) =>
                  updateTabCfg(["playerlistname", "enable"], c)
                }
              />
              <EditorSliderField
                label={t("common.refresh")}
                displayValue={formatTicksHuman(Number(plnCfg.refresh ?? 600), locale)}
                min={20}
                max={2400}
                step={20}
                value={Math.min(2400, Number(plnCfg.refresh ?? 600))}
                onValueChange={(n) =>
                  updateTabCfg(["playerlistname", "refresh"], n)
                }
              />
            </InspectorSection>
            <InspectorSection title={t("common.permissions")}>
              <InlineModulePermission
                bundle={bundle}
                path="message.tab.playerlistname"
                label={t("tabStudio.playerFormatPermission")}
                onUpdateBundle={onUpdateBundle}
              />
            </InspectorSection>
          </>
        ) : (
          <>
            <InspectorSection
              title={section === "header" ? "Header" : "Footer"}
            >
              <EditorSwitch
                label={
                  section === "header"
                    ? t("tabStudio.showHeader")
                    : t("tabStudio.showFooter")
                }
                checked={Boolean(activePartCfg.enable ?? true)}
                onCheckedChange={(c) => updateTabCfg([section, "enable"], c)}
              />
              <EditorCheckbox
                label={t("common.randomizeFrames")}
                checked={Boolean(activePartCfg.random ?? true)}
                onCheckedChange={(c) => updateTabCfg([section, "random"], c)}
              />
              <EditorSliderField
                label={t("common.frameInterval")}
                displayValue={formatTicksHuman(activePartPeriod, locale)}
                min={10}
                max={600}
                step={10}
                value={Math.min(600, activePartPeriod)}
                onValueChange={(n) =>
                  updateTabCfg([section, "ticker"], {
                    ...activePartTicker,
                    enable: true,
                    period: n,
                  })
                }
              />
            </InspectorSection>
            <InspectorSection title={t("common.permissions")}>
              <InlineModulePermission
                bundle={bundle}
                path={`message.tab.${section}`}
                label={
                  section === "header"
                    ? t("tabStudio.viewHeaderPermission")
                    : t("tabStudio.viewFooterPermission")
                }
                onUpdateBundle={onUpdateBundle}
              />
            </InspectorSection>
          </>
        )
      }
    />
  )
}
