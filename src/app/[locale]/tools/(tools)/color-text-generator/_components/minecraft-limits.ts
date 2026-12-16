import type { TextFormat } from "./legacy-format"
import type { PreviewMode } from "./previews"

export interface PreviewLimitRule {
  maxLines?: number
  maxWidthPx?: number
  fontSizePx?: number
  maxChars?: number
  wrap?: boolean
}

export const PREVIEW_LIMITS: Partial<Record<PreviewMode, PreviewLimitRule>> = {
  Sign: {
    maxLines: 4,
    maxWidthPx: 288,
    fontSizePx: 28,
    wrap: false,
  },
  Book: {
    maxLines: 14,
    maxWidthPx: 234,
    fontSizePx: 16,
    wrap: true,
  },
  Motd: {
    maxLines: 2,
    maxWidthPx: 692,
    fontSizePx: 26,
    wrap: true,
  },
  Nickname: {
    maxLines: 1,
    maxChars: 16,
    wrap: false,
  },
}

const CHAR_WIDTH_RATIO_NARROW = new Set([
  ".",
  ",",
  ":",
  ";",
  "!",
  "'",
  "|",
  "i",
  "¡",
])
const CHAR_WIDTH_RATIO_SLIM = new Set(["l", "`", "’", "‘"])
const CHAR_WIDTH_RATIO_MEDIUM = new Set([
  " ",
  "I",
  "t",
  "[",
  "]",
  "(",
  ")",
  "{",
  "}",
  '"',
  "*",
])
const CHAR_WIDTH_RATIO_WIDE = new Set([
  "ы",
  "Ы",
  "ж",
  "Ж",
  "ш",
  "Ш",
  "щ",
  "Щ",
  "ю",
  "Ю",
  "ф",
  "Ф",
  "м",
  "М",
  "W",
  "M",
  "@",
  "~",
])

let measureCtx: CanvasRenderingContext2D | null = null
const widthCache = new Map<string, number>()

export function clearFontMeasureCache() {
  widthCache.clear()
}

function getMeasureContext(): CanvasRenderingContext2D | null {
  if (typeof document === "undefined") return null
  if (!measureCtx) {
    const canvas = document.createElement("canvas")
    measureCtx = canvas.getContext("2d")
  }
  return measureCtx
}

export function measureMinecraftCharPx(
  ch: string,
  fontSizePx: number,
  bold = false
): number {
  const ctx = getMeasureContext()
  if (ctx) {
    const family = bold ? "MinecraftBold" : "Minecraft"
    const key = `${family}:${fontSizePx}:${ch}`
    const cached = widthCache.get(key)
    if (cached !== undefined) return cached

    ctx.font = `${fontSizePx}px ${family}, monospace`
    const measured = ctx.measureText(ch).width
    widthCache.set(key, measured)
    return measured
  }

  let ratio: number
  if (CHAR_WIDTH_RATIO_NARROW.has(ch)) ratio = 0.25
  else if (CHAR_WIDTH_RATIO_SLIM.has(ch)) ratio = 0.375
  else if (CHAR_WIDTH_RATIO_MEDIUM.has(ch)) ratio = 0.5
  else if (CHAR_WIDTH_RATIO_WIDE.has(ch)) ratio = 0.85
  else ratio = 0.72

  return fontSizePx * (bold && ch !== " " ? ratio + 0.1 : ratio)
}

function findTagEnd(input: string, openIdx: number): number {
  let quote: "'" | '"' | null = null
  for (let i = openIdx + 1; i < input.length; i++) {
    const ch = input[i]
    if (quote) {
      if (ch === "\\" && i + 1 < input.length) {
        i++
        continue
      }
      if (ch === quote) {
        quote = null
      }
      continue
    }
    if (ch === "'" || ch === '"') {
      quote = ch
      continue
    }
    if (ch === ">") {
      return i
    }
    if (ch === "<") {
      return -1
    }
  }
  return -1
}

type Token =
  | {
      kind: "tag"
      raw: string
      tagName?: string
      isClosing?: boolean
      boldDelta?: boolean | "reset"
      isInlineObject?: boolean
    }
  | { kind: "newline"; raw: string }
  | { kind: "char"; raw: string }

