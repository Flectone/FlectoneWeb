import type { ConfigFileKey } from "./types"

export type JsonRecord = Record<string, unknown>

type BundleUpdater = (
  updater: (prev: PulseConfigBundle) => PulseConfigBundle
) => void

export interface StudioProps {
  bundle: PulseConfigBundle
  fcolors: Record<string, string>
  onUpdateBundle: BundleUpdater
}

export interface PulseConfigBundle {
  config: JsonRecord
  message: JsonRecord
  command: JsonRecord
  integration: JsonRecord
  permission: JsonRecord
  localizations: {
    ru_ru: JsonRecord
    en_us: JsonRecord
    [locale: string]: JsonRecord
  }
}

export type PreviewKind =
  | "surface"
  | "chat"
  | "kick"
  | "tab"
  | "sidebar"
  | "motd"
  | "bubble"
  | "nameplate"
  | "rightclick"
  | "animation"
  | "object"
  | "book"
  | "sign"
  | "anvil"
  | "brand"
  | "serverlink"
  | "discord"
  | "telegram"
  | "twitch"
  | "none"

export type SidebarGroupId =
  | "start"
  | "messages"
  | "format"
  | "commands"
  | "integrations"
  | "system"
  | "check"

export interface ModuleDefinition {
  id: string
  group: SidebarGroupId
  title: string
  description: string
  docsHref: string
  configFile?: "config" | "message" | "command" | "integration"
  configPath?: string
  permissionPath?: string
  localizationPath?: string
  previewKind: PreviewKind
  altPreviewKind?: PreviewKind
  customStudio?:
    | "scenarios"
    | "placeholders"
    | "chats"
    | "auto"
    | "bossbar"
    | "tab"
    | "sidebar"
    | "scoreboard"
    | "objective"
    | "status"
    | "serverlink"
    | "fcolor"
    | "object"
    | "animation"
    | "condition"
    | "replacement"
    | "question_answer"
    | "padding"
    | "chatsetting"
    | "discord"
    | "telegram"
    | "twitch"
    | "inspector"
    | "diff"
  keywords?: string[]
}

export interface BundlePatchOp {
  file: ConfigFileKey
  op: "add" | "replace" | "remove"
  path: string
  oldValue?: unknown
  value?: unknown
  summary: string
}
