import { isPlainObject as isObj } from "./bundle-diff"
import type { JsonRecord, PulseConfigBundle } from "./bundle-types"
import type { EditorPlatform } from "./editor-platform"
import type {
  SessionTextureData,
  SessionTextureFrame,
} from "./editor-session"

const THEFASER_FACE_8X8: string[][] = [
  ["#965639", "#965639", "#965639", "#905337", "#8c5135", "#8c5135", "#905337", "#965639"],
  ["#9b593b", "#965639", "#905337", "#894f34", "#854d32", "#854d32", "#8c5135", "#945538"],
  ["#945538", "#905337", "#8c5135", "#854d32", "#854d32", "#894f34", "#894f34", "#905337"],
  ["#905337", "#894f34", "#854d32", "#814b31", "#e6b884", "#e6b884", "#854d32", "#a35d3e"],
  ["#854d32", "#814b31", "#6b4232", "#e8bd8d", "#e9c295", "#6b4232", "#6b4232", "#965639"],
  ["#814b31", "#ffffff", "#a25f44", "#ebc79e", "#edcca6", "#a25f44", "#ffffff", "#894f34"],
  ["#854d32", "#ffffff", "#b56c4f", "#efd1af", "#efd1af", "#b56c4f", "#ffffff", "#ebc79e"],
  ["#edcca6", "#efd1af", "#efd1af", "#efd3b3", "#efd3b3", "#efd1af", "#efd1af", "#edcca6"],
]

const SELF_CLOSING_MM_TAGS = new Set([
  "br",
  "newline",
  "reset",
  "head",
  "sprite",
  "key",
  "lang",
  "lang_or",
  "translate",
  "tr",
  "score",
  "selector",
  "nbt",
  "padding",
])

const NAMED_MC_COLORS = new Set([
  "black",
  "dark_blue",
  "dark_green",
  "dark_aqua",
  "dark_red",
  "dark_purple",
  "gold",
  "gray",
  "grey",
  "dark_gray",
  "dark_grey",
  "blue",
  "green",
  "aqua",
  "red",
  "light_purple",
  "yellow",
  "white",
])

const TRACKED_MM_TAGS = new Set([
  "click",
  "hover",
  "insert",
  "insertion",
  "gradient",
  "rainbow",
  "pride",
  "transition",
  "color",
  "colour",
  "c",
  "b",
  "bold",
  "i",
  "italic",
  "em",
  "u",
  "underlined",
  "st",
  "strikethrough",
  "obf",
  "obfuscated",
  "font",
  "shadow",
])

function isColorTagName(name: string): boolean {
  return (
    name === "color" ||
    name === "colour" ||
    name === "c" ||
    /^#[0-9a-f]{6}$/i.test(name) ||
    NAMED_MC_COLORS.has(name)
  )
}

function isTrackedOpenTag(name: string): boolean {
  return (
    TRACKED_MM_TAGS.has(name) ||
    NAMED_MC_COLORS.has(name) ||
    /^#[0-9a-f]{6}$/i.test(name)
  )
}

interface ScannedTag {
  start: number
  end: number
  raw: string
  inner: string
  isClosing: boolean
  isNegated: boolean
  name: string
  args: string[]
}

function splitTagArgs(inner: string): string[] {
  const args: string[] = []
  let cur = ""
  let quote: "'" | '"' | null = null
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i]
    if (quote) {
      if (ch === "\\" && i + 1 < inner.length) {
        cur += inner[++i]
      } else if (ch === quote) {
        quote = null
      } else {
        cur += ch
      }
    } else if (ch === "'" || ch === '"') {
      quote = ch
    } else if (ch === ":") {
      args.push(cur)
      cur = ""
    } else {
      cur += ch
    }
  }
  args.push(cur)
  return args
}

function scanNextTag(input: string, startIndex: number): ScannedTag | null {
  if (input[startIndex] !== "<") return null
  let j = startIndex + 1
  let quote: "'" | '"' | null = null
  while (j < input.length) {
    const ch = input[j]
    if (quote) {
      if (ch === "\\" && j + 1 < input.length) {
        j += 2
        continue
      }
      if (ch === quote) quote = null
    } else if (ch === "'" || ch === '"') {
      quote = ch
    } else if (ch === "<") {
      return null
    } else if (ch === ">") {
      break
    }
    j++
  }
  if (j >= input.length || input[j] !== ">") return null

  const raw = input.slice(startIndex, j + 1)
  const inner = input.slice(startIndex + 1, j)
  if (!inner || inner.startsWith(" ")) return null

  const isClosing = inner.startsWith("/")
  const cleanInner = isClosing ? inner.slice(1) : inner
  const isNegated = !isClosing && cleanInner.startsWith("!")
  const parts = splitTagArgs(cleanInner)
  const name = (parts[0] ?? "").toLowerCase()
  if (!name) return null

  return {
    start: startIndex,
    end: j + 1,
    raw,
    inner,
    isClosing,
    isNegated,
    name,
    args: parts.slice(1),
  }
}

function replaceCustomTag(
  input: string,
  tagNames: string[],
  handler: (tagName: string, args: string[]) => string,
  skipInsideOtherTags: boolean = false
): string {
  const nameSet = new Set(tagNames.map((n) => n.toLowerCase()))
  let out = ""
  let i = 0

  while (i < input.length) {
    if (input[i] === "<") {
      const tag = scanNextTag(input, i)
      if (tag) {
        if (!tag.isClosing && nameSet.has(tag.name)) {
          out += handler(tag.name, tag.args)
          i = tag.end
          continue
        }
        if (skipInsideOtherTags) {
          out += tag.raw
          i = tag.end
          continue
        }
      }
    }
    out += input[i]
    i++
  }

  return out
}

function extractFColorOpeners(expanded: string): string[] {
  const stack: string[] = []
  let i = 0
  while (i < expanded.length) {
    if (expanded[i] === "<") {
      const tag = scanNextTag(expanded, i)
      if (tag) {
        if (tag.isClosing) {
          const idx = stack.lastIndexOf(tag.name)
          if (idx !== -1) stack.splice(idx, 1)
        } else if (
          !tag.isNegated &&
          !SELF_CLOSING_MM_TAGS.has(tag.name) &&
          isTrackedOpenTag(tag.name)
        ) {
          stack.push(tag.name)
        }
        i = tag.end
        continue
      }
    }
    i++
  }
  return stack
}

export function closeOpenMiniMessageTags(snippet: string): string {
  const stack: string[] = []
  let i = 0
  while (i < snippet.length) {
    if (snippet[i] === "<") {
      const tag = scanNextTag(snippet, i)
      if (tag) {
        if (tag.name === "reset" && !tag.isClosing) {
          stack.length = 0
        } else if (tag.isClosing) {
          const idx = stack.lastIndexOf(tag.name)
          if (idx !== -1) stack.splice(idx)
        } else if (
          !tag.isNegated &&
          !SELF_CLOSING_MM_TAGS.has(tag.name) &&
          isTrackedOpenTag(tag.name)
        ) {
          stack.push(tag.name)
        }
        i = tag.end
        continue
      }
    }
    i++
  }
  if (stack.length === 0) return snippet
  let closers = ""
  for (let k = stack.length - 1; k >= 0; k--) {
    closers += `</${stack[k]}>`
  }
  return snippet + closers
}

function isInheritableColorTag(name: string): boolean {
  return (
    name === "fcolor" ||
    name === "gradient" ||
    name === "rainbow" ||
    name === "transition" ||
    name === "pride" ||
    isColorTagName(name)
  )
}

export function extractTrailingOpenColorTags(snippet: string): string {
  const stack: Array<{ name: string; raw: string }> = []
  let i = 0
  while (i < snippet.length) {
    if (snippet[i] === "<") {
      const tag = scanNextTag(snippet, i)
      if (tag) {
        if (tag.name === "reset" && !tag.isClosing) {
          stack.length = 0
        } else if (tag.isClosing) {
          const idx = stack.map((s) => s.name).lastIndexOf(tag.name)
          if (idx !== -1) stack.splice(idx)
        } else if (
          !tag.isNegated &&
          !SELF_CLOSING_MM_TAGS.has(tag.name) &&
          (isTrackedOpenTag(tag.name) || tag.name === "fcolor")
        ) {
          stack.push({ name: tag.name, raw: tag.raw })
        }
        i = tag.end
        continue
      }
    }
    i++
  }
  for (let k = stack.length - 1; k >= 0; k--) {
    if (isInheritableColorTag(stack[k].name)) {
      return stack[k].raw
    }
  }
  return ""
}

function isolateInnerResets(snippet: string): string {
  if (!/<reset>/i.test(snippet)) return snippet
  const stack: string[] = []
  let out = ""
  let i = 0
  while (i < snippet.length) {
    if (snippet[i] === "<") {
      const tag = scanNextTag(snippet, i)
      if (tag) {
        if (tag.name === "reset" && !tag.isClosing) {
          for (let k = stack.length - 1; k >= 0; k--) {
            out += `</${stack[k]}>`
          }
          stack.length = 0
          i = tag.end
          continue
        }
        if (tag.isClosing) {
          const idx = stack.lastIndexOf(tag.name)
          if (idx !== -1) stack.splice(idx)
        } else if (
          !tag.isNegated &&
          !SELF_CLOSING_MM_TAGS.has(tag.name) &&
          isTrackedOpenTag(tag.name)
        ) {
          stack.push(tag.name)
        }
        out += tag.raw
        i = tag.end
        continue
      }
    }
    out += snippet[i]
    i++
  }
  return out
}

function expandFColorTags(
  input: string,
  fcolors: Record<string, string>,
  enabled: boolean = true
): string {
  if (!enabled) {
    return input.replace(/<\/?fcolor(?::[^>]+)?>/gi, "")
  }
  type ScopeFrame =
    | { kind: "fcolor"; idx: string; openers: string[] }
    | { kind: "tag"; name: string }

  const stack: ScopeFrame[] = []
  let out = ""
  let i = 0

  const closeFColorFrame = (frame: Extract<ScopeFrame, { kind: "fcolor" }>) => {
    for (let k = frame.openers.length - 1; k >= 0; k--) {
      out += `</${frame.openers[k]}>`
    }
  }

  const hasMatchingCloseAhead = (tagName: string, fromIndex: number): boolean => {
    let k = fromIndex
    while (k < input.length) {
      if (input[k] === "<") {
        const next = scanNextTag(input, k)
        if (next) {
          if (next.isClosing && next.name === tagName) return true
          k = next.end
          continue
        }
      }
      k++
    }
    return false
  }

  while (i < input.length) {
    if (input[i] === "<") {
      const tag = scanNextTag(input, i)
      if (tag) {
        if (tag.name === "fcolor") {
          if (tag.isClosing) {
            const targetIdx = tag.args[0] ?? ""
            let matchPos = -1
            for (let k = stack.length - 1; k >= 0; k--) {
              const f = stack[k]
              if (f.kind === "fcolor" && (!targetIdx || f.idx === targetIdx)) {
                matchPos = k
                break
              }
            }
            if (matchPos !== -1) {
              for (let k = stack.length - 1; k >= matchPos; k--) {
                const popped = stack.pop()!
                if (popped.kind === "fcolor") closeFColorFrame(popped)
              }
            }
          } else {
            while (
              stack.length > 0 &&
              stack[stack.length - 1].kind === "fcolor"
            ) {
              const popped = stack.pop() as Extract<ScopeFrame, { kind: "fcolor" }>
              closeFColorFrame(popped)
            }
            const idx = tag.args[0] ?? "1"
            const rawVal = fcolors[idx] ?? ""
            if (!rawVal) {
              i = tag.end
              continue
            }
            const expanded = rawVal.startsWith("<")
              ? rawVal
              : `<color:${rawVal}>`
            const openers = extractFColorOpeners(expanded)
            out += expanded
            if (openers.length > 0) {
              stack.push({ kind: "fcolor", idx, openers })
            }
          }
          i = tag.end
          continue
        }

        if (tag.name === "reset" && !tag.isClosing) {
          stack.length = 0
          out += tag.raw
          i = tag.end
          continue
        }

        if (tag.isClosing) {
          let tagPos = -1
          for (let k = stack.length - 1; k >= 0; k--) {
            const f = stack[k]
            if (f.kind === "tag" && f.name === tag.name) {
              tagPos = k
              break
            }
          }
          if (tagPos !== -1) {
            while (stack.length - 1 > tagPos) {
              const popped = stack.pop()!
              if (popped.kind === "fcolor") closeFColorFrame(popped)
            }
            stack.pop()
          }
          out += tag.raw
          i = tag.end
          continue
        }

        if (
          !tag.isNegated &&
          !SELF_CLOSING_MM_TAGS.has(tag.name) &&
          isTrackedOpenTag(tag.name)
        ) {
          if (
            isColorTagName(tag.name) &&
            stack.length > 0 &&
            stack[stack.length - 1].kind === "fcolor" &&
            !hasMatchingCloseAhead(tag.name, tag.end)
          ) {
            const popped = stack.pop() as Extract<ScopeFrame, { kind: "fcolor" }>
            closeFColorFrame(popped)
          }
          stack.push({ kind: "tag", name: tag.name })
        }

        out += tag.raw
        i = tag.end
        continue
      }
    }
    out += input[i]
    i++
  }

  return out
}

