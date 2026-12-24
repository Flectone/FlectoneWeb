import { isPlainObject } from "./bundle-diff"
import type { JsonRecord } from "./bundle-types"
import type {
  BossBarColor,
  BossBarOverlay,
  DestinationValue,
  RangeValue,
  SoundValue,
} from "./types"

export { isPlainObject }

export function parseRange(raw: unknown): RangeValue {
  if (typeof raw === "number") return { type: "BLOCKS", blocks: raw }
  const s = String(raw ?? "SERVER").trim()
  const upper = s.toUpperCase()
  if (
    upper === "SERVER" ||
    upper === "PROXY" ||
    upper === "WORLD_NAME" ||
    upper === "WORLD_TYPE" ||
    upper === "PLAYER"
  ) {
    return { type: upper }
  }
  const num = Number(s)
  if (!Number.isNaN(num) && s !== "") {
    return { type: "BLOCKS", blocks: num }
  }
  return { type: "PERMISSION", permission: s }
}

export function serializeRange(r: RangeValue): unknown {
  if (r.type === "BLOCKS") return r.blocks ?? 100
  if (r.type === "PERMISSION") return r.permission || "flectonepulse.range"
  return r.type
}

export function parseDestination(raw: unknown): DestinationValue {
  if (!isPlainObject(raw)) return { type: "CHAT" }
  const type = String(raw.type ?? "CHAT").toUpperCase() as DestinationValue["type"]

  if (type === "TOAST") {
    return {
      type: "TOAST",
      subtext: typeof raw.subtext === "string" ? raw.subtext : "",
      toast: {
        icon: String(raw.icon ?? "minecraft:bell"),
        style: String(raw.style ?? "TASK").toUpperCase() as
          | "TASK"
          | "GOAL"
          | "CHALLENGE",
      },
    }
  }
  if (type === "BOSS_BAR") {
    return {
      type: "BOSS_BAR",
      boss_bar: {
        duration: Number(raw.duration ?? 100),
        health: Number(raw.health ?? 1),
        color: String(raw.color ?? "BLUE").toUpperCase() as BossBarColor,
        overlay: String(raw.overlay ?? "PROGRESS").toUpperCase() as BossBarOverlay,
      },
    }
  }
  if (type === "TITLE" || type === "SUBTITLE" || type === "ACTION_BAR") {
    const times = isPlainObject(raw.times) ? raw.times : {}
    return {
      type,
      subtext: typeof raw.subtext === "string" ? raw.subtext : "",
      times: {
        fade_in: Number(times.fade_in ?? 10),
        stay: Number(times.stay ?? 60),
        fade_out: Number(times.fade_out ?? 10),
      },
    }
  }
  if (type === "HEAD_TEXT") {
    const modern = isPlainObject(raw.modern) ? raw.modern : {}
    const billboardRaw = String(modern.billboard ?? "CENTER").toUpperCase()
    const billboard = (
      ["CENTER", "VERTICAL", "HORIZONTAL", "FIXED"].includes(billboardRaw)
        ? billboardRaw
        : "CENTER"
    ) as NonNullable<DestinationValue["head_text"]>["billboard"]
    return {
      type: "HEAD_TEXT",
      head_text: {
        distance: Number(raw.distance ?? 40),
        scale: Number(modern.scale ?? 1),
        background: String(modern.background ?? "#00000040"),
        has_shadow: Boolean(modern.has_shadow ?? true),
        see_through: Boolean(modern.see_through ?? false),
        offset_x: Number(modern.offset_x ?? 0),
        offset_y: Number(modern.offset_y ?? 0),
        offset_z: Number(modern.offset_z ?? 0),
        space: Number(modern.space ?? 0.3),
        animation_time: Number(modern.animation_time ?? 5),
        billboard,
        visible_to_self: Boolean(raw.visible_to_self ?? false),
        hide_when_sneaking: Boolean(raw.hide_when_sneaking ?? false),
        movable: raw.movable !== undefined ? Boolean(raw.movable) : undefined,
        row: raw.row !== undefined ? Number(raw.row) : undefined,
        max_count: Number(raw.max_count ?? 3),
        scale_with_player: Boolean(modern.scale_with_player ?? true),
      },
    }
  }
  return { type: "CHAT" }
}

