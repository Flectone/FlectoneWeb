export type TextFormat = "minimessage" | "legacy"

export const LEGACY_COLOR_CODES: Record<string, string> = {
  "0": "black",
  "1": "dark_blue",
  "2": "dark_green",
  "3": "dark_aqua",
  "4": "dark_red",
  "5": "dark_purple",
  "6": "gold",
  "7": "gray",
  "8": "dark_gray",
  "9": "blue",
  a: "green",
  b: "aqua",
  c: "red",
  d: "light_purple",
  e: "yellow",
  f: "white",
}

const MM_COLOR_TO_LEGACY: Record<string, string> = {
  black: "0",
  dark_blue: "1",
  dark_green: "2",
  dark_aqua: "3",
  dark_red: "4",
  dark_purple: "5",
  gold: "6",
  gray: "7",
  grey: "7",
  dark_gray: "8",
  dark_grey: "8",
  blue: "9",
  green: "a",
  aqua: "b",
  red: "c",
  light_purple: "d",
  yellow: "e",
  white: "f",
}

const LEGACY_DECORATION_CODES: Record<string, string> = {
  k: "obfuscated",
  l: "bold",
  m: "strikethrough",
  n: "underlined",
  o: "italic",
}

const LEGACY_DECORATION_SHORT_TAGS: Record<string, string> = {
  k: "obf",
  l: "bold",
  m: "st",
  n: "u",
  o: "i",
}

const MM_DECORATION_TO_LEGACY: Record<string, string> = {
  obfuscated: "k",
  obf: "k",
  bold: "l",
  b: "l",
  strikethrough: "m",
  st: "m",
  s: "m",
  underlined: "n",
  u: "n",
  italic: "o",
  i: "o",
  em: "o",
}

export function legacyToMiniMessage(input: string): string {
  if (!input) return ""

  let result = ""
  let i = 0

  while (i < input.length) {
    const ch = input[i]

    if ((ch === "&" || ch === "§") && i + 1 < input.length) {
      const next = input[i + 1]
      const lower = next.toLowerCase()

      if (lower === "x" && i + 13 < input.length) {
        let hex = ""
        let valid = true

        for (let step = 0; step < 6; step++) {
          const prefix = input[i + 2 + step * 2]
          const digit = input[i + 3 + step * 2]

          if (
            (prefix !== "&" && prefix !== "§") ||
            !/^[0-9a-fA-F]$/.test(digit)
          ) {
            valid = false
            break
          }

          hex += digit
        }

        if (valid) {
          result += `<reset><#${hex.toLowerCase()}>`
          i += 14
          continue
        }
      }

      if (next === "#" && i + 7 < input.length) {
        const hex = input.slice(i + 2, i + 8)
        if (/^[0-9a-fA-F]{6}$/.test(hex)) {
          result += `<reset><#${hex.toLowerCase()}>`
          i += 8
          continue
        }
      }

      if (lower in LEGACY_COLOR_CODES) {
        result += `<reset><${LEGACY_COLOR_CODES[lower]}>`
        i += 2
        continue
      }

      if (lower in LEGACY_DECORATION_CODES) {
        result += `<${LEGACY_DECORATION_CODES[lower]}>`
        i += 2
        continue
      }

      if (lower === "r") {
        result += "<reset>"
        i += 2
        continue
      }
    }

    if (ch === "<") {
      result += "\\<"
    } else if (ch === "\\") {
      result += "\\\\"
    } else {
      result += ch
    }

    i++
  }

  return result
}

export function convertLegacyToMiniMessage(input: string): string {
  if (!input) return ""

  let result = ""
  let i = 0

  while (i < input.length) {
    const ch = input[i]

    if ((ch === "&" || ch === "§") && i + 1 < input.length) {
      const next = input[i + 1]
      const lower = next.toLowerCase()

      if (lower === "x" && i + 13 < input.length) {
        let hex = ""
        let valid = true

        for (let step = 0; step < 6; step++) {
          const prefix = input[i + 2 + step * 2]
          const digit = input[i + 3 + step * 2]

          if (
            (prefix !== "&" && prefix !== "§") ||
            !/^[0-9a-fA-F]$/.test(digit)
          ) {
            valid = false
            break
          }

          hex += digit
        }

        if (valid) {
          result += `<#${hex.toLowerCase()}>`
          i += 14
          continue
        }
      }

      if (next === "#" && i + 7 < input.length) {
        const hex = input.slice(i + 2, i + 8)
        if (/^[0-9a-fA-F]{6}$/.test(hex)) {
          result += `<#${hex.toLowerCase()}>`
          i += 8
          continue
        }
      }

      if (lower in LEGACY_COLOR_CODES) {
        result += `<${LEGACY_COLOR_CODES[lower]}>`
        i += 2
        continue
      }

      if (lower in LEGACY_DECORATION_SHORT_TAGS) {
        result += `<${LEGACY_DECORATION_SHORT_TAGS[lower]}>`
        i += 2
        continue
      }

      if (lower === "r") {
        result += "<reset>"
        i += 2
        continue
      }
    }

    result += ch
    i++
  }

  return result
}

function isConvertibleClosingTag(inner: string): boolean {
  const lower = inner.toLowerCase()
  return (
    lower === "color" ||
    lower === "c" ||
    lower === "colour" ||
    lower in MM_COLOR_TO_LEGACY ||
    lower in MM_DECORATION_TO_LEGACY ||
    /^#[0-9a-f]{6}$/.test(lower)
  )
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

export function convertMiniMessageToLegacy(input: string): string {
  if (!input) return ""

  let result = ""
  let i = 0

  while (i < input.length) {
    if (input[i] !== "<") {
      result += input[i]
      i++
      continue
    }

    const closeIdx = findTagEnd(input, i)
    if (closeIdx === -1) {
      result += input[i]
      i++
      continue
    }

    const fullTag = input.slice(i, closeIdx + 1)
    const raw = input.slice(i + 1, closeIdx).trim()
    const lower = raw.toLowerCase()
    i = closeIdx + 1

    if (lower.startsWith("/")) {
      const closingName = lower.slice(1)
      if (isConvertibleClosingTag(closingName)) {
        if (!result.endsWith("&r")) {
          result += "&r"
        }
      } else {
        result += fullTag
      }
      continue
    }

    if (lower === "reset") {
      result += "&r"
      continue
    }

    if (lower === "newline" || lower === "br") {
      result += "\n"
      continue
    }

    if (lower in MM_COLOR_TO_LEGACY) {
      result += `&${MM_COLOR_TO_LEGACY[lower]}`
      continue
    }

    if (/^#[0-9a-f]{6}$/.test(lower)) {
      result += `&${lower}`
      continue
    }

    const colorMatch = /^(?:color|c|colour):(.+)$/.exec(lower)
    if (colorMatch) {
      const colorArg = colorMatch[1].trim()
      if (colorArg in MM_COLOR_TO_LEGACY) {
        result += `&${MM_COLOR_TO_LEGACY[colorArg]}`
        continue
      }
      if (/^#[0-9a-f]{6}$/.test(colorArg)) {
        result += `&${colorArg}`
        continue
      }
    }

    if (lower in MM_DECORATION_TO_LEGACY) {
      result += `&${MM_DECORATION_TO_LEGACY[lower]}`
      continue
    }

    result += fullTag
  }

  return result
}
