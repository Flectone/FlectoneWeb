import { getAtPath, setAtPath } from "./bundle-diff"
import type { PulseConfigBundle } from "./bundle-types"
import { CHAT_PRESETS, type SERVER_SCENARIOS } from "./default-state"
import type { EditorPlatform } from "./editor-platform"
import { stripHytaleUnsupportedTags } from "./minimessage-helper"
import type { InspectorFixKey } from "./types"

export interface FixActionResult {
  next: PulseConfigBundle
  toastKey: InspectorFixKey
}

export function applyInspectorFixToBundle(
  prev: PulseConfigBundle,
  fixKey: InspectorFixKey
): FixActionResult | null {
  switch (fixKey) {
    case "disable_tab": {
      let message = setAtPath(prev.message, "tab.enable", false)
      message = setAtPath(message, "sidebar.enable", false)
      let integration = setAtPath(prev.integration, "tab.enable", true)
      integration = setAtPath(
        integration,
        "tab.disable_flectonepulse_scoreboard",
        true
      )
      integration = setAtPath(
        integration,
        "tab.disable_flectonepulse_header",
        true
      )
      integration = setAtPath(
        integration,
        "tab.disable_flectonepulse_footer",
        true
      )
      integration = setAtPath(
        integration,
        "tab.disable_flectonepulse_playerlistname",
        true
      )
      return {
        next: { ...prev, message, integration },
        toastKey: fixKey,
      }
    }
    case "switch_mysql_for_proxy":
      return {
        next: {
          ...prev,
          config: setAtPath(prev.config, "database.type", "MYSQL"),
        },
        toastKey: fixKey,
      }
    case "keep_velocity_only": {
      let config = setAtPath(prev.config, "proxy.velocity", true)
      config = setAtPath(config, "proxy.bungeecord", false)
      return {
        next: { ...prev, config },
        toastKey: fixKey,
      }
    }
    case "disable_ban_duplicates": {
      let command = setAtPath(prev.command, "ban.enable", false)
      command = setAtPath(command, "mute.enable", false)
      command = setAtPath(command, "warn.enable", false)
      command = setAtPath(command, "kick.enable", false)
      let integration = setAtPath(prev.integration, "litebans.enable", true)
      integration = setAtPath(
        integration,
        "litebans.disable_flectonepulse_ban",
        true
      )
      integration = setAtPath(
        integration,
        "litebans.disable_flectonepulse_mute",
        true
      )
      integration = setAtPath(
        integration,
        "litebans.disable_flectonepulse_warn",
        true
      )
      integration = setAtPath(
        integration,
        "litebans.disable_flectonepulse_kick",
        true
      )
      return {
        next: { ...prev, command, integration },
        toastKey: fixKey,
      }
    }
    case "configure_essentials_compat": {
      let command = setAtPath(prev.command, "afk.enable", false)
      command = setAtPath(command, "mail.enable", false)
      command = setAtPath(command, "broadcast.enable", false)
      command = setAtPath(command, "tell.enable", false)
      return {
        next: { ...prev, command },
        toastKey: fixKey,
      }
    }
    case "configure_cmi_compat": {
      let command = setAtPath(prev.command, "ban.enable", false)
      command = setAtPath(command, "mute.enable", false)
      command = setAtPath(command, "warn.enable", false)
      command = setAtPath(command, "kick.enable", false)
      let integration = setAtPath(prev.integration, "cmi.enable", true)
      integration = setAtPath(
        integration,
        "cmi.disable_flectonepulse_ban",
        true
      )
      integration = setAtPath(
        integration,
        "cmi.disable_flectonepulse_mute",
        true
      )
      integration = setAtPath(
        integration,
        "cmi.disable_flectonepulse_warn",
        true
      )
      integration = setAtPath(
        integration,
        "cmi.disable_flectonepulse_kick",
        true
      )
      return {
        next: { ...prev, command, integration },
        toastKey: fixKey,
      }
    }
    case "fix_supervanish_leak":
      return {
        next: {
          ...prev,
          command: setAtPath(prev.command, "suggest_invisible_players", false),
          integration: setAtPath(prev.integration, "supervanish.enable", true),
        },
        toastKey: fixKey,
      }
    case "lock_admin_permissions": {
      let permission = prev.permission
      for (const cmd of [
        "ban",
        "mute",
        "kick",
        "warn",
        "flectonepulse",
        "broadcast",
        "spy",
        "maintenance",
      ]) {
        if (
          String(getAtPath(permission, `command.${cmd}.type`) ?? "") === "TRUE"
        ) {
          permission = setAtPath(permission, `command.${cmd}.type`, "OP")
        }
      }
      return {
        next: { ...prev, permission },
        toastKey: fixKey,
      }
    }
    case "enable_fcolor":
      return {
        next: {
          ...prev,
          message: setAtPath(prev.message, "format.fcolor.enable", true),
        },
        toastKey: fixKey,
      }
    case "enable_luckperms":
      return {
        next: {
          ...prev,
          integration: setAtPath(prev.integration, "luckperms.enable", true),
        },
        toastKey: fixKey,
      }
    case "enable_placeholderapi":
      return {
        next: {
          ...prev,
          integration: setAtPath(
            prev.integration,
            "placeholderapi.enable",
            true
          ),
        },
        toastKey: fixKey,
      }
    case "fix_hytale_head_offset": {
      let message = prev.message
      if (
        Number(getAtPath(message, "bubble.destination.modern.offset_y") ?? 1.8) <
        1.2
      ) {
        message = setAtPath(message, "bubble.destination.modern.offset_y", 1.8)
      }
      if (
        Number(
          getAtPath(message, "nameplate.destination.modern.offset_y") ?? 1.8
        ) < 1.2
      ) {
        message = setAtPath(
          message,
          "nameplate.destination.modern.offset_y",
          1.8
        )
      }
      return {
        next: { ...prev, message },
        toastKey: fixKey,
      }
    }
    case "disable_scoreboard_name_visible":
      return {
        next: {
          ...prev,
          message: setAtPath(prev.message, "scoreboard.name_visible", false),
        },
        toastKey: fixKey,
      }
    case "disable_mc_proxies_for_hytale": {
      let config = setAtPath(prev.config, "proxy.velocity", false)
      config = setAtPath(config, "proxy.bungeecord", false)
      return {
        next: { ...prev, config },
        toastKey: fixKey,
      }
    }
    default:
      return null
  }
}

