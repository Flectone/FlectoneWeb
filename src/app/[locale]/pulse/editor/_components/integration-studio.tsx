"use client"

import { useMemo, useState } from "react"
import {
  Lock,
  Plus,
  Search,
  Trash2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"
import {
  getAtPath,
  mapBundleLocalizations,
  sanitizeConfigKey,
  setAtSegments,
} from "../_lib/bundle-diff"
import type { JsonRecord, PulseConfigBundle } from "../_lib/bundle-types"
import {
  buildIntegrationEventCatalog,
  getIntegrationEventLabel,
  type IntegrationEventCategory,
  isPlainObject,
  parseDestination,
  parseSound,
  serializeDestination,
  serializeSound,
} from "../_lib/config-adapters"
import { useEditorI18n } from "../_lib/editor-i18n"
import { formatTicksHuman } from "../_lib/minimessage-helper"
import { EditorSelect, type EditorSelectOption } from "./editor-select"
import {
  LiveDiscordEmbedPreview,
  LiveMinecraftSurfacePreview,
  LiveTelegramPreview,
  LiveTwitchPreview,
} from "./minecraft-previews"
import { ModulePageHeader, ModuleWorkspace } from "./module-header"
import {
  CreateEntityDialog,
  DestinationPicker,
  EditorCheckbox,
  EditorChipList,
  EditorToggleSliderRow,
  InlineModulePermission,
  InspectorSection,
  LocaleSwitcher,
  MiniMessageField,
  SoundPicker,
} from "./smart-widgets"
import { DiscordChannelEmbedEditor, parseDiscordChannelEmbed } from "./discord-embed-editor"

type IntegrationPlatform = "discord" | "telegram" | "twitch"

const PLATFORM_META: Record<
  IntegrationPlatform,
  {
    title: string
    docsHref: string
    description: string
    descriptionEn: string
    inboundEvent: string
    channelPlaceholder: string
    channelPlaceholderEn: string
    channelLabel: string
    channelLabelEn: string
  }
> = {
  discord: {
    title: "Discord",
    docsHref: "/pulse/docs/integration/discord",
    description:
      "Двусторонняя синхронизация чата, вебхуки, Embed-карточки, слэш-команды и локализация сообщений.",
    descriptionEn:
      "Two-way chat sync, webhooks, Embed cards, slash commands, and message localization.",
    inboundEvent: "INTEGRATION_DISCORD",
    channelPlaceholder: "ID канала Discord (напр. 123456789012345678)",
    channelPlaceholderEn: "Discord channel ID (e.g. 123456789012345678)",
    channelLabel: "ID каналов Discord для этого события",
    channelLabelEn: "Discord channel IDs for this event",
  },
  telegram: {
    title: "Telegram",
    docsHref: "/pulse/docs/integration/telegram",
    description:
      "Двусторонний бот Telegram для чата, уведомлений, команд и локализации сообщений.",
    descriptionEn:
      "Two-way Telegram bot for chat, notifications, commands, and message localization.",
    inboundEvent: "INTEGRATION_TELEGRAM",
    channelPlaceholder: "ID чата или топика (напр. -1001234567890 или chat_topic)",
    channelPlaceholderEn: "Chat or topic ID (e.g. -1001234567890 or chat_topic)",
    channelLabel: "ID чатов Telegram для этого события",
    channelLabelEn: "Telegram chat IDs for this event",
  },
  twitch: {
    title: "Twitch",
    docsHref: "/pulse/docs/integration/twitch",
    description:
      "Синхронизация чата сервера с трансляциями Twitch, команды и действия при старте стрима.",
    descriptionEn:
      "Server chat sync with Twitch streams, bot commands, and stream online/offline actions.",
    inboundEvent: "INTEGRATION_TWITCH",
    channelPlaceholder: "Имя канала Twitch (напр. faseri4ka)",
    channelPlaceholderEn: "Twitch channel name (e.g. faseri4ka)",
    channelLabel: "Каналы Twitch для этого события",
    channelLabelEn: "Twitch channels for this event",
  },
}

const DISCORD_STATUS_OPTIONS_RU: Array<EditorSelectOption<string>> = [
  { value: "ONLINE", label: "В сети (Online)" },
  { value: "IDLE", label: "Не активен (Idle)" },
  { value: "DO_NOT_DISTURB", label: "Не беспокоить (DND)" },
  { value: "INVISIBLE", label: "Невидимка (Invisible)" },
]

const DISCORD_STATUS_OPTIONS_EN: Array<EditorSelectOption<string>> = [
  { value: "ONLINE", label: "Online" },
  { value: "IDLE", label: "Idle" },
  { value: "DO_NOT_DISTURB", label: "Do Not Disturb (DND)" },
  { value: "INVISIBLE", label: "Invisible" },
]

const DISCORD_ACTIVITY_OPTIONS_RU: Array<EditorSelectOption<string>> = [
  { value: "PLAYING", label: "Играет в" },
  { value: "WATCHING", label: "Смотрит" },
  { value: "LISTENING", label: "Слушает" },
  { value: "COMPETING", label: "Соревнуется в" },
  { value: "STREAMING", label: "Стримит" },
]

const DISCORD_ACTIVITY_OPTIONS_EN: Array<EditorSelectOption<string>> = [
  { value: "PLAYING", label: "Playing" },
  { value: "WATCHING", label: "Watching" },
  { value: "LISTENING", label: "Listening to" },
  { value: "COMPETING", label: "Competing in" },
  { value: "STREAMING", label: "Streaming" },
]

const TELEGRAM_PARSE_OPTIONS_RU: Array<EditorSelectOption<string>> = [
  { value: "NONE", label: "Без разметки (NONE)" },
  { value: "HTML", label: "HTML (<b>, <i>, <code>)" },
  { value: "MARKDOWN", label: "Markdown (*жирный*, _курсив_)" },
  { value: "MARKDOWN_V2", label: "MarkdownV2" },
]

const TELEGRAM_PARSE_OPTIONS_EN: Array<EditorSelectOption<string>> = [
  { value: "NONE", label: "Plain text (NONE)" },
  { value: "HTML", label: "HTML (<b>, <i>, <code>)" },
  { value: "MARKDOWN", label: "Markdown (*bold*, _italic_)" },
  { value: "MARKDOWN_V2", label: "MarkdownV2" },
]

const PROXY_TYPE_OPTIONS_RU: Array<EditorSelectOption<string>> = [
  { value: "DIRECT", label: "Прямое подключение (DIRECT)" },
  { value: "HTTP", label: "HTTP прокси" },
  { value: "SOCKS", label: "SOCKS прокси" },
]

const PROXY_TYPE_OPTIONS_EN: Array<EditorSelectOption<string>> = [
  { value: "DIRECT", label: "Direct connection (DIRECT)" },
  { value: "HTTP", label: "HTTP proxy" },
  { value: "SOCKS", label: "SOCKS proxy" },
]

export function IntegrationStudio({
  platform,
  bundle,
  fcolors,
  onUpdateBundle,
}: {
  platform: IntegrationPlatform
  bundle: PulseConfigBundle
  fcolors: Record<string, string>
  onUpdateBundle: (updater: (prev: PulseConfigBundle) => PulseConfigBundle) => void
}) {
  const { locale, isEn, defaultConfigLang, t } = useEditorI18n()
  const meta = PLATFORM_META[platform]
  const [lang, setLang] = useState<string>(defaultConfigLang)
  const [tab, setTab] = useState<"messages" | "localization">("messages")
  const [selectedEvent, setSelectedEvent] = useState<string>("MESSAGE_CHAT_GLOBAL")
  const [addingEvent, setAddingEvent] = useState(false)
  const [eventSearch, setEventSearch] = useState("")
  const [eventCategory, setEventCategory] = useState<"all" | IntegrationEventCategory>("all")
  const [customEventKey, setCustomEventKey] = useState("")
  const [addingCmd, setAddingCmd] = useState(false)
  const [addingInfo, setAddingInfo] = useState(false)
  const [addingTwitchCh, setAddingTwitchCh] = useState(false)

  const cfgRaw = getAtPath(bundle.integration, platform)
  const cfg: JsonRecord = isPlainObject(cfgRaw) ? cfgRaw : {}
  const enabled = Boolean(cfg.enable)

  const locRaw = getAtPath(bundle.localizations[lang], `integration.${platform}`)
  const loc: JsonRecord = isPlainObject(locRaw) ? locRaw : {}

  const cfgChannels: JsonRecord = isPlainObject(cfg.message_channel)
    ? (cfg.message_channel as JsonRecord)
    : {}
  const locChannels: JsonRecord = isPlainObject(loc.message_channel)
    ? (loc.message_channel as JsonRecord)
    : {}

  const eventKeys = Array.from(
    new Set([
      meta.inboundEvent,
      ...Object.keys(cfgChannels),
      ...Object.keys(locChannels),
    ])
  )
  const activeEvent = eventKeys.includes(selectedEvent)
    ? selectedEvent
    : (eventKeys[0] ?? "MESSAGE_CHAT_GLOBAL")
  const isRootInbound = activeEvent === meta.inboundEvent
  const isInbound =
    isRootInbound || activeEvent.startsWith(`${meta.inboundEvent}_`)

  const activeChannelList: string[] = Array.isArray(cfgChannels[activeEvent])
    ? (cfgChannels[activeEvent] as unknown[]).map(String)
    : []

  const dest = parseDestination(cfg.destination)
  const snd = parseSound(cfg.sound)
  const proxy = isPlainObject(cfg.proxy) ? cfg.proxy : { type: "DIRECT" }

  const updateCfg = (segs: string[], val: unknown) => {
    onUpdateBundle((prev) => ({
      ...prev,
      integration: setAtSegments(prev.integration, [platform, ...segs], val),
    }))
  }

  const updateLoc = (segs: string[], val: unknown, targetLang = lang) => {
    onUpdateBundle((prev) => ({
      ...prev,
      localizations: {
        ...prev.localizations,
        [targetLang]: setAtSegments(
          prev.localizations[targetLang],
          ["integration", platform, ...segs],
          val
        ),
      },
    }))
  }

  const eventCatalog = useMemo(
    () => buildIntegrationEventCatalog(bundle, platform),
    [bundle, platform]
  )

  const addPresetEvent = (rawKey: string) => {
    const eventKey = rawKey.trim()
    if (!eventKey) return
    if (eventKeys.includes(eventKey)) {
      setSelectedEvent(eventKey)
      setAddingEvent(false)
      return
    }
    const preset = eventCatalog.find((p) => p.key === eventKey)
    const defaultChannel =
      activeChannelList[0] ?? (platform === "twitch" ? "faseri4ka" : "123456")
    const isCustomInbound = eventKey.startsWith(`${meta.inboundEvent}_`)

    onUpdateBundle((prev) => ({
      ...prev,
      integration: setAtSegments(
        prev.integration,
        [platform, "message_channel", eventKey],
        [defaultChannel]
      ),
      localizations: mapBundleLocalizations(prev.localizations, (k, v) => {
        const rootInboundLoc = getAtPath(
          v,
          `integration.${platform}.message_channel.${meta.inboundEvent}`
        )
        const text = isCustomInbound
          ? platform === "discord" && isPlainObject(rootInboundLoc)
            ? String(rootInboundLoc.content ?? "<final_message>")
            : typeof rootInboundLoc === "string"
              ? rootInboundLoc
              : "<final_message>"
          : k.startsWith("ru")
            ? (preset?.defaultRu ?? "<final_message>")
            : (preset?.defaultEn ?? "<final_message>")
        return setAtSegments(
          v,
          ["integration", platform, "message_channel", eventKey],
          platform === "discord" ? { content: text } : text
        )
      }),
    }))
    setSelectedEvent(eventKey)
    setCustomEventKey("")
    setEventSearch("")
    setAddingEvent(false)
    toast.add({
      type: "success",
      description: t("integrationStudio.eventAdded", { value: getIntegrationEventLabel(eventKey, locale) }),
    })
  }

  const removeEvent = (eventKey: string) => {
    if (eventKey === meta.inboundEvent) return
    onUpdateBundle((prev) => ({
      ...prev,
      integration: setAtSegments(
        prev.integration,
        [platform, "message_channel", eventKey],
        undefined
      ),
      localizations: mapBundleLocalizations(prev.localizations, (_k, v) =>
        setAtSegments(
          v,
          ["integration", platform, "message_channel", eventKey],
          undefined
        )
      ),
    }))
    setSelectedEvent(meta.inboundEvent)
  }

  const activeLocEntry = locChannels[activeEvent]
  const discordEmbed =
    platform === "discord" ? parseDiscordChannelEmbed(activeLocEntry) : null
  const plainLocText =
    platform === "discord"
      ? (discordEmbed?.content ?? "")
      : String(activeLocEntry ?? "")

  const renderPreview = () => {
    if (isInbound) {
      const replyPreview = String(loc.format_reply ?? "")
      const isLangEn = lang.startsWith("en")
      const previewTemplate = plainLocText
        .replaceAll("<global_name>", "TheFaser")
        .replaceAll("<user_name>", "TheFaser")
        .replaceAll("<name>", "TheFaser")
        .replaceAll(
          "<reply>",
          replyPreview
            .replaceAll("<reply_user>", "Admin")
            .replaceAll(
              "<reply_message>",
              isLangEn ? "Hey, how is the server?" : "Привет, как сервер?"
            )
        )
      return (
        <LiveMinecraftSurfacePreview
          rawText={
            previewTemplate ||
            `<display_name> <fcolor:1>» <fcolor:4>${
              isLangEn ? `Hello from ${meta.title}!` : `Привет из ${meta.title}!`
            }`
          }
          sampleMessage={
            isLangEn ? `Hello from ${meta.title}!` : `Привет из ${meta.title}!`
          }
          destination={dest}
          fcolors={fcolors}
          bundle={bundle}
          lang={lang}
        />
      )
    }

    const isLangEn = lang.startsWith("en")
    const eventSampleFinalMessage = (() => {
      const ev = activeEvent.toUpperCase()
      if (ev.includes("DEATH")) {
        return isLangEn
          ? "☠ <display_name> fell from a high place"
          : "☠ <display_name> упал с высокого места"
      }
      if (ev.includes("ADVANCEMENT")) {
        return isLangEn
          ? "🌠 <display_name> has made the advancement [Diamonds!]"
          : "🌠 <display_name> получил достижение [Алмазы!]"
      }
      if (ev.includes("JOIN") || ev === "PLAYER_CONNECTED") {
        return "→ <display_name>"
      }
      if (ev.includes("QUIT") || ev === "PLAYER_DISCONNECTED") {
        return "← <display_name>"
      }
      return null
    })()
    const substituteEventSample = (text: string): string =>
      eventSampleFinalMessage
        ? text.replaceAll("<final_message>", eventSampleFinalMessage)
        : text

    if (platform === "discord" && discordEmbed) {
      const previewEmbed = eventSampleFinalMessage
        ? {
            ...discordEmbed,
            content: substituteEventSample(discordEmbed.content),
            title: substituteEventSample(discordEmbed.title),
            description: substituteEventSample(discordEmbed.description),
          }
        : discordEmbed
      return (
        <LiveDiscordEmbedPreview
          embed={previewEmbed}
          fcolors={fcolors}
          bundle={bundle}
          lang={lang}
        />
      )
    }

    if (platform === "telegram") {
      return (
        <LiveTelegramPreview
          rawText={substituteEventSample(plainLocText || "<final_message>")}
          parseMode={String(cfg.parse_mode ?? "NONE")}
          fcolors={fcolors}
          bundle={bundle}
          lang={lang}
        />
      )
    }

    return (
      <LiveTwitchPreview
        rawText={substituteEventSample(plainLocText || "<final_message>")}
        channelName={activeChannelList[0] ?? "faseri4ka"}
        fcolors={fcolors}
        bundle={bundle}
        lang={lang}
      />
    )
  }

  const customCmdCfg: JsonRecord = isPlainObject(cfg.custom_command)
    ? (cfg.custom_command as JsonRecord)
    : {}
  const customCmdLoc: JsonRecord = isPlainObject(loc.custom_command)
    ? (loc.custom_command as JsonRecord)
    : {}
  const cmdNames = Array.from(
    new Set([...Object.keys(customCmdCfg), ...Object.keys(customCmdLoc)])
  )

  const infoChannelsLoc: JsonRecord = isPlainObject(loc.info_channel)
    ? (loc.info_channel as JsonRecord)
    : {}
  const channelInfoCfg: JsonRecord = isPlainObject(cfg.channel_info)
    ? (cfg.channel_info as JsonRecord)
    : {}
  const infoTicker: JsonRecord = isPlainObject(channelInfoCfg.ticker)
    ? (channelInfoCfg.ticker as JsonRecord)
    : {}

  const presenceCfg: JsonRecord = isPlainObject(cfg.presence)
    ? (cfg.presence as JsonRecord)
    : {}
  const activityCfg: JsonRecord = isPlainObject(presenceCfg.activity)
    ? (presenceCfg.activity as JsonRecord)
    : {}

  const twitchActions: JsonRecord = isPlainObject(cfg.channel_action)
    ? (cfg.channel_action as JsonRecord)
    : {}

  const availablePresets = eventCatalog.filter((p) => !eventKeys.includes(p.key))
  const normalizedEventQuery = eventSearch.trim().toLowerCase()
  const filteredPresets = availablePresets.filter((p) => {
    if (eventCategory !== "all" && p.category !== eventCategory) return false
    if (!normalizedEventQuery) return true
    const ruLabel = getIntegrationEventLabel(p.key, "ru").toLowerCase()
    const enLabel = getIntegrationEventLabel(p.key, "en").toLowerCase()
    return (
      p.key.toLowerCase().includes(normalizedEventQuery) ||
      ruLabel.includes(normalizedEventQuery) ||
      enLabel.includes(normalizedEventQuery)
    )
  })

  const categoryMeta: Array<{
    id: IntegrationEventCategory
    ru: string
    en: string
  }> = [
    { id: "server", ru: "Сервер", en: "Server" },
    { id: "message", ru: "Сообщения", en: "Messages" },
    { id: "command", ru: "Команды", en: "Commands" },
    { id: "integration", ru: "Интеграции", en: "Integrations" },
  ]

  return (
    <ModuleWorkspace
      header={
        <ModulePageHeader
          title={meta.title}
          docsHref={meta.docsHref}
          description={isEn ? meta.descriptionEn : meta.description}
          enabled={enabled}
          onToggleEnabled={(next) => updateCfg(["enable"], next)}
        />
      }
      previewTabs={[
        { id: "messages", label: t("integrationStudio.messagesChannels") },
        { id: "localization", label: t("integrationStudio.commandsInfo") },
      ]}
      activePreviewTab={tab}
      onSelectPreviewTab={(id) => setTab(id as "messages" | "localization")}
      previewAction={<LocaleSwitcher value={lang} onChange={setLang} availableLocales={Object.keys(bundle.localizations)} />}
      preview={renderPreview()}
      previewFooter={
        tab === "messages" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="min-w-[160px] flex-1">
                <EditorSelect
                  ariaLabel={t("integrationStudio.selectEvent")}
                  value={activeEvent}
                  options={eventKeys.map((k) => ({
                    value: k,
                    label: getIntegrationEventLabel(k, locale),
                  }))}
                  onChange={setSelectedEvent}
                />
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setEventSearch("")
                    setEventCategory("all")
                    setCustomEventKey("")
                    setAddingEvent(true)
                  }}
                >
                  <Plus className="size-4" />
                  {t("integrationStudio.event")}
                </Button>
                {!isRootInbound && (
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    aria-label={t("integrationStudio.removeThisEvent")}
                    onClick={() => removeEvent(activeEvent)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                )}
              </div>
            </div>

            <EditorChipList
              label={isEn ? meta.channelLabelEn : meta.channelLabel}
              items={activeChannelList}
              placeholder={isEn ? meta.channelPlaceholderEn : meta.channelPlaceholder}
              onChange={(next) =>
                updateCfg(["message_channel", activeEvent], next)
              }
            />

            {isInbound ? (
              <MiniMessageField
                label={t("integrationStudio.minecraftMessageFormat")}
                rows={2}
                value={plainLocText}
                onChange={(next) =>
                  updateLoc(
                    ["message_channel", activeEvent],
                    platform === "discord"
                      ? {
                          ...(isPlainObject(activeLocEntry)
                            ? activeLocEntry
                            : {}),
                          content: next,
                        }
                      : next
                  )
                }
              />
            ) : platform === "discord" && discordEmbed ? (
              <DiscordChannelEmbedEditor
                value={discordEmbed}
                rawObj={isPlainObject(activeLocEntry) ? activeLocEntry : {}}
                onUpdateNode={(nextNode) =>
                  updateLoc(["message_channel", activeEvent], nextNode)
                }
              />
            ) : (
              <Field>
                <FieldLabel>
                  {t("integrationStudio.messageTemplate", { title: meta.title })}
                </FieldLabel>
                <Textarea
                  rows={3}
                  value={plainLocText}
                  onChange={(e) =>
                    updateLoc(["message_channel", activeEvent], e.target.value)
                  }
                  placeholder="<final_message>"
                  className="font-mono text-sm"
                />
              </Field>
            )}
          </div>
        ) : undefined
      }
      inspector={
        <>
          <InspectorSection title={t("integrationStudio.bot")}>
            <Field>
              <FieldLabel className="flex items-center gap-1.5">
                <Lock className="size-3.5 text-primary" />
                {t("integrationStudio.botToken")}
              </FieldLabel>
              {cfg.token === "__FP_SECRET_UNCHANGED__" ? (
                <Input
                  disabled
                  value={t("common.hiddenStoredOnServer")}
                />
              ) : (
                <Input
                  type="password"
                  value={String(cfg.token ?? "")}
                  onChange={(e) => updateCfg(["token"], e.target.value)}
                  placeholder={t("integrationStudio.pasteBotToken")}
                  className="font-mono text-sm"
                />
              )}
            </Field>
            {platform === "twitch" && (
              <Field>
                <FieldLabel className="flex items-center gap-1.5">
                  <Lock className="size-3.5 text-primary" />
                  Client ID
                </FieldLabel>
                {cfg.client_id === "__FP_SECRET_UNCHANGED__" ? (
                  <Input
                    disabled
                    value={t("common.hiddenStoredOnServer")}
                  />
                ) : (
                  <Input
                    value={String(cfg.client_id ?? "")}
                    onChange={(e) => updateCfg(["client_id"], e.target.value)}
                    placeholder={t("integrationStudio.twitchApplicationClientId")}
                    className="font-mono text-sm"
                  />
                )}
              </Field>
            )}
            {platform === "telegram" && (
              <Field>
                <FieldLabel>{t("integrationStudio.parseMode")}</FieldLabel>
                <EditorSelect
                  ariaLabel={t("integrationStudio.telegramParseMode")}
                  value={String(cfg.parse_mode ?? "NONE")}
                  options={isEn ? TELEGRAM_PARSE_OPTIONS_EN : TELEGRAM_PARSE_OPTIONS_RU}
                  onChange={(v) => updateCfg(["parse_mode"], v)}
                />
              </Field>
            )}
            {platform === "discord" && (
              <div className="space-y-2.5">
                <EditorCheckbox
                  label={t("integrationStudio.ignoreOtherBots")}
                  checked={Boolean(cfg.ignore_all_bots ?? true)}
                  onCheckedChange={(c) => updateCfg(["ignore_all_bots"], c)}
                />
                <EditorCheckbox
                  label={t("integrationStudio.ignoreWebhooks")}
                  checked={Boolean(cfg.ignore_all_webhooks ?? true)}
                  onCheckedChange={(c) =>
                    updateCfg(["ignore_all_webhooks"], c)
                  }
                />
              </div>
            )}
            {platform === "telegram" && (
              <div className="space-y-2.5">
                <EditorCheckbox
                  label={t("integrationStudio.ignoreOtherBots")}
                  checked={Boolean(cfg.ignore_all_bots ?? true)}
                  onCheckedChange={(c) => updateCfg(["ignore_all_bots"], c)}
                />
                <EditorCheckbox
                  label={t("integrationStudio.sendSilently")}
                  checked={Boolean(cfg.disable_notification)}
                  onCheckedChange={(c) =>
                    updateCfg(["disable_notification"], c)
                  }
                />
                <EditorCheckbox
                  label={t("integrationStudio.protectContent")}
                  checked={Boolean(cfg.protect_content)}
                  onCheckedChange={(c) => updateCfg(["protect_content"], c)}
                />
              </div>
            )}
          </InspectorSection>

          {platform === "discord" && (
            <InspectorSection
              title={t("integrationStudio.botPresence")}
              checked={Boolean(presenceCfg.enable ?? true)}
              onCheckedChange={(c) => updateCfg(["presence", "enable"], c)}
            >
              <Field>
                <FieldLabel>{t("integrationStudio.status")}</FieldLabel>
                <EditorSelect
                  ariaLabel={t("integrationStudio.botStatus")}
                  value={String(presenceCfg.status ?? "ONLINE")}
                  options={isEn ? DISCORD_STATUS_OPTIONS_EN : DISCORD_STATUS_OPTIONS_RU}
                  onChange={(v) => updateCfg(["presence", "status"], v)}
                />
              </Field>
              <Field>
                <FieldLabel>{t("integrationStudio.activityType")}</FieldLabel>
                <EditorSelect
                  ariaLabel={t("integrationStudio.activityType")}
                  value={String(activityCfg.type ?? "PLAYING")}
                  options={isEn ? DISCORD_ACTIVITY_OPTIONS_EN : DISCORD_ACTIVITY_OPTIONS_RU}
                  onChange={(v) =>
                    updateCfg(["presence", "activity", "type"], v)
                  }
                />
              </Field>
              <Field>
                <FieldLabel>{t("integrationStudio.activityText")}</FieldLabel>
                <Input
                  value={String(activityCfg.name ?? "FlectonePulse")}
                  onChange={(e) =>
                    updateCfg(["presence", "activity", "name"], e.target.value)
                  }
                />
              </Field>
              <Field>
                <FieldLabel>{t("integrationStudio.activityUrl")}</FieldLabel>
                <Input
                  value={String(activityCfg.url ?? "")}
                  onChange={(e) =>
                    updateCfg(["presence", "activity", "url"], e.target.value)
                  }
                  className="font-mono text-sm"
                />
              </Field>
            </InspectorSection>
          )}

          <InspectorSection title={t("integrationStudio.inGameDelivery")}>
            <DestinationPicker
              value={dest}
              onChange={(next) =>
                updateCfg(
                  ["destination"],
                  serializeDestination(next, cfg.destination)
                )
              }
            />
          </InspectorSection>

          <SoundPicker
            asInspectorSection
            value={snd}
            onChange={(next) => updateCfg(["sound"], serializeSound(next))}
          />

          <InspectorSection title={t("integrationStudio.proxy")}>
            <EditorSelect
              ariaLabel={t("integrationStudio.proxyType")}
              value={String(proxy.type ?? "DIRECT")}
              options={isEn ? PROXY_TYPE_OPTIONS_EN : PROXY_TYPE_OPTIONS_RU}
              onChange={(v) => updateCfg(["proxy", "type"], v)}
            />
            {String(proxy.type ?? "DIRECT") !== "DIRECT" && (
              <div className="space-y-3">
                <Field>
                  <FieldLabel>{t("integrationStudio.host")}</FieldLabel>
                  <Input
                    value={String(proxy.host ?? "127.0.0.1")}
                    onChange={(e) => updateCfg(["proxy", "host"], e.target.value)}
                    className="font-mono"
                  />
                </Field>
                <Field>
                  <FieldLabel>{t("integrationStudio.port")}</FieldLabel>
                  <Input
                    type="number"
                    value={Number(proxy.port ?? 1080)}
                    onChange={(e) =>
                      updateCfg(
                        ["proxy", "port"],
                        Number(e.target.value) || 1080
                      )
                    }
                    className="font-mono"
                  />
                </Field>
                <Field>
                  <FieldLabel>{t("integrationStudio.username")}</FieldLabel>
                  <Input
                    value={String(proxy.user ?? "")}
                    onChange={(e) => updateCfg(["proxy", "user"], e.target.value)}
                    placeholder={t("integrationStudio.optional")}
                    className="font-mono"
                  />
                </Field>
                <Field>
                  <FieldLabel>{t("integrationStudio.password")}</FieldLabel>
                  {proxy.password === "__FP_SECRET_UNCHANGED__" ? (
                    <Input
                      disabled
                      value={t("common.hiddenStoredOnServer")}
                    />
                  ) : (
                    <Input
                      type="password"
                      value={String(proxy.password ?? "")}
                      onChange={(e) =>
                        updateCfg(["proxy", "password"], e.target.value)
                      }
                      placeholder={t("integrationStudio.optional")}
                      className="font-mono"
                    />
                  )}
                </Field>
              </div>
            )}
          </InspectorSection>

          <InspectorSection title={t("common.permissions")}>
            <InlineModulePermission
              bundle={bundle}
              path={`integration.${platform}`}
              label={t("integrationStudio.accessToMessagesFrom", { title: meta.title })}
              onUpdateBundle={onUpdateBundle}
            />
          </InspectorSection>
        </>
      }
    >
      <Dialog open={addingEvent} onOpenChange={setAddingEvent}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("integrationStudio.addEvent")}</DialogTitle>
            <DialogDescription>
              {t("integrationStudio.chooseAFlectonepulseEventTo", { title: meta.title })}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={eventSearch}
                onChange={(e) => setEventSearch(e.target.value)}
                placeholder={t("integrationStudio.searchByNameOrKey")}
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              <Button
                type="button"
                size="xs"
                variant={eventCategory === "all" ? "secondary" : "ghost"}
                onClick={() => setEventCategory("all")}
              >
                {t("integrationStudio.all")}
              </Button>
              {categoryMeta.map((cat) => (
                <Button
                  key={cat.id}
                  type="button"
                  size="xs"
                  variant={eventCategory === cat.id ? "secondary" : "ghost"}
                  onClick={() => setEventCategory(cat.id)}
                >
                  {isEn ? cat.en : cat.ru}
                </Button>
              ))}
            </div>

            <div className="fp-scroll max-h-[340px] space-y-4 overflow-y-auto pr-1">
              {filteredPresets.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border/70 px-4 py-6 text-center text-sm text-muted-foreground">
                  {t("integrationStudio.noMatchingEventsYouCan")}
                </div>
              ) : (
                categoryMeta.map((cat) => {
                  const items = filteredPresets.filter(
                    (p) => p.category === cat.id
                  )
                  if (items.length === 0) return null
                  return (
                    <div key={cat.id} className="space-y-2">
                      <div className="text-xs font-medium text-muted-foreground">
                        {isEn ? cat.en : cat.ru}
                      </div>
                      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        {items.map((p) => (
                          <button
                            key={p.key}
                            type="button"
                            onClick={() => addPresetEvent(p.key)}
                            className="flex flex-col items-start gap-0.5 rounded-lg border border-border/70 bg-card/50 px-3 py-2 text-left transition-colors hover:border-primary/50 hover:bg-accent/50"
                          >
                            <span className="text-sm font-medium text-foreground">
                              {getIntegrationEventLabel(p.key, locale)}
                            </span>
                            <span className="font-mono text-xs text-muted-foreground">
                              {p.key}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            <div className="space-y-1.5 border-t border-border/60 pt-3">
              <div className="text-xs font-medium text-muted-foreground">
                {t("integrationStudio.customKeyVanillaTranslationKey")}
              </div>
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  addPresetEvent(customEventKey)
                }}
              >
                <Input
                  value={customEventKey}
                  onChange={(e) => setCustomEventKey(e.target.value)}
                  placeholder="death.attack.mob / COMMAND_TRANSLATETO_EN"
                  className="flex-1 font-mono text-sm"
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={!customEventKey.trim()}
                >
                  <Plus className="size-4" />
                  {t("common.add")}
                </Button>
              </form>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <CreateEntityDialog
        open={addingCmd}
        onOpenChange={setAddingCmd}
        title={t("integrationStudio.newBotCommand")}
        description={t("integrationStudio.addsABotCommandFor", { title: meta.title })}
        fields={[
          {
            key: "name",
            label: t("integrationStudio.commandName"),
            placeholder: "online",
            mono: true,
          },
        ]}
        onSubmit={(vals) => {
          const clean = sanitizeConfigKey(vals.name ?? "")
          if (!clean || cmdNames.includes(clean)) return false
          onUpdateBundle((prev) => ({
            ...prev,
            integration: setAtSegments(
              prev.integration,
              [platform, "custom_command", clean],
              { need_player: false, aliases: [`!${clean}`] }
            ),
            localizations: mapBundleLocalizations(prev.localizations, (k, v) => {
              const text = k.startsWith("ru")
                ? "Онлайн: <replacement:online>"
                : "Online: <replacement:online>"
              return setAtSegments(
                v,
                ["integration", platform, "custom_command", clean],
                platform === "discord" ? { content: text } : text
              )
            }),
          }))
          return true
        }}
      />

      <CreateEntityDialog
        open={addingInfo}
        onOpenChange={setAddingInfo}
        title={t("integrationStudio.newInfoChannel")}
        description={t("integrationStudio.channelWhoseNameUpdatesPeriodically")}
        fields={[
          {
            key: "id",
            label: t("integrationStudio.channelId"),
            placeholder: "1234567890",
            mono: true,
          },
        ]}
        onSubmit={(vals) => {
          const clean = (vals.id ?? "").trim()
          if (!clean) return false
          updateLoc(["info_channel", clean], "TPS <replacement:tps>")
          return true
        }}
      />

      <CreateEntityDialog
        open={addingTwitchCh}
        onOpenChange={setAddingTwitchCh}
        title={t("integrationStudio.newTwitchChannel")}
        description={t("integrationStudio.serverCommandsTriggeredWhenThis")}
        fields={[
          {
            key: "channel",
            label: t("integrationStudio.twitchChannelName"),
            placeholder: "faseri4ka",
            mono: true,
          },
        ]}
        onSubmit={(vals) => {
          const clean = (vals.channel ?? "").trim().toLowerCase()
          if (!clean) return false
          updateCfg(["channel_action", clean], {
            online: [`stream start https://twitch.tv/${clean}`],
            offline: ["stream end"],
          })
          return true
        }}
      />

      {tab === "localization" && (
        <section className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel>{t("integrationStudio.senderName")}</FieldLabel>
              <Input
                value={String(loc.sender_name ?? meta.title)}
                onChange={(e) => updateLoc(["sender_name"], e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel>{t("integrationStudio.playerNotFound")}</FieldLabel>
              <Input
                value={String(loc.null_player ?? "")}
                onChange={(e) => updateLoc(["null_player"], e.target.value)}
              />
            </Field>
          </div>

          <MiniMessageField
            label={t("integrationStudio.replyFormat")}
            rows={2}
            value={String(loc.format_reply ?? "")}
            onChange={(next) => updateLoc(["format_reply"], next)}
          />

          <div className="space-y-3 border-t border-border/60 pt-4">
            <div className="text-sm font-semibold">
              {t("integrationStudio.botCommands", { cmdNamesCount: cmdNames.length })}
            </div>
            {cmdNames.map((cmdName) => {
              const cmdCfgObj = isPlainObject(customCmdCfg[cmdName])
                ? (customCmdCfg[cmdName] as JsonRecord)
                : {}
              const aliases = Array.isArray(cmdCfgObj.aliases)
                ? cmdCfgObj.aliases.map(String)
                : []
              const cmdLocVal = customCmdLoc[cmdName]
              const cmdLocText =
                platform === "discord"
                  ? String(
                      isPlainObject(cmdLocVal)
                        ? (cmdLocVal.content ?? "")
                        : ""
                    )
                  : String(cmdLocVal ?? "")

              return (
                <div
                  key={cmdName}
                  className="space-y-3 rounded-xl border border-border/70 bg-card/40 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md border border-border/70 bg-muted/50 px-2 py-0.5 font-mono text-sm font-medium">
                      {cmdName}
                    </span>
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      aria-label={t("integrationStudio.deleteCommand", { cmdName })}
                      onClick={() => {
                        onUpdateBundle((prev) => ({
                          ...prev,
                          integration: setAtSegments(
                            prev.integration,
                            [platform, "custom_command", cmdName],
                            undefined
                          ),
                          localizations: mapBundleLocalizations(
                            prev.localizations,
                            (_k, v) =>
                              setAtSegments(
                                v,
                                [
                                  "integration",
                                  platform,
                                  "custom_command",
                                  cmdName,
                                ],
                                undefined
                              )
                          ),
                        }))
                      }}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>

                  <EditorChipList
                    label={t("integrationStudio.triggerAliases")}
                    items={aliases}
                    placeholder="!online, !tps"
                    onChange={(next) =>
                      updateCfg(["custom_command", cmdName, "aliases"], next)
                    }
                  />

                  <EditorCheckbox
                    label={t("integrationStudio.requiresPlayerArgument")}
                    checked={Boolean(cmdCfgObj.need_player)}
                    onCheckedChange={(c) =>
                      updateCfg(["custom_command", cmdName, "need_player"], c)
                    }
                  />

                  <Field>
                    <FieldLabel>{t("integrationStudio.botReply")}</FieldLabel>
                    <Input
                      value={cmdLocText}
                      onChange={(e) =>
                        updateLoc(
                          ["custom_command", cmdName],
                          platform === "discord"
                            ? {
                                ...(isPlainObject(cmdLocVal) ? cmdLocVal : {}),
                                content: e.target.value,
                              }
                            : e.target.value
                        )
                      }
                      className="font-mono text-sm"
                    />
                  </Field>
                </div>
              )
            })}

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setAddingCmd(true)}
            >
              <Plus className="size-4" />
              {t("integrationStudio.addCommand")}
            </Button>
          </div>

          {platform !== "twitch" && (
            <div className="space-y-3 border-t border-border/60 pt-4">
              <div className="text-sm font-semibold">
                {t("integrationStudio.scheduledInfoChannels")}
              </div>
              <EditorToggleSliderRow
                label={t("common.ticker")}
                checked={Boolean(channelInfoCfg.enable)}
                displayValue={formatTicksHuman(
                  Number(infoTicker.period ?? 1200),
                  locale
                )}
                min={200}
                max={6000}
                step={100}
                value={Math.min(6000, Number(infoTicker.period ?? 1200))}
                onCheckedChange={(c) => updateCfg(["channel_info", "enable"], c)}
                onValueChange={(n) =>
                  updateCfg(["channel_info", "ticker"], {
                    ...infoTicker,
                    enable: true,
                    period: n,
                  })
                }
              />

              {Object.entries(infoChannelsLoc).map(([chId, template]) => (
                <div
                  key={chId}
                  className="flex flex-col gap-2 sm:flex-row sm:items-center"
                >
                  <span className="w-fit rounded-md border border-border/70 bg-muted/50 px-2 py-1 font-mono text-sm text-muted-foreground">
                    {chId}
                  </span>
                  <Input
                    value={String(template ?? "")}
                    onChange={(e) =>
                      updateLoc(["info_channel", chId], e.target.value)
                    }
                    className="flex-1 font-mono text-sm"
                  />
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    onClick={() => updateLoc(["info_channel", chId], undefined)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ))}

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setAddingInfo(true)}
              >
                <Plus className="size-4" />
                {t("integrationStudio.addInfoChannel")}
              </Button>
            </div>
          )}

          {platform === "twitch" && (
            <div className="space-y-3 border-t border-border/60 pt-4">
              <div className="text-sm font-semibold">
                {t("integrationStudio.streamOnlineAndOfflineActions")}
              </div>
              {Object.entries(twitchActions).map(([channel, actionsRaw]) => {
                const actObj = isPlainObject(actionsRaw) ? actionsRaw : {}
                const onlineCmds = Array.isArray(actObj.online)
                  ? actObj.online.map(String)
                  : []
                const offlineCmds = Array.isArray(actObj.offline)
                  ? actObj.offline.map(String)
                  : []
                return (
                  <div
                    key={channel}
                    className="space-y-3 rounded-xl border border-border/70 bg-card/40 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-block rounded-md border border-border/70 bg-muted/50 px-2 py-0.5 font-mono text-sm font-medium">
                        twitch.tv/{channel}
                      </span>
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="ghost"
                        className="text-destructive hover:text-destructive"
                        aria-label={t("integrationStudio.deleteChannel")}
                        onClick={() =>
                          updateCfg(["channel_action", channel], undefined)
                        }
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                    <EditorChipList
                      label={t("integrationStudio.commandsWhenStreamStarts")}
                      items={onlineCmds}
                      placeholder="stream start https://twitch.tv/channel"
                      onChange={(next) =>
                        updateCfg(["channel_action", channel, "online"], next)
                      }
                    />
                    <EditorChipList
                      label={t("integrationStudio.commandsWhenStreamEnds")}
                      items={offlineCmds}
                      placeholder="stream end"
                      onChange={(next) =>
                        updateCfg(["channel_action", channel, "offline"], next)
                      }
                    />
                  </div>
                )
              })}
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setAddingTwitchCh(true)}
              >
                <Plus className="size-4" />
                {t("integrationStudio.addTwitchChannel")}
              </Button>
            </div>
          )}
        </section>
      )}
    </ModuleWorkspace>
  )
}
