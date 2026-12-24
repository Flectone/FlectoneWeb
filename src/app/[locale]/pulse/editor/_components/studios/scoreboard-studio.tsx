"use client"

import { useState } from "react"
import Callout from "@/components/shared/callout"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { getAtPath, setAtSegments } from "../../_lib/bundle-diff"
import type { JsonRecord, PulseConfigBundle } from "../../_lib/bundle-types"
import { isPlainObject as isObj } from "../../_lib/config-adapters"
import { useEditorI18n } from "../../_lib/editor-i18n"
import { useEditorPlatform } from "../../_lib/editor-platform"
import { formatTicksHuman } from "../../_lib/minimessage-helper"
import { EditorSelect, type EditorSelectOption } from "../editor-select"
import { LiveMinecraftSurfacePreview, LiveTabPreview } from "../minecraft-previews"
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

const TEAM_COLOR_OPTIONS_RU: Array<EditorSelectOption<string>> = [
  { value: "<white>", label: "Белый", swatchColor: "#FFFFFF" },
  { value: "<gray>", label: "Серый", swatchColor: "#AAAAAA" },
  { value: "<dark_gray>", label: "Тёмно-серый", swatchColor: "#555555" },
  { value: "<black>", label: "Чёрный", swatchColor: "#111111" },
  { value: "<aqua>", label: "Голубой", swatchColor: "#55FFFF" },
  { value: "<dark_aqua>", label: "Бирюзовый", swatchColor: "#00AAAA" },
  { value: "<blue>", label: "Синий", swatchColor: "#5555FF" },
  { value: "<dark_blue>", label: "Тёмно-синий", swatchColor: "#0000AA" },
  { value: "<green>", label: "Зелёный", swatchColor: "#55FF55" },
  { value: "<dark_green>", label: "Тёмно-зелёный", swatchColor: "#00AA00" },
  { value: "<yellow>", label: "Жёлтый", swatchColor: "#FFFF55" },
  { value: "<gold>", label: "Золотой", swatchColor: "#FFAA00" },
  { value: "<red>", label: "Красный", swatchColor: "#FF5555" },
  { value: "<dark_red>", label: "Тёмно-красный", swatchColor: "#AA0000" },
  { value: "<light_purple>", label: "Розовый", swatchColor: "#FF55FF" },
  { value: "<dark_purple>", label: "Фиолетовый", swatchColor: "#AA00AA" },
]

const TEAM_COLOR_OPTIONS_EN: Array<EditorSelectOption<string>> = [
  { value: "<white>", label: "White", swatchColor: "#FFFFFF" },
  { value: "<gray>", label: "Gray", swatchColor: "#AAAAAA" },
  { value: "<dark_gray>", label: "Dark gray", swatchColor: "#555555" },
  { value: "<black>", label: "Black", swatchColor: "#111111" },
  { value: "<aqua>", label: "Aqua", swatchColor: "#55FFFF" },
  { value: "<dark_aqua>", label: "Dark aqua", swatchColor: "#00AAAA" },
  { value: "<blue>", label: "Blue", swatchColor: "#5555FF" },
  { value: "<dark_blue>", label: "Dark blue", swatchColor: "#0000AA" },
  { value: "<green>", label: "Green", swatchColor: "#55FF55" },
  { value: "<dark_green>", label: "Dark green", swatchColor: "#00AA00" },
  { value: "<yellow>", label: "Yellow", swatchColor: "#FFFF55" },
  { value: "<gold>", label: "Gold", swatchColor: "#FFAA00" },
  { value: "<red>", label: "Red", swatchColor: "#FF5555" },
  { value: "<dark_red>", label: "Dark red", swatchColor: "#AA0000" },
  { value: "<light_purple>", label: "Light purple", swatchColor: "#FF55FF" },
  { value: "<dark_purple>", label: "Dark purple", swatchColor: "#AA00AA" },
]

