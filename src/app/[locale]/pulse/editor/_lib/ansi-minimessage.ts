import { type Component, MiniMessage, type Style, TextDecoration } from "minimessage-js"

export interface ParsedAnsiStyle {
  hex: string | null
  bold: boolean
  italic: boolean
  underlined: boolean
  strikethrough: boolean
}

export interface AnsiTextSegment {
  text: string
  style: ParsedAnsiStyle
}

const ANSI_16_TO_HEX: Record<number, string> = {
  30: "#555555",
  31: "#FF5555",
  32: "#55FF55",
  33: "#FFFF55",
  34: "#5555FF",
  35: "#FF55FF",
  36: "#55FFFF",
  37: "#D4D4D4",
  90: "#7F7F7F",
  91: "#FF6E6E",
  92: "#69FF94",
  93: "#FFFFA5",
  94: "#6BB6FF",
  95: "#FF92DF",
  96: "#A4FFFF",
  97: "#FFFFFF",
}

const mmParser = MiniMessage.miniMessage()

function byteToHex(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, "0")
    .toUpperCase()
}

export function rgbToHex(r: number, g: number, b: number): string {
  return `#${byteToHex(r)}${byteToHex(g)}${byteToHex(b)}`
}

function ansi256ToHex(idx: number): string {
  if (idx < 0 || idx > 255) return "#FFFFFF"
  if (idx < 16) {
    const code = idx < 8 ? 30 + idx : 90 + (idx - 8)
    return ANSI_16_TO_HEX[code] ?? "#FFFFFF"
  }
  if (idx >= 232) {
    const v = 8 + (idx - 232) * 10
    return rgbToHex(v, v, v)
  }
  const c = idx - 16
  const levels = [0, 95, 135, 175, 215, 255]
  const r = levels[Math.floor(c / 36) % 6]
  const g = levels[Math.floor(c / 6) % 6]
  const b = levels[c % 6]
  return rgbToHex(r, g, b)
}

export function hexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, "")
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    const n = Number.parseInt(clean, 16)
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  }
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    const r = Number.parseInt(clean[0] + clean[0], 16)
    const g = Number.parseInt(clean[1] + clean[1], 16)
    const b = Number.parseInt(clean[2] + clean[2], 16)
    return [r, g, b]
  }
  return null
}

function normalizeAnsiEscapes(raw: string): string {
  return raw
    .replaceAll("\\e[", "\u001b[")
    .replaceAll("\\033[", "\u001b[")
    .replaceAll("\\u001b[", "\u001b[")
    .replaceAll("\\x1b[", "\u001b[")
}

function applyAnsiSgr(style: ParsedAnsiStyle, rawParams: string): void {
  if (!rawParams) {
    style.hex = null
    style.bold = false
    style.italic = false
    style.underlined = false
    style.strikethrough = false
    return
  }
  const params = rawParams.split(";").map((s) => (s === "" ? 0 : Number.parseInt(s, 10)))
  for (let i = 0; i < params.length; i++) {
    const code = params[i]
    if (Number.isNaN(code)) continue
    if (code === 0) {
      style.hex = null
      style.bold = false
      style.italic = false
      style.underlined = false
      style.strikethrough = false
    } else if (code === 1) {
      style.bold = true
    } else if (code === 22) {
      style.bold = false
    } else if (code === 3) {
      style.italic = true
    } else if (code === 23) {
      style.italic = false
    } else if (code === 4) {
      style.underlined = true
    } else if (code === 24) {
      style.underlined = false
    } else if (code === 9) {
      style.strikethrough = true
    } else if (code === 29) {
      style.strikethrough = false
    } else if (code === 39) {
      style.hex = null
    } else if (code === 38 && params[i + 1] === 2 && i + 4 < params.length) {
      style.hex = rgbToHex(params[i + 2], params[i + 3], params[i + 4])
      i += 4
    } else if (code === 38 && params[i + 1] === 5 && i + 2 < params.length) {
      style.hex = ansi256ToHex(params[i + 2])
      i += 2
    } else if (ANSI_16_TO_HEX[code]) {
      style.hex = ANSI_16_TO_HEX[code]
    }
  }
}

