import type { ChatConfig, DestinationValue } from "./types"

export const DEFAULT_DESTINATIONS: Record<
  DestinationValue["type"],
  DestinationValue
> = {
  CHAT: { type: "CHAT" },
  ACTION_BAR: {
    type: "ACTION_BAR",
    times: { fade_in: 0, stay: 40, fade_out: 0 },
  },
  TITLE: {
    type: "TITLE",
    subtext: "<fcolor:1>Добро пожаловать на сервер!",
    times: { fade_in: 15, stay: 60, fade_out: 20 },
  },
  SUBTITLE: {
    type: "SUBTITLE",
    subtext: "<fcolor:2>FlectonePulse",
    times: { fade_in: 10, stay: 50, fade_out: 15 },
  },
  BOSS_BAR: {
    type: "BOSS_BAR",
    boss_bar: {
      duration: 120,
      health: 1.0,
      color: "BLUE",
      overlay: "NOTCHED_10",
    },
  },
  TOAST: {
    type: "TOAST",
    subtext: "",
    toast: {
      icon: "minecraft:bell",
      style: "TASK",
    },
  },
  HEAD_TEXT: {
    type: "HEAD_TEXT",
    head_text: {
      distance: 40,
      scale: 1.0,
      background: "#00000055",
      has_shadow: true,
      see_through: false,
    },
  },
}

interface ChatPreset {
  key: string
  label: string
  badge: string
  description: string
  template: Omit<ChatConfig, "id"> & { defaultId: string }
}

export const CHAT_PRESETS: ChatPreset[] = [
  {
    key: "trade",
    label: "Торговый чат",
    badge: "$, Сервер",
    description:
      "Чат для объявлений о покупке/продаже с кулдауном 30с и кнопкой в /chatsetting",
    template: {
      defaultId: "trade",
      enable: true,
      cancel: false,
      trigger: "$",
      priority: 10,
      range: { type: "SERVER" },
      destination: { type: "CHAT" },
      cooldown: { enable: true, duration: 600 },
      sound: {
        enable: true,
        name: "minecraft:entity.villager.yes",
        volume: 0.6,
        pitch: 1.1,
        category: "MASTER",
      },
      permission: {
        name: "flectonepulse.module.message.chat.trade",
        type: "TRUE",
      },
      formats: {
        ru_ru:
          "<hover:show_text:\"<color:#FFD166>Торговый чат<br><fcolor:1>Напиши $ перед сообщением\"><gradient:#FFD166:#F4A261>[Торг]</gradient></hover> <fcolor:1><display_name><fcolor:3>: <color:#FFF3C4><message>",
        en_us:
          "<hover:show_text:\"<color:#FFD166>Trade chat<br><fcolor:1>Prefix message with $\"><gradient:#FFD166:#F4A261>[Trade]</gradient></hover> <fcolor:1><display_name><fcolor:3>: <color:#FFF3C4><message>",
      },
      inChatSettingMenu: true,
      chatSettingMaterial: "minecraft:emerald",
    },
  },
  {
    key: "admin",
    label: "Админ-чат",
    badge: "@, Прокси, OP",
    description:
      "Приватный межсерверный чат для стаффа, видимый только игрокам с правом",
    template: {
      defaultId: "staff",
      enable: true,
      cancel: true,
      trigger: "@",
      priority: 20,
      range: { type: "PROXY" },
      destination: { type: "CHAT" },
      cooldown: { enable: false, duration: 0 },
      sound: {
        enable: true,
        name: "minecraft:block.amethyst_block.chime",
        volume: 0.7,
        pitch: 1.3,
        category: "MASTER",
      },
      permission: {
        name: "flectonepulse.module.message.chat.staff",
        type: "OP",
      },
      formats: {
        ru_ru:
          "<gradient:#FF6B6B:#FF8E53><bold>[Staff]</bold></gradient> <color:#FFD6D6><display_name><fcolor:3>: <white><message>",
        en_us:
          "<gradient:#FF6B6B:#FF8E53><bold>[Staff]</bold></gradient> <color:#FFD6D6><display_name><fcolor:3>: <white><message>",
      },
      inChatSettingMenu: false,
      chatSettingMaterial: "minecraft:nether_star",
    },
  },
  {
    key: "vip",
    label: "VIP / Донат-чат",
    badge: "#, LuckPerms",
    description:
      "Выделенный чат по праву LuckPerms (type: FALSE) с фиолетовым градиентом",
    template: {
      defaultId: "vip",
      enable: true,
      cancel: false,
      trigger: "#",
      priority: 15,
      range: { type: "SERVER" },
      destination: { type: "CHAT" },
      cooldown: { enable: true, duration: 200 },
      sound: {
        enable: true,
        name: "minecraft:entity.player.levelup",
        volume: 0.4,
        pitch: 1.5,
        category: "MASTER",
      },
      permission: {
        name: "flectonepulse.module.message.chat.vip",
        type: "FALSE",
      },
      formats: {
        ru_ru:
          "<gradient:#C77DFF:#7B2CBF><bold>[VIP]</bold></gradient> <fcolor:2><display_name><fcolor:3>: <color:#F3E8FF><message>",
        en_us:
          "<gradient:#C77DFF:#7B2CBF><bold>[VIP]</bold></gradient> <fcolor:2><display_name><fcolor:3>: <color:#F3E8FF><message>",
      },
      inChatSettingMenu: true,
      chatSettingMaterial: "minecraft:amethyst_shard",
    },
  },
  {
    key: "custom",
    label: "Пустой чат",
    badge: "Свой пресет",
    description: "Настрой триггер, дальность, формат и права с чистого листа",
    template: {
      defaultId: "custom",
      enable: true,
      cancel: false,
      trigger: "%",
      priority: 10,
      range: { type: "SERVER" },
      destination: { type: "CHAT" },
      cooldown: { enable: false, duration: 60 },
      sound: {
        enable: false,
        name: "minecraft:entity.experience_orb.pickup",
        volume: 0.6,
        pitch: 1.0,
        category: "MASTER",
      },
      permission: {
        name: "flectonepulse.module.message.chat.custom",
        type: "TRUE",
      },
      formats: {
        ru_ru:
          "<fcolor:2>[Чат]</fcolor:2> <fcolor:1><display_name><fcolor:3>: <fcolor:4><message>",
        en_us:
          "<fcolor:2>[Chat]</fcolor:2> <fcolor:1><display_name><fcolor:3>: <fcolor:4><message>",
      },
      inChatSettingMenu: true,
      chatSettingMaterial: "minecraft:writable_book",
    },
  },
]