export function BundleScoreboardStudio({
  bundle,
  fcolors,
  onUpdateBundle,
}: {
  bundle: PulseConfigBundle
  fcolors: Record<string, string>
  onUpdateBundle: (updater: (prev: PulseConfigBundle) => PulseConfigBundle) => void
}) {
  const { locale, isEn, defaultConfigLang, t } = useEditorI18n()
  const { isHytale } = useEditorPlatform()
  const teamColorOptions = isEn ? TEAM_COLOR_OPTIONS_EN : TEAM_COLOR_OPTIONS_RU
  const [lang, setLang] = useState<string>(defaultConfigLang)

  const scCfg = getAtPath(bundle.message, "scoreboard")
  const cfgObj: JsonRecord = isObj(scCfg) ? scCfg : {}
  const enabled = Boolean(cfgObj.enable ?? true)
  const nameVisible = Boolean(cfgObj.name_visible ?? false)
  const teamColor = String(cfgObj.color ?? "<white>")

  const prefix = String(
    getAtPath(bundle.localizations[lang], "message.scoreboard.prefix") ?? ""
  )
  const suffix = String(
    getAtPath(bundle.localizations[lang], "message.scoreboard.suffix") ?? ""
  )

  const updateCfg = (key: string, val: unknown) => {
    onUpdateBundle((prev) => ({
      ...prev,
      message: setAtSegments(prev.message, ["scoreboard", key], val),
    }))
  }

  const updateLoc = (key: "prefix" | "suffix", val: string) => {
    onUpdateBundle((prev) => ({
      ...prev,
      localizations: {
        ...prev.localizations,
        [lang]: setAtSegments(
          prev.localizations[lang],
          ["message", "scoreboard", key],
          val
        ),
      },
    }))
  }

  return (
    <ModuleWorkspace
      header={
        <ModulePageHeader
          title={t("scoreboardStudio.scoreboard")}
          docsHref="/pulse/docs/message/scoreboard"
          description={t("scoreboardStudio.nametagVisibilityPrefixSuffixTeam")}
          enabled={enabled}
          onToggleEnabled={(c) => updateCfg("enable", c)}
        />
      }
      previewTitle={
        !enabled || nameVisible
          ? t("common.nameplate")
          : t("scoreboardStudio.nameHidden")
      }
      previewAction={<LocaleSwitcher value={lang} onChange={setLang} availableLocales={Object.keys(bundle.localizations)} />}
      preview={
        <LiveMinecraftSurfacePreview
          rawText=""
          destination={{ type: "HEAD_TEXT" }}
          fcolors={fcolors}
          bundle={bundle}
          lang={lang}
          headLayerMode="scoreboard"
        />
      }
      previewFooter={
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <MiniMessageField
            label={t("scoreboardStudio.prefixBeforeName")}
            rows={2}
            value={prefix}
            onChange={(v) => updateLoc("prefix", v)}
          />
          <MiniMessageField
            label={t("scoreboardStudio.suffixAfterName")}
            rows={2}
            value={suffix}
            onChange={(v) => updateLoc("suffix", v)}
          />
        </div>
      }
      inspector={
        <>
          <InspectorSection title={t("scoreboardStudio.team")}>
            {!isHytale && (
              <Field>
                <FieldLabel>{t("scoreboardStudio.nameColor")}</FieldLabel>
                <EditorSelect
                  ariaLabel={t("scoreboardStudio.teamColor")}
                  value={
                    teamColorOptions.some((o) => o.value === teamColor)
                      ? teamColor
                      : "<white>"
                  }
                  options={teamColorOptions}
                  onChange={(v) => updateCfg("color", v)}
                />
              </Field>
            )}
            <div className="space-y-2.5">
              <EditorCheckbox
                label={t("scoreboardStudio.showNameplate2")}
                checked={nameVisible}
                onCheckedChange={(c) => updateCfg("name_visible", c)}
              />
              <EditorCheckbox
                label={t("scoreboardStudio.hideNameWhenSneaking")}
                checked={Boolean(cfgObj.hide_name_when_sneaking ?? false)}
                onCheckedChange={(c) => updateCfg("hide_name_when_sneaking", c)}
              />
              {!isHytale && (
                <EditorCheckbox
                  label={t("scoreboardStudio.playerCollisions")}
                  checked={Boolean(cfgObj.player_collisions ?? true)}
                  onCheckedChange={(c) => updateCfg("player_collisions", c)}
                />
              )}
            </div>
            <EditorSliderField
              label={t("common.refresh")}
              displayValue={formatTicksHuman(Number(cfgObj.refresh ?? 600), locale)}
              min={20}
              max={2400}
              step={20}
              value={Math.min(2400, Number(cfgObj.refresh ?? 600))}
              onValueChange={(n) => updateCfg("refresh", n)}
            />
          </InspectorSection>

          <InspectorSection title={t("common.permissions")}>
            <InlineModulePermission
              bundle={bundle}
              path="message.scoreboard"
              label={t("scoreboardStudio.scoreboardModulePermission")}
              onUpdateBundle={onUpdateBundle}
            />
          </InspectorSection>
        </>
      }
    />
  )
}