export function parseAnsiStyle(raw: string): ParsedAnsiStyle {
  const out: ParsedAnsiStyle = {
    hex: null,
    bold: false,
    italic: false,
    underlined: false,
    strikethrough: false,
  }
  if (!raw) return out

  const normalized = normalizeAnsiEscapes(raw)
  const sgrMatches = normalized.matchAll(/\u001b\[([0-9;]*)m/g)
  for (const m of sgrMatches) {
    applyAnsiSgr(out, m[1] ?? "")
  }

  return out
}

export function parseAnsiSegments(raw: string): AnsiTextSegment[] {
  if (!raw) return []
  const normalized = normalizeAnsiEscapes(raw)
  const style: ParsedAnsiStyle = {
    hex: null,
    bold: false,
    italic: false,
    underlined: false,
    strikethrough: false,
  }
  const segments: AnsiTextSegment[] = []
  const regex = /\u001b\[([0-9;]*)m/g
  let lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = regex.exec(normalized)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        text: normalized.slice(lastIndex, match.index),
        style: { ...style },
      })
    }
    applyAnsiSgr(style, match[1] ?? "")
    lastIndex = match.index + match[0].length
  }
  if (lastIndex < normalized.length) {
    segments.push({
      text: normalized.slice(lastIndex),
      style: { ...style },
    })
  }
  return segments
}

export function styleToAnsi(style: ParsedAnsiStyle): string {
  const codes: string[] = []
  if (style.bold) codes.push("1")
  if (style.italic) codes.push("3")
  if (style.underlined) codes.push("4")
  if (style.strikethrough) codes.push("9")
  if (style.hex) {
    const rgb = hexToRgb(style.hex)
    if (rgb) {
      codes.push(`38;2;${rgb[0]};${rgb[1]};${rgb[2]}`)
    }
  }
  if (codes.length === 0) return ""
  return `\u001b[${codes.join(";")}m`
}

export function styleToMiniMessage(style: ParsedAnsiStyle): string {
  const tags: string[] = []
  if (style.bold) tags.push("<bold>")
  if (style.italic) tags.push("<italic>")
  if (style.underlined) tags.push("<underlined>")
  if (style.strikethrough) tags.push("<strikethrough>")
  if (style.hex) tags.push(`<${style.hex.toUpperCase()}>`)
  return tags.join("")
}

function findSentinelStyle(
  comp: Component,
  inherited: Style | null
): Style | null {
  const merged = inherited ? comp.style().merge(inherited) : comp.style()
  if (comp.type === "text" && comp.content().includes("\u200B")) {
    return merged
  }
  for (const child of comp.children()) {
    const found = findSentinelStyle(child, merged)
    if (found) return found
  }
  return null
}

export function miniMessageToAnsi(
  rawInput: string
): { ansi: string; style: ParsedAnsiStyle } | null {
  const trimmed = rawInput.trim()
  if (!trimmed) {
    const empty: ParsedAnsiStyle = {
      hex: null,
      bold: false,
      italic: false,
      underlined: false,
      strikethrough: false,
    }
    return { ansi: "", style: empty }
  }

  const mmSource = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/.test(trimmed)
    ? `<${trimmed}>`
    : trimmed

  try {
    const comp = mmParser.deserialize(`${mmSource}\u200B`)
    const resolved = findSentinelStyle(comp, null)
    if (!resolved) return null

    const tc = resolved.color()
    const style: ParsedAnsiStyle = {
      hex: tc ? tc.asHexString().toUpperCase() : null,
      bold: resolved.hasDecoration(TextDecoration.BOLD),
      italic: resolved.hasDecoration(TextDecoration.ITALIC),
      underlined: resolved.hasDecoration(TextDecoration.UNDERLINED),
      strikethrough: resolved.hasDecoration(TextDecoration.STRIKETHROUGH),
    }

    if (
      !style.hex &&
      !style.bold &&
      !style.italic &&
      !style.underlined &&
      !style.strikethrough
    ) {
      return null
    }

    return { ansi: styleToAnsi(style), style }
  } catch {
    return null
  }
}

export function formatAnsiReadable(ansi: string): string {
  return ansi.replaceAll("\u001b", "\\e")
}

export function ansiStyleToCss(style: ParsedAnsiStyle): {
  color?: string
  fontWeight?: number
  fontStyle?: "italic"
  textDecoration?: string
} {
  const deco: string[] = []
  if (style.underlined) deco.push("underline")
  if (style.strikethrough) deco.push("line-through")
  return {
    color: style.hex ?? "#E6EDF3",
    fontWeight: style.bold ? 700 : undefined,
    fontStyle: style.italic ? "italic" : undefined,
    textDecoration: deco.length > 0 ? deco.join(" ") : undefined,
  }
}