function resolvePlayerHeadTag(
  player: string,
  args: string[],
  hasFallback: boolean,
  extraSpace: boolean = true
): string {
  const rest = hasFallback ? args.slice(1) : args
  const first = rest[0]
  const suffix = extraSpace ? " " : ""
  if (!first || first === "true" || first === "false") {
    const hat = first === "false" ? ":false" : ""
    return `<head:${player}${hat}>${suffix}`
  }
  const second = rest[1]
  const hat = second === "false" ? ":false" : ""
  const target = /^[A-Za-z0-9_]{3,16}$/.test(first) ? first : player
  return `<head:${target}${hat}>${suffix}`
}

function resolveSpriteTag(
  args: string[],
  hasFallback: boolean,
  extraSpace: boolean = true
): string {
  const fallback = hasFallback ? (args[0] ?? "") : ""
  const rest = hasFallback ? args.slice(1) : args
  if (rest.length === 0) return fallback
  const suffix = extraSpace ? " " : ""

  const merged: string[] = []
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === "minecraft" && i + 1 < rest.length) {
      merged.push(`minecraft:${rest[i + 1]}`)
      i++
    } else {
      merged.push(rest[i])
    }
  }

  if (merged.length === 1) {
    const sprite = merged[0]
    if (!sprite) return fallback
    return `<sprite:${sprite}>${suffix}`
  }
  const atlas = merged[0]
  const sprite = merged.slice(1).join(":")
  if (!atlas || !sprite) return fallback
  if (
    (atlas === "gui" || atlas === "minecraft:gui") &&
    sprite.startsWith("mob_effect/")
  ) {
    return `<sprite:mob_effects:${sprite.slice("mob_effect/".length)}>${suffix}`
  }
  return `<sprite:${atlas}:${sprite}>${suffix}`
}

function calculatePaddingCounts(
  type: string,
  count: number,
  maxLength: number = 64
): [number, number] {
  const safe = Math.max(0, Math.min(Math.max(0, maxLength), count))
  const upper = type.toUpperCase()
  if (upper === "LEFT") return [safe, 0]
  if (upper === "RIGHT") return [0, safe]
  let left = Math.floor(safe / 2)
  let right = safe - left
  if (safe % 2 !== 0 && upper !== "CENTER_RIGHT") {
    left++
    right--
  }
  return [left, right]
}

function resolvePaddingTag(
  args: string[],
  bundle?: PulseConfigBundle,
  lang: string = "ru_ru"
): string {
  if (args.length === 0) return ""
  const cfgRoot = bundle?.message?.format
  const paddingCfg =
    isObj(cfgRoot) && isObj(cfgRoot.padding)
      ? (cfgRoot.padding as JsonRecord)
      : null
  if (paddingCfg && paddingCfg.enable === false) return ""
  const maxLength =
    paddingCfg && typeof paddingCfg.max_length === "number"
      ? paddingCfg.max_length
      : 64
  const padSpace = " "

  const asNum = Number.parseInt(args[0], 10)
  if (!Number.isNaN(asNum) && String(asNum) === args[0].trim()) {
    const [left, right] = calculatePaddingCounts("LEFT", asNum, maxLength)
    const text = args[1] ?? ""
    const start = args[2] ?? ""
    const end = args[3] ?? ""
    return `${start}${padSpace.repeat(left)}${text}${padSpace.repeat(right)}${end}`
  }

  const alignTypes = new Set([
    "LEFT",
    "RIGHT",
    "CENTER",
    "CENTER_LEFT",
    "CENTER_RIGHT",
  ])
  if (alignTypes.has(args[0].toUpperCase()) && args.length >= 2) {
    const count = Number.parseInt(args[1], 10)
    if (!Number.isNaN(count)) {
      const [left, right] = calculatePaddingCounts(args[0], count, maxLength)
      const text = args[2] ?? ""
      const start = args[3] ?? ""
      const end = args[4] ?? ""
      return `${start}${padSpace.repeat(left)}${text}${padSpace.repeat(right)}${end}`
    }
  }

  const presetName = args[0]
  const cfgVals =
    paddingCfg && isObj(paddingCfg.values)
      ? (paddingCfg.values as JsonRecord)
      : null
  const cfgPreset =
    cfgVals && isObj(cfgVals[presetName])
      ? (cfgVals[presetName] as JsonRecord)
      : null
  if (!cfgPreset) {
    return presetName
  }

  const text = args[1] ?? ""
  const locRoot = bundle?.localizations?.[lang]?.message
  const locFormat = isObj(locRoot) ? locRoot.format : null
  const locVals =
    isObj(locFormat) &&
    isObj(locFormat.padding) &&
    isObj(locFormat.padding.values)
      ? (locFormat.padding.values as JsonRecord)
      : null
  const locPreset =
    locVals && isObj(locVals[presetName])
      ? (locVals[presetName] as JsonRecord)
      : null

  const type = String(cfgPreset.type ?? "CENTER")
  const length = Number(cfgPreset.length ?? 0)
  const rawSymbol = String(locPreset?.symbol ?? " ")
  const symbol = rawSymbol === " " ? padSpace : rawSymbol
  const start = String(locPreset?.start ?? args[2] ?? "")
  const end = String(locPreset?.end ?? args[3] ?? "")
  const [left, right] = calculatePaddingCounts(type, length, maxLength)
  return `${start}${symbol.repeat(left)}${text}${symbol.repeat(right)}${end}`
}

