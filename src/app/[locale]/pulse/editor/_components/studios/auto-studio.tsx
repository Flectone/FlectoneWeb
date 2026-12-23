"use client"

import { useState } from "react"
import { Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/toast"
import {
  getAtPath,
  getAtSegments,
  mapBundleLocalizations,
  sanitizeConfigKey,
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
import { useEditorPlatform } from "../../_lib/editor-platform"
import { formatTicksHuman } from "../../_lib/minimessage-helper"
import { EditorSelect } from "../editor-select"
import {
  InteractiveChatNodesCanvas,
  LiveMinecraftSurfacePreview,
  reorderArray,
} from "../minecraft-previews"
import { ModulePageHeader, ModuleWorkspace } from "../module-header"
import {
  CreateEntityDialog,
  DestinationPicker,
  EditorCheckbox,
  EditorSliderField,
  InlineModulePermission,
  InspectorSection,
  LocaleSwitcher,
  MiniMessageField,
  SoundPicker,
} from "../smart-widgets"

export function BundleAutoStudio({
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
  const [selectedGroup, setSelectedGroup] = useState<string>("announcement")
  const [selectedMsgIdx, setSelectedMsgIdx] = useState<number>(0)
  const [addingGroup, setAddingGroup] = useState(false)

  const autoCfg = getAtPath(bundle.message, "auto")
  const autoEnabled = isObj(autoCfg) ? Boolean(autoCfg.enable) : false
  const cfgTypes =
    isObj(autoCfg) && isObj(autoCfg.types) ? (autoCfg.types as JsonRecord) : {}
  const groupIds = Object.keys(cfgTypes)
  const activeGroup =
    selectedGroup in cfgTypes ? selectedGroup : (groupIds[0] ?? "announcement")
  const groupCfg = isObj(cfgTypes[activeGroup])
    ? (cfgTypes[activeGroup] as JsonRecord)
    : {}

  const rawMessages = getAtSegments(bundle.localizations[lang], [
    "message",
    "auto",
    "types",
    activeGroup,
  ])
  const messages: string[] = Array.isArray(rawMessages)
    ? rawMessages.map(String)
    : []
  const safeMsgIdx =
    messages.length > 0 ? Math.min(selectedMsgIdx, messages.length - 1) : 0
  const activeMsg = messages[safeMsgIdx] ?? ""

  const dest = parseDest(groupCfg.destination)
  const snd = parseSnd(groupCfg.sound)
  const ticker = isObj(groupCfg.ticker) ? groupCfg.ticker : {}
  const tickerEnabled = Boolean(ticker.enable ?? true)
  const tickerPeriod = Number(ticker.period ?? 9000)

  const updateMessages = (nextList: string[]) => {
    onUpdateBundle((prev) => ({
      ...prev,
      localizations: {
        ...prev.localizations,
        [lang]: setAtSegments(
          prev.localizations[lang],
          ["message", "auto", "types", activeGroup],
          nextList
        ),
      },
    }))
  }

  const updateGroupField = (field: string, val: unknown) => {
    onUpdateBundle((prev) => ({
      ...prev,
      message: setAtSegments(
        prev.message,
        ["auto", "types", activeGroup, field],
        val
      ),
    }))
  }

  const addMessage = () => {
    const bullet = isHytale ? "[*]" : "✦"
    const template = lang.startsWith("ru")
      ? `<br><fcolor:1>${bullet} Новое объявление от <fcolor:2>сервера<br>`
      : `<br><fcolor:1>${bullet} New server <fcolor:2>announcement<br>`
    const nextList = [...messages, template]
    updateMessages(nextList)
    setSelectedMsgIdx(nextList.length - 1)
  }

  const createGroupFromDialog = (vals: Record<string, string>) => {
    const clean = sanitizeConfigKey(vals.name ?? "")
    if (!clean) {
      toast.add({
        type: "error",
        description: t("autoStudio.enterACategoryName"),
      })
      return false
    }
    if (clean in cfgTypes) {
      toast.add({
        type: "error",
        description: t("autoStudio.categoryAlreadyExists", { clean }),
      })
      return false
    }
    onUpdateBundle((prev) => ({
      ...prev,
      message: setAtSegments(prev.message, ["auto", "types", clean], {
        random: true,
        destination: { type: "CHAT" },
        ticker: { enable: true, period: 6000 },
        sound: { enable: false },
      }),
      localizations: mapBundleLocalizations(prev.localizations, (k, v) =>
        setAtSegments(
          v,
          ["message", "auto", "types", clean],
          k.startsWith("ru")
            ? [
                isHytale
                  ? "<br><fcolor:1>[*] Новое автосообщение!<br>"
                  : "<br><fcolor:1>✦ Новое автосообщение!<br>",
              ]
            : [
                isHytale
                  ? "<br><fcolor:1>[*] New auto message!<br>"
                  : "<br><fcolor:1>✦ New auto message!<br>",
              ]
        )
      ),
    }))
    setSelectedGroup(clean)
    setSelectedMsgIdx(0)
    toast.add({
      type: "success",
      description: t("autoStudio.categoryCreated", { clean }),
    })
    return true
  }

  const deleteGroup = (id: string) => {
    if (groupIds.length <= 1) return
    onUpdateBundle((prev) => ({
      ...prev,
      message: setAtSegments(prev.message, ["auto", "types", id], undefined),
      localizations: mapBundleLocalizations(prev.localizations, (_k, v) =>
        setAtSegments(v, ["message", "auto", "types", id], undefined)
      ),
    }))
    setSelectedGroup(groupIds.find((g) => g !== id) ?? "announcement")
    setSelectedMsgIdx(0)
  }

  return (
    <ModuleWorkspace
      header={
        <ModulePageHeader
          title={t("autoStudio.autoMessages")}
          docsHref="/pulse/docs/message/auto"
          description={t("autoStudio.scheduledServerAnnouncementsWithGroups")}
          enabled={autoEnabled}
          onToggleEnabled={(c) =>
            onUpdateBundle((prev) => ({
              ...prev,
              message: setAtPath(prev.message, "auto.enable", c),
            }))
          }
        />
      }
      previewTabs={groupIds.map((gid) => ({ id: gid, label: gid }))}
      activePreviewTab={activeGroup}
      onSelectPreviewTab={(gid) => {
        setSelectedGroup(gid)
        setSelectedMsgIdx(0)
      }}
      onAddPreviewTab={() => setAddingGroup(true)}
      addPreviewTabLabel={t("autoStudio.category")}
      onDeletePreviewTab={
        groupIds.length > 1 ? (gid) => deleteGroup(gid) : undefined
      }
      deletePreviewTabLabel={(tab) =>
        t("autoStudio.deleteCategory", { label: tab.label })
      }
      previewAction={<LocaleSwitcher value={lang} onChange={setLang} availableLocales={Object.keys(bundle.localizations)} />}
      preview={
        dest.type === "CHAT" ? (
          <InteractiveChatNodesCanvas
            nodes={messages.map((msg, idx) => ({
              id: String(idx),
              label: t("autoStudio.variant2", { value: idx + 1 }),
              rawText: msg,
              slot: "chat",
            }))}
            activeId={String(safeMsgIdx)}
            onSelect={(id) => setSelectedMsgIdx(Number(id))}
            onReorder={
              messages.length > 1
                ? (fromIdx, toIdx) => {
                    updateMessages(reorderArray(messages, fromIdx, toIdx))
                    setSelectedMsgIdx(toIdx)
                  }
                : undefined
            }
            onAdd={addMessage}
            addLabel={t("autoStudio.variant")}
            onDeleteActive={
              messages.length > 1
                ? () => {
                    const copy = messages.filter((_, i) => i !== safeMsgIdx)
                    updateMessages(copy)
                    setSelectedMsgIdx(Math.max(0, safeMsgIdx - 1))
                  }
                : undefined
            }
            deleteLabel={t("common.delete")}
            fcolors={fcolors}
            bundle={bundle}
            lang={lang}
          />
        ) : (
          <LiveMinecraftSurfacePreview
            rawText={
              activeMsg ||
              t("autoStudio.addYourFirstMessage")
            }
            destination={dest}
            fcolors={fcolors}
            bundle={bundle}
            lang={lang}
          />
        )
      }
      previewFooter={
        <div className="space-y-3">
          {dest.type !== "CHAT" && (
            <div className="flex flex-wrap items-center gap-2">
              {messages.length > 0 && (
                <div className="min-w-40 flex-1">
                  <EditorSelect
                    ariaLabel={t("autoStudio.selectMessageVariant")}
                    value={String(safeMsgIdx)}
                    options={messages.map((_, idx) => ({
                      value: String(idx),
                      label: t("autoStudio.variant2", { value: idx + 1 }),
                    }))}
                    onChange={(id) => setSelectedMsgIdx(Number(id))}
                  />
                </div>
              )}
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={addMessage}
              >
                <Plus className="size-4" />
                {t("autoStudio.variant")}
              </Button>
              {messages.length > 1 && (
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  aria-label={t("autoStudio.deleteVariant")}
                  onClick={() => {
                    const copy = messages.filter((_, i) => i !== safeMsgIdx)
                    updateMessages(copy)
                    setSelectedMsgIdx(Math.max(0, safeMsgIdx - 1))
                  }}
                >
                  <Trash2 className="size-4" />
                </Button>
              )}
            </div>
          )}

          {messages.length > 0 ? (
            <MiniMessageField
              rows={3}
              value={activeMsg}
              onChange={(nextVal) => {
                const copy = [...messages]
                copy[safeMsgIdx] = nextVal
                updateMessages(copy)
              }}
            />
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-border/60 px-3.5 py-2.5 text-sm text-muted-foreground">
              <span>
                {t("autoStudio.noMessagesInThisCategory")}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={addMessage}
              >
                <Plus className="size-4" />
                {t("autoStudio.addVariant")}
              </Button>
            </div>
          )}
        </div>
      }
      inspector={
        <>
          <InspectorSection title={t("common.delivery")}>
            <EditorCheckbox
              label={t("autoStudio.randomizeMessageOrder")}
              checked={Boolean(groupCfg.random ?? true)}
              onCheckedChange={(c) => updateGroupField("random", c)}
            />
            <DestinationPicker
              value={dest}
              onChange={(next) =>
                updateGroupField(
                  "destination",
                  serializeDest(next, groupCfg.destination)
                )
              }
            />
          </InspectorSection>

          <InspectorSection
            title={t("common.ticker")}
            checked={tickerEnabled}
            onCheckedChange={(c) =>
              updateGroupField("ticker", {
                ...ticker,
                enable: c,
                period: tickerPeriod,
              })
            }
          >
            <EditorSliderField
              label={t("common.interval")}
              displayValue={formatTicksHuman(tickerPeriod, locale)}
              min={100}
              max={18000}
              step={100}
              value={Math.min(18000, tickerPeriod)}
              onValueChange={(n) =>
                updateGroupField("ticker", {
                  ...ticker,
                  enable: true,
                  period: n,
                })
              }
            />
          </InspectorSection>

          <SoundPicker
            asInspectorSection
            value={snd}
            onChange={(next) => updateGroupField("sound", serializeSound(next))}
          />

          <InspectorSection title={t("common.permissions")}>
            <InlineModulePermission
              bundle={bundle}
              path="message.auto"
              label={t("autoStudio.receiveAutoMessagesPermission")}
              onUpdateBundle={onUpdateBundle}
            />
          </InspectorSection>
        </>
      }
    >
      <CreateEntityDialog
        open={addingGroup}
        onOpenChange={setAddingGroup}
        title={t("autoStudio.newAutoMessageCategory")}
        description={t("autoStudio.createsANewGroupWith")}
        fields={[
          {
            key: "name",
            label: t("autoStudio.categoryId"),
            placeholder: "tips, rules, donate",
            mono: true,
          },
        ]}
        onSubmit={createGroupFromDialog}
      />
      {null}
    </ModuleWorkspace>
  )
}