export function serializeDestination(
  d: DestinationValue,
  existingRaw?: unknown
): JsonRecord {
  const prev = isPlainObject(existingRaw) ? existingRaw : {}
  const sameType = String(prev.type ?? "").toUpperCase() === d.type

  if (d.type === "TOAST") {
    return {
      ...(sameType ? prev : {}),
      type: "TOAST",
      icon: d.toast?.icon ?? "minecraft:bell",
      subtext: d.subtext ?? "",
      style: d.toast?.style ?? "TASK",
    }
  }
  if (d.type === "BOSS_BAR") {
    return {
      ...(sameType ? prev : {}),
      type: "BOSS_BAR",
      duration: d.boss_bar?.duration ?? 100,
      health: d.boss_bar?.health ?? 1,
      color: d.boss_bar?.color ?? "BLUE",
      overlay: d.boss_bar?.overlay ?? "PROGRESS",
    }
  }
  if (d.type === "TITLE" || d.type === "SUBTITLE") {
    return {
      ...(sameType ? prev : {}),
      type: d.type,
      subtext: d.subtext ?? "",
      times: {
        fade_in: d.times?.fade_in ?? 10,
        stay: d.times?.stay ?? 60,
        fade_out: d.times?.fade_out ?? 10,
      },
    }
  }
  if (d.type === "ACTION_BAR") {
    return {
      ...(sameType ? prev : {}),
      type: "ACTION_BAR",
      times: { stay: d.times?.stay ?? 40 },
    }
  }
  if (d.type === "HEAD_TEXT") {
    const prevModern = isPlainObject(prev.modern) ? prev.modern : {}
    const ht = d.head_text
    return {
      ...(sameType ? prev : {}),
      type: "HEAD_TEXT",
      distance: ht?.distance ?? 40,
      ...(ht?.visible_to_self !== undefined
        ? { visible_to_self: ht.visible_to_self }
        : {}),
      ...(ht?.hide_when_sneaking !== undefined
        ? { hide_when_sneaking: ht.hide_when_sneaking }
        : {}),
      ...(ht?.movable !== undefined ? { movable: ht.movable } : {}),
      ...(ht?.row !== undefined ? { row: ht.row } : {}),
      ...(ht?.max_count !== undefined ? { max_count: ht.max_count } : {}),
      modern: {
        ...prevModern,
        enable: true,
        scale: ht?.scale ?? 1,
        background: ht?.background ?? "#00000040",
        has_shadow: ht?.has_shadow ?? true,
        see_through: ht?.see_through ?? false,
        ...(ht?.offset_x !== undefined ? { offset_x: ht.offset_x } : {}),
        ...(ht?.offset_y !== undefined ? { offset_y: ht.offset_y } : {}),
        ...(ht?.offset_z !== undefined ? { offset_z: ht.offset_z } : {}),
        ...(ht?.space !== undefined ? { space: ht.space } : {}),
        ...(ht?.animation_time !== undefined
          ? { animation_time: ht.animation_time }
          : {}),
        ...(ht?.billboard !== undefined ? { billboard: ht.billboard } : {}),
        ...(ht?.scale_with_player !== undefined
          ? { scale_with_player: ht.scale_with_player }
          : {}),
      },
    }
  }
  return { type: "CHAT" }
}

export function parseSound(
  raw: unknown,
  defaultName = "minecraft:entity.experience_orb.pickup"
): SoundValue {
  if (!isPlainObject(raw)) {
    return {
      enable: false,
      name: defaultName,
      volume: 0.6,
      pitch: 1.0,
      category: "MASTER",
    }
  }
  return {
    enable: Boolean(raw.enable),
    name: String(raw.name ?? defaultName),
    volume: Number(raw.volume ?? 0.6),
    pitch: Number(raw.pitch ?? 1.0),
    category: String(raw.category ?? "MASTER"),
  }
}

