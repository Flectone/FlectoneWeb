import type {
  BundlePatchOp,
  JsonRecord,
  ModuleDefinition,
  PulseConfigBundle,
} from "./bundle-types"
import type { EditorUiLocale } from "./editor-i18n"
import type { EditorPlatform } from "./editor-platform"
import { compileJavaRegex } from "./java-regex"
import type { ConfigFileKey, InspectorIssue } from "./types"

export type PathSegment = string | number

export function getAtSegments(obj: unknown, segments: PathSegment[]): unknown {
  let cur: unknown = obj
  for (const seg of segments) {
    if (cur === null || cur === undefined || typeof cur !== "object") {
      return undefined
    }
    if (Array.isArray(cur)) {
      if (typeof seg !== "number") return undefined
      cur = cur[seg]
    } else {
      cur = (cur as JsonRecord)[String(seg)]
    }
  }
  return cur
}

function setRecursive(
  node: unknown,
  segments: PathSegment[],
  index: number,
  value: unknown
): unknown {
  const seg = segments[index]
  const isLast = index === segments.length - 1

  if (typeof seg === "number") {
    const arr = Array.isArray(node) ? [...node] : []
    if (isLast) {
      if (value === undefined) {
        arr.splice(seg, 1)
      } else {
        arr[seg] = value
      }
    } else {
      arr[seg] = setRecursive(arr[seg], segments, index + 1, value)
    }
    return arr
  }

  const rec: JsonRecord = isPlainObject(node) ? { ...node } : {}
  if (isLast) {
    if (value === undefined) {
      delete rec[seg]
    } else {
      rec[seg] = value
    }
  } else {
    rec[seg] = setRecursive(rec[seg], segments, index + 1, value)
  }
  return rec
}

export function setAtSegments(
  obj: JsonRecord,
  segments: PathSegment[],
  value: unknown
): JsonRecord {
  if (segments.length === 0) return obj
  return setRecursive(obj, segments, 0, value) as JsonRecord
}

export function getAtPath(obj: unknown, dotPath?: string): unknown {
  if (!dotPath) return obj
  return getAtSegments(obj, dotPath.split("."))
}

export function setAtPath(
  obj: JsonRecord,
  dotPath: string,
  value: unknown
): JsonRecord {
  return setAtSegments(obj, dotPath.split("."), value)
}

export function mapBundleLocalizations(
  localizations: PulseConfigBundle["localizations"],
  updater: (localeKey: string, data: JsonRecord) => JsonRecord
): PulseConfigBundle["localizations"] {
  const next: PulseConfigBundle["localizations"] = { ...localizations }
  for (const key of Object.keys(next)) {
    next[key] = updater(key, next[key])
  }
  return next
}

export function isPlainObject(v: unknown): v is JsonRecord {
  return Boolean(v) && typeof v === "object" && !Array.isArray(v)
}

