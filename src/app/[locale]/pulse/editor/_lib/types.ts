export type RangeType =
  | "BLOCKS"
  | "PLAYER"
  | "WORLD_NAME"
  | "WORLD_TYPE"
  | "SERVER"
  | "PROXY"
  | "PERMISSION"

export interface RangeValue {
  type: RangeType
  blocks?: number
  permission?: string
}

export type DestinationType =
  | "CHAT"
  | "ACTION_BAR"
  | "TITLE"
  | "SUBTITLE"
  | "BOSS_BAR"
  | "TOAST"
  | "HEAD_TEXT"

export type BossBarColor =
  | "PINK"
  | "BLUE"
  | "RED"
  | "GREEN"
  | "YELLOW"
  | "PURPLE"
  | "WHITE"

export type BossBarOverlay =
  | "PROGRESS"
  | "NOTCHED_6"
  | "NOTCHED_10"
  | "NOTCHED_12"
  | "NOTCHED_20"

export type ToastStyle = "TASK" | "GOAL" | "CHALLENGE"

export interface DestinationValue {
  type: DestinationType
  subtext?: string
  times?: {
    fade_in: number
    stay: number
    fade_out: number
  }
  boss_bar?: {
    duration: number
    health: number
    color: BossBarColor
    overlay: BossBarOverlay
  }
  toast?: {
    icon: string
    style: ToastStyle
  }
  head_text?: {
    distance: number
    scale: number
    background: string
    has_shadow: boolean
    see_through: boolean
    offset_x?: number
    offset_y?: number
    offset_z?: number
    space?: number
    animation_time?: number
    billboard?: "CENTER" | "VERTICAL" | "HORIZONTAL" | "FIXED"
    visible_to_self?: boolean
    hide_when_sneaking?: boolean
    movable?: boolean
    row?: number
    max_count?: number
    scale_with_player?: boolean
  }
}

export interface SoundValue {
  enable: boolean
  name: string
  volume: number
  pitch: number
  category: string
}

interface CooldownValue {
  enable: boolean
  duration: number
}

export type PermissionType = "TRUE" | "FALSE" | "OP" | "NOT_OP"

export interface PermissionEntry {
  name: string
  type: PermissionType
}

export interface ChatConfig {
  id: string
  enable: boolean
  cancel: boolean
  trigger: string
  priority: number
  range: RangeValue
  destination: DestinationValue
  cooldown: CooldownValue
  sound: SoundValue
  permission: PermissionEntry
  formats: {
    ru_ru: string
    en_us: string
  }
  inChatSettingMenu: boolean
  chatSettingMaterial: string
}

export interface DiscordEmbedConfig {
  content: string
  webhookName: string
  webhookAvatar?: string
  embedEnabled?: boolean
  color: string
  title: string
  url?: string
  description: string
  authorName: string
  authorUrl?: string
  authorIconUrl?: string
  thumbnail?: string
  image?: string
  footerText: string
  footerIconUrl?: string
  timestamp: boolean
  fields: Array<{
    name: string
    value: string
    inline: boolean
  }>
}

export type ConfigFileKey =
  | "config.yml"
  | "message.yml"
  | "permission.yml"
  | "command.yml"
  | "integration.yml"
  | `localizations/${string}.yml`

export type InspectorFixKey =
  | "disable_tab"
  | "switch_mysql_for_proxy"
  | "keep_velocity_only"
  | "disable_ban_duplicates"
  | "configure_essentials_compat"
  | "configure_cmi_compat"
  | "fix_supervanish_leak"
  | "lock_admin_permissions"
  | "enable_fcolor"
  | "enable_luckperms"
  | "enable_placeholderapi"
  | "fix_hytale_head_offset"
  | "disable_scoreboard_name_visible"
  | "disable_mc_proxies_for_hytale"

export interface InspectorIssue {
  id: string
  severity: "warning" | "info"
  title: string
  description: string
  affectedFiles: ConfigFileKey[]
  fixLabel?: string
  fixKey?: InspectorFixKey
  navigateModuleId?: string
  navigateLabel?: string
}