export function serializeSound(next: SoundValue): JsonRecord {
  return next.enable
    ? {
        enable: true,
        name: next.name,
        volume: next.volume,
        pitch: next.pitch,
        category: next.category,
      }
    : { enable: false }
}

export function normalizeStringFrames(raw: unknown): string[][] {
  if (!Array.isArray(raw) || raw.length === 0) return []
  if (raw.every((x) => typeof x === "string")) {
    return [raw as string[]]
  }
  return raw
    .filter((frame) => Array.isArray(frame))
    .map((frame) => (frame as unknown[]).map((line) => String(line ?? "")))
}

export type IntegrationEventCategory =
  | "server"
  | "message"
  | "command"
  | "integration"

interface IntegrationEventPreset {
  key: string
  category: IntegrationEventCategory
  direction: "to_minecraft" | "to_external"
  defaultRu: string
  defaultEn: string
  isSubEvent?: boolean
}

const INTEGRATION_EVENT_LABELS: Record<string, string> = {
  SERVER_ENABLE: "Включение сервера",
  SERVER_DISABLE: "Выключение сервера",
  PLAYER_CONNECTED: "Подключение игрока",
  PLAYER_DISCONNECTED: "Отключение игрока",

  INTEGRATION_DISCORD: "Из Discord в Minecraft",
  INTEGRATION_TELEGRAM: "Из Telegram в Minecraft",
  INTEGRATION_TWITCH: "Из Twitch в Minecraft",

  MESSAGE_CHAT: "Все чаты",
  MESSAGE_CHAT_GLOBAL: "Глобальный чат",
  MESSAGE_CHAT_LOCAL: "Локальный чат",
  MESSAGE_JOIN: "Вход игрока",
  MESSAGE_QUIT: "Выход игрока",
  MESSAGE_AFK: "Статус AFK",
  MESSAGE_AFK_TRUE: "Ушёл в AFK",
  MESSAGE_AFK_FALSE: "Вернулся из AFK",
  MESSAGE_VANILLA: "Все ванильные сообщения",
  DEATH: "Смерть игрока",
  DEATH_PET: "Смерть питомца",
  ADVANCEMENT: "Достижение",
  SLEEP: "Сон игроков",
  MESSAGE_DEATH: "Смерть игрока",
  MESSAGE_ADVANCEMENT: "Достижение",

  COMMAND_BROADCAST: "Объявление /broadcast",
  COMMAND_ANON: "Анонимное сообщение /anon",
  COMMAND_ME: "Действие /me",
  COMMAND_DO: "Окружение /do",
  COMMAND_TRY: "Попытка /try",
  COMMAND_TRY_TRUE: "Попытка /try: успех",
  COMMAND_TRY_FALSE: "Попытка /try: неудача",
  COMMAND_BALL: "Магический шар /ball",
  COMMAND_DICE: "Кубик /dice",
  COMMAND_COIN: "Монетка /coin",
  COMMAND_COIN_HEAD: "Монетка: орёл",
  COMMAND_COIN_TAIL: "Монетка: решка",
  COMMAND_COIN_DRAW: "Монетка: ребро",
  COMMAND_BAN: "Бан /ban",
  COMMAND_UNBAN: "Разбан /unban",
  COMMAND_MUTE: "Мут /mute",
  COMMAND_UNMUTE: "Размут /unmute",
  COMMAND_WARN: "Предупреждение /warn",
  COMMAND_UNWARN: "Снятие варна /unwarn",
  COMMAND_KICK: "Кик /kick",
  COMMAND_HELPER: "Помощь админам /helper",
  COMMAND_EMIT: "Отправка сообщения /emit",
  COMMAND_STREAM: "Стрим /stream",
  COMMAND_STREAM_START: "Старт стрима",
  COMMAND_STREAM_END: "Конец стрима",
  COMMAND_POLL: "Голосование /poll",
  COMMAND_POLL_START: "Голосование: старт",
  COMMAND_POLL_CREATE: "Голосование: создание",
  COMMAND_POLL_RUN: "Голосование: в процессе",
  COMMAND_POLL_REPEAT: "Голосование: повтор",
  COMMAND_POLL_END: "Голосование: итоги",
  COMMAND_MAINTENANCE: "Техработы /maintenance",
  COMMAND_MAINTENANCE_TRUE: "Техработы включены",
  COMMAND_MAINTENANCE_FALSE: "Техработы выключены",
  COMMAND_WHITELIST: "Белый список /whitelist",
  COMMAND_WHITELIST_TRUE: "Белый список включён",
  COMMAND_WHITELIST_FALSE: "Белый список выключен",
  COMMAND_WHITELIST_ADD: "Белый список: добавлен игрок",
  COMMAND_WHITELIST_REMOVE: "Белый список: удалён игрок",
  COMMAND_SPY: "Слежка /spy",
  COMMAND_TRANSLATETO: "Перевод /translateto",
}