export const SERVER_SCENARIOS_EN: Record<
  string,
  { title: string; badge: string; description: string; effects: string[] }
> = {
  smp: {
    title: "Vanilla SMP",
    badge: "Recommended",
    description:
      "Balanced survival server: 100-block local + global (!), overhead chat messages, auto-punctuation, and gentle anti-flood.",
    effects: [
      "Enables overhead messages and text fixation",
      "100-block local chat + Global (!)",
      "Enables greeting, AFK, and /chatsetting",
    ],
  },
  private_smp: {
    title: "Private SMP (Friends)",
    badge: "Cozy",
    description:
      "Noise-free server for friends: pixel-art skin greeting, overhead messages, fun /me /try /dice /coin commands, no spammy announcements.",
    effects: [
      "Enables pixel skin greeting, overhead messages, and auto-punctuation",
      "Enables /me, /try, /ball, /dice, and /coin",
      "Disables auto-messages and BossBar clutter",
    ],
  },
  anarchy: {
    title: "Anarchy / PvP",
    badge: "Anti-Spam+",
    description:
      "Strict protection against spam, caps, and ads, trade chat ($) with cooldown, plus LiteBans and TAB compatibility.",
    effects: [
      "Creates trade chat ($) with 15s cooldown across all files",
      "Disables TAB conflicts and duplicate /ban, /mute",
      "Strengthens Caps / Flood / Spam / Swear filters",
    ],
  },
  roleplay: {
    title: "Roleplay (RP)",
    badge: "Immersive",
    description:
      "Intimate 30-block local radius, hidden overhead nametags, overhead messages, OOC chat ((, and RP commands.",
    effects: [
      "Sets local chat to 30 blocks + hides nametags above heads",
      "Adds OOC chat ((( prefix) and enables /me, /do, /try",
      "Disables intrusive auto-announcements",
    ],
  },
  network: {
    title: "Proxy Network (Velocity)",
    badge: "Network",
    description:
      "Multi-server setup: enables Velocity + Redis, switches DB to MySQL, and adds an OP-only cross-server staff chat (@).",
    effects: [
      "Enables Velocity + Redis in config.yml",
      "Switches database backend to MySQL",
      "Creates cross-server staff chat (@) for OP only",
    ],
  },
  lobby: {
    title: "Hub / Minigames Lobby",
    badge: "Lobby",
    description:
      "Clean lobby experience: server-wide chat with 3s anti-spam cooldown, enabled TAB, Sidebar, BossBar & auto-announcements, no RP noise.",
    effects: [
      "Enables BossBar, Sidebar, TAB, and auto-messages",
      "Adds 3s chat cooldown to stop lobby spam",
      "Disables overhead messages and RP commands (/me, /try, /ball)",
    ],
  },
  plugin_stack: {
    title: "TAB + LiteBans + Vanish Stack",
    badge: "Compatibility",
    description:
      "Drop-in setup for existing server packs: hands off TAB/Sidebar/Scoreboard and punishments to external plugins with zero conflicts.",
    effects: [
      "Disables built-in TAB, Sidebar, Scoreboard, /ban, /mute, /warn, /kick",
      "Enables TAB, LiteBans, and SuperVanish compatibility bridges",
      "Hides vanished staff from command Tab-completion",
    ],
  },
  minimal: {
    title: "Pure Minimal",
    badge: "Lightweight",
    description:
      "Stripped-down core setup: disables visual extras (BossBar, Sidebar, TAB, overhead messages, greeting) and keeps only chat, /tell, and formatting.",
    effects: [
      "Disables auto-messages, BossBar, Sidebar, TAB, overhead messages, greeting",
      "Keeps clean chat, /tell, /ignore, and <fcolor> formatting",
      "Zero visual clutter for lightweight vanilla servers",
    ],
  },
}