function parsePointerSegments(pointer: string): string[] {
  if (!pointer || pointer === "/") return []
  return pointer
    .replace(/^\//, "")
    .split("/")
    .map((seg) => seg.replaceAll("~1", "/").replaceAll("~0", "~"))
}

export function formatPointerPath(pointer: string): string {
  const segs = parsePointerSegments(pointer)
  return segs.length === 0 ? "/" : segs.join(".")
}

function cloneValue<T>(value: T): T {
  if (value === null || value === undefined || typeof value !== "object") {
    return value
  }
  return structuredClone(value)
}

function getFileKey(
  file: ConfigFileKey
):
  | { kind: "root"; key: "config" | "message" | "command" | "integration" | "permission" }
  | { kind: "locale"; loc: string }
  | null {
  if (file === "config.yml") return { kind: "root", key: "config" }
  if (file === "message.yml") return { kind: "root", key: "message" }
  if (file === "command.yml") return { kind: "root", key: "command" }
  if (file === "integration.yml") return { kind: "root", key: "integration" }
  if (file === "permission.yml") return { kind: "root", key: "permission" }
  if (file.startsWith("localizations/") && file.endsWith(".yml")) {
    return {
      kind: "locale",
      loc: file.slice("localizations/".length, -".yml".length),
    }
  }
  return null
}

function revertRecordAtPointer(
  currentRecord: JsonRecord,
  initialRecord: JsonRecord,
  segments: string[]
): JsonRecord {
  if (segments.length === 0) return cloneValue(initialRecord)
  const initialVal = getAtSegments(initialRecord, segments)
  let next = setAtSegments(
    currentRecord,
    segments,
    initialVal === undefined ? undefined : cloneValue(initialVal)
  )
  if (initialVal === undefined) {
    for (let len = segments.length - 1; len >= 1; len--) {
      const parentSegs = segments.slice(0, len)
      if (getAtSegments(initialRecord, parentSegs) !== undefined) break
      const parentVal = getAtSegments(next, parentSegs)
      if (isPlainObject(parentVal) && Object.keys(parentVal).length === 0) {
        next = setAtSegments(next, parentSegs, undefined)
      } else {
        break
      }
    }
  }
  return next
}

export function revertBundleOperation(
  current: PulseConfigBundle,
  initial: PulseConfigBundle,
  op: BundlePatchOp
): PulseConfigBundle {
  const target = getFileKey(op.file)
  if (!target) return current
  const segments = parsePointerSegments(op.path)

  if (target.kind === "root") {
    return {
      ...current,
      [target.key]: revertRecordAtPointer(
        current[target.key],
        initial[target.key],
        segments
      ),
    }
  }

  const loc = target.loc
  const prevLoc = initial.localizations[loc]
  const currLoc = current.localizations[loc]

  if (segments.length === 0) {
    const nextLocales = { ...current.localizations }
    if (prevLoc === undefined) {
      delete nextLocales[loc]
    } else {
      nextLocales[loc] = cloneValue(prevLoc)
    }
    return { ...current, localizations: nextLocales }
  }

  if (!currLoc) {
    if (!prevLoc) return current
    return {
      ...current,
      localizations: {
        ...current.localizations,
        [loc]: cloneValue(prevLoc),
      },
    }
  }

  return {
    ...current,
    localizations: {
      ...current.localizations,
      [loc]: revertRecordAtPointer(currLoc, prevLoc ?? {}, segments),
    },
  }
}

export function revertBundleFile(
  current: PulseConfigBundle,
  initial: PulseConfigBundle,
  file: ConfigFileKey
): PulseConfigBundle {
  const target = getFileKey(file)
  if (!target) return current

  if (target.kind === "root") {
    return {
      ...current,
      [target.key]: cloneValue(initial[target.key]),
    }
  }

  const nextLocales = { ...current.localizations }
  const prevLoc = initial.localizations[target.loc]
  if (prevLoc === undefined) {
    delete nextLocales[target.loc]
  } else {
    nextLocales[target.loc] = cloneValue(prevLoc)
  }
  return { ...current, localizations: nextLocales }
}

export function sanitizeConfigKey(
  raw: string,
  options?: { allowHyphen?: boolean; uppercase?: boolean }
): string {
  const trimmed = raw.trim()
  const cased = options?.uppercase
    ? trimmed.toUpperCase()
    : trimmed.toLowerCase()
  const pattern = options?.allowHyphen
    ? /[^\p{L}\p{N}_-]+/gu
    : /[^\p{L}\p{N}_]+/gu
  return cased.replace(pattern, "_").replace(/^_+|_+$/g, "")
}

function escapePointer(segment: string): string {
  return segment.replaceAll("~", "~0").replaceAll("/", "~1")
}

function diffRecords(
  file: ConfigFileKey,
  prev: unknown,
  curr: unknown,
  pointer: string,
  out: BundlePatchOp[],
  isEn = false
) {
  if (prev === curr) return

  if (isPlainObject(prev) && isPlainObject(curr)) {
    const keys = new Set([...Object.keys(prev), ...Object.keys(curr)])
    for (const key of keys) {
      const nextPtr = `${pointer}/${escapePointer(key)}`
      if (!(key in curr)) {
        out.push({
          file,
          op: "remove",
          path: nextPtr,
          oldValue: prev[key],
          summary: `${isEn ? "Removed" : "Удалено"} ${formatPointerPath(nextPtr)} (${file})`,
        })
      } else if (!(key in prev)) {
        out.push({
          file,
          op: "add",
          path: nextPtr,
          value: curr[key],
          summary: `${isEn ? "Added" : "Добавлено"} ${formatPointerPath(nextPtr)} (${file})`,
        })
      } else {
        diffRecords(file, prev[key], curr[key], nextPtr, out, isEn)
      }
    }
    return
  }

  if (JSON.stringify(prev) === JSON.stringify(curr)) return

  out.push({
    file,
    op: prev === undefined ? "add" : "replace",
    path: pointer || "/",
    oldValue: prev,
    value: curr,
    summary: `${isEn ? "Changed" : "Изменено"} ${formatPointerPath(pointer)} (${file})`,
  })
}

export function computeBundlePatch(
  initial: PulseConfigBundle,
  current: PulseConfigBundle,
  locale: EditorUiLocale = "ru"
): BundlePatchOp[] {
  const isEn = locale === "en"
  const ops: BundlePatchOp[] = []
  diffRecords("config.yml", initial.config, current.config, "", ops, isEn)
  diffRecords("message.yml", initial.message, current.message, "", ops, isEn)
  diffRecords("command.yml", initial.command, current.command, "", ops, isEn)
  diffRecords("integration.yml", initial.integration, current.integration, "", ops, isEn)
  diffRecords("permission.yml", initial.permission, current.permission, "", ops, isEn)
  const localeKeys = new Set([
    ...Object.keys(initial.localizations),
    ...Object.keys(current.localizations),
  ])
  for (const loc of localeKeys) {
    const fileKey = `localizations/${loc}.yml` as ConfigFileKey
    const prevLoc = initial.localizations[loc]
    const currLoc = current.localizations[loc]
    if (prevLoc === undefined && currLoc !== undefined) {
      ops.push({
        file: fileKey,
        op: "add",
        path: "/",
        value: currLoc,
        summary: isEn
          ? `Added localization ${loc} (${fileKey})`
          : `Добавлена локализация ${loc} (${fileKey})`,
      })
    } else if (prevLoc !== undefined && currLoc === undefined) {
      ops.push({
        file: fileKey,
        op: "remove",
        path: "/",
        oldValue: prevLoc,
        summary: isEn
          ? `Removed localization ${loc} (${fileKey})`
          : `Удалена локализация ${loc} (${fileKey})`,
      })
    } else if (prevLoc !== undefined && currLoc !== undefined) {
      diffRecords(fileKey, prevLoc, currLoc, "", ops, isEn)
    }
  }
  return ops
}

function matchesDotPrefix(path: string, prefix?: string): boolean {
  return Boolean(prefix && (path === prefix || path.startsWith(`${prefix}.`)))
}

export function computeModifiedModuleCounts(
  operations: BundlePatchOp[],
  modules: ModuleDefinition[]
): Map<string, number> {
  const counts = new Map<string, number>()
  if (operations.length === 0) return counts

  for (const op of operations) {
    const dotPath = formatPointerPath(op.path)
    let bestId: string | null = null
    let bestScore = -1

    for (const def of modules) {
      let score = -1

      if (
        def.id === "cfg:language" &&
        op.file.startsWith("localizations/") &&
        op.path === "/"
      ) {
        score = 1
      } else if (
        op.file === "config.yml" &&
        def.configFile === "config" &&
        matchesDotPrefix(dotPath, def.configPath)
      ) {
        score = def.configPath!.length
      } else if (
        op.file === "message.yml" &&
        def.configFile === "message" &&
        matchesDotPrefix(dotPath, def.configPath)
      ) {
        score = def.configPath!.length
      } else if (
        op.file === "command.yml" &&
        def.configFile === "command" &&
        matchesDotPrefix(dotPath, def.configPath)
      ) {
        score = def.configPath!.length
      } else if (
        op.file === "integration.yml" &&
        def.configFile === "integration" &&
        matchesDotPrefix(dotPath, def.configPath)
      ) {
        score = def.configPath!.length
      } else if (
        op.file === "permission.yml" &&
        matchesDotPrefix(dotPath, def.permissionPath)
      ) {
        score = def.permissionPath!.length
      } else if (
        op.file.startsWith("localizations/") &&
        matchesDotPrefix(dotPath, def.localizationPath)
      ) {
        score = def.localizationPath!.length
      }

      if (score > bestScore) {
        bestScore = score
        bestId = def.id
      }
    }

    if (bestId) {
      counts.set(bestId, (counts.get(bestId) ?? 0) + 1)
    }
  }

  return counts
}

export const KNOWN_SERVER_PLUGINS = [
  "TAB",
  "LiteBans",
  "EssentialsX",
  "CMI",
  "SuperVanish",
] as const

export const KNOWN_HYTALE_PLUGINS = [
  "LuckPerms",
  "PlaceholderAPI",
] as const

const ADMIN_PERM_COMMANDS = [
  "ban",
  "mute",
  "kick",
  "warn",
  "flectonepulse",
  "broadcast",
  "spy",
  "maintenance",
] as const

export function computeBundleInspectorIssues(
  bundle: PulseConfigBundle,
  detectedPlugins: string[],
  locale: EditorUiLocale = "ru",
  platform: EditorPlatform = "minecraft"
): InspectorIssue[] {
  const isEn = locale === "en"
  const isHytale = platform === "hytale"
  const issues: InspectorIssue[] = []
  const hasPlugin = (name: string) => !isHytale && detectedPlugins.includes(name)
  const hasHytalePlugin = (name: string) =>
    isHytale && detectedPlugins.includes(name)

  if (isHytale) {
    const lpEnabled = Boolean(getAtPath(bundle.integration, "luckperms.enable"))
    if (hasHytalePlugin("LuckPerms") && !lpEnabled) {
      issues.push({
        id: "hytale-luckperms-disabled",
        severity: "info",
        title: isEn
          ? "LuckPerms is installed, but integration is disabled"
          : "Установлен LuckPerms, но интеграция выключена",
        description: isEn
          ? "Enable integration.luckperms so prefixes, suffixes, and group weights work in Hytale chat and moderation."
          : "Включи integration.luckperms, чтобы префиксы, суффиксы и вес групп работали в чате и модерации Hytale.",
        affectedFiles: ["integration.yml"],
        fixLabel: isEn ? "Enable LuckPerms" : "Включить LuckPerms",
        fixKey: "enable_luckperms",
      })
    }

    const papiEnabled = Boolean(
      getAtPath(bundle.integration, "placeholderapi.enable")
    )
    if (hasHytalePlugin("PlaceholderAPI") && !papiEnabled) {
      issues.push({
        id: "hytale-papi-disabled",
        severity: "info",
        title: isEn
          ? "HelpChat PlaceholderAPI integration is disabled"
          : "Интеграция HelpChat PlaceholderAPI выключена",
        description: isEn
          ? "Enable integration.placeholderapi to resolve %placeholder% tags inside Hytale messages and sidebar."
          : "Включи integration.placeholderapi, чтобы теги %placeholder% работали в сообщениях и сайдбаре Hytale.",
        affectedFiles: ["integration.yml"],
        fixLabel: isEn ? "Enable PlaceholderAPI" : "Включить PlaceholderAPI",
        fixKey: "enable_placeholderapi",
      })
    }

    const bubbleOn = Boolean(getAtPath(bundle.message, "bubble.enable"))
    const bubbleOffsetY = Number(
      getAtPath(bundle.message, "bubble.destination.modern.offset_y") ?? 1.8
    )
    const nameplateOn = Boolean(getAtPath(bundle.message, "nameplate.enable"))
    const nameplateOffsetY = Number(
      getAtPath(bundle.message, "nameplate.destination.modern.offset_y") ?? 1.8
    )
    if (
      (bubbleOn && bubbleOffsetY < 1.2) ||
      (nameplateOn && nameplateOffsetY < 1.2)
    ) {
      issues.push({
        id: "hytale-head-offset-low",
        severity: "warning",
        title: isEn
          ? "Head text height (offset_y) is too low for Hytale"
          : "Слишком низкая высота текста над головой (offset_y) для Hytale",
        description: isEn
          ? "In Hytale, offset_y is measured from the player's feet (default 1.8), not from the top of the head. Values below 1.2 will render text inside the player model."
          : "В Hytale параметр offset_y считается от ног игрока (по умолчанию 1.8), а не от макушки. Значение ниже 1.2 опустит текст внутрь модели игрока.",
        affectedFiles: ["message.yml"],
        fixLabel: isEn ? "Reset offset_y to 1.8" : "Поставить offset_y = 1.8",
        fixKey: "fix_hytale_head_offset",
      })
    }

    const scoreboardOn = Boolean(getAtPath(bundle.message, "scoreboard.enable"))
    const scoreboardNameVisible = Boolean(
      getAtPath(bundle.message, "scoreboard.name_visible")
    )
    if (nameplateOn && scoreboardOn && scoreboardNameVisible) {
      issues.push({
        id: "hytale-nameplate-scoreboard-overlap",
        severity: "warning",
        title: isEn
          ? "Both Nameplate and Scoreboard nametag are visible"
          : "Включены одновременно «Ник над головой» и ванильный ник в Скорборде",
        description: isEn
          ? "Players will see two overlapping nameplates above their head. Keep scoreboard.name_visible disabled when using the Nameplate module."
          : "Над головой игроков будут накладываться сразу два ника. Если используешь модуль «Ник над головой», лучше выключить scoreboard.name_visible.",
        affectedFiles: ["message.yml"],
        fixLabel: isEn ? "Hide vanilla nametag" : "Скрыть ванильный ник",
        fixKey: "disable_scoreboard_name_visible",
      })
    }
  }

  const tabEnable = Boolean(getAtPath(bundle.message, "tab.enable"))
  const sidebarEnable = Boolean(getAtPath(bundle.message, "sidebar.enable"))
  const tabDisableList = Boolean(
    getAtPath(bundle.integration, "tab.disable_flectonepulse_playerlistname")
  )
  if (hasPlugin("TAB") && (tabEnable || sidebarEnable || !tabDisableList)) {
    issues.push({
      id: "tab-conflict",
      severity: "warning",
      title: isEn
        ? "Conflict with TAB plugin (Tablist & Scoreboard)"
        : "Конфликт с плагином TAB (Таб и Сайдбар)",
      description: isEn
        ? "Both TAB and FlectonePulse update playerlist teams, header/footer, and sidebar every tick. This can cause flickering nametags or disappearing prefixes on Paper/Velocity."
        : "TAB и FlectonePulse одновременно переписывают таб-лист, префиксы и сайдбар каждый тик. Из-за этого на Paper/Velocity могут мерцать ники и слетать префиксы.",
      affectedFiles: ["message.yml", "integration.yml"],
      fixLabel: isEn ? "Hand off to TAB" : "Отдать управление TAB",
      fixKey: "disable_tab",
    })
  }

  const banEnabled = Boolean(getAtPath(bundle.command, "ban.enable"))
  const muteEnabled = Boolean(getAtPath(bundle.command, "mute.enable"))
  const litebansDisable = Boolean(
    getAtPath(bundle.integration, "litebans.disable_flectonepulse_ban")
  )
  if (hasPlugin("LiteBans") && (banEnabled || muteEnabled || !litebansDisable)) {
    issues.push({
      id: "litebans-conflict",
      severity: "info",
      title: isEn
        ? "LiteBans: overlapping /ban and /mute"
        : "LiteBans: пересечение /ban и /mute",
      description: isEn
        ? "When both plugins register /ban and /mute, moderators can accidentally apply local FlectonePulse punishments instead of proxy-wide LiteBans bans."
        : "Когда оба плагина регистрируют /ban и /mute, модераторы могут выдать локальный бан FlectonePulse вместо сетевого наказания LiteBans.",
      affectedFiles: ["command.yml", "integration.yml"],
      fixLabel: isEn ? "Use LiteBans commands" : "Настроить совместимость",
      fixKey: "disable_ban_duplicates",
    })
  }

  const tellEnabled = Boolean(getAtPath(bundle.command, "tell.enable"))
  const afkCmdEnabled = Boolean(getAtPath(bundle.command, "afk.enable"))
  const mailEnabled = Boolean(getAtPath(bundle.command, "mail.enable"))
  const broadcastEnabled = Boolean(getAtPath(bundle.command, "broadcast.enable"))
  if (
    hasPlugin("EssentialsX") &&
    (afkCmdEnabled || mailEnabled || broadcastEnabled || tellEnabled)
  ) {
    issues.push({
      id: "essentials-conflict",
      severity: "info",
      title: isEn
        ? "EssentialsX: command & EssentialsChat overlap"
        : "EssentialsX: пересечение команд и EssentialsChat",
      description: isEn
        ? "EssentialsX shares /msg, /afk, /mail, /broadcast, and /nick, and EssentialsChat can duplicate chat messages. Disable overlapping commands in EssentialsX disabled-commands or turn off duplicates here."
        : "EssentialsX перехватывает /msg, /afk, /mail, /broadcast и /nick, а EssentialsChat дублирует сообщения в чате. Отключи дубликаты в EssentialsX (disabled-commands) или выключи лишние команды здесь.",
      affectedFiles: ["command.yml"],
      fixLabel: isEn ? "Disable duplicate commands" : "Отключить дубликаты команд",
      fixKey: "configure_essentials_compat",
    })
  }

  const cmiEnabled = Boolean(getAtPath(bundle.integration, "cmi.enable"))
  const warnEnabled = Boolean(getAtPath(bundle.command, "warn.enable"))
  const kickEnabled = Boolean(getAtPath(bundle.command, "kick.enable"))
  if (
    hasPlugin("CMI") &&
    (!cmiEnabled || banEnabled || muteEnabled || warnEnabled || kickEnabled)
  ) {
    issues.push({
      id: "cmi-conflict",
      severity: "warning",
      title: isEn
        ? "CMI: chat, nick & moderation overlap"
        : "CMI: конфликт чата и модерации",
      description: isEn
        ? "CMI manages moderation commands, nicknames, and chat hooks by default. Keep FlectonePulse's CMI bridge enabled and turn off duplicate /ban, /mute, /warn, /kick to avoid command conflicts."
        : "CMI по умолчанию перехватывает модерацию, ники и чат. Включи мост CMI и отключи дублирующие /ban, /mute, /warn, /kick, а в самом CMI выключи форматирование чата.",
      affectedFiles: ["command.yml", "integration.yml"],
      fixLabel: isEn ? "Configure CMI compatibility" : "Настроить под CMI",
      fixKey: "configure_cmi_compat",
    })
  }

  const svBridge = Boolean(getAtPath(bundle.integration, "supervanish.enable"))
  const suggestInvisible = Boolean(
    getAtPath(bundle.command, "suggest_invisible_players")
  )
  if (hasPlugin("SuperVanish") && (!svBridge || suggestInvisible)) {
    issues.push({
      id: "supervanish-leak",
      severity: "warning",
      title: isEn
        ? "SuperVanish: vanished staff visible in Tab-completion"
        : "SuperVanish: скрытые игроки видны в автодополнении",
      description: isEn
        ? "command.suggest_invisible_players is enabled, allowing regular players to detect vanished moderators by pressing Tab in /tell, /whois, or /ignore."
        : "Включён параметр suggest_invisible_players, поэтому обычные игроки могут заметить модераторов в ванише через Tab в /tell, /whois или /ignore.",
      affectedFiles: ["command.yml", "integration.yml"],
      fixLabel: isEn ? "Hide vanished in Tab" : "Скрыть ваниш из Tab",
      fixKey: "fix_supervanish_leak",
    })
  }

  const velocity = Boolean(getAtPath(bundle.config, "proxy.velocity"))
  const bungee = Boolean(getAtPath(bundle.config, "proxy.bungeecord"))
  const redis = Boolean(getAtPath(bundle.config, "proxy.redis.enable"))
  const dbType = String(getAtPath(bundle.config, "database.type") ?? "SQLITE")
  if ((velocity || bungee || redis) && (dbType === "SQLITE" || dbType === "H2")) {
    issues.push({
      id: "proxy-local-db",
      severity: "warning",
      title: isEn
        ? `Proxy enabled with a local database (${dbType})`
        : `Прокси включён, но выбрана локальная БД (${dbType})`,
      description: isEn
        ? "Velocity, BungeeCord, or Redis cannot sync mutes, ignores, and player settings across backend servers using a local file database. Switch to MySQL, MariaDB, or PostgreSQL."
        : "При использовании Velocity, BungeeCord или Redis муты, игнор и настройки игроков не синхронизируются через локальный файл БД. Нужна MySQL, MariaDB или PostgreSQL.",
      affectedFiles: ["config.yml"],
      fixLabel: isEn ? "Switch DB to MySQL" : "Переключить БД на MySQL",
      fixKey: "switch_mysql_for_proxy",
    })
  }

  if (isHytale && (velocity || bungee)) {
    issues.push({
      id: "hytale-mc-proxy",
      severity: "warning",
      title: isEn
        ? "Velocity / BungeeCord proxies are not supported on Hytale"
        : "Прокси Velocity и BungeeCord не поддерживаются в Hytale",
      description: isEn
        ? "Disable proxy.velocity and proxy.bungeecord on Hytale servers. Use Redis if you need cross-server synchronization."
        : "Отключи proxy.velocity и proxy.bungeecord на сервере Hytale. Для синхронизации между серверами используй Redis.",
      affectedFiles: ["config.yml"],
      fixLabel: isEn ? "Disable MC proxies" : "Отключить MC-прокси",
      fixKey: "disable_mc_proxies_for_hytale",
    })
  } else if (!isHytale && velocity && bungee) {
    issues.push({
      id: "dual-proxy-conflict",
      severity: "warning",
      title: isEn
        ? "Both Velocity and BungeeCord are enabled"
        : "Включены одновременно Velocity и BungeeCord",
      description: isEn
        ? "Only one proxy transport should be active at a time. Enabling both can cause duplicate cross-server packets."
        : "Должен быть включён только один тип прокси, иначе межсерверные пакеты могут дублироваться.",
      affectedFiles: ["config.yml"],
      fixLabel: isEn ? "Keep Velocity only" : "Оставить только Velocity",
      fixKey: "keep_velocity_only",
    })
  }

  const exposedAdminCmds = ADMIN_PERM_COMMANDS.filter((cmd) => {
    const type = String(getAtPath(bundle.permission, `command.${cmd}.type`) ?? "")
    return type === "TRUE"
  })
  if (exposedAdminCmds.length > 0) {
    const cmdList = exposedAdminCmds.map((c) => `/${c}`).join(", ")
    issues.push({
      id: "exposed-admin-perms",
      severity: "warning",
      title: isEn
        ? "Security: admin commands open to all players"
        : "Безопасность: админ-команды доступны всем игрокам",
      description: isEn
        ? `Permission type is set to TRUE (everyone) for: ${cmdList}. Any regular player can execute these commands without LuckPerms.`
        : `Право доступа выставлено в TRUE (для всех) у команд: ${cmdList}. Любой обычный игрок сможет их выполнить.`,
      affectedFiles: ["permission.yml"],
      fixLabel: isEn ? "Restrict to OP" : "Ограничить до OP",
      fixKey: "lock_admin_permissions",
    })
  }

  const chatTypesRaw = getAtPath(bundle.message, "chat.types")
  const chatTypesObj = isPlainObject(chatTypesRaw) ? chatTypesRaw : {}
  const chatEnabled = Boolean(getAtPath(bundle.message, "chat.enable"))
  if (chatEnabled) {
    const enabledChats = Object.entries(chatTypesObj)
      .filter(([, v]) => isPlainObject(v) && Boolean(v.enable))
      .map(([id, v]) => ({
        id,
        trigger: String((v as JsonRecord).trigger ?? ""),
        priority: Number((v as JsonRecord).priority ?? 0),
      }))

    if (enabledChats.length > 0 && !enabledChats.some((c) => c.trigger === "")) {
      issues.push({
        id: "chat-no-default",
        severity: "warning",
        title: isEn
          ? "No default chat channel (empty trigger)"
          : "Нет основного канала чата (без триггера)",
        description: isEn
          ? "Every active chat channel requires a prefix symbol. Regular messages typed without a trigger will not match any FlectonePulse channel."
          : "У всех активных каналов задан префикс-символ. Обычные сообщения без префикса не попадут ни в один канал.",
        affectedFiles: ["message.yml"],
        navigateModuleId: "msg:chat",
        navigateLabel: isEn ? "Open Chat" : "Открыть Чат",
      })
    }

    const seenTriggerPrio = new Map<string, string>()
    for (const c of enabledChats) {
      const sig = `${c.trigger}::${c.priority}`
      const prevId = seenTriggerPrio.get(sig)
      if (prevId) {
        issues.push({
          id: `chat-dup-trigger-${c.id}`,
          severity: "warning",
          title: isEn
            ? `Chat channels "${prevId}" and "${c.id}" share trigger & priority`
            : `Каналы «${prevId}» и «${c.id}» делят одинаковый триггер и приоритет`,
          description: isEn
            ? `Both channels use trigger "${c.trigger || "(empty)"}" with priority ${c.priority}. One channel will intercept messages meant for the other.`
            : `Оба канала используют триггер «${c.trigger || "пустой"}» с приоритетом ${c.priority}. Один перехватит сообщения другого.`,
          affectedFiles: ["message.yml"],
          navigateModuleId: "msg:chat",
          navigateLabel: isEn ? "Open Chat" : "Открыть Чат",
        })
        break
      }
      seenTriggerPrio.set(sig, c.id)
    }
  }

  const fcolorEnabled = getAtPath(bundle.message, "format.fcolor.enable")
  if (fcolorEnabled === false) {
    issues.push({
      id: "fcolor-disabled",
      severity: "warning",
      title: isEn
        ? "fcolor formatting module is disabled"
        : "Отключён модуль цветов <fcolor>",
      description: isEn
        ? "Default localizations rely heavily on <fcolor:1>-<fcolor:4>. With this module off, players will see raw <fcolor:...> tags in chat."
        : "Стандартные сообщения используют <fcolor:1>..<fcolor:4>. Без этого модуля теги будут отображаться игрокам обычным текстом.",
      affectedFiles: ["message.yml"],
      fixLabel: isEn ? "Enable fcolor" : "Включить fcolor",
      fixKey: "enable_fcolor",
    })
  }

  const tokenChecks: Array<{
    key: string
    name: string
    moduleId: string
    tokenPath: string
  }> = [
    { key: "discord", name: "Discord", moduleId: "int:discord", tokenPath: "discord.token" },
    { key: "telegram", name: "Telegram", moduleId: "int:telegram", tokenPath: "telegram.token" },
    { key: "twitch", name: "Twitch", moduleId: "int:twitch", tokenPath: "twitch.token" },
    { key: "deepl", name: "DeepL", moduleId: "int:deepl", tokenPath: "deepl.auth_key" },
  ]
  for (const chk of tokenChecks) {
    const enabled = Boolean(getAtPath(bundle.integration, `${chk.key}.enable`))
    const token = String(getAtPath(bundle.integration, chk.tokenPath) ?? "").trim()
    if (enabled && !token) {
      issues.push({
        id: `missing-token-${chk.key}`,
        severity: "warning",
        title: isEn
          ? `${chk.name} integration enabled without a token`
          : `Интеграция ${chk.name} включена, но токен пустой`,
        description: isEn
          ? `${chk.name} cannot connect until a valid bot token / API key is filled in integration.yml.`
          : `${chk.name} не сможет подключиться, пока в настройках не указан токен бота / API-ключ.`,
        affectedFiles: ["integration.yml"],
        navigateModuleId: chk.moduleId,
        navigateLabel: isEn ? `Open ${chk.name}` : `Открыть ${chk.name}`,
      })
    }
  }

  const swearList = getAtPath(bundle.message, "format.moderation.swear.ignore")
  if (Array.isArray(swearList)) {
    for (const pat of swearList) {
      if (
        typeof pat === "string" &&
        pat.trim() &&
        compileJavaRegex(pat).error !== null
      ) {
        issues.push({
          id: "invalid-regex-swear",
          severity: "warning",
          title: isEn
            ? "Invalid Java Regex in Swear filter"
            : "Невалидный Java Regex в модуле антимата",
          description: isEn
            ? `Pattern "${pat}" fails Java Pattern compilation and can throw errors on plugin reload.`
            : `Выражение «${pat}» не компилируется в Java Pattern и вызовет ошибку при перезагрузке плагина.`,
          affectedFiles: ["message.yml"],
          navigateModuleId: "fmt:swear",
          navigateLabel: isEn ? "Open Swear" : "Открыть Антимат",
        })
        break
      }
    }
  }

  const replacements = getAtPath(bundle.message, "format.replacement.values")
  if (isPlainObject(replacements)) {
    for (const [k, v] of Object.entries(replacements)) {
      if (isPlainObject(v)) {
        const trigger = String(v.trigger ?? "")
        if (trigger && compileJavaRegex(trigger).error !== null) {
          issues.push({
            id: "invalid-regex-replacement",
            severity: "warning",
            title: isEn
              ? `Invalid Java Regex in Replacement "${k}"`
              : `Невалидный Java Regex в замене «${k}»`,
            description: isEn
              ? `Trigger "${trigger}" is not a valid Java Pattern.`
              : `Триггер «${trigger}» содержит синтаксическую ошибку Java Pattern.`,
            affectedFiles: ["message.yml"],
            navigateModuleId: "fmt:replacement",
            navigateLabel: isEn ? "Open Replacement" : "Открыть Замены",
          })
          break
        }
      }
    }
  }

  return issues
}