const INTEGRATION_EVENT_LABELS_EN: Record<string, string> = {
  SERVER_ENABLE: "Server enabled",
  SERVER_DISABLE: "Server disabled",
  PLAYER_CONNECTED: "Player connected",
  PLAYER_DISCONNECTED: "Player disconnected",

  INTEGRATION_DISCORD: "From Discord to Minecraft",
  INTEGRATION_TELEGRAM: "From Telegram to Minecraft",
  INTEGRATION_TWITCH: "From Twitch to Minecraft",

  MESSAGE_CHAT: "All chats",
  MESSAGE_CHAT_GLOBAL: "Global chat",
  MESSAGE_CHAT_LOCAL: "Local chat",
  MESSAGE_JOIN: "Player join",
  MESSAGE_QUIT: "Player quit",
  MESSAGE_AFK: "AFK status",
  MESSAGE_AFK_TRUE: "Went AFK",
  MESSAGE_AFK_FALSE: "Returned from AFK",
  MESSAGE_VANILLA: "All vanilla messages",
  DEATH: "Player death",
  DEATH_PET: "Pet death",
  ADVANCEMENT: "Advancement",
  SLEEP: "Players sleeping",
  MESSAGE_DEATH: "Player death",
  MESSAGE_ADVANCEMENT: "Advancement",

  COMMAND_BROADCAST: "Broadcast /broadcast",
  COMMAND_ANON: "Anonymous /anon",
  COMMAND_ME: "Action /me",
  COMMAND_DO: "Environment /do",
  COMMAND_TRY: "Try /try",
  COMMAND_TRY_TRUE: "Try /try: success",
  COMMAND_TRY_FALSE: "Try /try: failure",
  COMMAND_BALL: "Magic 8-ball /ball",
  COMMAND_DICE: "Dice /dice",
  COMMAND_COIN: "Coin flip /coin",
  COMMAND_COIN_HEAD: "Coin: heads",
  COMMAND_COIN_TAIL: "Coin: tails",
  COMMAND_COIN_DRAW: "Coin: draw",
  COMMAND_BAN: "Ban /ban",
  COMMAND_UNBAN: "Unban /unban",
  COMMAND_MUTE: "Mute /mute",
  COMMAND_UNMUTE: "Unmute /unmute",
  COMMAND_WARN: "Warn /warn",
  COMMAND_UNWARN: "Unwarn /unwarn",
  COMMAND_KICK: "Kick /kick",
  COMMAND_HELPER: "Staff help /helper",
  COMMAND_EMIT: "Emit message /emit",
  COMMAND_STREAM: "Stream /stream",
  COMMAND_STREAM_START: "Stream started",
  COMMAND_STREAM_END: "Stream ended",
  COMMAND_POLL: "Poll /poll",
  COMMAND_POLL_START: "Poll: start",
  COMMAND_POLL_CREATE: "Poll: created",
  COMMAND_POLL_RUN: "Poll: running",
  COMMAND_POLL_REPEAT: "Poll: repeat",
  COMMAND_POLL_END: "Poll: ended",
  COMMAND_MAINTENANCE: "Maintenance /maintenance",
  COMMAND_MAINTENANCE_TRUE: "Maintenance enabled",
  COMMAND_MAINTENANCE_FALSE: "Maintenance disabled",
  COMMAND_WHITELIST: "Whitelist /whitelist",
  COMMAND_WHITELIST_TRUE: "Whitelist enabled",
  COMMAND_WHITELIST_FALSE: "Whitelist disabled",
  COMMAND_WHITELIST_ADD: "Whitelist: player added",
  COMMAND_WHITELIST_REMOVE: "Whitelist: player removed",
  COMMAND_SPY: "Spy /spy",
  COMMAND_TRANSLATETO: "Translate /translateto",
}