function resolveReplacementTag(
  args: string[],
  bundle?: PulseConfigBundle,
  lang: string = "ru_ru",
  actorName: string = "TheFaser"
): string {
  const rawKey = args[0] ?? ""
  const key = rawKey.toLowerCase()
  if (!key) return ""
  const cfgFmt =
    bundle && isObj(bundle.message.format)
      ? (bundle.message.format as JsonRecord)
      : null
  const repCfg =
    cfgFmt && isObj(cfgFmt.replacement)
      ? (cfgFmt.replacement as JsonRecord)
      : null
  if (repCfg && repCfg.enable === false) return ""

  const isEn = lang.toLowerCase().startsWith("en")
  const locMsg = bundle?.localizations?.[lang]?.message
  const locFmt = isObj(locMsg) ? locMsg.format : null
  const repObj = isObj(locFmt) ? (locFmt.replacement as JsonRecord) : null
  const vals =
    isObj(repObj) && isObj(repObj.values) ? (repObj.values as JsonRecord) : null
  const foundRaw =
    vals && typeof vals[rawKey] === "string"
      ? String(vals[rawKey])
      : vals && typeof vals[key] === "string"
        ? String(vals[key])
        : null
  if (foundRaw !== null) {
    let raw = foundRaw
    if (key === "ping") {
      raw = raw.replaceAll("<value>", "24")
    } else if (key === "tps") {
      raw = raw.replaceAll("<value>", "20.0")
    } else if (key === "online") {
      raw = raw.replaceAll("<value>", "42")
    } else if (key === "coords") {
      raw = raw
        .replaceAll("<x>", "128")
        .replaceAll("<y>", "64")
        .replaceAll("<z>", "-256")
    } else if (key === "stats") {
      raw = raw
        .replaceAll("<hp>", "20")
        .replaceAll("<armor>", "16")
        .replaceAll("<exp>", "30")
        .replaceAll("<food>", "20")
        .replaceAll("<attack>", "7")
    } else if (key === "spoiler") {
      const sampleText = args[1] || (isEn ? "Secret" : "Секрет")
      const spoilerSym =
        isObj(repObj) &&
        typeof repObj.spoiler_symbol === "string" &&
        repObj.spoiler_symbol.length > 0
          ? repObj.spoiler_symbol
          : "█"
      raw = raw
        .replaceAll("<message_1>", sampleText)
        .replaceAll("<symbols>", spoilerSym.repeat(Math.max(1, sampleText.length)))
    } else if (key === "item") {
      raw = raw.replaceAll(
        "<message_1>",
        args[1] || (isEn ? "Netherite Sword" : "Незеритовый меч")
      )
    } else if (key === "skin") {
      raw = raw
        .replaceAll("<message_1>", `https://mc-heads.net/body/${actorName}`)
        .replaceAll(
          "<pixels>",
          isEn ? "■■■ (Skin preview)" : "■■■ (Превью скина)"
        )
    } else if (key === "url" || key === "image") {
      const href = args.slice(1).join(":") || "https://flectone.net"
      const domain =
        href.replace(/^https?:\/\//, "").split("/")[0] || "flectone.net"
      raw = raw
        .replaceAll("<message_1>", href)
        .replaceAll("<domain>", domain)
        .replaceAll(
          "<pixels>",
          isEn ? "■■■ (Image preview)" : "■■■ (Превью изображения)"
        )
    } else {
      raw = raw.replace(/<message_(\d+)>/g, (_, idxStr: string) => {
        const idx = Number.parseInt(idxStr, 10)
        if (idx === 0) return rawKey
        if (idx > 0 && typeof args[idx] === "string" && args[idx].length > 0) {
          return args[idx]
        }
        if (idx === 1) return isEn ? "sample text" : "пример текста"
        return isEn ? `text ${idx}` : `текст ${idx}`
      })
      raw = raw.replaceAll("<value>", "42")
    }
    return raw
  }
  if (key === "ping") return "<fcolor:2>24</fcolor:2>"
  if (key === "tps") return "<fcolor:2>20.0</fcolor:2>"
  if (key === "online") return "<fcolor:2>42</fcolor:2>"
  if (key === "url") {
    const href = args.slice(1).join(":") || "https://flectone.net"
    const domain =
      href.replace(/^https?:\/\//, "").split("/")[0] || "flectone.net"
    return `<click:open_url:"${href}"><fcolor:2><u>${domain}</u></fcolor:2></click>`
  }
  return ""
}

const HYTALE_UNSUPPORTED_TAGS = new Set([
  "obf",
  "obfuscated",
  "st",
  "strikethrough",
  "hover",
  "shadow",
  "insert",
  "insertion",
  "font",
  "key",
  "keybind",
  "lang",
  "tr",
  "translate",
  "lang_or",
  "tr_or",
  "translate_or",
  "selector",
  "sel",
  "score",
  "nbt",
  "sprite",
  "sprite_or",
  "head",
  "player_head",
  "player_head_or",
])

export function stripHytaleUnsupportedTags(input: string): string {
  if (!input || !input.includes("<")) return input

  let out = ""
  const clickStack: boolean[] = []
  let i = 0
  const len = input.length

  while (i < len) {
    const ch = input[i]
    if (ch === "\\" && i + 1 < len && input[i + 1] === "<") {
      out += "\\<"
      i += 2
      continue
    }

    if (ch !== "<") {
      out += ch
      i++
      continue
    }

    const next = i + 1 < len ? input[i + 1] : ""
    if (!next || !/[a-zA-Z/!#]/.test(next)) {
      out += "<"
      i++
      continue
    }

    let j = i + 1
    let quote: '"' | "'" | null = null
    let foundClose = false
    while (j < len) {
      const c = input[j]
      if (quote) {
        if (c === "\\" && j + 1 < len) {
          j += 2
          continue
        }
        if (c === quote) quote = null
      } else if (c === '"' || c === "'") {
        quote = c
      } else if (c === ">") {
        foundClose = true
        break
      }
      j++
    }

    if (!foundClose) {
      out += input.slice(i)
      break
    }

    const inner = input.slice(i + 1, j).trim()
    const isClose = inner.startsWith("/")
    const strippedPrefix = inner.replace(/^[/!]+/, "")
    const colonIdx = strippedPrefix.indexOf(":")
    const tagName = (
      colonIdx === -1 ? strippedPrefix : strippedPrefix.slice(0, colonIdx)
    )
      .trim()
      .toLowerCase()

    if (HYTALE_UNSUPPORTED_TAGS.has(tagName)) {
      i = j + 1
      continue
    }

    if (tagName === "click") {
      if (isClose) {
        const keep = clickStack.length > 0 ? clickStack.pop() : false
        if (keep) out += input.slice(i, j + 1)
      } else {
        const rest = colonIdx === -1 ? "" : strippedPrefix.slice(colonIdx + 1)
        const actionEnd = rest.indexOf(":")
        const action = (actionEnd === -1 ? rest : rest.slice(0, actionEnd))
          .trim()
          .replace(/^['"]|['"]$/g, "")
          .toLowerCase()
        const isSupported = action === "open_url"
        clickStack.push(isSupported)
        if (isSupported) out += input.slice(i, j + 1)
      }
      i = j + 1
      continue
    }

    out += input.slice(i, j + 1)
    i = j + 1
  }

  return out
}

const LEGACY_CODE_TO_MM: Record<string, string> = {
  "0": "<black>",
  "1": "<dark_blue>",
  "2": "<dark_green>",
  "3": "<dark_aqua>",
  "4": "<dark_red>",
  "5": "<dark_purple>",
  "6": "<gold>",
  "7": "<gray>",
  "8": "<dark_gray>",
  "9": "<blue>",
  a: "<green>",
  b: "<aqua>",
  c: "<red>",
  d: "<light_purple>",
  e: "<yellow>",
  f: "<white>",
  k: "<obf>",
  l: "<b>",
  m: "<st>",
  n: "<u>",
  o: "<i>",
  r: "<reset>",
}

function convertLegacyColorCodes(input: string): string {
  if (!input.includes("&") && !input.includes("§")) return input
  let out = ""
  let i = 0
  let inTag = false
  let quote: '"' | "'" | null = null
  const len = input.length

  while (i < len) {
    const ch = input[i]
    if (inTag) {
      if (quote) {
        if (ch === "\\" && i + 1 < len) {
          out += input.slice(i, i + 2)
          i += 2
          continue
        }
        if (ch === quote) quote = null
      } else if (ch === '"' || ch === "'") {
        quote = ch
      } else if (ch === ">") {
        inTag = false
      }
      out += ch
      i++
      continue
    }

    if (ch === "<") {
      inTag = true
      out += ch
      i++
      continue
    }

    if ((ch === "&" || ch === "§") && i + 1 < len) {
      const next = input[i + 1]
      if (
        next === "#" &&
        i + 7 < len &&
        /^[0-9a-fA-F]{6}$/.test(input.slice(i + 2, i + 8))
      ) {
        out += `<#${input.slice(i + 2, i + 8)}>`
        i += 8
        continue
      }
      const mapped = LEGACY_CODE_TO_MM[next.toLowerCase()]
      if (mapped) {
        out += mapped
        i += 2
        continue
      }
    }

    out += ch
    i++
  }

  return out
}

const EXTERNAL_PAPI_REGEX = /%([a-zA-Z][a-zA-Z0-9_.:-]*)%/g

const KNOWN_BUILTIN_TAGS = new Set<string>([
  "color",
  "c",
  "colour",
  "gradient",
  "rainbow",
  "transition",
  "pride",
  "b",
  "bold",
  "i",
  "em",
  "italic",
  "u",
  "underlined",
  "st",
  "strikethrough",
  "obf",
  "obfuscated",
  "reset",
  "br",
  "newline",
  "click",
  "hover",
  "font",
  "lang",
  "tr",
  "translate",
  "key",
  "keybind",
  "score",
  "selector",
  "nbt",
  "insertion",
  "shadow",
  "sprite",
  "head",
  "fcolor",
  "player_head",
  "player_head_or",
  "sprite_or",
  "texture",
  "texture_or",
  "padding",
  "condition",
  "animation",
  "replacement",
  "online",
  "toponline",
  "translation",
  "mute_suffix",
  "display_name",
  "nickname",
  "player",
  "name",
  "message",
  "message_1",
  "final_message",
  "target",
  "sender",
  "receiver",
  "moderator",
  "reason",
  "time",
  "time_left",
  "time_player",
  "current_time",
  "timezone",
  "date",
  "id",
  "count",
  "answer",
  "answer_id",
  "answers",
  "number",
  "percent",
  "ping",
  "tps",
  "max_online",
  "toponline",
  "server",
  "players",
  "command",
  "correct_syntax",
  "current_page",
  "last_page",
  "prev_page",
  "next_page",
  "url",
  "urls",
  "country",
  "region_name",
  "city",
  "ip",
  "port",
  "domain",
  "mobile",
  "proxy",
  "hosting",
  "query",
  "world",
  "world_prefix",
  "result",
  "value",
  "sum",
  "seed",
  "status",
  "status_color",
  "remaining",
  "limit",
  "chat",
  "language",
  "current_version",
  "latest_version",
  "hp",
  "food",
  "armor",
  "attack",
  "exp",
  "x",
  "y",
  "z",
  "uuid",
  "title",
  "type",
  "category",
  "action",
  "move",
  "current_move",
  "last_move",
  "sender_move",
  "receiver_move",
  "symbol",
  "symbols",
  "raiders",
  "sessions",
  "row",
  "column",
  "line",
  "file",
  "field",
  "error",
  "exception",
  "input",
  "swear",
  "mute",
  "flag",
  "pixels",
  "prefix",
  "suffix",
  "afk",
  "stream",
  "delete",
  "translation",
  "reply",
  "constant",
  "reply_user",
  "reply_message",
  "afk_suffix",
  "command_banlist",
  "command_mutelist",
  "command_warnlist",
  "command_whitelist",
  "command_online",
  "command_geolocate",
  "argument",
  "entity_display_name",
  "vanilla_entity",
  "user_name",
  "global_name",
  "target_name",
  "fading",
  "atlas",
  "skin",
  "trigger",
  "vault_prefix",
  "vault_suffix",
  "stream_prefix",
  "translate",
  "image",
  "answer_key",
  "answer_value",
])

let activeEditorPlatform: EditorPlatform = "minecraft"
let activeExternalPlaceholders: Record<string, string> = {}
let activeExternalPlaceholderFallback: string | null = null
let activeSessionImages: Record<string, string> = {}
let activeUploadedImages: Record<string, string> = {}
let activeSessionTextures: Record<string, SessionTextureData> = {}

export function setActiveEditorPlatform(platform: EditorPlatform): void {
  activeEditorPlatform = platform
}

export function setActiveSessionMedia(
  images: Record<string, string>,
  textures: Record<string, SessionTextureData> = {},
  uploadedImages: Record<string, string> = {}
): void {
  activeSessionImages = images
  activeSessionTextures = textures
  activeUploadedImages = uploadedImages
}

function lookupImageInRecord(
  record: Record<string, string>,
  fileName: string
): string | null {
  const trimmed = fileName.trim()
  if (!trimmed) return null
  if (trimmed in record) return record[trimmed]
  const lower = trimmed.toLowerCase()
  const lowerWithPng = lower.endsWith(".png") ? lower : `${lower}.png`
  for (const [k, v] of Object.entries(record)) {
    const lk = k.toLowerCase()
    if (lk === lower || lk === lowerWithPng) return v
  }
  return null
}

function stripFileExtension(fileName: string): string {
  const dot = fileName.lastIndexOf(".")
  return dot !== -1 ? fileName.slice(0, dot) : fileName
}

export function resolveSessionImageSrc(fileName: string): string | null {
  if (!fileName) return null
  return (
    lookupImageInRecord(activeUploadedImages, fileName) ??
    lookupImageInRecord(activeSessionImages, fileName)
  )
}

export function resolveSessionTexture(
  fileName: string
):
  | { kind: "image"; src: string }
  | { kind: "json"; frames: SessionTextureFrame[] }
  | null {
  if (!fileName) return null
  const trimmed = fileName.trim()
  if (!trimmed) return null

  const uploaded = lookupImageInRecord(activeUploadedImages, trimmed)
  if (uploaded) {
    return { kind: "image", src: uploaded }
  }

  const baseLower = stripFileExtension(trimmed).toLowerCase()
  const jsonKeyLower = `${baseLower}.json`
  for (const [k, v] of Object.entries(activeSessionTextures)) {
    const lk = k.toLowerCase()
    if (
      (lk === jsonKeyLower || lk === trimmed.toLowerCase()) &&
      Array.isArray(v.frames) &&
      v.frames.length > 0
    ) {
      return { kind: "json", frames: v.frames }
    }
  }

  const serverPng = lookupImageInRecord(activeSessionImages, trimmed)
  if (serverPng) {
    return { kind: "image", src: serverPng }
  }

  return null
}

export function setActiveExternalPlaceholders(
  values: Record<string, string>
): void {
  activeExternalPlaceholders = values
}

export function setActiveExternalPlaceholderFallback(
  value: string | null
): void {
  activeExternalPlaceholderFallback = value
}

function isNativeFlectonePlaceholder(rawKey: string): boolean {
  return rawKey.toLowerCase().startsWith("flectonepulse_")
}

function isCustomExternalTagName(tagName: string): boolean {
  if (!tagName) return false
  if (tagName.startsWith("#")) return false
  if (KNOWN_BUILTIN_TAGS.has(tagName) || NAMED_MC_COLORS.has(tagName)) {
    return false
  }
  return /^[a-z][a-z0-9_-]*$/.test(tagName)
}

function lookupExternalPlaceholderOverride(rawKey: string): string | undefined {
  const exactToken = `%${rawKey}%`
  if (exactToken in activeExternalPlaceholders) {
    return activeExternalPlaceholders[exactToken]
  }
  const lowerToken = exactToken.toLowerCase()
  for (const [k, v] of Object.entries(activeExternalPlaceholders)) {
    if (k.startsWith("<")) continue
    const norm =
      k.startsWith("%") && k.endsWith("%")
        ? k.toLowerCase()
        : `%${k.toLowerCase()}%`
    if (norm === lowerToken) return v
  }
  return undefined
}

function lookupCustomTagOverride(
  rawTag: string,
  tagName: string
): string | undefined {
  if (rawTag in activeExternalPlaceholders) {
    return activeExternalPlaceholders[rawTag]
  }
  const lowerRaw = rawTag.toLowerCase()
  const lowerSimple = `<${tagName.toLowerCase()}>`
  for (const [k, v] of Object.entries(activeExternalPlaceholders)) {
    const lk = k.toLowerCase()
    if (lk === lowerRaw || lk === lowerSimple) return v
  }
  return undefined
}

function collectPlaceholdersFromValue(
  value: unknown,
  foundPapi: Set<string>,
  foundTags: Set<string>,
  skipKeys?: Set<string>
): void {
  if (typeof value === "string") {
    if (value.includes("%")) {
      EXTERNAL_PAPI_REGEX.lastIndex = 0
      let match: RegExpExecArray | null
      while ((match = EXTERNAL_PAPI_REGEX.exec(value)) !== null) {
        const inner = match[1]
        if (inner.includes("_") && !isNativeFlectonePlaceholder(inner)) {
          foundPapi.add(`%${inner}%`)
        }
      }
    }
    if (value.includes("<")) {
      let i = 0
      while (i < value.length) {
        if (value[i] === "<") {
          const tag = scanNextTag(value, i)
          if (tag) {
            if (
              !tag.isClosing &&
              !tag.isNegated &&
              isCustomExternalTagName(tag.name)
            ) {
              foundTags.add(tag.raw)
            }
            i = tag.end
            continue
          }
        }
        i++
      }
    }
  } else if (Array.isArray(value)) {
    for (const item of value) {
      collectPlaceholdersFromValue(item, foundPapi, foundTags)
    }
  } else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (skipKeys?.has(k)) continue
      collectPlaceholdersFromValue(v, foundPapi, foundTags)
    }
  }
}

export function extractCustomPlaceholdersFromBundle(
  bundle: PulseConfigBundle
): string[] {
  const foundPapi = new Set<string>()
  const foundTags = new Set<string>()

  const msgClone: JsonRecord = { ...bundle.message }
  if (isObj(msgClone.format)) {
    const fmtClone: JsonRecord = { ...(msgClone.format as JsonRecord) }
    if (isObj(fmtClone.replacement)) {
      const repClone: JsonRecord = { ...(fmtClone.replacement as JsonRecord) }
      delete repClone.triggers
      fmtClone.replacement = repClone
    }
    msgClone.format = fmtClone
  }
  collectPlaceholdersFromValue(msgClone, foundPapi, foundTags)
  collectPlaceholdersFromValue(bundle.command, foundPapi, foundTags)

  for (const locObj of Object.values(bundle.localizations)) {
    if (isObj(locObj)) {
      collectPlaceholdersFromValue(
        locObj,
        foundPapi,
        foundTags,
        new Set(["integration"])
      )
    }
  }

  return [...Array.from(foundPapi).sort(), ...Array.from(foundTags).sort()]
}

function applyCustomTagPlaceholders(input: string): string {
  if (!input.includes("<")) return input
  let out = ""
  let i = 0
  while (i < input.length) {
    if (input[i] === "<") {
      const tag = scanNextTag(input, i)
      if (tag) {
        if (!tag.isClosing && !tag.isNegated) {
          const override = lookupCustomTagOverride(tag.raw, tag.name)
          if (override !== undefined) {
            out += override
            i = tag.end
            continue
          }
          if (isCustomExternalTagName(tag.name)) {
            out +=
              activeExternalPlaceholderFallback !== null
                ? activeExternalPlaceholderFallback
                : tag.raw
            i = tag.end
            continue
          }
        } else if (tag.isClosing && isCustomExternalTagName(tag.name)) {
          if (activeExternalPlaceholderFallback !== null) {
            i = tag.end
            continue
          }
        }
        out += tag.raw
        i = tag.end
        continue
      }
    }
    out += input[i]
    i++
  }
  return out
}

function resolvePapiPlaceholders(
  input: string,
  player: string,
  isEnLang: boolean,
  fcolors: Record<string, string>,
  resolveCondition?: (name: string) => string
): string {
  if (!input.includes("%")) return input
  return input.replace(EXTERNAL_PAPI_REGEX, (full, rawKey: string) => {
    const override = lookupExternalPlaceholderOverride(rawKey)
    if (override !== undefined) return override

    if (!rawKey.includes("_")) {
      return full
    }

    const k = rawKey.toLowerCase()
    if (!k.startsWith("flectonepulse_")) {
      return activeExternalPlaceholderFallback !== null
        ? activeExternalPlaceholderFallback
        : full
    }

    const param = k.slice("flectonepulse_".length)
    if (param === "player") return player
    if (param === "ping") return "24"
    if (param === "tps") return "20.0"
    if (param === "online") return "42"
    if (param === "ip") return "127.0.0.1"
    if (param === "mute_suffix") return ""
    if (param === "afk_duration") return "0"
    if (param === "afk_duration_formatted") return ""
    if (param.startsWith("online_")) return isEnLang ? "12h 40m" : "12ч 40м"
    if (param.startsWith("toponline_")) return "TheFaser"
    if (param.startsWith("maintenance_")) return "false"
    if (param.startsWith("condition_") && resolveCondition) {
      return resolveCondition(rawKey.slice("flectonepulse_condition_".length))
    }
    if (param.startsWith("fcolor")) {
      const idx = param.slice(param.lastIndexOf("_") + 1)
      if (/^\d+$/.test(idx)) {
        const val = fcolors[idx]
        if (val) return val.startsWith("<") ? val : `<color:${val}>`
      }
      return ""
    }
    if (param.startsWith("setting_")) {
      const setting = param.slice("setting_".length)
      return setting === "chat_name" ? "default" : "true"
    }
    if (param.startsWith("format_")) {
      return rawKey.slice("flectonepulse_format_".length)
    }
    return activeExternalPlaceholderFallback !== null
      ? activeExternalPlaceholderFallback
      : full
  })
}

const CLOSABLE_MM_TAG_ALIASES: Record<string, string> = {
  b: "bold",
  bold: "bold",
  i: "italic",
  em: "italic",
  italic: "italic",
  u: "underlined",
  underlined: "underlined",
  st: "strikethrough",
  strikethrough: "strikethrough",
  obf: "obfuscated",
  obfuscated: "obfuscated",
  c: "color",
  colour: "color",
  color: "color",
  gradient: "gradient",
  rainbow: "rainbow",
  transition: "transition",
  hover: "hover",
  click: "click",
  font: "font",
  shadow: "shadow",
  insertion: "insertion",
}

function normalizeTagGroup(tagName: string): string | null {
  if (tagName in CLOSABLE_MM_TAG_ALIASES) {
    return CLOSABLE_MM_TAG_ALIASES[tagName]
  }
  if (/^#[0-9a-f]{6}$/i.test(tagName) || NAMED_MC_COLORS.has(tagName)) {
    return "color"
  }
  return null
}

const CLICK_ACTIONS_WITH_VALUE = new Set([
  "run_command",
  "suggest_command",
  "open_url",
  "copy_to_clipboard",
  "change_page",
  "open_file",
])

function normalizeUnquotedEventTags(input: string): string {
  if (!input.includes("<click:") && !input.includes("<hover:")) return input
  let out = ""
  let i = 0
  while (i < input.length) {
    if (input[i] === "<") {
      const tag = scanNextTag(input, i)
      if (tag && !tag.isClosing && (tag.name === "click" || tag.name === "hover")) {
        const firstColon = tag.inner.indexOf(":")
        const secondColon =
          firstColon !== -1 ? tag.inner.indexOf(":", firstColon + 1) : -1
        if (firstColon !== -1 && secondColon !== -1) {
          const action = tag.inner
            .slice(firstColon + 1, secondColon)
            .trim()
            .toLowerCase()
          const rawVal = tag.inner.slice(secondColon + 1)
          const trimmedVal = rawVal.trim()
          const isQuoted =
            (trimmedVal.startsWith('"') &&
              trimmedVal.endsWith('"') &&
              trimmedVal.length >= 2) ||
            (trimmedVal.startsWith("'") &&
              trimmedVal.endsWith("'") &&
              trimmedVal.length >= 2)
          const needsQuoting =
            !isQuoted &&
            rawVal.length > 0 &&
            ((tag.name === "click" && CLICK_ACTIONS_WITH_VALUE.has(action)) ||
              (tag.name === "hover" && action === "show_text"))
          if (needsQuoting) {
            const escaped = rawVal
              .replaceAll("\\", "\\\\")
              .replaceAll('"', '\\"')
            out += `<${tag.name}:${action}:"${escaped}">`
            i = tag.end
            continue
          }
        }
      }
      if (tag) {
        out += tag.raw
        i = tag.end
        continue
      }
    }
    out += input[i]
    i++
  }
  return out
}

function stripUnmatchedClosingTags(input: string): string {
  if (!input.includes("</")) return input
  const stack: Array<{ name: string; group: string }> = []
  let out = ""
  let i = 0

  while (i < input.length) {
    if (input[i] === "<") {
      const tag = scanNextTag(input, i)
      if (tag) {
        if (tag.name === "reset" && !tag.isClosing) {
          stack.length = 0
          out += tag.raw
          i = tag.end
          continue
        }
        const group = normalizeTagGroup(tag.name)
        if (tag.isClosing) {
          if (group) {
            let matchIdx = -1
            for (let k = stack.length - 1; k >= 0; k--) {
              if (stack[k].name === tag.name || stack[k].group === group) {
                matchIdx = k
                break
              }
            }
            if (matchIdx !== -1) {
              stack.splice(matchIdx)
              out += tag.raw
            }
            i = tag.end
            continue
          }
        } else if (!tag.isNegated && !SELF_CLOSING_MM_TAGS.has(tag.name) && group) {
          stack.push({ name: tag.name, group })
        }
        out += tag.raw
        i = tag.end
        continue
      }
    }
    out += input[i]
    i++
  }

  return out
}

export interface PulseActor {
  name: string
  nickname?: string | null
}

export interface PulseMessageContext {
  sender?: PulseActor
  receiver?: PulseActor
  targets?: Record<string, PulseActor>
  reason?: string
}

export function resolveFlectoneMiniMessage(
  raw: string,
  fcolors: Record<string, string>,
  sample?: {
    displayName?: string
    player?: string
    message?: string
    bundle?: PulseConfigBundle
    lang?: string
    platform?: EditorPlatform
    stripPlayerHead?: boolean
    targetAsDisplayName?: boolean
    context?: PulseMessageContext
  }
): string {
  if (!raw) return ""

  const player = sample?.player ?? "TheFaser"
  const lang = sample?.lang ?? "ru_ru"
  const isEnLang = lang.toLowerCase().startsWith("en")
  const bundle = sample?.bundle
  const isHytale = (sample?.platform ?? activeEditorPlatform) === "hytale"
  const objectCfg =
    bundle && isObj(bundle.message.format) && isObj((bundle.message.format as JsonRecord).object)
      ? ((bundle.message.format as JsonRecord).object as JsonRecord)
      : null
  const objectEnabled = objectCfg ? Boolean(objectCfg.enable ?? true) : true
  const playerHeadTagCfg =
    objectCfg && isObj(objectCfg.player_head_tag)
      ? (objectCfg.player_head_tag as JsonRecord)
      : null
  const playerHeadEnabled =
    objectEnabled && (playerHeadTagCfg ? Boolean(playerHeadTagCfg.enable ?? true) : true)
  const playerHeadExtraSpace = playerHeadTagCfg
    ? Boolean(playerHeadTagCfg.need_extra_space ?? true)
    : true
  const spriteTagCfg =
    objectCfg && isObj(objectCfg.sprite_tag)
      ? (objectCfg.sprite_tag as JsonRecord)
      : null
  const spriteTagEnabled =
    objectEnabled && (spriteTagCfg ? Boolean(spriteTagCfg.enable ?? true) : true)
  const spriteExtraSpace = spriteTagCfg
    ? Boolean(spriteTagCfg.need_extra_space ?? true)
    : true
  const textureTagCfg =
    objectCfg && isObj(objectCfg.texture_tag)
      ? (objectCfg.texture_tag as JsonRecord)
      : null
  const textureTagEnabled =
    objectEnabled && (textureTagCfg ? Boolean(textureTagCfg.enable ?? true) : true)
  const textureExtraSpace = textureTagCfg
    ? Boolean(textureTagCfg.need_extra_space ?? true)
    : true
  const fcolorCfg =
    bundle && isObj(bundle.message.format) && isObj((bundle.message.format as JsonRecord).fcolor)
      ? ((bundle.message.format as JsonRecord).fcolor as JsonRecord)
      : null
  const fcolorEnabled = fcolorCfg ? Boolean(fcolorCfg.enable ?? true) : true
  const effectiveFColors: Record<string, string> = fcolorEnabled
    ? Object.fromEntries(
        Object.entries(fcolors).map(([k, v]) => [k, convertLegacyColorCodes(v)])
      )
    : {}
  const message =
    sample?.message ??
    (isHytale
      ? isEnLang
        ? "Anyone up for exploring a dungeon?"
        : "Кто пойдёт исследовать данж?"
      : isEnLang
        ? "Selling elytra for 12 diamonds!"
        : "Продам элитры за 12 алмазов!")
  const stripPlayerHead = Boolean(sample?.stripPlayerHead)
  const targetAsDisplayName = Boolean(sample?.targetAsDisplayName)

  let result = raw

  const sentinels: string[] = []
  const stashSentinel = (content: string): string => {
    const idx = sentinels.length
    sentinels.push(content)
    return `\uE100${idx}\uE101`
  }

  const fcolorToFlatColor = (idx: string): string => {
    if (!fcolorEnabled) return ""
    const val = effectiveFColors[idx] ?? ""
    if (!val) return ""
    const hexMatch = val.match(/#[0-9a-fA-F]{6}/)
    if (hexMatch) return `<color:${hexMatch[0]}>`
    return val.startsWith("<") ? val : `<color:${val}>`
  }

  const stripInteractiveTags = (src: string): string => {
    let out = ""
    let i = 0
    while (i < src.length) {
      if (src[i] === "<") {
        const tag = scanNextTag(src, i)
        if (tag && (tag.name === "click" || tag.name === "hover")) {
          i = tag.end
          continue
        }
      }
      out += src[i]
      i++
    }
    return out
  }

  if (
    result.includes("[#][#][#][#][#][#][#][#]") ||
    result.includes("########")
  ) {
    let rowIdx = 0
    result = result.replace(
      /(?:(?:\[#\]){8}|#{8})([\s\S]*?)(?=<br>|\n|$)/gi,
      (_, tail: string) => {
        const row = THEFASER_FACE_8X8[rowIdx % THEFASER_FACE_8X8.length]
        rowIdx++
        const lastHex = row[row.length - 1]
        const pixels = row.map((hex) => `<${hex}>\uE300</${hex}>`).join("")
        const styledTail = tail ? `<${lastHex}>${tail}</${lastHex}>` : ""
        return stashSentinel(pixels) + styledTail
      }
    )
  }

  const worldCfg =
    bundle && isObj(bundle.message.format) && isObj(bundle.message.format.world)
      ? (bundle.message.format.world as JsonRecord)
      : null
  const worldEnabled = worldCfg ? Boolean(worldCfg.enable ?? true) : true
  const worldVals =
    worldCfg && isObj(worldCfg.values) ? (worldCfg.values as JsonRecord) : null
  const resolvedWorldTag = worldEnabled
    ? String(worldVals?.normal ?? worldVals?.overworld ?? "<color:#98FB98>")
    : ""

  const activeLocRoot =
    bundle?.localizations?.[lang] ?? bundle?.localizations?.ru_ru
  const namesLoc =
    activeLocRoot &&
    isObj(activeLocRoot.message) &&
    isObj((activeLocRoot.message as JsonRecord).format) &&
    isObj(
      ((activeLocRoot.message as JsonRecord).format as JsonRecord)
        .names
    )
      ? (((activeLocRoot.message as JsonRecord)
          .format as JsonRecord).names as JsonRecord)
      : null
  const displayTemplates: string[] =
    namesLoc && Array.isArray(namesLoc.display)
      ? namesLoc.display.filter(
          (entry): entry is string => typeof entry === "string" && entry.length > 0
        )
      : namesLoc &&
          typeof namesLoc.display === "string" &&
          namesLoc.display.length > 0
        ? [namesLoc.display]
        : []
  const getDisplayTemplate = (index: number = 0): string => {
    if (displayTemplates.length > 0) {
      if (index >= 0 && index < displayTemplates.length) {
        return displayTemplates[index]
      }
      return displayTemplates[0]
    }
    return `<white><player_head_or:''></white><fcolor:2><nickname></fcolor:2>`
  }
  const rawDisplayTemplate = getDisplayTemplate(0)
  const rawEntityTemplate =
    namesLoc && typeof namesLoc.entity === "string" && namesLoc.entity.trim()
      ? String(namesLoc.entity)
      : isEnLang
        ? `<fcolor:2><hover:show_text:"<fcolor:2><name> <br><fcolor:1>Type <fcolor:2><lang:'<type>'> <br><fcolor:1>ID <fcolor:2><uuid>"><sprite_or:'':gui:icon/accessibility><name></hover>`
        : `<fcolor:2><hover:show_text:"<fcolor:2><name> <br><fcolor:1>Тип <fcolor:2><lang:'<type>'> <br><fcolor:1>Айди <fcolor:2><uuid>"><sprite_or:'':gui:icon/accessibility><name></hover>`

  const convertLegacyEnabled =
    bundle && isObj(bundle.message.format)
      ? Boolean((bundle.message.format as JsonRecord).convert_legacy_color ?? true)
      : true

  const evalSingleCondition = (
    condName: string,
    actorName: string = player
  ): string => {
    const cfgFmt =
      bundle && isObj(bundle.message.format)
        ? (bundle.message.format as JsonRecord)
        : null
    const cfgCond =
      cfgFmt && isObj(cfgFmt.condition) ? (cfgFmt.condition as JsonRecord) : null
    if (cfgCond && cfgCond.enable === false) return ""

    const locMsg = bundle?.localizations?.[lang]?.message ?? bundle?.localizations?.ru_ru?.message
    const locFmt = isObj(locMsg) ? (locMsg as JsonRecord).format : null
    const condLocObj = isObj(locFmt) ? (locFmt as JsonRecord).condition : null
    const locVals =
      isObj(condLocObj) && isObj((condLocObj as JsonRecord).values)
        ? ((condLocObj as JsonRecord).values as JsonRecord)
        : null
    if (!condName || !locVals) return ""

    const group =
      isObj(locVals[condName])
        ? (locVals[condName] as JsonRecord)
        : isObj(locVals[condName.toLowerCase()])
          ? (locVals[condName.toLowerCase()] as JsonRecord)
          : null
    if (!group) return ""

    const cfgVals =
      cfgCond && isObj(cfgCond.values) ? (cfgCond.values as JsonRecord) : null
    const serverUuid =
      bundle && typeof bundle.config.server === "string" ? bundle.config.server : ""

    const cfgEntry =
      cfgVals && isObj(cfgVals[condName])
        ? (cfgVals[condName] as JsonRecord)
        : cfgVals && isObj(cfgVals[condName.toLowerCase()])
          ? (cfgVals[condName.toLowerCase()] as JsonRecord)
          : null
    const condType =
      typeof cfgEntry?.type === "string" ? cfgEntry.type.toUpperCase() : "STRING"
    const condInput =
      typeof cfgEntry?.value === "string" ? cfgEntry.value.trim() : ""

    if (condType === "PERMISSION") {
      if (typeof group.true === "string") return group.true
      if (typeof group.default === "string") return group.default
      return ""
    }

    if (condInput) {
      const resolvedInput = resolvePapiPlaceholders(
        condInput,
        actorName,
        isEnLang,
        effectiveFColors
      )
      if (resolvedInput !== condInput) {
        if (condType === "NUMBER") {
          const numVal = Number(resolvedInput)
          if (!Number.isNaN(numVal)) {
            let bestThreshold = -Infinity
            let bestResult: string | null = null
            for (const [k, v] of Object.entries(group)) {
              if (k.toLowerCase() === "default" || typeof v !== "string") continue
              const threshold = Number(k)
              if (
                !Number.isNaN(threshold) &&
                numVal >= threshold &&
                threshold > bestThreshold
              ) {
                bestThreshold = threshold
                bestResult = v
                if (bestThreshold === numVal) break
              }
            }
            if (bestResult !== null) return bestResult
          }
        } else {
          const lower = resolvedInput.toLowerCase()
          if (typeof group[resolvedInput] === "string") {
            return group[resolvedInput] as string
          }
          if (typeof group[lower] === "string") {
            return group[lower] as string
          }
        }
      }
    }

    if (condInput === "<server>" && serverUuid && typeof group[serverUuid] === "string") {
      return group[serverUuid] as string
    }
    if (condInput === "<prefix><suffix>" && typeof group[""] === "string") {
      return group[""] as string
    }
    if (typeof group.default === "string") {
      return group.default
    }
    const firstVal = Object.values(group).find((v): v is string => typeof v === "string")
    return firstVal ?? ""
  }

  const resolveConditionTags = (
    src: string,
    actorName: string = player
  ): string => {
    let current = src
    for (let pass = 0; pass < 6; pass++) {
      if (!current.includes("<condition:")) break
      const next = replaceCustomTag(current, ["condition"], (_, args) =>
        evalSingleCondition(args[0] ?? "", actorName)
      )
      if (next === current) break
      current = next
    }
    return current
  }

  const ctx = sample?.context
  const hasModerator = raw.includes("<moderator")
  const senderActor: PulseActor =
    ctx?.sender ??
    (hasModerator
      ? { name: "Flectone" }
      : { name: sample?.player ?? sample?.displayName ?? "TheFaser" })
  const receiverActor: PulseActor = ctx?.receiver ?? { name: "TheFaser" }
  const moderatorActor: PulseActor =
    ctx?.targets?.moderator ?? { name: "TheFaser" }
  const targetActor: PulseActor =
    ctx?.targets?.target ?? {
      name: targetAsDisplayName ? "TheFaser" : "Flectone",
    }
  const explicitSenderActor: PulseActor = ctx?.targets?.sender ?? senderActor
  const explicitReceiverActor: PulseActor =
    ctx?.targets?.receiver ??
    (receiverActor.name === senderActor.name
      ? { name: "Flectone" }
      : receiverActor)
  const timePlayerActor: PulseActor = ctx?.targets?.time_player ?? senderActor

  const nicknameCfg =
    bundle && isObj(bundle.command) && isObj((bundle.command as JsonRecord).nickname)
      ? ((bundle.command as JsonRecord).nickname as JsonRecord)
      : null
  const nicknameEnabled = nicknameCfg ? Boolean(nicknameCfg.enable ?? true) : true
  const nicknameLoc =
    activeLocRoot && isObj(activeLocRoot.command) && isObj((activeLocRoot.command as JsonRecord).nickname)
      ? ((activeLocRoot.command as JsonRecord).nickname as JsonRecord)
      : null

  const resolveNicknameForActor = (
    actor: PulseActor,
    hoverSafe: boolean
  ): string => {
    if (!nicknameEnabled || !nicknameLoc) return actor.name
    const displayTpl =
      typeof nicknameLoc.display === "string" && nicknameLoc.display.trim().length > 0
        ? nicknameLoc.display
        : ""
    const defaultNick =
      typeof nicknameLoc.default_nickname === "string"
        ? nicknameLoc.default_nickname
        : "<player>"

    let valueStr: string
    if (typeof actor.nickname === "string" && actor.nickname.length > 0) {
      valueStr = actor.nickname
    } else {
      if (!defaultNick || defaultNick === "<player>") {
        return actor.name
      }
      valueStr = actor.nickname === null ? defaultNick : actor.name
    }

    if (!displayTpl) return valueStr.replaceAll("<player>", actor.name)
    let out = displayTpl
      .replaceAll("<value>", valueStr)
      .replaceAll("<player>", actor.name)
    if (hoverSafe) {
      out = stripInteractiveTags(out)
    }
    if (convertLegacyEnabled) {
      out = convertLegacyColorCodes(out)
    }
    out = expandFColorTags(out, effectiveFColors, fcolorEnabled)
    out = isolateInnerResets(out)
    out = stripUnmatchedClosingTags(out)
    return closeOpenMiniMessageTags(out)
  }

  const makeHoverSafeName = (
    actor: PulseActor,
    outerQuote: '"' | "'"
  ): string => {
    const actorName = actor.name
    const actorNick = resolveNicknameForActor(actor, true)
    let expanded = resolveConditionTags(
      stripInteractiveTags(rawDisplayTemplate),
      actorName
    )
      .replace(/<reset>\s*$/i, "")
      .replaceAll("<player>", actorName)
      .replaceAll("<nickname>", actorNick)
      .replaceAll("<prefix>", "")
      .replaceAll("<suffix>", "")
      .replaceAll("<vault_prefix>", "")
      .replaceAll("<vault_suffix>", "")
      .replaceAll("<stream>", "")
      .replaceAll("<stream_prefix>", "")
      .replaceAll("<afk>", "")
      .replaceAll("<afk_suffix>", "")
      .replaceAll("<mute>", "")
      .replaceAll("<mute_suffix>", "")
      .replaceAll("<constant>", "")
      .replace(
        /<player_head_or:'([^']*)'>/g,
        `<player_head_or:'$1':${actorName}>`
      )

    expanded = resolvePapiPlaceholders(
      expanded,
      actorName,
      isEnLang,
      effectiveFColors,
      (condName) => evalSingleCondition(condName, actorName)
    )
    expanded = replaceCustomTag(
      expanded,
      ["player_head", "player_head_or", "head"],
      (name, args) =>
        stripPlayerHead || isHytale || !playerHeadEnabled
          ? ""
          : resolvePlayerHeadTag(
              actorName,
              args,
              name === "player_head_or",
              playerHeadExtraSpace
            )
    )
    if (convertLegacyEnabled) {
      expanded = convertLegacyColorCodes(expanded)
    }
    expanded = expandFColorTags(expanded, effectiveFColors, fcolorEnabled)
    expanded = isolateInnerResets(expanded)
    expanded = closeOpenMiniMessageTags(expanded)
    return expanded.replaceAll(outerQuote, `\\${outerQuote}`)
  }

  const makeHoverSafeEntityName = (
    targetEntity: string,
    entityTypeKey: string,
    outerQuote: '"' | "'"
  ): string => {
    let expanded = stripInteractiveTags(rawEntityTemplate)
      .replace(/<reset>\s*$/i, "")
      .replaceAll("<lang:'<type>'>", `<lang:'${entityTypeKey}'>`)
      .replaceAll("<name>", targetEntity)
      .replaceAll("<nickname>", targetEntity)
      .replaceAll("<player>", targetEntity)
      .replaceAll("<uuid>", "550e8400-e29b-41d4-a716-446655440000")
      .replaceAll("<type>", entityTypeKey)

    expanded = replaceCustomTag(expanded, ["sprite", "sprite_or"], (name, args) =>
      isHytale || !spriteTagEnabled
        ? ""
        : resolveSpriteTag(args, name === "sprite_or", spriteExtraSpace)
    )
    expanded = expandFColorTags(expanded, effectiveFColors, fcolorEnabled)
    expanded = closeOpenMiniMessageTags(expanded)
    return expanded.replaceAll(outerQuote, `\\${outerQuote}`)
  }

  const flattenHoverShowText = (src: string, replaceNames: boolean): string => {
    const fixInner = (inner: string, outerQuote: '"' | "'") => {
      let out = inner
        .replace(/<\/fcolor(?::\d+)?>/g, "")
        .replace(/<fcolor:(\d+)>/g, (_, idx: string) => fcolorToFlatColor(idx))
      if (replaceNames) {
        if (out.includes("<moderator>")) {
          out = out.replaceAll(
            "<moderator>",
            makeHoverSafeName(moderatorActor, outerQuote)
          )
        }
        if (out.includes("<display_name>")) {
          out = out.replaceAll(
            "<display_name>",
            makeHoverSafeName(senderActor, outerQuote)
          )
        }
        if (out.includes("<target>")) {
          out = out.replaceAll(
            "<target>",
            makeHoverSafeName(targetActor, outerQuote)
          )
        }
        if (out.includes("<sender>")) {
          out = out.replaceAll(
            "<sender>",
            makeHoverSafeName(explicitSenderActor, outerQuote)
          )
        }
        if (out.includes("<receiver>")) {
          out = out.replaceAll(
            "<receiver>",
            makeHoverSafeName(explicitReceiverActor, outerQuote)
          )
        }
        if (out.includes("<time_player>")) {
          out = out.replaceAll(
            "<time_player>",
            makeHoverSafeName(timePlayerActor, outerQuote)
          )
        }
        if (out.includes("<entity_display_name>")) {
          out = out.replaceAll(
            "<entity_display_name>",
            makeHoverSafeEntityName(
              isEnLang ? "Zombie" : "Зомби",
              "entity.minecraft.zombie",
              outerQuote
            )
          )
        }
      }
      return out
    }

    return src
      .replace(
        /(hover:show_text:\s*")((?:\\.|[^"])*)(")/g,
        (_, open: string, inner: string, close: string) =>
          `${open}${fixInner(inner, '"')}${close}`
      )
      .replace(
        /(hover:show_text:\s*')((?:\\.|[^'])*)(')/g,
        (_, open: string, inner: string, close: string) =>
          `${open}${fixInner(inner, "'")}${close}`
      )
  }

  result = flattenHoverShowText(result, true)

  const resolveObjectTagsIn = (src: string, actorName: string): string => {
    let out = src
    if (
      out.includes("<player_head") ||
      out.includes("<head")
    ) {
      out = replaceCustomTag(
        out,
        ["player_head", "player_head_or", "head"],
        (name, args) =>
          stripPlayerHead || isHytale || !playerHeadEnabled
            ? ""
            : resolvePlayerHeadTag(
                actorName,
                args,
                name === "player_head_or",
                playerHeadExtraSpace
              )
      )
    }
    if (out.includes("<sprite")) {
      out = replaceCustomTag(out, ["sprite", "sprite_or"], (name, args) => {
        if (isHytale || !spriteTagEnabled) return ""
        return resolveSpriteTag(args, name === "sprite_or", spriteExtraSpace)
      })
    }
    if (out.includes("<texture")) {
      out = replaceCustomTag(out, ["texture", "texture_or"], (name, args) => {
        if (isHytale || !textureTagEnabled) return ""
        const fallback = name === "texture_or" ? (args[0] ?? "") : ""
        const texKey =
          name === "texture_or" ? (args[1] ?? "") : (args[0] ?? "")
        const extraSpace = textureExtraSpace ? " " : ""
        if (texKey) {
          const texValues =
            textureTagCfg && isObj(textureTagCfg.values)
              ? (textureTagCfg.values as JsonRecord)
              : null
          const mappedFile =
            texValues && typeof texValues[texKey] === "string"
              ? String(texValues[texKey])
              : texKey
          if (resolveSessionTexture(mappedFile)) {
            return `\uE301${mappedFile}\uE302${extraSpace}`
          }
        }
        if (name === "texture_or") {
          return fallback ? `${fallback}${extraSpace}` : ""
        }
        return ""
      })
    }
    return out
  }

  const resolveNestedComponent = (
    src: string,
    actorName: string
  ): string => {
    let out = resolveConditionTags(src, actorName)
    out = resolvePapiPlaceholders(
      out,
      actorName,
      isEnLang,
      effectiveFColors,
      (condName) => evalSingleCondition(condName, actorName)
    )
    out = flattenHoverShowText(out, false)
    out = resolveObjectTagsIn(out, actorName)
    if (out.includes("<padding:")) {
      out = replaceCustomTag(out, ["padding"], (_, args) =>
        resolvePaddingTag(args, bundle, lang)
      )
    }
    if (convertLegacyEnabled) {
      out = convertLegacyColorCodes(out)
    }
    out = expandFColorTags(out, effectiveFColors, fcolorEnabled)
    out = isolateInnerResets(out)
    out = stripUnmatchedClosingTags(out)
    return closeOpenMiniMessageTags(out)
  }

  const makeIsolatedName = (actor: PulseActor, displayIndex: number = 0): string => {
    const actorName = actor.name
    const actorNick = resolveNicknameForActor(actor, false)
    const expanded = getDisplayTemplate(displayIndex)
      .replace(/<reset>\s*$/i, "")
      .replaceAll("<player>", actorName)
      .replaceAll("<nickname>", actorNick)
      .replaceAll("<prefix>", "")
      .replaceAll("<suffix>", "")
      .replaceAll("<vault_prefix>", "")
      .replaceAll("<vault_suffix>", "")
      .replaceAll("<stream>", "")
      .replaceAll("<stream_prefix>", "")
      .replaceAll("<afk>", "")
      .replaceAll("<afk_suffix>", "")
      .replaceAll("<mute>", "")
      .replaceAll("<mute_suffix>", "")
      .replaceAll("<constant>", "")
      .replace(
        /<player_head_or:'([^']*)'>/g,
        `<player_head_or:'$1':${actorName}>`
      )

    return resolveNestedComponent(expanded, actorName)
  }

  const makeIsolatedEntityName = (
    targetEntity: string,
    entityTypeKey: string = "entity.minecraft.zombie"
  ): string => {
    let expanded = rawEntityTemplate
      .replace(/<reset>\s*$/i, "")
      .replaceAll("<lang:'<type>'>", `<lang:'${entityTypeKey}'>`)
      .replaceAll("<name>", targetEntity)
      .replaceAll("<nickname>", targetEntity)
      .replaceAll("<player>", targetEntity)
      .replaceAll("<uuid>", "550e8400-e29b-41d4-a716-446655440000")
      .replaceAll("<type>", entityTypeKey)

    expanded = flattenHoverShowText(expanded, false)
    expanded = replaceCustomTag(expanded, ["sprite", "sprite_or"], (name, args) =>
      isHytale || !spriteTagEnabled
        ? ""
        : resolveSpriteTag(args, name === "sprite_or", spriteExtraSpace)
    )
    expanded = expandFColorTags(expanded, effectiveFColors, fcolorEnabled)
    return closeOpenMiniMessageTags(expanded)
  }

  const replaceOutsideTags = (
    input: string,
    token: string,
    replacement: string
  ): string => {
    let out = ""
    let depth = 0
    let quote: string | null = null
    let i = 0
    while (i < input.length) {
      const ch = input[i]
      if (depth > 0) {
        if (quote) {
          if (ch === quote && input[i - 1] !== "\\") quote = null
        } else if (ch === '"' || ch === "'") {
          quote = ch
        } else if (ch === "<") {
          depth++
        } else if (ch === ">") {
          depth--
        }
        out += ch
        i++
        continue
      }
      if (input.startsWith(token, i)) {
        out += replacement
        i += token.length
        continue
      }
      if (ch === "<") {
        depth = 1
      }
      out += ch
      i++
    }
    return out
  }

  if (result.includes("<moderator")) {
    result = replaceCustomTag(
      result,
      ["moderator"],
      (_, args) => {
        const idx = args[0] ? Number.parseInt(args[0], 10) : 0
        return stashSentinel(
          makeIsolatedName(moderatorActor, Number.isNaN(idx) ? 0 : idx)
        )
      },
      true
    )
  }
  if (result.includes("<display_name")) {
    result = replaceCustomTag(
      result,
      ["display_name"],
      (_, args) => {
        const idx = args[0] ? Number.parseInt(args[0], 10) : 0
        return stashSentinel(
          makeIsolatedName(senderActor, Number.isNaN(idx) ? 0 : idx)
        )
      },
      true
    )
  }
  if (result.includes("<target")) {
    result = replaceCustomTag(
      result,
      ["target"],
      (_, args) => {
        const idx = args[0] ? Number.parseInt(args[0], 10) : 0
        return stashSentinel(
          makeIsolatedName(targetActor, Number.isNaN(idx) ? 0 : idx)
        )
      },
      true
    )
  }
  if (result.includes("<sender")) {
    result = replaceCustomTag(
      result,
      ["sender"],
      (_, args) => {
        const idx = args[0] ? Number.parseInt(args[0], 10) : 0
        return stashSentinel(
          makeIsolatedName(explicitSenderActor, Number.isNaN(idx) ? 0 : idx)
        )
      },
      true
    )
  }
  if (result.includes("<receiver")) {
    result = replaceCustomTag(
      result,
      ["receiver"],
      (_, args) => {
        const idx = args[0] ? Number.parseInt(args[0], 10) : 0
        return stashSentinel(
          makeIsolatedName(explicitReceiverActor, Number.isNaN(idx) ? 0 : idx)
        )
      },
      true
    )
  }
  if (result.includes("<time_player")) {
    result = replaceCustomTag(
      result,
      ["time_player"],
      (_, args) => {
        const idx = args[0] ? Number.parseInt(args[0], 10) : 0
        return stashSentinel(
          makeIsolatedName(timePlayerActor, Number.isNaN(idx) ? 0 : idx)
        )
      },
      true
    )
  }
  if (result.includes("<nickname>")) {
    result = replaceOutsideTags(
      result,
      "<nickname>",
      stashSentinel(resolveNicknameForActor(senderActor, false))
    )
  }
  if (result.includes("<constant")) {
    const namesCfg =
      bundle && isObj(bundle.message.format) && isObj((bundle.message.format as JsonRecord).names)
        ? ((bundle.message.format as JsonRecord).names as JsonRecord)
        : null
    const namesEnabled = namesCfg ? Boolean(namesCfg.enable ?? true) : true
    const constants =
      namesEnabled && namesLoc && Array.isArray(namesLoc.constant)
        ? namesLoc.constant.filter((x): x is string => typeof x === "string")
        : []
    result = replaceCustomTag(result, ["constant"], (_, args) => {
      const idx = args[0] ? Number.parseInt(args[0], 10) : 0
      const rawConst = constants[Number.isNaN(idx) ? 0 : idx] ?? constants[0] ?? ""
      if (!rawConst) return ""
      return stashSentinel(resolveNestedComponent(rawConst, senderActor.name))
    })
  }
  if (result.includes("<delete>")) {
    const fmtCfg =
      bundle && isObj(bundle.message.format)
        ? (bundle.message.format as JsonRecord)
        : null
    const modCfg =
      fmtCfg && isObj(fmtCfg.moderation)
        ? (fmtCfg.moderation as JsonRecord)
        : null
    const delCfg =
      modCfg && isObj(modCfg.delete) ? (modCfg.delete as JsonRecord) : null
    const delEnabled = delCfg ? Boolean(delCfg.enable ?? false) : false
    const locMsg =
      activeLocRoot && isObj(activeLocRoot.message)
        ? (activeLocRoot.message as JsonRecord)
        : null
    const locFmt =
      locMsg && isObj(locMsg.format) ? (locMsg.format as JsonRecord) : null
    const locMod =
      locFmt && isObj(locFmt.moderation)
        ? (locFmt.moderation as JsonRecord)
        : null
    const locDel =
      locMod && isObj(locMod.delete) ? (locMod.delete as JsonRecord) : null
    const placeholder =
      delEnabled && locDel && typeof locDel.placeholder === "string"
        ? locDel.placeholder.replaceAll(
            "<uuid>",
            "550e8400-e29b-41d4-a716-446655440000"
          )
        : ""
    const resolvedDel = placeholder
      ? stashSentinel(resolveNestedComponent(placeholder, senderActor.name))
      : ""
    result = replaceOutsideTags(result, "<delete>", resolvedDel)
  }
  if (result.includes("<translation")) {
    const fmtCfg =
      bundle && isObj(bundle.message.format)
        ? (bundle.message.format as JsonRecord)
        : null
    const trCfg =
      fmtCfg && isObj(fmtCfg.translate) ? (fmtCfg.translate as JsonRecord) : null
    const trEnabled = trCfg ? Boolean(trCfg.enable ?? false) : false
    const locMsg =
      activeLocRoot && isObj(activeLocRoot.message)
        ? (activeLocRoot.message as JsonRecord)
        : null
    const locFmt =
      locMsg && isObj(locMsg.format) ? (locMsg.format as JsonRecord) : null
    const locTr =
      locFmt && isObj(locFmt.translate) ? (locFmt.translate as JsonRecord) : null
    const trAction =
      trEnabled && locTr && typeof locTr.action === "string" ? locTr.action : ""
    result = replaceCustomTag(
      result,
      ["translation", "translate"],
      (_, args) => {
        if (!trAction) return ""
        const firstLang = args.length >= 2 ? args[0] : "auto"
        const secondLang =
          args.length >= 2 ? args[1] : args.length === 1 ? args[0] : lang
        const filled = trAction
          .replace("<language>", firstLang)
          .replace("<language>", secondLang)
          .replaceAll("<message>", message)
        return stashSentinel(resolveNestedComponent(filled, senderActor.name))
      },
      true
    )
  }
  if (result.includes("<toponline:")) {
    const topCfg =
      bundle && isObj(bundle.command) && isObj((bundle.command as JsonRecord).toponline)
        ? ((bundle.command as JsonRecord).toponline as JsonRecord)
        : null
    const topEnabled = topCfg ? Boolean(topCfg.enable ?? true) : true
    const topRoster = ["TheFaser", "Flectone", "vpllll", "Realepi_Bars_"]
    result = replaceCustomTag(
      result,
      ["toponline"],
      (_, args) => {
        if (!topEnabled || args.length === 0) return ""
        const pos = Number.parseInt(args[0], 10)
        if (Number.isNaN(pos) || pos < 1) return ""
        const actorName = topRoster[(pos - 1) % topRoster.length]
        return stashSentinel(makeIsolatedName({ name: actorName }, 0))
      },
      true
    )
  }
  if (result.includes("<entity_display_name>")) {
    const entityLabel = isEnLang ? "Zombie" : "Зомби"
    result = replaceOutsideTags(
      result,
      "<entity_display_name>",
      stashSentinel(makeIsolatedEntityName(entityLabel))
    )
  }
  if (result.includes("<argument:0>")) {
    const locMsg = bundle?.localizations?.[lang]?.message
    const vanillaLoc = isObj(locMsg) && isObj(locMsg.vanilla) ? (locMsg.vanilla as JsonRecord) : null
    const fmtPlayer =
      vanillaLoc && typeof vanillaLoc.format_player === "string" && vanillaLoc.format_player.trim()
        ? vanillaLoc.format_player
        : "<display_name>"
    const resolvedArg0 = fmtPlayer.includes("<display_name>")
      ? fmtPlayer.replaceAll("<display_name>", stashSentinel(makeIsolatedName(senderActor)))
      : fmtPlayer.replaceAll("<nickname>", senderActor.name).replaceAll("<player>", senderActor.name)
    result = replaceOutsideTags(result, "<argument:0>", resolvedArg0)
  }
  if (result.includes("<vanilla_entity>")) {
    const entityLabel = isEnLang ? "Zombie" : "Зомби"
    const locMsg = bundle?.localizations?.[lang]?.message
    const vanillaLoc = isObj(locMsg) && isObj(locMsg.vanilla) ? (locMsg.vanilla as JsonRecord) : null
    const fmtEntity =
      vanillaLoc && typeof vanillaLoc.format_entity === "string" && vanillaLoc.format_entity.trim()
        ? vanillaLoc.format_entity
        : "<display_name>"
    const isolatedEntity = makeIsolatedEntityName(entityLabel)
    let resolvedEntity = fmtEntity
      .replaceAll("<display_name>", isolatedEntity)
      .replaceAll("<name>", entityLabel)
      .replaceAll("<nickname>", entityLabel)
      .replaceAll("<player>", entityLabel)
    resolvedEntity = flattenHoverShowText(resolvedEntity, false)
    resolvedEntity = replaceCustomTag(resolvedEntity, ["sprite_or"], (_, args) =>
      resolveSpriteTag(args, true)
    )
    resolvedEntity = expandFColorTags(resolvedEntity, fcolors)
    resolvedEntity = closeOpenMiniMessageTags(resolvedEntity)
    result = replaceOutsideTags(
      result,
      "<vanilla_entity>",
      stashSentinel(resolvedEntity)
    )
  }

  result = result.replaceAll(
    "<lang:'<type>'>",
    "<lang:'entity.minecraft.zombie'>"
  )
  result = result.replaceAll("<atlas>", "gui")
  result = result.replaceAll("<sprite>", "icon/info")

  result = replaceCustomTag(result, ["replacement"], (_, args) => {
    let rawRep = resolveReplacementTag(args, bundle, lang, senderActor.name)
    if (!rawRep) return ""
    if (rawRep.includes("<display_name")) {
      rawRep = replaceCustomTag(
        rawRep,
        ["display_name"],
        (_, dnArgs) => {
          const idx = dnArgs[0] ? Number.parseInt(dnArgs[0], 10) : 0
          return makeIsolatedName(senderActor, Number.isNaN(idx) ? 0 : idx)
        },
        true
      )
    }
    if (rawRep.includes("<player>")) {
      rawRep = rawRep.replaceAll("<player>", senderActor.name)
    }
    if (rawRep.includes("<nickname>")) {
      rawRep = rawRep.replaceAll(
        "<nickname>",
        resolveNicknameForActor(senderActor, false)
      )
    }
    return stashSentinel(resolveNestedComponent(rawRep, senderActor.name))
  })

  result = resolveObjectTagsIn(result, senderActor.name)

  result = replaceCustomTag(result, ["padding"], (_, args) =>
    resolvePaddingTag(args, bundle, lang)
  )

  result = replaceCustomTag(result, ["animation"], (_, args) => {
    const animName = args[0]
    if (!animName) return ""
    const cfgFmt =
      bundle && isObj(bundle.message.format)
        ? (bundle.message.format as JsonRecord)
        : null
    const animCfg =
      cfgFmt && isObj(cfgFmt.animation) ? (cfgFmt.animation as JsonRecord) : null
    if (animCfg && animCfg.enable === false) return ""
    const animCfgEntry =
      animCfg &&
      isObj(animCfg.values) &&
      isObj((animCfg.values as JsonRecord)[animName])
        ? ((animCfg.values as JsonRecord)[animName] as JsonRecord)
        : null
    if (
      animCfgEntry &&
      typeof animCfgEntry.interval === "number" &&
      animCfgEntry.interval < 0
    ) {
      return ""
    }
    const isRawAnim = Boolean(animCfgEntry?.raw)
    const locMsg = bundle?.localizations?.[lang]?.message
    const locFmt = isObj(locMsg) ? locMsg.format : null
    const animObj = isObj(locFmt) ? locFmt.animation : null
    const vals =
      isObj(animObj) && isObj(animObj.values)
        ? (animObj.values as JsonRecord)
        : null
    const frames = vals ? vals[animName] : null
    if (Array.isArray(frames) && typeof frames[0] === "string") {
      if (isRawAnim) {
        return expandFColorTags(
          resolveObjectTagsIn(frames[0], senderActor.name),
          effectiveFColors,
          fcolorEnabled
        )
      }
      return stashSentinel(resolveNestedComponent(frames[0], senderActor.name))
    }
    return ""
  })

  result = resolveConditionTags(result, senderActor.name)

  result = replaceCustomTag(result, ["online"], (_, args) => {
    const onlineCfg =
      bundle && isObj(bundle.command) && isObj((bundle.command as JsonRecord).online)
        ? ((bundle.command as JsonRecord).online as JsonRecord)
        : null
    if (onlineCfg && onlineCfg.enable === false) return ""
    if (args.length === 0) return ""
    const mode = (args[0] ?? "").toLowerCase()
    const isFormatted = mode.endsWith("_formatted")
    const base = isFormatted ? mode.slice(0, -"_formatted".length) : mode
    if (isFormatted) {
      if (base === "first" || base === "last") return "2026.12.21 18:42:00"
      if (base === "total") return isEnLang ? "120h 40m" : "120ч 40м"
      if (base === "current" || base === "session") return isEnLang ? "2h 15m" : "2ч 15м"
      return isEnLang ? "12h 40m" : "12ч 40м"
    }
    if (base === "total") return "434400"
    if (base === "current" || base === "session") return "8100"
    if (base === "first" || base === "last") return "1797867720"
    return ""
  })

  result = result
    .replaceAll("<fading>", message)
    .replaceAll("<argument:1>", isEnLang ? "Zombie" : "Зомби")
    .replaceAll("<argument:2>", isEnLang ? "Diamond Sword" : "Алмазный меч")
    .replaceAll("<argument:3>", "16")
    .replaceAll("<argument:4>", "1")
    .replaceAll("<argument:5>", "world")
    .replaceAll("<argument:6>", "20")
    .replaceAll("<display_name>", senderActor.name)
    .replaceAll("<entity_display_name>", isEnLang ? "Zombie" : "Зомби")
    .replaceAll("<player>", senderActor.name)
    .replaceAll("<nickname>", senderActor.name)
    .replaceAll("<name>", senderActor.name)
    .replaceAll("<user_name>", senderActor.name)
    .replaceAll("<global_name>", senderActor.name)
    .replaceAll("<sender>", explicitSenderActor.name)
    .replaceAll("<receiver>", explicitReceiverActor.name)
    .replaceAll("<moderator>", moderatorActor.name)
    .replaceAll("<target>", targetActor.name)
    .replaceAll("<target_name>", targetActor.name)
    .replaceAll("<message>", message)
    .replaceAll("<message_1>", isEnLang ? "sample text" : "пример текста")
    .replaceAll("<final_message>", message)
    .replaceAll(
      "<reason>",
      ctx?.reason ||
        (isEnLang ? "Server rule violation" : "Нарушение правил сервера")
    )
    .replaceAll("<time>", isEnLang ? "3d 12h" : "3д 12ч")
    .replaceAll("<time_left>", isEnLang ? "2d 23h 45m" : "2д 23ч 45м")
    .replaceAll("<time_player>", timePlayerActor.name)
    .replaceAll("<current_time>", "18:42:15")
    .replaceAll("<timezone>", isEnLang ? "UTC" : "Europe/Moscow")
    .replaceAll("<date>", "2026.12.21 18:42:00")
    .replaceAll("<id>", "42")
    .replaceAll("<count>", "5")
    .replaceAll("<answer>", isEnLang ? "Definitely yes" : "Определённо да")
    .replaceAll("<answer_id>", "1")
    .replaceAll(
      "<answers>",
      isHytale
        ? isEnLang
          ? "<color:#fce303>| 12 => <color:#4eff52>Yes [+]</color><br><color:#fce303>| 4 => <color:#4eff52>No [+]</color>"
          : "<color:#fce303>| 12 => <color:#4eff52>За [+]</color><br><color:#fce303>| 4 => <color:#4eff52>Против [+]</color>"
        : isEnLang
          ? "<color:#fce303>│ 12 → <color:#4eff52>Yes [👍]</color><br><color:#fce303>│ 4 → <color:#4eff52>No [👍]</color>"
          : "<color:#fce303>│ 12 → <color:#4eff52>За [👍]</color><br><color:#fce303>│ 4 → <color:#4eff52>Против [👍]</color>"
    )
    .replaceAll("<number>", "6")
    .replaceAll("<percent>", "85")
    .replaceAll("<ping>", "24")
    .replaceAll("<tps>", "20.0")
    .replaceAll("<online>", "42")
    .replaceAll("<max_online>", "100")
    .replaceAll("<toponline>", isEnLang ? "TheFaser (120h)" : "TheFaser (120ч)")
    .replaceAll("<server>", "survival-1")
    .replaceAll("<players>", "TheFaser, vpllll, Realepi_Bars_")
    .replaceAll("<command>", "/unban Flectone")
    .replaceAll(
      "<correct_syntax>",
      isEnLang ? "ban <player> <time> <reason>" : "ban <игрок> <время> <причина>"
    )
    .replaceAll("<current_page>", "2")
    .replaceAll("<last_page>", "3")
    .replaceAll("<prev_page>", "1")
    .replaceAll("<next_page>", "3")
    .replaceAll("<url>", "https://flectone.net")
    .replaceAll("<urls>", "https://flectone.net")
    .replaceAll("<country>", isEnLang ? "United States" : "Россия")
    .replaceAll("<region_name>", isEnLang ? "California" : "Московская область")
    .replaceAll("<city>", isEnLang ? "Los Angeles" : "Москва")
    .replaceAll("<ip>", "127.0.0.1")
    .replaceAll("<port>", "25565")
    .replaceAll("<domain>", "play.flectone.net")
    .replaceAll("<mobile>", isEnLang ? "No" : "Нет")
    .replaceAll("<proxy>", isEnLang ? "No" : "Нет")
    .replaceAll("<hosting>", isEnLang ? "No" : "Нет")
    .replaceAll("<query>", "127.0.0.1")
    .replaceAll("<world>", resolvedWorldTag)
    .replaceAll("<world_prefix>", resolvedWorldTag)
    .replaceAll("<result>", isEnLang ? "Heads" : "Орёл")
    .replaceAll("<value>", "100")
    .replaceAll("<score>", "150")
    .replaceAll("<sum>", "12")
    .replaceAll("<seed>", "-482910472819")
    .replaceAll("<status>", isEnLang ? "Online" : "Онлайн")
    .replaceAll("<status_color>", "<color:#55FF55>")
    .replaceAll("<remaining>", "2")
    .replaceAll("<limit>", "3")
    .replaceAll("<chat>", isEnLang ? "Global" : "Глобальный")
    .replaceAll("<language>", isEnLang ? "en_us" : "ru_ru")
    .replaceAll("<current_version>", "1.16.0")
    .replaceAll("<latest_version>", "1.16.1")
    .replaceAll("<hp>", "20")
    .replaceAll("<food>", "20")
    .replaceAll("<armor>", "16")
    .replaceAll("<attack>", "7")
    .replaceAll("<exp>", "30")
    .replaceAll("<x>", "128")
    .replaceAll("<y>", "64")
    .replaceAll("<z>", "-256")
    .replaceAll("<uuid>", "550e8400-e29b-41d4-a716-446655440000")
    .replaceAll("<title>", isEnLang ? "Poll" : "Голосование")
    .replaceAll("<type>", "CHAT")
    .replaceAll("<category>", "MASTER")
    .replaceAll("<action>", isEnLang ? "created" : "создал")
    .replaceAll("<move>", "X")
    .replaceAll("<current_move>", "X")
    .replaceAll("<last_move>", "O")
    .replaceAll("<sender_move>", isEnLang ? "Rock" : "Камень")
    .replaceAll("<receiver_move>", isEnLang ? "Scissors" : "Ножницы")
    .replaceAll("<symbol>", isHytale ? "*" : "★")
    .replaceAll("<symbols>", isHytale ? "---" : "★ ☆ ✦")
    .replaceAll("<raiders>", "4")
    .replaceAll("<sessions>", "12")
    .replaceAll("<row>", "1")
    .replaceAll("<column>", "2")
    .replaceAll("<line>", "1")
    .replaceAll("<file>", "message.yml")
    .replaceAll("<field>", "chat")
    .replaceAll("<error>", isEnLang ? "Format error" : "Ошибка формата")
    .replaceAll("<exception>", "InvalidArgumentException")
    .replaceAll("<input>", "/fp reload")
    .replaceAll(
      "<swear>",
      (() => {
        const fmtCfg =
          bundle && isObj(bundle.message.format)
            ? (bundle.message.format as JsonRecord)
            : null
        const modCfg =
          fmtCfg && isObj(fmtCfg.moderation)
            ? (fmtCfg.moderation as JsonRecord)
            : null
        const swCfg =
          modCfg && isObj(modCfg.swear) ? (modCfg.swear as JsonRecord) : null
        if (swCfg && swCfg.enable === false) return ""
        const locMsg =
          activeLocRoot && isObj(activeLocRoot.message)
            ? (activeLocRoot.message as JsonRecord)
            : null
        const locFmt =
          locMsg && isObj(locMsg.format) ? (locMsg.format as JsonRecord) : null
        const locMod =
          locFmt && isObj(locFmt.moderation)
            ? (locFmt.moderation as JsonRecord)
            : null
        const locSw =
          locMod && isObj(locMod.swear) ? (locMod.swear as JsonRecord) : null
        const sym =
          locSw && typeof locSw.symbol === "string" && locSw.symbol.length > 0
            ? locSw.symbol
            : "*"
        return sym.repeat(4)
      })()
    )
    .replaceAll("<mute>", "")
    .replaceAll("<mute_suffix>", "")
    .replaceAll("<flag>", isEnLang ? "EN" : "RU")
    .replaceAll(
      "<pixels>",
      isHytale
        ? isEnLang
          ? "[Image preview]"
          : "[Превью изображения]"
        : isEnLang
          ? "■■■ (Image preview)"
          : "■■■ (Превью изображения)"
    )
    .replaceAll("<prefix>", "")
    .replaceAll("<suffix>", "")
    .replaceAll("<vault_prefix>", "")
    .replaceAll("<vault_suffix>", "")
    .replaceAll("<afk>", "")
    .replaceAll("<stream>", "")
    .replaceAll("<stream_prefix>", "")
    .replaceAll("<delete>", "")
    .replaceAll("<translation>", "")
    .replaceAll("<translate>", "")
    .replaceAll("<reply>", "")
    .replaceAll("<constant>", "")
    .replaceAll("<reply_user>", "vpllll")
    .replaceAll("<reply_message>", isEnLang ? "Hello!" : "Привет!")
    .replaceAll("<afk_suffix>", "")
    .replaceAll("<answer_key>", isEnLang ? "Yes" : "За")
    .replaceAll("<answer_value>", "12")
    .replaceAll("<command_banlist>", "/banlist")
    .replaceAll("<command_mutelist>", "/mutelist")
    .replaceAll("<command_warnlist>", "/warnlist")
    .replaceAll("<command_whitelist>", "/whitelist")
    .replaceAll("<command_online>", "/online")
    .replaceAll("<command_geolocate>", "/geolocate")

  if (result.includes("<url:")) {
    result = result.replace(
      /<url:((?:"[^"]*"|'[^']*'|[^>])+)>([\s\S]*?)<\/url>/gi,
      (_, rawHref: string, inner: string) => {
        const href = rawHref.trim().replace(/^['"]|['"]$/g, "")
        return `<click:open_url:"${href}">${inner}</click>`
      }
    )
    result = result.replace(
      /<url:((?:"[^"]*"|'[^']*'|[^>])+)>/gi,
      (_, rawHref: string) => {
        const href = rawHref.trim().replace(/^['"]|['"]$/g, "")
        return `<click:open_url:"${href}"><u>${href}</u></click>`
      }
    )
  }

  if (result.includes("<image:")) {
    const imgTooltip = isHytale
      ? isEnLang
        ? "[Image preview]"
        : "[Превью изображения]"
      : isEnLang
        ? "■■■ (Image preview)"
        : "■■■ (Превью изображения)"
    result = result.replace(
      /<image:(?:"[^"]*"|'[^']*'|[^>])*>([\s\S]*?)<\/image>/gi,
      (_, inner: string) => `<hover:show_text:"<fcolor:2>${imgTooltip}">${inner}</hover>`
    )
  }

  result = applyCustomTagPlaceholders(result)
  result = resolvePapiPlaceholders(
    result,
    senderActor.name,
    isEnLang,
    effectiveFColors,
    (condName) => evalSingleCondition(condName, senderActor.name)
  )
  result = applyCustomTagPlaceholders(result)
  if (convertLegacyEnabled) {
    result = convertLegacyColorCodes(result)
  }
  result = flattenHoverShowText(result, false)
  result = expandFColorTags(result, effectiveFColors, fcolorEnabled)

  if (sentinels.length > 0) {
    result = result.replace(/\uE100(\d+)\uE101/g, (_, idxStr: string) => {
      const idx = Number.parseInt(idxStr, 10)
      return sentinels[idx] ?? ""
    })
  }

  return stripUnmatchedClosingTags(normalizeUnquotedEventTags(result))
}

export function resolvePlainFlectoneText(
  raw: string,
  fcolors: Record<string, string>,
  bundle?: PulseConfigBundle,
  lang: string = "ru_ru"
): string {
  const resolved = resolveFlectoneMiniMessage(raw, fcolors, { bundle, lang })
  return resolved.replaceAll("<br>", "\n").replace(/<[^>]+>/g, "").trim()
}

export function formatTicksHuman(
  ticks: number,
  locale: "ru" | "en" = "ru"
): string {
  const isEn = locale === "en"
  if (ticks > 0 && ticks < 20) {
    return `${Math.round(ticks * 50)} ${isEn ? "ms" : "мс"}`
  }
  const totalSec = Math.round(ticks / 20)
  if (totalSec < 60) return `${totalSec} ${isEn ? "sec" : "сек"}`
  const mins = Math.floor(totalSec / 60)
  const secs = totalSec % 60
  if (secs === 0) return `${mins} ${isEn ? "min" : "мин"}`
  return isEn ? `${mins} min ${secs} sec` : `${mins} мин ${secs} сек`
}