export function applyScenarioToBundle(
  prev: PulseConfigBundle,
  scenarioId: (typeof SERVER_SCENARIOS)[number]["id"],
  platform: EditorPlatform
): PulseConfigBundle {
  const isHytale = platform === "hytale"

  if (scenarioId === "anarchy") {
    const trade = CHAT_PRESETS.find((p) => p.key === "trade")!
    let message = isHytale
      ? prev.message
      : setAtPath(prev.message, "tab.enable", false)
    message = setAtPath(message, "format.moderation.caps.enable", true)
    message = setAtPath(message, "format.moderation.caps.trigger", 0.6)
    message = setAtPath(message, "format.moderation.flood.enable", true)
    message = setAtPath(message, "format.moderation.swear.enable", true)
    message = setAtPath(message, "chat.types.trade", {
      enable: true,
      cancel: false,
      range: "SERVER",
      priority: 10,
      trigger: trade.template.trigger,
      destination: { type: "CHAT" },
      cooldown: { enable: true, duration: 300 },
      sound: { enable: false },
    })
    let command = isHytale
      ? prev.command
      : setAtPath(prev.command, "ban.enable", false)
    if (!isHytale) {
      command = setAtPath(command, "mute.enable", false)
    }
    const integration = isHytale
      ? prev.integration
      : setAtPath(prev.integration, "litebans.disable_flectonepulse_ban", true)
    const ru_ru = setAtPath(
      prev.localizations.ru_ru,
      "message.chat.types.trade",
      isHytale
        ? stripHytaleUnsupportedTags(trade.template.formats.ru_ru)
        : trade.template.formats.ru_ru
    )
    const en_us = setAtPath(
      prev.localizations.en_us,
      "message.chat.types.trade",
      isHytale
        ? stripHytaleUnsupportedTags(trade.template.formats.en_us)
        : trade.template.formats.en_us
    )
    const permission = setAtPath(prev.permission, "message.chat.types.trade", {
      name: "flectonepulse.module.message.chat.trade",
      type: "TRUE",
    })
    return {
      ...prev,
      message,
      command,
      integration,
      permission,
      localizations: { ...prev.localizations, ru_ru, en_us },
    }
  }

  if (scenarioId === "private_smp") {
    let message = setAtPath(prev.message, "bubble.enable", true)
    message = setAtPath(message, "greeting.enable", true)
    message = setAtPath(message, "auto.enable", false)
    if (!isHytale) {
      message = setAtPath(message, "bossbar.enable", false)
    }
    message = setAtPath(message, "format.fixation.enable", true)
    message = setAtPath(message, "format.fixation.end_dot", true)
    message = setAtPath(
      message,
      "format.fixation.first_letter_uppercase",
      true
    )
    let command = setAtPath(prev.command, "me.enable", true)
    command = setAtPath(command, "try.enable", true)
    command = setAtPath(command, "ball.enable", true)
    command = setAtPath(command, "dice.enable", true)
    command = setAtPath(command, "coin.enable", true)
    return { ...prev, message, command }
  }

  if (scenarioId === "roleplay") {
    let message = setAtPath(prev.message, "chat.types.local.range", 30)
    message = setAtPath(message, "bubble.enable", true)
    message = setAtPath(message, "scoreboard.enable", true)
    message = setAtPath(message, "scoreboard.name_visible", false)
    message = setAtPath(message, "auto.enable", false)
    message = setAtPath(message, "chat.types.ooc", {
      enable: true,
      cancel: false,
      range: 45,
      priority: 12,
      trigger: "((",
      destination: { type: "CHAT" },
      cooldown: { enable: false, duration: 0 },
      sound: { enable: false },
    })
    let command = setAtPath(prev.command, "me.enable", true)
    command = setAtPath(command, "do.enable", true)
    command = setAtPath(command, "try.enable", true)
    const ru_ru = setAtPath(
      prev.localizations.ru_ru,
      "message.chat.types.ooc",
      "<color:#9CA3AF>(( <display_name>: <message> ))"
    )
    const en_us = setAtPath(
      prev.localizations.en_us,
      "message.chat.types.ooc",
      "<color:#9CA3AF>(( <display_name>: <message> ))"
    )
    const permission = setAtPath(prev.permission, "message.chat.types.ooc", {
      name: "flectonepulse.module.message.chat.ooc",
      type: "TRUE",
    })
    return {
      ...prev,
      message,
      command,
      permission,
      localizations: { ...prev.localizations, ru_ru, en_us },
    }
  }

  if (scenarioId === "network") {
    const admin = CHAT_PRESETS.find((p) => p.key === "admin")!
    let config = isHytale
      ? prev.config
      : setAtPath(prev.config, "proxy.velocity", true)
    config = setAtPath(config, "proxy.redis.enable", true)
    config = setAtPath(config, "database.type", "MYSQL")
    const message = setAtPath(prev.message, "chat.types.staff", {
      enable: true,
      cancel: false,
      range: "PROXY",
      priority: 20,
      trigger: admin.template.trigger,
      destination: { type: "CHAT" },
      cooldown: { enable: false, duration: 0 },
      sound: { enable: false },
    })
    const ru_ru = setAtPath(
      prev.localizations.ru_ru,
      "message.chat.types.staff",
      admin.template.formats.ru_ru
    )
    const en_us = setAtPath(
      prev.localizations.en_us,
      "message.chat.types.staff",
      admin.template.formats.en_us
    )
    const permission = setAtPath(prev.permission, "message.chat.types.staff", {
      name: "flectonepulse.module.message.chat.staff",
      type: "OP",
    })
    return {
      ...prev,
      config,
      message,
      permission,
      localizations: { ...prev.localizations, ru_ru, en_us },
    }
  }

  if (scenarioId === "lobby") {
    let message = setAtPath(prev.message, "sidebar.enable", true)
    if (!isHytale) {
      message = setAtPath(message, "bossbar.enable", true)
      message = setAtPath(message, "tab.enable", true)
    }
    message = setAtPath(message, "auto.enable", true)
    message = setAtPath(message, "bubble.enable", false)
    message = setAtPath(message, "chat.types.local.cooldown", {
      enable: true,
      duration: 60,
    })
    message = setAtPath(message, "chat.types.global.cooldown", {
      enable: true,
      duration: 60,
    })
    let command = setAtPath(prev.command, "me.enable", false)
    command = setAtPath(command, "try.enable", false)
    command = setAtPath(command, "ball.enable", false)
    return { ...prev, message, command }
  }

  if (scenarioId === "plugin_stack") {
    let message = setAtPath(prev.message, "sidebar.enable", false)
    if (!isHytale) {
      message = setAtPath(message, "tab.enable", false)
    }
    message = setAtPath(message, "scoreboard.enable", false)
    let command = setAtPath(prev.command, "ban.enable", false)
    command = setAtPath(command, "mute.enable", false)
    command = setAtPath(command, "warn.enable", false)
    command = setAtPath(command, "kick.enable", false)
    command = setAtPath(command, "suggest_invisible_players", false)
    let integration = prev.integration
    if (!isHytale) {
      integration = setAtPath(integration, "tab.enable", true)
      integration = setAtPath(
        integration,
        "tab.disable_flectonepulse_playerlistname",
        true
      )
      integration = setAtPath(integration, "litebans.enable", true)
      integration = setAtPath(
        integration,
        "litebans.disable_flectonepulse_ban",
        true
      )
      integration = setAtPath(integration, "supervanish.enable", true)
    }
    return { ...prev, message, command, integration }
  }

  if (scenarioId === "minimal") {
    let message = setAtPath(prev.message, "auto.enable", false)
    if (!isHytale) {
      message = setAtPath(message, "bossbar.enable", false)
      message = setAtPath(message, "tab.enable", false)
    }
    message = setAtPath(message, "sidebar.enable", false)
    message = setAtPath(message, "scoreboard.enable", false)
    message = setAtPath(message, "bubble.enable", false)
    message = setAtPath(message, "greeting.enable", false)
    return { ...prev, message }
  }

  let message = setAtPath(prev.message, "bubble.enable", true)
  message = setAtPath(message, "greeting.enable", true)
  message = setAtPath(message, "format.fixation.enable", true)
  message = setAtPath(message, "format.fixation.end_dot", true)
  message = setAtPath(
    message,
    "format.fixation.first_letter_uppercase",
    true
  )
  return { ...prev, message }
}