const SPY_ACTION_LABELS_RU: Record<string, string> = {
  ANVIL: "наковальня",
  BOOK: "книга",
  SIGN: "табличка",
  CHAT: "чат",
  LOCAL: "локальный чат",
  GLOBAL: "глобальный чат",
}

const SPY_ACTION_LABELS_EN: Record<string, string> = {
  ANVIL: "anvil",
  BOOK: "book",
  SIGN: "sign",
  CHAT: "chat",
  LOCAL: "local chat",
  GLOBAL: "global chat",
}

const ev = (
  key: string,
  category: IntegrationEventCategory,
  opts?: {
    defaultRu?: string
    defaultEn?: string
    direction?: "to_minecraft" | "to_external"
    isSubEvent?: boolean
  }
): IntegrationEventPreset => ({
  key,
  category,
  direction: opts?.direction ?? "to_external",
  defaultRu: opts?.defaultRu ?? "<final_message>",
  defaultEn: opts?.defaultEn ?? "<final_message>",
  isSubEvent: opts?.isSubEvent,
})

const STATIC_COMMAND_EVENTS: IntegrationEventPreset[] = [
  ev("COMMAND_BROADCAST", "command"),
  ev("COMMAND_ANON", "command"),
  ev("COMMAND_ME", "command"),
  ev("COMMAND_DO", "command"),
  ev("COMMAND_TRY", "command"),
  ev("COMMAND_TRY_TRUE", "command", { isSubEvent: true }),
  ev("COMMAND_TRY_FALSE", "command", { isSubEvent: true }),
  ev("COMMAND_BALL", "command"),
  ev("COMMAND_DICE", "command"),
  ev("COMMAND_COIN", "command"),
  ev("COMMAND_COIN_HEAD", "command", { isSubEvent: true }),
  ev("COMMAND_COIN_TAIL", "command", { isSubEvent: true }),
  ev("COMMAND_COIN_DRAW", "command", { isSubEvent: true }),
  ev("COMMAND_BAN", "command"),
  ev("COMMAND_UNBAN", "command"),
  ev("COMMAND_MUTE", "command"),
  ev("COMMAND_UNMUTE", "command"),
  ev("COMMAND_WARN", "command"),
  ev("COMMAND_UNWARN", "command"),
  ev("COMMAND_KICK", "command"),
  ev("COMMAND_HELPER", "command"),
  ev("COMMAND_EMIT", "command"),
  ev("COMMAND_STREAM", "command"),
  ev("COMMAND_STREAM_START", "command", { isSubEvent: true }),
  ev("COMMAND_STREAM_END", "command", { isSubEvent: true }),
  ev("COMMAND_POLL", "command"),
  ev("COMMAND_POLL_START", "command", { isSubEvent: true }),
  ev("COMMAND_POLL_CREATE", "command", { isSubEvent: true }),
  ev("COMMAND_POLL_RUN", "command", { isSubEvent: true }),
  ev("COMMAND_POLL_REPEAT", "command", { isSubEvent: true }),
  ev("COMMAND_POLL_END", "command", { isSubEvent: true }),
  ev("COMMAND_MAINTENANCE", "command"),
  ev("COMMAND_MAINTENANCE_TRUE", "command", { isSubEvent: true }),
  ev("COMMAND_MAINTENANCE_FALSE", "command", { isSubEvent: true }),
  ev("COMMAND_WHITELIST", "command"),
  ev("COMMAND_WHITELIST_TRUE", "command", { isSubEvent: true }),
  ev("COMMAND_WHITELIST_FALSE", "command", { isSubEvent: true }),
  ev("COMMAND_WHITELIST_ADD", "command", { isSubEvent: true }),
  ev("COMMAND_WHITELIST_REMOVE", "command", { isSubEvent: true }),
  ev("COMMAND_SPY", "command"),
  ev("COMMAND_TRANSLATETO", "command"),
]