export function BundleObjectiveStudio({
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
  const [activeTab, setActiveTab] = useState<"belowname" | "tabname">("belowname")
  const [onlineMode, setOnlineMode] = useState(true)

  const scCfgRaw = getAtPath(bundle.message, "scoreboard")
  const scCfg: JsonRecord = isObj(scCfgRaw) ? scCfgRaw : {}
  const scoreboardEnabled = Boolean(scCfg.enable ?? true)
  const nameVisible = Boolean(scCfg.name_visible ?? false)
  const vanillaNametagVisible = !scoreboardEnabled || nameVisible

  const objCfgRaw = getAtPath(bundle.message, "scoreboard.objective")
  const objCfg: JsonRecord = isObj(objCfgRaw) ? objCfgRaw : {}
  const enabled = Boolean(objCfg.enable ?? true)

  const subRaw = objCfg[activeTab]
  const subCfg: JsonRecord = isObj(subRaw) ? subRaw : {}
  const subEnabled = Boolean(subCfg.enable ?? false)
  const subTickerRaw = subCfg.ticker
  const subTicker: JsonRecord = isObj(subTickerRaw) ? subTickerRaw : {}
  const tickerEnabled = Boolean(subTicker.enable ?? true)
  const tickerPeriod = Number(subTicker.period ?? 100)
  const distance = Number(subCfg.distance ?? 64)

  const locBase = `message.scoreboard.objective.${activeTab}`
  const score = String(getAtPath(bundle.localizations[lang], `${locBase}.score`) ?? "<replacement:ping>")
  const scoreFormat = String(
    getAtPath(bundle.localizations[lang], `${locBase}.score_format`) ??
      (activeTab === "belowname" ? "<fcolor:1><score>" : "<fcolor:1><score> мс")
  )
  const displayFormat = String(
    getAtPath(bundle.localizations[lang], `${locBase}.display_format`) ??
      (activeTab === "belowname" ? "<fcolor:1>мс" : "")
  )

  const tabHeaderRaw = getAtPath(bundle.localizations[lang], "message.tab.header.lists")
  const tabFooterRaw = getAtPath(bundle.localizations[lang], "message.tab.footer.lists")
  const tabHeaderFrames = Array.isArray(tabHeaderRaw)
    ? tabHeaderRaw.map((f) => (Array.isArray(f) ? f.map(String).join("\n") : String(f)))
    : []
  const tabFooterFrames = Array.isArray(tabFooterRaw)
    ? tabFooterRaw.map((f) => (Array.isArray(f) ? f.map(String).join("\n") : String(f)))
    : []
  const tabPlayerFormat = String(
    getAtPath(bundle.localizations[lang], "message.tab.playerlistname.format") ?? ""
  )

  const updateObjectiveRoot = (key: string, val: unknown) => {
    onUpdateBundle((prev) => ({
      ...prev,
      message: setAtSegments(prev.message, ["scoreboard", "objective", key], val),
    }))
  }

  const updateSubCfg = (segments: string[], val: unknown) => {
    onUpdateBundle((prev) => ({
      ...prev,
      message: setAtSegments(
        prev.message,
        ["scoreboard", "objective", activeTab, ...segments],
        val
      ),
    }))
  }

  const updateSubLoc = (field: "score" | "score_format" | "display_format", val: string) => {
    onUpdateBundle((prev) => ({
      ...prev,
      localizations: {
        ...prev.localizations,
        [lang]: setAtSegments(
          prev.localizations[lang],
          ["message", "scoreboard", "objective", activeTab, field],
          val
        ),
      },
    }))
  }

  return (
    <ModuleWorkspace
      header={
        <ModulePageHeader
          title={t("scoreboardStudio.objective")}
          docsHref={
            activeTab === "belowname"
              ? "/pulse/docs/message/scoreboard/objective/belowname"
              : "/pulse/docs/message/scoreboard/objective/tabname"
          }
          description={t("scoreboardStudio.playerScoreboardObjectiveValuesBelow")}
          enabled={enabled}
          onToggleEnabled={(c) => updateObjectiveRoot("enable", c)}
        />
      }
      previewTabs={[
        { id: "belowname", label: t("scoreboardStudio.belowName") },
        { id: "tabname", label: t("scoreboardStudio.inTab") },
      ]}
      activePreviewTab={activeTab}
      onSelectPreviewTab={(id) =>
        setActiveTab(id === "tabname" ? "tabname" : "belowname")
      }
      previewAction={
        <div className="flex items-center gap-2">
          {activeTab === "tabname" && (
            <EditorSegmented
              ariaLabel={t("common.tabMode")}
              value={onlineMode ? "online" : "offline"}
              onChange={(v) => setOnlineMode(v === "online")}
              items={[
                { id: "online", label: "Online" },
                { id: "offline", label: "Offline" },
              ]}
            />
          )}
          <LocaleSwitcher
            value={lang}
            onChange={setLang}
            availableLocales={Object.keys(bundle.localizations)}
          />
        </div>
      }
      preview={
        activeTab === "belowname" ? (
          <LiveMinecraftSurfacePreview
            rawText=""
            destination={{ type: "HEAD_TEXT" }}
            fcolors={fcolors}
            bundle={bundle}
            lang={lang}
            headLayerMode="belowname"
          />
        ) : (
          <LiveTabPreview
            headerFrames={tabHeaderFrames}
            footerFrames={tabFooterFrames}
            playerFormat={tabPlayerFormat || undefined}
            fcolors={fcolors}
            bundle={bundle}
            lang={lang}
            onlineMode={onlineMode}
            tabObjective={
              enabled && subEnabled
                ? {
                    score,
                    scoreFormat,
                  }
                : null
            }
          />
        )
      }
      previewFooter={
        <div className="space-y-4">
          {activeTab === "belowname" && !vanillaNametagVisible && (
            <Callout type="warn" margin="none" title={t("common.warning")}>
              <p>{t("scoreboardStudio.nameplateVisibilityIsOffIn")}</p>
              <div className="mt-2.5">
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() =>
                    onUpdateBundle((prev) => ({
                      ...prev,
                      message: setAtSegments(
                        prev.message,
                        ["scoreboard", "name_visible"],
                        true
                      ),
                    }))
                  }
                >
                  {t("scoreboardStudio.showNameplate")}
                </Button>
              </div>
            </Callout>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <MiniMessageField
              label={t("scoreboardStudio.scoreValue")}
              rows={2}
              value={score}
              onChange={(v) => updateSubLoc("score", v)}
            />
            <MiniMessageField
              label={
                activeTab === "belowname"
                  ? t("scoreboardStudio.leftFormatScoreFormat")
                  : t("scoreboardStudio.tabFormatScoreFormat")
              }
              rows={2}
              value={scoreFormat}
              onChange={(v) => updateSubLoc("score_format", v)}
            />
          </div>
          <MiniMessageField
            label={
              activeTab === "belowname"
                ? t("scoreboardStudio.rightLabelDisplayFormat")
                : t("scoreboardStudio.scoreTitleDisplayFormat")
            }
            rows={2}
            value={displayFormat}
            onChange={(v) => updateSubLoc("display_format", v)}
          />
        </div>
      }
      inspector={
        <>
          <InspectorSection
            title={
              activeTab === "belowname"
                ? t("scoreboardStudio.belowName")
                : t("scoreboardStudio.inTab")
            }
          >
            <EditorSwitch
              label={
                activeTab === "belowname"
                  ? t("scoreboardStudio.enableBelowName")
                  : t("scoreboardStudio.enableInTab")
              }
              checked={subEnabled}
              onCheckedChange={(c) => updateSubCfg(["enable"], c)}
            />

            {activeTab === "belowname" && (
              <EditorSliderField
                label={t("scoreboardStudio.distance262")}
                displayValue={`${distance} ${t("scoreboardStudio.bl")}`}
                min={8}
                max={128}
                step={4}
                value={Math.max(8, Math.min(128, distance))}
                onValueChange={(n) => updateSubCfg(["distance"], n)}
              />
            )}
          </InspectorSection>

          <InspectorSection title={t("scoreboardStudio.ticker")}>
            <EditorSwitch
              label={t("scoreboardStudio.periodicUpdates")}
              checked={tickerEnabled}
              onCheckedChange={(c) => updateSubCfg(["ticker", "enable"], c)}
            />
            {tickerEnabled && (
              <EditorSliderField
                label={t("scoreboardStudio.period")}
                displayValue={formatTicksHuman(tickerPeriod, locale)}
                min={10}
                max={600}
                step={10}
                value={Math.max(10, Math.min(600, tickerPeriod))}
                onValueChange={(n) => updateSubCfg(["ticker", "period"], n)}
              />
            )}
          </InspectorSection>

          <InspectorSection title={t("common.permissions")}>
            <InlineModulePermission
              bundle={bundle}
              path={`message.scoreboard.objective.${activeTab}`}
              label={
                activeTab === "belowname"
                  ? t("scoreboardStudio.belowNamePermission")
                  : t("scoreboardStudio.tabValuePermission")
              }
              onUpdateBundle={onUpdateBundle}
            />
            <InlineModulePermission
              bundle={bundle}
              path="message.scoreboard.objective"
              label={t("scoreboardStudio.parentObjectivePermission")}
              onUpdateBundle={onUpdateBundle}
            />
          </InspectorSection>
        </>
      }
    />
  )
}
