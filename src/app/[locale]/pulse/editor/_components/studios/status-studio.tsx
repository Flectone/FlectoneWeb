"use client"

import { useRef, useState } from "react"
import { Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { toast } from "@/components/ui/toast"
import {
  getAtPath,
  mapBundleLocalizations,
  setAtPath,
  setAtSegments,
} from "../../_lib/bundle-diff"
import type { JsonRecord, PulseConfigBundle } from "../../_lib/bundle-types"
import { isPlainObject as isObj } from "../../_lib/config-adapters"
import { useEditorI18n } from "../../_lib/editor-i18n"
import {
  formatTicksHuman,
  resolvePlainFlectoneText,
} from "../../_lib/minimessage-helper"
import { EditorSelect } from "../editor-select"
import {
  LiveKickScreenPreview,
  LiveMotdPreview,
  LiveServerLinksPreview,
  reorderArray,
  type MotdInteractivePart,
} from "../minecraft-previews"
import {
  ModulePageHeader,
  ModuleWorkspace,
  readPngFileAsDataUri,
  useEditorMedia,
} from "../module-header"
import {
  CreateEntityDialog,
  EditorCheckbox,
  EditorChipList,
  EditorSliderField,
  InlineModulePermission,
  InspectorSection,
  LocaleSwitcher,
  MiniMessageField,
} from "../smart-widgets"

export function BundleServerLinkStudio({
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
  const [selectedKey, setSelectedKey] = useState<string>("")
  const [addingLink, setAddingLink] = useState(false)
  const slCfgRaw = getAtPath(bundle.message, "serverlink")
  const slCfg: JsonRecord = isObj(slCfgRaw) ? slCfgRaw : {}
  const enabled = Boolean(slCfg.enable)
  const urlsObj: JsonRecord = isObj(slCfg.values) ? (slCfg.values as JsonRecord) : {}
  const labelsRaw = getAtPath(
    bundle.localizations[lang],
    "message.serverlink.values"
  )
  const labelsObj: JsonRecord = isObj(labelsRaw) ? labelsRaw : {}
  const ticker = isObj(slCfg.ticker) ? slCfg.ticker : {}
  const tickerEnabled = Boolean(ticker.enable ?? true)
  const tickerPeriod = Number(ticker.period ?? 100)

  const linkKeys = Array.from(
    new Set([...Object.keys(urlsObj), ...Object.keys(labelsObj)])
  )
  const activeKey =
    selectedKey && linkKeys.includes(selectedKey)
      ? selectedKey
      : (linkKeys[0] ?? "")
  const activeIdx = Math.max(0, linkKeys.indexOf(activeKey))

  const previewLinks = linkKeys.map((k) => ({
    key: k,
    label: String(labelsObj[k] ?? k),
    url: String(urlsObj[k] ?? "https://flectone.net"),
  }))

  const addLink = (label: string, url: string) => {
    let n = linkKeys.length + 1
    let key = `link${n}`
    while (linkKeys.includes(key)) key = `link${++n}`
    const cleanLabel = label.trim() || t("statusStudio.newLink")
    const cleanUrl = url.trim() || "https://flectone.net"
    onUpdateBundle((prev) => ({
      ...prev,
      message: setAtSegments(
        prev.message,
        ["serverlink", "values", key],
        cleanUrl
      ),
      localizations: mapBundleLocalizations(prev.localizations, (_k, v) =>
        setAtSegments(v, ["message", "serverlink", "values", key], cleanLabel)
      ),
    }))
    setSelectedKey(key)
  }

  const removeLink = (key: string) => {
    onUpdateBundle((prev) => ({
      ...prev,
      message: setAtSegments(
        prev.message,
        ["serverlink", "values", key],
        undefined
      ),
      localizations: mapBundleLocalizations(prev.localizations, (_k, v) =>
        setAtSegments(v, ["message", "serverlink", "values", key], undefined)
      ),
    }))
    setSelectedKey(linkKeys.find((k) => k !== key) ?? "")
  }

  const reorderLinks = (fromIdx: number, toIdx: number) => {
    const nextKeys = reorderArray(linkKeys, fromIdx, toIdx)
    const reorderRecord = (rec: unknown): JsonRecord => {
      if (!isObj(rec)) return {}
      const out: JsonRecord = {}
      for (const k of nextKeys) {
        if (k in rec) out[k] = rec[k]
      }
      for (const [k, v] of Object.entries(rec)) {
        if (!(k in out)) out[k] = v
      }
      return out
    }
    onUpdateBundle((prev) => ({
      ...prev,
      message: setAtSegments(
        prev.message,
        ["serverlink", "values"],
        reorderRecord(getAtPath(prev.message, "serverlink.values"))
      ),
      localizations: mapBundleLocalizations(prev.localizations, (_k, v) =>
        setAtSegments(
          v,
          ["message", "serverlink", "values"],
          reorderRecord(getAtPath(v, "message.serverlink.values"))
        )
      ),
    }))
    const movedKey = nextKeys[toIdx]
    if (movedKey) setSelectedKey(movedKey)
  }

  return (
    <ModuleWorkspace
      header={
        <ModulePageHeader
          title={t("statusStudio.serverLinks")}
          docsHref="/pulse/docs/message/serverlink"
          description={t("statusStudio.clickableLinkButtonsInThe")}
          enabled={enabled}
          onToggleEnabled={(c) =>
            onUpdateBundle((prev) => ({
              ...prev,
              message: setAtPath(prev.message, "serverlink.enable", c),
            }))
          }
        />
      }
      previewTitle={
        activeKey
          ? t("statusStudio.button", { value: activeIdx + 1 })
          : t("statusStudio.serverLinksMenu")
      }
      previewAction={<LocaleSwitcher value={lang} onChange={setLang} availableLocales={Object.keys(bundle.localizations)} />}
      preview={
        <LiveServerLinksPreview
          links={previewLinks}
          fcolors={fcolors}
          bundle={bundle}
          lang={lang}
          activeIdx={activeIdx}
          onSelect={(idx) => {
            const k = linkKeys[idx]
            if (k) setSelectedKey(k)
          }}
          onReorder={linkKeys.length > 1 ? reorderLinks : undefined}
          onAdd={() => setAddingLink(true)}
          onDeleteActive={
            linkKeys.length > 1 && activeKey
              ? () => removeLink(activeKey)
              : undefined
          }
        />
      }
      previewFooter={
        activeKey ? (
          <div className="space-y-3">
            <MiniMessageField
              label={t("statusStudio.buttonText")}
              rows={2}
              value={String(labelsObj[activeKey] ?? "")}
              onChange={(next) =>
                onUpdateBundle((prev) => ({
                  ...prev,
                  localizations: {
                    ...prev.localizations,
                    [lang]: setAtSegments(
                      prev.localizations[lang],
                      ["message", "serverlink", "values", activeKey],
                      next
                    ),
                  },
                }))
              }
            />
            <Field>
              <FieldLabel>URL</FieldLabel>
              <Input
                value={String(urlsObj[activeKey] ?? "")}
                onChange={(e) =>
                  onUpdateBundle((prev) => ({
                    ...prev,
                    message: setAtSegments(
                      prev.message,
                      ["serverlink", "values", activeKey],
                      e.target.value
                    ),
                  }))
                }
                placeholder="https://flectone.net"
                className="font-mono text-sm"
              />
            </Field>
          </div>
        ) : undefined
      }
      inspector={
        <>
          <InspectorSection
            title={t("common.refresh")}
            checked={tickerEnabled}
            onCheckedChange={(c) =>
              onUpdateBundle((prev) => ({
                ...prev,
                message: setAtSegments(prev.message, ["serverlink", "ticker"], {
                  ...ticker,
                  enable: c,
                  period: tickerPeriod,
                }),
              }))
            }
          >
            <EditorSliderField
              label={t("common.interval")}
              displayValue={formatTicksHuman(tickerPeriod, locale)}
              min={20}
              max={1200}
              step={20}
              value={Math.min(1200, tickerPeriod)}
              onValueChange={(n) =>
                onUpdateBundle((prev) => ({
                  ...prev,
                  message: setAtSegments(
                    prev.message,
                    ["serverlink", "ticker"],
                    { ...ticker, enable: true, period: n }
                  ),
                }))
              }
            />
          </InspectorSection>

          <InspectorSection title={t("common.permissions")}>
            <InlineModulePermission
              bundle={bundle}
              path="message.serverlink"
              label={t("common.moduleAccess")}
              onUpdateBundle={onUpdateBundle}
            />
          </InspectorSection>
        </>
      }
    >
      <CreateEntityDialog
        open={addingLink}
        onOpenChange={setAddingLink}
        title={t("statusStudio.addServerLink")}
        description={t("statusStudio.appearsUnderServerLinksIn")}
        fields={[
          {
            key: "label",
            label: t("statusStudio.buttonText"),
            placeholder: t("statusStudio.ourWebsite"),
          },
          {
            key: "url",
            label: "URL",
            placeholder: "https://flectone.net",
            mono: true,
          },
        ]}
        onSubmit={(vals) => {
          const url = (vals.url ?? "").trim()
          if (!url) return false
          addLink(vals.label ?? "", url)
          return true
        }}
      />
      {null}
    </ModuleWorkspace>
  )
}

export function BundleStatusStudio({
  bundle,
  fcolors,
  onUpdateBundle,
}: {
  bundle: PulseConfigBundle
  fcolors: Record<string, string>
  onUpdateBundle: (updater: (prev: PulseConfigBundle) => PulseConfigBundle) => void
}) {
  const { defaultConfigLang, t } = useEditorI18n()
  const { uploadImage } = useEditorMedia()
  const iconFileInputRef = useRef<HTMLInputElement>(null)
  const [lang, setLang] = useState<string>(defaultConfigLang)
  const [view, setView] = useState<"serverlist" | "full">("serverlist")
  const [frameIdx, setFrameIdx] = useState(0)
  const [activePart, setActivePart] = useState<MotdInteractivePart>("motd")

  const statusCfgRaw = getAtPath(bundle.message, "status")
  const statusCfg: JsonRecord = isObj(statusCfgRaw) ? statusCfgRaw : {}
  const enabled = Boolean(statusCfg.enable ?? true)
  const motdCfg: JsonRecord = isObj(statusCfg.motd) ? statusCfg.motd : {}
  const playersCfg: JsonRecord = isObj(statusCfg.players)
    ? statusCfg.players
    : {}
  const versionCfg: JsonRecord = isObj(statusCfg.version)
    ? statusCfg.version
    : {}
  const iconCfg: JsonRecord = isObj(statusCfg.icon) ? statusCfg.icon : {}

  const rawFrames = getAtPath(
    bundle.localizations[lang],
    "message.status.motd.values"
  )
  const frames: string[][] = Array.isArray(rawFrames)
    ? rawFrames.map((f) => {
        if (Array.isArray(f)) {
          return f.map((line) => String(line ?? ""))
        }
        return String(f ?? "").split(/\r?\n/)
      })
    : [[t("statusStudio.welcomeToTheServer")]]
  const safeFrameIdx =
    frames.length > 0 ? Math.min(frameIdx, frames.length - 1) : 0
  const activeFrame = frames[safeFrameIdx] ?? [""]

  const rawSamples = getAtPath(
    bundle.localizations[lang],
    "message.status.players.samples"
  )
  const sampleLines: string[] = Array.isArray(rawSamples)
    ? rawSamples.map((entry) =>
        isObj(entry) ? String(entry.name ?? "") : String(entry ?? "")
      )
    : ["<players>"]

  const fullText = String(
    getAtPath(bundle.localizations[lang], "message.status.players.full") ??
      t("statusStudio.serverIsFull")
  )
  const versionName = String(
    getAtPath(bundle.localizations[lang], "message.status.version.name") ??
      t("statusStudio.minecraftServer")
  )

  const maxPlayers = Number(playersCfg.max ?? 69)
  const onlineOverride = String(playersCfg.online ?? "")
  const resolvedOnline = onlineOverride.trim()
    ? resolvePlainFlectoneText(onlineOverride.trim(), fcolors, bundle, lang)
    : "3"
  const onlineText = `${resolvedOnline}/${maxPlayers}`

  const iconValues: string[] = Array.isArray(iconCfg.values)
    ? iconCfg.values.map(String)
    : []

  const updateStatusCfg = (segs: string[], val: unknown) => {
    onUpdateBundle((prev) => ({
      ...prev,
      message: setAtSegments(prev.message, ["status", ...segs], val),
    }))
  }

  const updateFrames = (nextFrames: string[][]) => {
    onUpdateBundle((prev) => ({
      ...prev,
      localizations: {
        ...prev.localizations,
        [lang]: setAtSegments(
          prev.localizations[lang],
          ["message", "status", "motd", "values"],
          nextFrames
        ),
      },
    }))
  }

  const updateSamples = (text: string) => {
    const rows = text.split(/\r?\n/).map((line) => ({ name: line }))
    onUpdateBundle((prev) => ({
      ...prev,
      localizations: {
        ...prev.localizations,
        [lang]: setAtSegments(
          prev.localizations[lang],
          ["message", "status", "players", "samples"],
          rows
        ),
      },
    }))
  }

  const partLabel =
    activePart === "motd"
      ? t("statusStudio.motdVariant", { value: safeFrameIdx + 1 })
      : activePart === "players"
        ? t("statusStudio.onlineHoverTooltip")
        : t("statusStudio.incompatibleVersionText")

  return (
    <ModuleWorkspace
      header={
        <ModulePageHeader
          title={t("statusStudio.serverStatus")}
          docsHref="/pulse/docs/message/status"
          description={t("statusStudio.customizeHowYourServerAppears")}
          enabled={enabled}
          onToggleEnabled={(c) => updateStatusCfg(["enable"], c)}
        />
      }
      previewTabs={[
        { id: "serverlist", label: t("statusStudio.serverList") },
        { id: "full", label: t("statusStudio.serverFull") },
      ]}
      activePreviewTab={view}
      onSelectPreviewTab={(id) => setView(id as "serverlist" | "full")}
      previewAction={<LocaleSwitcher value={lang} onChange={setLang} availableLocales={Object.keys(bundle.localizations)} />}
      preview={
        view === "full" ? (
          <LiveKickScreenPreview
            rawText={fullText}
            fcolors={fcolors}
            bundle={bundle}
            lang={lang}
            onBack={() => setView("serverlist")}
          />
        ) : (
          <LiveMotdPreview
            frames={frames}
            onlineText={onlineText}
            fcolors={fcolors}
            bundle={bundle}
            lang={lang}
            forcedFrameIdx={safeFrameIdx}
            activePart={activePart}
            onSelectPart={setActivePart}
            versionName={
              Boolean(versionCfg.enable ?? false) || activePart === "version"
                ? versionName
                : undefined
            }
            playerSamples={sampleLines}
            onClickIcon={() => iconFileInputRef.current?.click()}
            onAddFrame={() => {
              const next = [
                ...frames,
                [
                  lang.startsWith("ru")
                    ? "<fcolor:1>Новый MOTD сервера"
                    : "<fcolor:1>New server MOTD",
                  "",
                ],
              ]
              updateFrames(next)
              setFrameIdx(next.length - 1)
              setActivePart("motd")
            }}
            onDeleteFrame={
              frames.length > 1
                ? () => {
                    const next = frames.filter((_, i) => i !== safeFrameIdx)
                    updateFrames(next)
                    setFrameIdx(Math.max(0, safeFrameIdx - 1))
                  }
                : undefined
            }
          />
        )
      }
      previewFooter={
        view === "full" ? (
          <MiniMessageField
            label={t("statusStudio.fullServerMessage")}
            rows={2}
            value={fullText}
            onChange={(next) =>
              onUpdateBundle((prev) => ({
                ...prev,
                localizations: {
                  ...prev.localizations,
                  [lang]: setAtSegments(
                    prev.localizations[lang],
                    ["message", "status", "players", "full"],
                    next
                  ),
                },
              }))
            }
          />
        ) : (
          <div className="space-y-3">
            {activePart === "motd" && frames.length > 1 && (
              <EditorSelect
                ariaLabel={t("statusStudio.selectMotdVariant")}
                value={String(safeFrameIdx)}
                options={frames.map((_, idx) => ({
                  value: String(idx),
                  label: t("statusStudio.motdVariant", { value: idx + 1 }),
                }))}
                onChange={(v) => setFrameIdx(Number(v))}
              />
            )}

            {activePart === "motd" && (
              <MiniMessageField
                label={partLabel}
                rows={3}
                newlineMode="newline"
                value={activeFrame.join("\n")}
                onChange={(next) => {
                  const copy = frames.map((f) => [...f])
                  copy[safeFrameIdx] = next.split(/\r?\n/)
                  updateFrames(copy)
                }}
              />
            )}

            {activePart === "players" && (
              <MiniMessageField
                label={partLabel}
                rows={3}
                newlineMode="newline"
                value={sampleLines.join("\n")}
                onChange={updateSamples}
              />
            )}

            {activePart === "version" && (
              <MiniMessageField
                label={partLabel}
                rows={2}
                singleLine
                value={versionName}
                onChange={(next) =>
                  onUpdateBundle((prev) => ({
                    ...prev,
                    localizations: {
                      ...prev.localizations,
                      [lang]: setAtSegments(
                        prev.localizations[lang],
                        ["message", "status", "version", "name"],
                        next
                      ),
                    },
                  }))
                }
              />
            )}
          </div>
        )
      }
      inspector={
        <>
          <InspectorSection
            title="MOTD"
            checked={Boolean(motdCfg.enable ?? true)}
            onCheckedChange={(c) => updateStatusCfg(["motd", "enable"], c)}
          >
            <EditorCheckbox
              label={t("statusStudio.randomizeMotdOrder")}
              checked={Boolean(motdCfg.random ?? true)}
              onCheckedChange={(c) => updateStatusCfg(["motd", "random"], c)}
            />
          </InspectorSection>

          <InspectorSection
            title={t("statusStudio.players")}
            checked={Boolean(playersCfg.enable ?? false)}
            onCheckedChange={(c) => updateStatusCfg(["players", "enable"], c)}
          >
            <EditorCheckbox
              label={t("statusStudio.blockJoinWhenFull")}
              checked={Boolean(playersCfg.control ?? true)}
              onCheckedChange={(c) => updateStatusCfg(["players", "control"], c)}
            />
            <div className="grid grid-cols-2 gap-3">
              <Field>
                <FieldLabel>{t("statusStudio.maxPlayers")}</FieldLabel>
                <Input
                  type="number"
                  value={maxPlayers}
                  onChange={(e) =>
                    updateStatusCfg(
                      ["players", "max"],
                      Math.max(0, Number(e.target.value) || 0)
                    )
                  }
                  className="font-mono text-sm"
                />
              </Field>
              <Field>
                <FieldLabel>{t("statusStudio.online")}</FieldLabel>
                <Input
                  value={onlineOverride}
                  placeholder={t("statusStudio.auto")}
                  onChange={(e) =>
                    updateStatusCfg(["players", "online"], e.target.value)
                  }
                  className="font-mono text-sm"
                />
              </Field>
            </div>
          </InspectorSection>

          <InspectorSection
            title={t("statusStudio.version")}
            checked={Boolean(versionCfg.enable ?? false)}
            onCheckedChange={(c) => updateStatusCfg(["version", "enable"], c)}
          >
            <Field>
              <FieldLabel>{t("statusStudio.protocol")}</FieldLabel>
              <Input
                type="number"
                value={Number(versionCfg.protocol ?? -1)}
                onChange={(e) =>
                  updateStatusCfg(
                    ["version", "protocol"],
                    Number(e.target.value) || -1
                  )
                }
                className="font-mono text-sm"
              />
            </Field>
          </InspectorSection>

          <InspectorSection
            title={t("statusStudio.icons")}
            checked={Boolean(iconCfg.enable ?? false)}
            onCheckedChange={(c) => updateStatusCfg(["icon", "enable"], c)}
          >
            <EditorCheckbox
              label={t("statusStudio.randomIcon")}
              checked={Boolean(iconCfg.random ?? true)}
              onCheckedChange={(c) => updateStatusCfg(["icon", "random"], c)}
            />
            <EditorChipList
              label={t("statusStudio.iconFiles")}
              items={iconValues}
              placeholder="server-icon.png"
              onChange={(next) => updateStatusCfg(["icon", "values"], next)}
            />
            <input
              ref={iconFileInputRef}
              type="file"
              accept="image/png"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ""
                if (!file) return
                void readPngFileAsDataUri(file, {
                  exactWidth: 64,
                  exactHeight: 64,
                }).then((loaded) => {
                  if (!loaded.ok) {
                    toast.add({
                      type: "error",
                      description:
                        loaded.error === "exact_size"
                          ? t("statusStudio.iconMustBe64x64")
                          : t("statusStudio.pngOnlyError"),
                    })
                    return
                  }
                  uploadImage(loaded.fileName, loaded.dataUri)
                  const nextIcons = [
                    loaded.fileName,
                    ...iconValues.filter(
                      (v) => v.toLowerCase() !== loaded.fileName.toLowerCase()
                    ),
                  ]
                  onUpdateBundle((prev) => ({
                    ...prev,
                    message: setAtSegments(
                      setAtSegments(prev.message, ["status", "icon", "enable"], true),
                      ["status", "icon", "values"],
                      nextIcons
                    ),
                  }))
                })
              }}
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="w-full"
              onClick={() => iconFileInputRef.current?.click()}
            >
              <Upload className="size-4" />
              {t("statusStudio.uploadPng")}
            </Button>
          </InspectorSection>

          <InspectorSection title={t("common.permissions")}>
            <InlineModulePermission
              bundle={bundle}
              path="message.status"
              label={t("common.moduleAccess")}
              onUpdateBundle={onUpdateBundle}
            />
          </InspectorSection>
        </>
      }
    />
  )
}