function tokenize(input: string, format: TextFormat): Token[] {
  const tokens: Token[] = []
  let i = 0

  while (i < input.length) {
    const ch = input[i]

    if (ch === "\n") {
      tokens.push({ kind: "newline", raw: "\n" })
      i++
      continue
    }

    if (format === "legacy") {
      if ((ch === "&" || ch === "§") && i + 1 < input.length) {
        const next = input[i + 1]
        const lower = next.toLowerCase()

        if (lower === "x" && i + 13 < input.length) {
          let valid = true
          for (let step = 0; step < 6; step++) {
            const p = input[i + 2 + step * 2]
            const d = input[i + 3 + step * 2]
            if ((p !== "&" && p !== "§") || !/^[0-9a-fA-F]$/.test(d)) {
              valid = false
              break
            }
          }
          if (valid) {
            tokens.push({
              kind: "tag",
              raw: input.slice(i, i + 14),
              boldDelta: "reset",
            })
            i += 14
            continue
          }
        }

        if (next === "#" && i + 7 < input.length) {
          const hex = input.slice(i + 2, i + 8)
          if (/^[0-9a-fA-F]{6}$/.test(hex)) {
            tokens.push({
              kind: "tag",
              raw: input.slice(i, i + 8),
              boldDelta: "reset",
            })
            i += 8
            continue
          }
        }

        if (/^[0-9a-f]$/.test(lower) || lower === "r") {
          tokens.push({
            kind: "tag",
            raw: input.slice(i, i + 2),
            boldDelta: "reset",
          })
          i += 2
          continue
        }

        if (/^[klmno]$/.test(lower)) {
          tokens.push({
            kind: "tag",
            raw: input.slice(i, i + 2),
            boldDelta: lower === "l" ? true : undefined,
          })
          i += 2
          continue
        }
      }

      tokens.push({ kind: "char", raw: ch })
      i++
      continue
    }

    if (ch === "\\" && i + 1 < input.length && input[i + 1] === "<") {
      tokens.push({ kind: "char", raw: "\\<" })
      i += 2
      continue
    }

    if (ch === "<") {
      const closeIdx = findTagEnd(input, i)
      if (closeIdx !== -1) {
        const rawTag = input.slice(i, closeIdx + 1)
        const inner = input
          .slice(i + 1, closeIdx)
          .trim()
          .toLowerCase()
        const isClosing = inner.startsWith("/")
        const tagName = (isClosing ? inner.slice(1) : inner).split(":")[0]

        if (inner === "newline" || inner === "br") {
          tokens.push({ kind: "newline", raw: rawTag })
        } else if (inner === "bold" || inner === "b") {
          tokens.push({ kind: "tag", raw: rawTag, tagName, boldDelta: true })
        } else if (
          inner === "/bold" ||
          inner === "/b" ||
          inner === "!bold" ||
          inner === "!b" ||
          inner === "reset"
        ) {
          tokens.push({
            kind: "tag",
            raw: rawTag,
            tagName,
            isClosing,
            boldDelta: false,
          })
        } else if (
          inner.startsWith("sprite:") ||
          inner === "head" ||
          inner.startsWith("head:")
        ) {
          tokens.push({ kind: "tag", raw: rawTag, isInlineObject: true })
        } else {
          tokens.push({ kind: "tag", raw: rawTag, tagName, isClosing })
        }

        i = closeIdx + 1
        continue
      }
    }

    tokens.push({ kind: "char", raw: ch })
    i++
  }

  return tokens
}

export interface PreviewLimitResult {
  text: string
  lineCount: number
  maxLines?: number
  maxChars?: number
  visibleChars: number
  truncated: boolean
}

export function applyPreviewLimits(
  input: string,
  format: TextFormat,
  mode: PreviewMode
): PreviewLimitResult {
  const rule = PREVIEW_LIMITS[mode]

  if (!rule || !input) {
    const lineCount = input ? input.split("\n").length : 0
    return {
      text: input,
      lineCount,
      maxLines: rule?.maxLines,
      maxChars: rule?.maxChars,
      visibleChars: 0,
      truncated: false,
    }
  }

  const tokens = tokenize(input, format)
  const maxLines = rule.maxLines ?? Number.POSITIVE_INFINITY
  const maxWidthPx = rule.maxWidthPx ?? Number.POSITIVE_INFINITY
  const fontSizePx = rule.fontSizePx ?? 20
  const maxChars = rule.maxChars ?? Number.POSITIVE_INFINITY
  const wrap = rule.wrap ?? false

  let out = ""
  let lineIndex = 0
  let lineWidth = 0
  let visibleChars = 0
  let bold = false
  let truncated = false
  let lineClipped = false
  const openTags: string[] = []

  for (const token of tokens) {
    if (token.kind === "tag") {
      if (token.boldDelta === true) bold = true
      else if (token.boldDelta === false || token.boldDelta === "reset")
        bold = false

      if (token.isInlineObject) {
        const objWidth = fontSizePx
        if (lineIndex >= maxLines || visibleChars >= maxChars) {
          truncated = true
          continue
        }
        if (lineWidth + objWidth > maxWidthPx) {
          if (wrap && lineIndex + 1 < maxLines) {
            out += "\n"
            lineIndex++
            lineWidth = 0
          } else {
            truncated = true
            lineClipped = true
            continue
          }
        }
        if (!lineClipped) {
          out += token.raw
          lineWidth += objWidth
          visibleChars++
        }
      } else if (token.isClosing && token.tagName) {
        const idx = openTags.lastIndexOf(token.tagName)
        if (idx !== -1) {
          openTags.splice(idx, 1)
          out += token.raw
        }
      } else {
        const reachedHardLimit =
          lineIndex >= maxLines || visibleChars >= maxChars
        if (!reachedHardLimit) {
          if (token.tagName && token.tagName !== "reset") {
            openTags.push(token.tagName)
          } else if (token.tagName === "reset") {
            openTags.length = 0
          }
          out += token.raw
        }
      }
      continue
    }

    if (token.kind === "newline") {
      if (lineIndex + 1 >= maxLines) {
        truncated = true
        lineIndex = maxLines
        lineClipped = true
        continue
      }
      out += token.raw
      lineIndex++
      lineWidth = 0
      lineClipped = false
      continue
    }

    if (lineIndex >= maxLines || visibleChars >= maxChars) {
      truncated = true
      continue
    }

    const displayChar = token.raw === "\\<" ? "<" : token.raw
    const charW = measureMinecraftCharPx(displayChar, fontSizePx, bold)

    if (lineClipped) {
      truncated = true
      continue
    }

    if (lineWidth + charW > maxWidthPx) {
      if (wrap) {
        if (lineIndex + 1 >= maxLines) {
          truncated = true
          lineIndex = maxLines
          lineClipped = true
          continue
        }
        out += "\n"
        lineIndex++
        lineWidth = 0
      } else {
        truncated = true
        lineClipped = true
        continue
      }
    }

    out += token.raw
    lineWidth += charW
    visibleChars++
  }

  return {
    text: out,
    lineCount: Math.min(lineIndex + 1, maxLines),
    maxLines: rule.maxLines,
    maxChars: rule.maxChars,
    visibleChars,
    truncated,
  }
}