export function buildIntegrationEventCatalog(
  bundle: { message: JsonRecord; command: JsonRecord },
  platform: "discord" | "telegram" | "twitch"
): IntegrationEventPreset[] {
  const seen = new Set<string>()
  const out: IntegrationEventPreset[] = []
  const push = (item: IntegrationEventPreset) => {
    if (seen.has(item.key)) return
    seen.add(item.key)
    out.push(item)
  }

  push(
    ev("SERVER_ENABLE", "server", {
      defaultRu: "✅ Сервер запущен",
      defaultEn: "✅ Server started",
    })
  )
  push(
    ev("SERVER_DISABLE", "server", {
      defaultRu: "🛑 Сервер остановлен",
      defaultEn: "🛑 Server stopped",
    })
  )

  push(ev("MESSAGE_CHAT", "message"))
  const chatNode = isPlainObject(bundle.message.chat)
    ? (bundle.message.chat as JsonRecord)
    : {}
  const chatTypes = isPlainObject(chatNode.types)
    ? (chatNode.types as JsonRecord)
    : {}
  const chatKeys = Object.keys(chatTypes)
  if (chatKeys.length === 0) {
    push(ev("MESSAGE_CHAT_GLOBAL", "message", { isSubEvent: true }))
    push(ev("MESSAGE_CHAT_LOCAL", "message", { isSubEvent: true }))
  } else {
    for (const chatName of chatKeys) {
      const clean = chatName.trim().toUpperCase()
      if (!clean) continue
      push(ev(`MESSAGE_CHAT_${clean}`, "message", { isSubEvent: true }))
    }
  }

  push(ev("MESSAGE_JOIN", "message"))
  push(ev("MESSAGE_QUIT", "message"))
  push(ev("MESSAGE_AFK", "message"))
  push(ev("MESSAGE_AFK_TRUE", "message", { isSubEvent: true }))
  push(ev("MESSAGE_AFK_FALSE", "message", { isSubEvent: true }))

  push(ev("MESSAGE_VANILLA", "message"))
  const vanillaNode = isPlainObject(bundle.message.vanilla)
    ? (bundle.message.vanilla as JsonRecord)
    : {}
  const vanillaTypes = Array.isArray(vanillaNode.types) ? vanillaNode.types : []
  let hasNamedVanilla = false
  for (const entry of vanillaTypes) {
    if (!isPlainObject(entry)) continue
    const rawName = typeof entry.name === "string" ? entry.name.trim() : ""
    if (!rawName) continue
    hasNamedVanilla = true
    const upper = rawName.toUpperCase()
    push(ev(upper, "message", { isSubEvent: true }))
    const keys = Array.isArray(entry.translation_keys)
      ? entry.translation_keys.map(String)
      : []
    if (upper === "DEATH" || keys.some((k) => k.startsWith("death."))) {
      push(ev(`${upper}_PET`, "message", { isSubEvent: true }))
    }
  }
  if (!hasNamedVanilla) {
    push(ev("DEATH", "message", { isSubEvent: true }))
    push(ev("DEATH_PET", "message", { isSubEvent: true }))
    push(ev("ADVANCEMENT", "message", { isSubEvent: true }))
    push(ev("SLEEP", "message", { isSubEvent: true }))
  }

  for (const cmd of STATIC_COMMAND_EVENTS) {
    push(cmd)
    if (cmd.key === "COMMAND_SPY") {
      const spyNode = isPlainObject(bundle.command.spy)
        ? (bundle.command.spy as JsonRecord)
        : {}
      const categories = isPlainObject(spyNode.categories)
        ? (spyNode.categories as JsonRecord)
        : {}
      const actions = Array.isArray(categories.action)
        ? categories.action.map(String)
        : ["anvil", "book", "sign", "local"]
      const commands = Array.isArray(categories.command)
        ? categories.command.map(String)
        : []
      push(ev("COMMAND_SPY_CHAT", "command", { isSubEvent: true }))
      for (const act of [...actions, ...commands]) {
        const clean = act.trim().toUpperCase()
        if (!clean) continue
        push(ev(`COMMAND_SPY_${clean}`, "command", { isSubEvent: true }))
      }
    }
  }

  const ownRoot = `INTEGRATION_${platform.toUpperCase()}`
  for (const key of [
    "INTEGRATION_DISCORD",
    "INTEGRATION_TELEGRAM",
    "INTEGRATION_TWITCH",
  ]) {
    if (key !== ownRoot) {
      push(ev(key, "integration"))
    }
  }

  return out
}

