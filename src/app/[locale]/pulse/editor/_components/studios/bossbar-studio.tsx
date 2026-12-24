"use client"

import { useState } from "react"
import { Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  getAtPath,
  getAtSegments,
  mapBundleLocalizations,
  setAtPath,
  setAtSegments,
} from "../../_lib/bundle-diff"
import type { JsonRecord, PulseConfigBundle } from "../../_lib/bundle-types"
import {
  isPlainObject as isObj,
  parseDestination as parseDest,
  parseSound as parseSnd,
  serializeDestination as serializeDest,
  serializeSound,
} from "../../_lib/config-adapters"
import { useEditorI18n } from "../../_lib/editor-i18n"
import type {
  BossBarColor,
  BossBarOverlay,
  DestinationValue,
} from "../../_lib/types"
import { EditorSelect } from "../editor-select"
import {
  InteractiveBossBarCanvas,
  InteractiveChatNodesCanvas,
  LiveMinecraftSurfacePreview,
} from "../minecraft-previews"
import { ModulePageHeader, ModuleWorkspace } from "../module-header"
import {
  CreateEntityDialog,
  DestinationPicker,
  InlineModulePermission,
  InspectorSection,
  LocaleSwitcher,
  MiniMessageField,
  SoundPicker,
} from "../smart-widgets"

const VANILLA_BOSS_META: Record<
  string,
  { label: string; labelEn: string; color: BossBarColor; overlay: BossBarOverlay; health: number }
> = {
  "entity.minecraft.ender_dragon": {
    label: "Эндер-дракон",
    labelEn: "Ender Dragon",
    color: "PINK",
    overlay: "PROGRESS",
    health: 1,
  },
  "entity.minecraft.wither": {
    label: "Визер",
    labelEn: "Wither",
    color: "PURPLE",
    overlay: "PROGRESS",
    health: 0.85,
  },
  "event.minecraft.raid": {
    label: "Рейд",
    labelEn: "Raid",
    color: "RED",
    overlay: "NOTCHED_10",
    health: 0.7,
  },
  "event.minecraft.raid.raiders_remaining": {
    label: "Рейд (осталось рейдеров)",
    labelEn: "Raid (raiders remaining)",
    color: "RED",
    overlay: "NOTCHED_10",
    health: 0.4,
  },
  "event.minecraft.raid.victory": {
    label: "Победа в рейде",
    labelEn: "Raid victory",
    color: "GREEN",
    overlay: "PROGRESS",
    health: 1,
  },
  "event.minecraft.raid.victory.full": {
    label: "Победа в рейде (полный)",
    labelEn: "Raid victory (full)",
    color: "GREEN",
    overlay: "PROGRESS",
    health: 1,
  },
  "event.minecraft.raid.defeat": {
    label: "Поражение в рейде",
    labelEn: "Raid defeat",
    color: "RED",
    overlay: "PROGRESS",
    health: 1,
  },
  "event.minecraft.raid.defeat.full": {
    label: "Поражение в рейде (полный)",
    labelEn: "Raid defeat (full)",
    color: "RED",
    overlay: "PROGRESS",
    health: 1,
  },
}