export const CHAT_PRESETS_EN: Record<
  string,
  { label: string; badge: string; description: string }
> = {
  trade: {
    label: "Trade chat",
    badge: "$, Server",
    description:
      "Buy/sell announcements chat with 30s cooldown and /chatsetting toggle",
  },
  admin: {
    label: "Staff chat",
    badge: "@, Proxy, OP",
    description:
      "Private cross-server staff chat visible only to players with permission",
  },
  vip: {
    label: "VIP / Donator chat",
    badge: "#, LuckPerms",
    description:
      "Dedicated permission-gated chat (type: FALSE) with a purple gradient",
  },
  custom: {
    label: "Blank chat",
    badge: "Custom preset",
    description: "Configure trigger, range, format, and permissions from scratch",
  },
}

export const SERVER_SCENARIOS = [
  {
    id: "smp",
    title: "Ванильный SMP",
    badge: "Рекомендуем",
    description:
      "Сбалансированное выживание: локальный 100м + глобальный (!), сообщения над головой, авто-точка и мягкий антифлуд.",
    effects: [
      "Включает сообщения над головой и фиксацию текста",
      "Локальный чат 100 блоков + Глобальный (!)",
      "Включает приветствие, AFK и /chatsetting",
    ],
  },
  {
    id: "private_smp",
    title: "Приватный SMP (для друзей)",
    badge: "Уют",
    description:
      "Камерный сервер в стиле СП без лишнего спама: пиксельное приветствие со скином, сообщения над головой и фановые команды.",
    effects: [
      "Включает приветствие со скином, сообщения над головой и авто-точку",
      "Включает /me, /try, /ball, /dice и /coin",
      "Выключает автосообщения и лишний боссбар",
    ],
  },
  {
    id: "anarchy",
    title: "Анархия / Гриферский",
    badge: "Антиспам+",
    description:
      "Строгая защита от спама, капса и рекламы, автоматический торговый чат ($), совместимость с LiteBans и TAB.",
    effects: [
      "Создаёт торговый чат ($) с кулдауном 15с во всех файлах",
      "Отключает конфликты TAB и дубликаты /ban, /mute",
      "Усиливает фильтры Caps / Flood / Spam / Swear",
    ],
  },
  {
    id: "roleplay",
    title: "Ролеплей (RP)",
    badge: "Атмосфера",
    description:
      "Ближний локальный радиус 30 блоков, скрытые ники, сообщения над головой, OOC-чат (( и RP-команды.",
    effects: [
      "Локальный чат 30 блоков + скрытие ников над головой",
      "Добавляет OOC-чат (префикс «((») и включает /me, /do, /try",
      "Выключает навязчивые автосообщения",
    ],
  },
  {
    id: "network",
    title: "Прокси-сеть (Velocity)",
    badge: "Сеть",
    description:
      "Готовая связка серверов: включает Velocity + Redis, переводит БД на MySQL и добавляет межсерверный админ-чат (@).",
    effects: [
      "Включает Velocity + Redis в config.yml",
      "Переключает базу данных на MySQL",
      "Создаёт межсерверный админ-чат (@) только для OP",
    ],
  },
  {
    id: "lobby",
    title: "Хаб / Мини-игры",
    badge: "Лобби",
    description:
      "Чистый хаб: серверный чат с кулдауном 3с от спама, включённые Таб, Сайдбар, Боссбар и автообъявления, без RP-шума.",
    effects: [
      "Включает Боссбар, Сайдбар, Таб и автосообщения",
      "Ставит кулдаун 3с в чате против спама в лобби",
      "Выключает сообщения над головой и RP-команды (/me, /try, /ball)",
    ],
  },
  {
    id: "plugin_stack",
    title: "Сборка с TAB + LiteBans",
    badge: "Совместимость",
    description:
      "Для готовых серверов с внешними плагинами: убирает конфликты с TAB, LiteBans и SuperVanish в один клик.",
    effects: [
      "Отключает встроенные Таб, Сайдбар, Скорборд, /ban, /mute, /warn, /kick",
      "Включает интеграции TAB, LiteBans и SuperVanish",
      "Скрывает ваниш-игроков из Tab-автодополнения команд",
    ],
  },
  {
    id: "minimal",
    title: "Чистый минимализм",
    badge: "База",
    description:
      "Только самое нужное без визуального обвеса: выключает декор и оставляет чистый чат, /tell, /ignore и цвета.",
    effects: [
      "Выключает автосообщения, боссбар, сайдбар, таб, сообщения над головой и приветствие",
      "Оставляет чистый чат, личные сообщения и <fcolor>",
      "Минимальная нагрузка для лёгких ванильных серверов",
    ],
  },
] as const