export function getIntegrationEventLabel(
  key: string,
  locale: "ru" | "en" = "ru"
): string {
  const table =
    locale === "en" ? INTEGRATION_EVENT_LABELS_EN : INTEGRATION_EVENT_LABELS
  if (table[key]) return table[key]

  if (key.startsWith("MESSAGE_CHAT_")) {
    const name = key.slice("MESSAGE_CHAT_".length).toLowerCase()
    return locale === "en" ? `Chat "${name}"` : `Чат «${name}»`
  }

  if (key.startsWith("COMMAND_SPY_")) {
    const action = key.slice("COMMAND_SPY_".length)
    const known =
      locale === "en"
        ? SPY_ACTION_LABELS_EN[action]
        : SPY_ACTION_LABELS_RU[action]
    if (known) return locale === "en" ? `Spy: ${known}` : `Слежка: ${known}`
    return locale === "en"
      ? `Spy: /${action.toLowerCase()}`
      : `Слежка: /${action.toLowerCase()}`
  }

  if (key.startsWith("COMMAND_TRANSLATETO_")) {
    const lang = key.slice("COMMAND_TRANSLATETO_".length)
    return locale === "en" ? `Translate to ${lang}` : `Перевод на ${lang}`
  }

  if (key.startsWith("INTEGRATION_DISCORD_")) {
    const id = key.slice("INTEGRATION_DISCORD_".length)
    return locale === "en" ? `Discord channel ${id}` : `Discord канал ${id}`
  }
  if (key.startsWith("INTEGRATION_TELEGRAM_")) {
    const id = key.slice("INTEGRATION_TELEGRAM_".length)
    return locale === "en" ? `Telegram chat ${id}` : `Telegram чат ${id}`
  }
  if (key.startsWith("INTEGRATION_TWITCH_")) {
    const ch = key.slice("INTEGRATION_TWITCH_".length).toLowerCase()
    return locale === "en" ? `Twitch channel ${ch}` : `Twitch канал ${ch}`
  }

  if (key.endsWith("_PET") && key.length > 4) {
    const base = key.slice(0, -4)
    return locale === "en" ? `${base} (pet)` : `${base} (питомец)`
  }

  return key
}