export function BundleBossBarStudio({
  bundle,
  fcolors,
  onUpdateBundle,
}: {
  bundle: PulseConfigBundle
  fcolors: Record<string, string>
  onUpdateBundle: (updater: (prev: PulseConfigBundle) => PulseConfigBundle) => void
}) {
  const { isEn, defaultConfigLang, t } = useEditorI18n()
  const [previewMode, setPreviewMode] = useState<"types" | "announce">("types")
  const [lang, setLang] = useState<string>(defaultConfigLang)
  const [selectedBossKey, setSelectedBossKey] = useState<string>(
    "entity.minecraft.ender_dragon"
  )
  const [selectedAnnounceKey, setSelectedAnnounceKey] = useState<string>("")
  const [addingBoss, setAddingBoss] = useState(false)
  const [addingAnnounce, setAddingAnnounce] = useState(false)
  const getBossLabel = (k: string) =>
    VANILLA_BOSS_META[k]
      ? isEn
        ? VANILLA_BOSS_META[k].labelEn
        : VANILLA_BOSS_META[k].label
      : k

  const bbCfg = getAtPath(bundle.message, "bossbar")
  const bbEnabled = isObj(bbCfg) ? Boolean(bbCfg.enable ?? true) : true
  const announceCfgMap =
    isObj(bbCfg) && isObj(bbCfg.announce)
      ? (bbCfg.announce as JsonRecord)
      : {}

  const typesLocRaw = getAtSegments(bundle.localizations[lang], [
    "message",
    "bossbar",
    "types",
  ])
  const typesLoc: JsonRecord = isObj(typesLocRaw) ? typesLocRaw : {}
  const bossKeys = Object.keys(typesLoc)
  const activeBossKey =
    selectedBossKey in typesLoc
      ? selectedBossKey
      : (bossKeys[0] ?? "entity.minecraft.ender_dragon")

  const announceLocRaw = getAtSegments(bundle.localizations[lang], [
    "message",
    "bossbar",
    "announce",
  ])
  const announceLoc: JsonRecord = isObj(announceLocRaw) ? announceLocRaw : {}
  const announceKeys = Object.keys(announceCfgMap)
  const activeAnnounceKey =
    selectedAnnounceKey && selectedAnnounceKey in announceCfgMap
      ? selectedAnnounceKey
      : (announceKeys[0] ?? "key")
  const activeAnnounceCfg = isObj(announceCfgMap[activeAnnounceKey])
    ? (announceCfgMap[activeAnnounceKey] as JsonRecord)
    : {}

  const bossMeta = VANILLA_BOSS_META[activeBossKey] ?? {
    label: activeBossKey,
    color: "PURPLE" as BossBarColor,
    overlay: "PROGRESS" as BossBarOverlay,
    health: 0.85,
  }

  const bossBarDisplayText =
    activeBossKey === "event.minecraft.raid.raiders_remaining"
      ? `${String(typesLoc["event.minecraft.raid"] ?? t("bossbarStudio.raid"))}${String(typesLoc[activeBossKey] ?? "")}`
      : String(typesLoc[activeBossKey] ?? "")

  const previewDestination: DestinationValue =
    previewMode === "types"
      ? {
          type: "BOSS_BAR",
          boss_bar: {
            duration: 100,
            color: bossMeta.color,
            overlay: bossMeta.overlay,
            health: bossMeta.health,
          },
        }
      : parseDest(activeAnnounceCfg.destination)

  const previewText =
    previewMode === "types"
      ? bossBarDisplayText
      : String(
          announceLoc[activeAnnounceKey] ??
            t("bossbarStudio.youEnteredABossArea")
        )

  return (
    <ModuleWorkspace
      header={
        <ModulePageHeader
          title={t("bossbarStudio.bossBar")}
          docsHref="/pulse/docs/message/bossbar"
          description={t("bossbarStudio.customizeVanillaBossBarsAnd")}
          enabled={bbEnabled}
          onToggleEnabled={(c) =>
            onUpdateBundle((prev) => ({
              ...prev,
              message: setAtPath(prev.message, "bossbar.enable", c),
            }))
          }
        />
      }
      previewTabs={[
        { id: "types", label: t("bossbarStudio.bossNames") },
        { id: "announce", label: t("bossbarStudio.areaAlerts") },
      ]}
      activePreviewTab={previewMode}
      onSelectPreviewTab={(id) => setPreviewMode(id as "types" | "announce")}
      previewAction={<LocaleSwitcher value={lang} onChange={setLang} availableLocales={Object.keys(bundle.localizations)} />}
      preview={
        previewMode === "types" ? (
          <InteractiveBossBarCanvas
            bars={bossKeys.map((k) => {
              const meta = VANILLA_BOSS_META[k] ?? {
                label: k,
                labelEn: k,
                color: "PURPLE" as BossBarColor,
                overlay: "PROGRESS" as BossBarOverlay,
                health: 0.85,
              }
              const displayText =
                k === "event.minecraft.raid.raiders_remaining"
                  ? `${String(typesLoc["event.minecraft.raid"] ?? t("bossbarStudio.raid"))}${String(typesLoc[k] ?? "")}`
                  : String(typesLoc[k] ?? "")
              return {
                id: k,
                label: getBossLabel(k),
                rawText: displayText,
                color: meta.color,
                overlay: meta.overlay,
                health: meta.health,
              }
            })}
            activeId={activeBossKey}
            onSelect={setSelectedBossKey}
            onAdd={() => setAddingBoss(true)}
            addLabel={t("common.bossBar")}
            onDeleteActive={
              bossKeys.length > 1
                ? () => {
                    onUpdateBundle((prev) => ({
                      ...prev,
                      localizations: mapBundleLocalizations(
                        prev.localizations,
                        (_k, v) =>
                          setAtSegments(
                            v,
                            ["message", "bossbar", "types", activeBossKey],
                            undefined
                          )
                      ),
                    }))
                    setSelectedBossKey(
                      bossKeys.find((k) => k !== activeBossKey) ??
                        "entity.minecraft.ender_dragon"
                    )
                  }
                : undefined
            }
            fcolors={fcolors}
            bundle={bundle}
            lang={lang}
          />
        ) : parseDest(activeAnnounceCfg.destination).type === "CHAT" ? (
          <InteractiveChatNodesCanvas
            nodes={announceKeys.map((k) => ({
              id: k,
              label: getBossLabel(k),
              rawText: String(
                announceLoc[k] ??
                  t("bossbarStudio.youEnteredABossArea")
              ),
              slot: "chat",
            }))}
            activeId={activeAnnounceKey}
            onSelect={setSelectedAnnounceKey}
            onAdd={() => setAddingAnnounce(true)}
            addLabel={t("bossbarStudio.alert")}
            onDeleteActive={
              announceKeys.length > 1
                ? () => {
                    onUpdateBundle((prev) => ({
                      ...prev,
                      message: setAtSegments(
                        prev.message,
                        ["bossbar", "announce", activeAnnounceKey],
                        undefined
                      ),
                      localizations: mapBundleLocalizations(
                        prev.localizations,
                        (_k, v) =>
                          setAtSegments(
                            v,
                            ["message", "bossbar", "announce", activeAnnounceKey],
                            undefined
                          )
                      ),
                    }))
                    setSelectedAnnounceKey("")
                  }
                : undefined
            }
            fcolors={fcolors}
            bundle={bundle}
            lang={lang}
          />
        ) : (
          <LiveMinecraftSurfacePreview
            rawText={previewText}
            destination={previewDestination}
            fcolors={fcolors}
            bundle={bundle}
            lang={lang}
          />
        )
      }
      previewFooter={
        previewMode === "types" ? (
          <MiniMessageField
            label={getBossLabel(activeBossKey)}
            rows={2}
            value={String(typesLoc[activeBossKey] ?? "")}
            onChange={(next) => {
              onUpdateBundle((prev) => ({
                ...prev,
                localizations: {
                  ...prev.localizations,
                  [lang]: setAtSegments(
                    prev.localizations[lang],
                    ["message", "bossbar", "types", activeBossKey],
                    next
                  ),
                },
              }))
            }}
          />
        ) : (
          <div className="space-y-3">
            {parseDest(activeAnnounceCfg.destination).type !== "CHAT" && (
              <div className="flex flex-wrap items-center gap-2">
                <div className="min-w-48 flex-1">
                  <EditorSelect
                    ariaLabel={t("bossbarStudio.selectBossZone")}
                    value={activeAnnounceKey}
                    options={announceKeys.map((k) => ({
                      value: k,
                      label: getBossLabel(k),
                    }))}
                    onChange={setSelectedAnnounceKey}
                  />
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setAddingAnnounce(true)}
                >
                  <Plus className="size-4" />
                  {t("common.add")}
                </Button>
                {announceKeys.length > 1 && (
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    aria-label={t("bossbarStudio.deleteAlert")}
                    onClick={() => {
                      onUpdateBundle((prev) => ({
                        ...prev,
                        message: setAtSegments(
                          prev.message,
                          ["bossbar", "announce", activeAnnounceKey],
                          undefined
                        ),
                        localizations: mapBundleLocalizations(
                          prev.localizations,
                          (_k, v) =>
                            setAtSegments(
                              v,
                              ["message", "bossbar", "announce", activeAnnounceKey],
                              undefined
                            )
                        ),
                      }))
                      setSelectedAnnounceKey("")
                    }}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                )}
              </div>
            )}

            <MiniMessageField
              label={getBossLabel(activeAnnounceKey)}
              rows={2}
              value={String(announceLoc[activeAnnounceKey] ?? "")}
              onChange={(next) => {
                onUpdateBundle((prev) => ({
                  ...prev,
                  localizations: {
                    ...prev.localizations,
                    [lang]: setAtSegments(
                      prev.localizations[lang],
                      ["message", "bossbar", "announce", activeAnnounceKey],
                      next
                    ),
                  },
                }))
              }}
            />
          </div>
        )
      }
      inspector={
        <>
          {previewMode === "announce" && (
            <>
              <InspectorSection title={t("bossbarStudio.alertDelivery")}>
                <DestinationPicker
                  value={parseDest(activeAnnounceCfg.destination)}
                  onChange={(next) => {
                    onUpdateBundle((prev) => ({
                      ...prev,
                      message: setAtSegments(
                        prev.message,
                        ["bossbar", "announce", activeAnnounceKey, "destination"],
                        serializeDest(next, activeAnnounceCfg.destination)
                      ),
                    }))
                  }}
                />
              </InspectorSection>

              <SoundPicker
                asInspectorSection
                value={parseSnd(activeAnnounceCfg.sound)}
                onChange={(next) =>
                  onUpdateBundle((prev) => ({
                    ...prev,
                    message: setAtSegments(
                      prev.message,
                      ["bossbar", "announce", activeAnnounceKey, "sound"],
                      serializeSound(next)
                    ),
                  }))
                }
              />
            </>
          )}

          <InspectorSection title={t("common.permissions")}>
            <InlineModulePermission
              bundle={bundle}
              path="message.bossbar"
              label={t("bossbarStudio.viewCustomBossBarsPermission")}
              onUpdateBundle={onUpdateBundle}
            />
          </InspectorSection>
        </>
      }
    >
      <CreateEntityDialog
        open={addingBoss}
        onOpenChange={setAddingBoss}
        title={t("bossbarStudio.addBossBar")}
        description={t("bossbarStudio.translationKeyOfAVanilla")}
        fields={[
          {
            key: "key",
            label: t("bossbarStudio.bossBarKey"),
            placeholder: "entity.minecraft.warden",
            mono: true,
          },
        ]}
        onSubmit={(vals) => {
          const clean = (vals.key ?? "").trim()
          if (!clean) return false
          onUpdateBundle((prev) => ({
            ...prev,
            localizations: mapBundleLocalizations(prev.localizations, (_k, v) =>
              setAtSegments(
                v,
                ["message", "bossbar", "types", clean],
                `<gradient:#ff6bff:#dda0dd>${clean}</gradient>`
              )
            ),
          }))
          setSelectedBossKey(clean)
          setPreviewMode("types")
          return true
        }}
      />

      <CreateEntityDialog
        open={addingAnnounce}
        onOpenChange={setAddingAnnounce}
        title={t("bossbarStudio.addAreaAlert")}
        description={t("bossbarStudio.shownToPlayersWhenThis")}
        fields={[
          {
            key: "key",
            label: t("bossbarStudio.bossBarKey"),
            placeholder: "entity.minecraft.ender_dragon",
            mono: true,
          },
        ]}
        onSubmit={(vals) => {
          const clean = (vals.key ?? "").trim()
          if (!clean) return false
          onUpdateBundle((prev) => ({
            ...prev,
            message: setAtSegments(prev.message, ["bossbar", "announce", clean], {
              destination: {
                type: "TITLE",
                subtext: "",
                times: { stay: 60, fade_in: 20, fade_out: 20 },
              },
              sound: { enable: false },
            }),
            localizations: mapBundleLocalizations(prev.localizations, (k, v) =>
              setAtSegments(
                v,
                ["message", "bossbar", "announce", clean],
                k.startsWith("ru")
                  ? "<fcolor:2>Ты вошёл в зону босса!"
                  : "<fcolor:2>You entered a boss area!"
              )
            ),
          }))
          setSelectedAnnounceKey(clean)
          setPreviewMode("announce")
          return true
        }}
      />
      {null}
    </ModuleWorkspace>
  )
}
