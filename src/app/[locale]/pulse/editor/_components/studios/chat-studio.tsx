"use client"

import { useState } from "react"
import { CheckCircle2, Wand2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { toast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"
import {
  getAtPath,
  mapBundleLocalizations,
  sanitizeConfigKey,
  setAtPath,
} from "../../_lib/bundle-diff"
import type { JsonRecord, PulseConfigBundle } from "../../_lib/bundle-types"
import {
  isPlainObject as isObj,
  parseDestination as parseDest,
  parseRange,
  parseSound,
  serializeDestination,
  serializeRange,
  serializeSound,
} from "../../_lib/config-adapters"
import { CHAT_PRESETS, CHAT_PRESETS_EN } from "../../_lib/default-state"
import { useEditorI18n } from "../../_lib/editor-i18n"
import { useEditorPlatform } from "../../_lib/editor-platform"
import { formatItemForConfig } from "../../_lib/minecraft-items"
import { formatTicksHuman, stripHytaleUnsupportedTags } from "../../_lib/minimessage-helper"
import type { PermissionEntry, PermissionType } from "../../_lib/types"
import {
  InteractiveChatNodesCanvas,
  LiveMinecraftSurfacePreview,
} from "../minecraft-previews"
import { ModulePageHeader, ModuleWorkspace } from "../module-header"
import {
  DestinationPicker,
  EditorCheckbox,
  EditorSliderField,
  EditorSwitch,
  InspectorSection,
  LocaleSwitcher,
  MiniMessageField,
  PermissionPicker,
  RangePicker,
  SoundPicker,
} from "../smart-widgets"

export function BundleChatStudio({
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
  const chatPresets = CHAT_PRESETS.map((p) =>
    isEn && CHAT_PRESETS_EN[p.key] ? { ...p, ...CHAT_PRESETS_EN[p.key] } : p
  )
  const typesRaw = getAtPath(bundle.message, "chat.types")
  const typesObj: JsonRecord = isObj(typesRaw) ? typesRaw : {}
  const chatIds = Object.keys(typesObj)

  const [selectedId, setSelectedId] = useState(
    chatIds.includes("global") ? "global" : (chatIds[0] ?? "local")
  )
  const [previewLang, setPreviewLang] = useState<string>(defaultConfigLang)
  const [customSampleMsg, setCustomSampleMsg] = useState<string | null>(null)
  const defaultSampleMsg = isHytale
    ? isEn
      ? "Anyone up for exploring a dungeon?"
      : "Кто пойдёт исследовать данж?"
    : isEn
      ? "Selling mending elytra for 12 diamonds!"
      : "Продам элитры с починкой за 12 алмазов!"
  const sampleMsg = customSampleMsg ?? defaultSampleMsg
  const [wizardOpen, setWizardOpen] = useState(false)
  const [presetKey, setPresetKey] = useState("trade")
  const [newId, setNewId] = useState("trade")
  const [newTrigger, setNewTrigger] = useState("$")
  const [autoPerm, setAutoPerm] = useState(true)
  const [autoLocales, setAutoLocales] = useState(true)
  const [autoChatSetting, setAutoChatSetting] = useState(true)
  const [autoDiscord, setAutoDiscord] = useState(false)
  const [newDiscordId, setNewDiscordId] = useState("128492019482019482")

  const currentId = chatIds.includes(selectedId) ? selectedId : (chatIds[0] ?? "local")
  const chatNode: JsonRecord = isObj(typesObj[currentId]) ? (typesObj[currentId] as JsonRecord) : {}

  const activeFormat = String(
    getAtPath(bundle.localizations[previewLang], `message.chat.types.${currentId}`) ??
      "<fcolor:1><display_name><fcolor:3>: <fcolor:4><message>"
  )

  const permRaw = getAtPath(bundle.permission, `message.chat.types.${currentId}`)
  const permNode: JsonRecord = isObj(permRaw) ? permRaw : {}
  const mainPerm: PermissionEntry = {
    name: String(permNode.name ?? `flectonepulse.module.message.chat.${currentId}`),
    type: String(permNode.type ?? "TRUE") as PermissionType,
  }
  const cdBypassRaw = isObj(permNode.cooldown_bypass) ? permNode.cooldown_bypass : null
  const sndPermRaw = isObj(permNode.sound) ? permNode.sound : null

  const updateChatField = (field: string, value: unknown) => {
    onUpdateBundle((prev) => ({
      ...prev,
      message: setAtPath(prev.message, `chat.types.${currentId}.${field}`, value),
    }))
  }

  const dest = parseDest(chatNode.destination)
  const cooldownObj = isObj(chatNode.cooldown) ? chatNode.cooldown : { enable: false, duration: 60 }
  const soundVal = parseSound(chatNode.sound, "minecraft:block.note_block.pling")

  const selectPreset = (key: string) => {
    setPresetKey(key)
    const preset = CHAT_PRESETS.find((p) => p.key === key)
    if (!preset) return
    let candidate = preset.template.defaultId
    let n = 2
    while (chatIds.includes(candidate)) candidate = `${preset.template.defaultId}_${n++}`
    setNewId(candidate)
    setNewTrigger(preset.template.trigger)
    setAutoChatSetting(preset.template.inChatSettingMenu)
  }

  const handleCreate = () => {
    const cleanId = sanitizeConfigKey(newId)
    if (!cleanId || chatIds.includes(cleanId)) {
      toast.add({
        type: "error",
        description: t("chatStudio.enterAUniqueChatId"),
      })
      return
    }
    const preset = chatPresets.find((p) => p.key === presetKey) ?? chatPresets[0]
    const tpl = preset.template

    onUpdateBundle((prev) => {
      const next = { ...prev }
      next.message = setAtPath(next.message, `chat.types.${cleanId}`, {
        enable: true,
        cancel: tpl.cancel,
        range: tpl.range.type === "BLOCKS" ? (tpl.range.blocks ?? 100) : tpl.range.type,
        priority: tpl.priority,
        trigger: newTrigger,
        destination: { type: "CHAT" },
        cooldown: tpl.cooldown.enable ? { enable: true, duration: tpl.cooldown.duration } : { enable: false },
        sound: tpl.sound.enable ? tpl.sound : { enable: false },
      })

      if (autoPerm) {
        next.permission = setAtPath(next.permission, `message.chat.types.${cleanId}`, {
          name: `flectonepulse.module.message.chat.${cleanId}`,
          type: tpl.permission.type,
          cooldown_bypass: {
            name: `flectonepulse.module.message.chat.${cleanId}.cooldown.bypass`,
            type: "OP",
          },
          sound: {
            name: `flectonepulse.module.message.chat.${cleanId}.sound`,
            type: "TRUE",
          },
        })
      }

      if (autoLocales) {
        const nextLocs = { ...next.localizations }
        for (const locKey of Object.keys(nextLocs)) {
          const rawFmt = locKey.startsWith("ru")
            ? tpl.formats.ru_ru
            : tpl.formats.en_us
          nextLocs[locKey] = setAtPath(
            nextLocs[locKey],
            `message.chat.types.${cleanId}`,
            isHytale ? stripHytaleUnsupportedTags(rawFmt) : rawFmt
          )
        }
        next.localizations = nextLocs
      }

      if (autoChatSetting) {
        const curMenu = getAtPath(next.command, "chatsetting.menu.chat.types")
        const arr = Array.isArray(curMenu) ? [...curMenu] : []
        arr.push({
          name: cleanId,
          material: formatItemForConfig(tpl.chatSettingMaterial, "WHITE_DYE"),
        })
        next.command = setAtPath(next.command, "chatsetting.menu.chat.types", arr)
      }

      if (autoDiscord && newDiscordId.trim()) {
        next.integration = setAtPath(
          next.integration,
          `discord.message_channel.MESSAGE_CHAT_${cleanId.toUpperCase()}`,
          [newDiscordId.trim()]
        )
      }
      return next
    })

    setSelectedId(cleanId)
    setWizardOpen(false)
    toast.add({
      type: "success",
      description: t("chatStudio.chatCreatedAcrossAllLinked", { cleanId }),
    })
  }

  const chatModuleEnabled = Boolean(getAtPath(bundle.message, "chat.enable") ?? true)
  const isNodeCanvas = dest.type === "CHAT"

  const handleDeleteChat = (targetId: string) => {
    if (chatIds.length <= 1) return
    const fallbackId = chatIds.find((id) => id !== targetId) ?? chatIds[0] ?? ""
    onUpdateBundle((prev) => {
      const curMenu = getAtPath(prev.command, "chatsetting.menu.chat.types")
      const nextMenu = Array.isArray(curMenu)
        ? curMenu.filter(
            (entry) => !(isObj(entry) && entry.name === targetId)
          )
        : curMenu
      return {
        ...prev,
        message: setAtPath(prev.message, `chat.types.${targetId}`, undefined),
        permission: setAtPath(
          prev.permission,
          `message.chat.types.${targetId}`,
          undefined
        ),
        command: Array.isArray(nextMenu)
          ? setAtPath(prev.command, "chatsetting.menu.chat.types", nextMenu)
          : prev.command,
        integration: setAtPath(
          prev.integration,
          `discord.message_channel.MESSAGE_CHAT_${targetId.toUpperCase()}`,
          undefined
        ),
        localizations: mapBundleLocalizations(prev.localizations, (_k, v) =>
          setAtPath(v, `message.chat.types.${targetId}`, undefined)
        ),
      }
    })
    if (selectedId === targetId) setSelectedId(fallbackId)
    toast.add({
      type: "info",
      description: t("chatStudio.chatDeleted", { targetId }),
    })
  }

  return (
    <>
      <ModuleWorkspace
        header={
          <ModulePageHeader
            title={t("common.chat")}
            docsHref="/pulse/docs/message/chat"
            description={t("chatStudio.configureChatChannelsCreatingA")}
            enabled={chatModuleEnabled}
            onToggleEnabled={(next) =>
              onUpdateBundle((prev) => ({
                ...prev,
                message: setAtPath(prev.message, "chat.enable", next),
              }))
            }
          />
        }
        previewTabs={
          !isNodeCanvas
            ? chatIds.map((id) => {
                const item = isObj(typesObj[id])
                  ? (typesObj[id] as JsonRecord)
                  : {}
                const trig = String(item.trigger ?? "")
                return { id, label: trig ? `${id} ${trig}` : id }
              })
            : undefined
        }
        activePreviewTab={!isNodeCanvas ? currentId : undefined}
        onSelectPreviewTab={!isNodeCanvas ? setSelectedId : undefined}
        onAddPreviewTab={
          !isNodeCanvas
            ? () => {
                selectPreset("trade")
                setWizardOpen(true)
              }
            : undefined
        }
        addPreviewTabLabel={t("common.create")}
        onDeletePreviewTab={
          !isNodeCanvas && chatIds.length > 1
            ? (id) => handleDeleteChat(id)
            : undefined
        }
        deletePreviewTabLabel={(tab) =>
          t("chatStudio.deleteChannel", { id: tab.id })
        }
        previewTitle={
          isNodeCanvas
            ? t("chatStudio.channel2", { currentId })
            : undefined
        }
        previewAction={
          <LocaleSwitcher value={previewLang} onChange={setPreviewLang} availableLocales={Object.keys(bundle.localizations)} />
        }
        preview={
          isNodeCanvas ? (
            <InteractiveChatNodesCanvas
              nodes={chatIds.map((id) => {
                const item = isObj(typesObj[id])
                  ? (typesObj[id] as JsonRecord)
                  : {}
                const trig = String(item.trigger ?? "")
                const fmt = String(
                  getAtPath(
                    bundle.localizations[previewLang],
                    `message.chat.types.${id}`
                  ) ?? "<fcolor:1><display_name><fcolor:3>: <fcolor:4><message>"
                )
                return {
                  id,
                  label: trig ? `${id} ${trig}` : id,
                  rawText: fmt,
                  slot: "chat",
                }
              })}
              activeId={currentId}
              onSelect={setSelectedId}
              onAdd={() => {
                selectPreset("trade")
                setWizardOpen(true)
              }}
              addLabel={t("chatStudio.newChat")}
              onDeleteActive={
                chatIds.length > 1
                  ? () => handleDeleteChat(currentId)
                  : undefined
              }
              deleteLabel={t("common.delete")}
              fcolors={fcolors}
              sampleMessage={sampleMsg}
              bundle={bundle}
              lang={previewLang}
            />
          ) : (
            <LiveMinecraftSurfacePreview
              rawText={activeFormat}
              destination={dest}
              fcolors={fcolors}
              sampleMessage={sampleMsg}
              bundle={bundle}
              lang={previewLang}
            />
          )
        }
        previewFooter={
          <div className="space-y-3">
            <MiniMessageField
              rows={2}
              value={activeFormat}
              onChange={(val) =>
                onUpdateBundle((prev) => ({
                  ...prev,
                  localizations: {
                    ...prev.localizations,
                    [previewLang]: setAtPath(
                      prev.localizations[previewLang],
                      `message.chat.types.${currentId}`,
                      val
                    ),
                  },
                }))
              }
            />
            <Input
              value={sampleMsg}
              onChange={(e) => setCustomSampleMsg(e.target.value)}
              placeholder={t("chatStudio.samplePlayerMessage")}
            />
          </div>
        }
        inspector={
          <>
            <InspectorSection title={t("chatStudio.channel")}>
              <EditorSwitch
                label={t("chatStudio.channelEnabled")}
                checked={Boolean(chatNode.enable ?? true)}
                onCheckedChange={(c) => updateChatField("enable", c)}
              />
              <EditorCheckbox
                label={t("chatStudio.cancelChatEvent")}
                checked={Boolean(chatNode.cancel ?? false)}
                onCheckedChange={(c) => updateChatField("cancel", c)}
              />
              <div className="grid grid-cols-2 gap-3">
                <Field>
                  <FieldLabel>{t("common.trigger")}</FieldLabel>
                  <Input
                    value={String(chatNode.trigger ?? "")}
                    onChange={(e) => updateChatField("trigger", e.target.value)}
                    placeholder={t("chatStudio.empty")}
                    className="font-mono"
                  />
                </Field>
                <Field>
                  <FieldLabel>{t("chatStudio.priority")}</FieldLabel>
                  <Input
                    type="number"
                    value={Number(chatNode.priority ?? 0)}
                    onChange={(e) =>
                      updateChatField("priority", Number(e.target.value) || 0)
                    }
                    className="font-mono"
                  />
                </Field>
              </div>
            </InspectorSection>

            <InspectorSection title={t("common.delivery")}>
              <RangePicker
                value={parseRange(chatNode.range)}
                onChange={(r) => updateChatField("range", serializeRange(r))}
              />
              <DestinationPicker
                value={dest}
                onChange={(d) =>
                  updateChatField(
                    "destination",
                    serializeDestination(d, chatNode.destination)
                  )
                }
              />
            </InspectorSection>

            <InspectorSection
              title={t("common.cooldown")}
              checked={Boolean(cooldownObj.enable)}
              onCheckedChange={(c) =>
                updateChatField("cooldown", {
                  enable: c,
                  duration: Number(cooldownObj.duration ?? 60),
                })
              }
            >
              <EditorSliderField
                label={t("common.duration")}
                displayValue={formatTicksHuman(
                  Number(cooldownObj.duration ?? 60),
                  locale
                )}
                min={20}
                max={1200}
                step={20}
                value={Math.min(1200, Number(cooldownObj.duration ?? 60))}
                onValueChange={(n) =>
                  updateChatField("cooldown", { enable: true, duration: n })
                }
              />
              {cdBypassRaw && typeof cdBypassRaw.name === "string" && (
                <PermissionPicker
                  label={t("common.bypassPermission")}
                  value={{
                    name: String(cdBypassRaw.name),
                    type: String(cdBypassRaw.type ?? "OP") as PermissionType,
                  }}
                  onChange={(next) =>
                    onUpdateBundle((prev) => ({
                      ...prev,
                      permission: setAtPath(
                        prev.permission,
                        `message.chat.types.${currentId}.cooldown_bypass`,
                        { name: next.name, type: next.type }
                      ),
                    }))
                  }
                />
              )}
            </InspectorSection>

            <SoundPicker
              asInspectorSection
              value={soundVal}
              onChange={(s) => updateChatField("sound", serializeSound(s))}
            >
              {sndPermRaw && typeof sndPermRaw.name === "string" && (
                <PermissionPicker
                  label={t("common.soundPermission")}
                  value={{
                    name: String(sndPermRaw.name),
                    type: String(sndPermRaw.type ?? "TRUE") as PermissionType,
                  }}
                  onChange={(next) =>
                    onUpdateBundle((prev) => ({
                      ...prev,
                      permission: setAtPath(
                        prev.permission,
                        `message.chat.types.${currentId}.sound`,
                        { name: next.name, type: next.type }
                      ),
                    }))
                  }
                />
              )}
            </SoundPicker>

            <InspectorSection title={t("common.permissions")}>
              <PermissionPicker
                label={t("chatStudio.chatSendPermission")}
                value={mainPerm}
                onChange={(next) =>
                  onUpdateBundle((prev) => ({
                    ...prev,
                    permission: setAtPath(
                      prev.permission,
                      `message.chat.types.${currentId}`,
                      {
                        ...permNode,
                        name: next.name,
                        type: next.type,
                      }
                    ),
                  }))
                }
              />
            </InspectorSection>
          </>
        }
      />

      <Dialog open={wizardOpen} onOpenChange={setWizardOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wand2 className="size-4 text-primary" />
              {t("chatStudio.chatCreationWizard")}
            </DialogTitle>
            <DialogDescription>
              {t("chatStudio.pickAPresetAndThe")}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {chatPresets.map((preset) => (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => selectPreset(preset.key)}
                  className={cn(
                    "rounded-lg border p-3 text-left transition",
                    presetKey === preset.key
                      ? "border-primary ring-1 ring-primary"
                      : "border-border hover:border-foreground/25"
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-sm font-semibold">{preset.label}</span>
                    <span className="rounded bg-muted px-1.5 py-0.5 text-sm font-medium text-muted-foreground">
                      {preset.badge}
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-snug text-muted-foreground">{preset.description}</p>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel>{t("chatStudio.chatId")}</FieldLabel>
                <Input value={newId} onChange={(e) => setNewId(e.target.value)} className="font-mono text-sm" />
              </Field>
              <Field>
                <FieldLabel>{t("chatStudio.triggerPrefix")}</FieldLabel>
                <Input value={newTrigger} onChange={(e) => setNewTrigger(e.target.value)} className="font-mono text-sm" />
              </Field>
            </div>

            <div className="space-y-2.5 rounded-lg border border-border/60 p-3">
              <div className="text-sm font-semibold">
                {t("chatStudio.createAutomatically")}
              </div>
              <EditorCheckbox
                label={t("chatStudio.permissionsAndCooldownBypass")}
                checked={autoPerm}
                onCheckedChange={setAutoPerm}
              />
              <EditorCheckbox
                label={t("chatStudio.formatsForAllLanguages")}
                checked={autoLocales}
                onCheckedChange={setAutoLocales}
              />
              <EditorCheckbox
                label={t("chatStudio.buttonInChatsettingMenu")}
                checked={autoChatSetting}
                onCheckedChange={setAutoChatSetting}
              />
              <EditorCheckbox
                label={t("chatStudio.linkToDiscordChannel")}
                checked={autoDiscord}
                onCheckedChange={setAutoDiscord}
              />
              {autoDiscord && (
                <Input
                  value={newDiscordId}
                  onChange={(e) => setNewDiscordId(e.target.value)}
                  placeholder={t("chatStudio.discordChannelId")}
                  className="mt-1 font-mono text-sm"
                />
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setWizardOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button onClick={handleCreate}>
              <CheckCircle2 className="size-4" />
              {t("chatStudio.createChat")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
