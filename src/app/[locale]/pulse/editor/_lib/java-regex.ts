export type JavaRegexMatchMode = "find" | "matches"

interface CompiledJavaRegex {
  regex: RegExp | null
  error: string | null
  javaFlags: string[]
  matchMode: JavaRegexMatchMode
}

const JAVA_POSIX_MAP: Record<string, string> = {
  Lower: "a-z",
  Upper: "A-Z",
  ASCII: "\\x00-\\x7F",
  Alpha: "a-zA-Z",
  Digit: "0-9",
  Alnum: "a-zA-Z0-9",
  Punct: "!\"#$%&'()*+,\\-./:;<=>?@\\[\\\\\\]^_`{|}~",
  Graph: "\\x21-\\x7E",
  Print: "\\x20-\\x7E",
  Blank: " \\t",
  Cntrl: "\\x00-\\x1F\\x7F",
  XDigit: "0-9a-fA-F",
  Space: " \\t\\n\\x0B\\f\\r",
  javaLowerCase: "\\p{Ll}",
  javaUpperCase: "\\p{Lu}",
  javaWhitespace: "\\s",
  javaMirrored: "\\p{Bidi_Mirrored}",
}

const JS_VALID_SYNTAX_ESCAPES = new Set([
  "^",
  "$",
  "\\",
  ".",
  "*",
  "+",
  "?",
  "(",
  ")",
  "[",
  "]",
  "{",
  "}",
  "|",
  "/",
  "-",
  "d",
  "D",
  "w",
  "W",
  "s",
  "S",
  "b",
  "B",
  "t",
  "n",
  "r",
  "f",
  "v",
  "0",
  "x",
  "u",
  "c",
  "p",
  "P",
  "k",
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
])

export function escapeRegexLiteral(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function expandQuoteBlocks(pattern: string): { text: string; error?: string } {
  let out = ""
  let i = 0
  let inClass = false
  while (i < pattern.length) {
    const ch = pattern[i]
    if (ch === "\\" && i + 1 < pattern.length) {
      const next = pattern[i + 1]
      if (next === "Q") {
        const end = pattern.indexOf("\\E", i + 2)
        const literal =
          end === -1 ? pattern.slice(i + 2) : pattern.slice(i + 2, end)
        out += escapeRegexLiteral(literal)
        i = end === -1 ? pattern.length : end + 2
        continue
      }
      out += ch + next
      i += 2
      continue
    }
    if (ch === "[" && !inClass) inClass = true
    else if (ch === "]" && inClass) inClass = false
    out += ch
    i++
  }
  return { text: out }
}

function translateJavaPosix(
  name: string,
  negated: boolean,
  inCharClass: boolean
): string {
  if (name in JAVA_POSIX_MAP) {
    const body = JAVA_POSIX_MAP[name]
    if (inCharClass) {
      return negated ? `[^${body}]` : body
    }
    return negated ? `[^${body}]` : `[${body}]`
  }
  const cleanName = name.startsWith("Is") ? name.slice(2) : name
  const prefix = negated ? "\\P" : "\\p"
  return `${prefix}{${cleanName}}`
}

function stripCommentsMode(pattern: string): string {
  let out = ""
  let inClass = false
  let i = 0
  while (i < pattern.length) {
    const ch = pattern[i]
    if (ch === "\\" && i + 1 < pattern.length) {
      out += ch + pattern[i + 1]
      i += 2
      continue
    }
    if (ch === "[" && !inClass) {
      inClass = true
      out += ch
      i++
      continue
    }
    if (ch === "]" && inClass) {
      inClass = false
      out += ch
      i++
      continue
    }
    if (!inClass) {
      if (ch === "#") {
        const nl = pattern.indexOf("\n", i)
        if (nl === -1) break
        i = nl + 1
        continue
      }
      if (/\s/.test(ch)) {
        i++
        continue
      }
    }
    out += ch
    i++
  }
  return out
}

function humanizeRegexError(rawMsg: string, locale: "ru" | "en" = "ru"): string {
  const isEn = locale === "en"
  const lower = rawMsg.toLowerCase()
  if (lower.includes("unterminated group") || lower.includes("missing )")) {
    return isEn ? "Unterminated group '(' in expression" : "Незакрытая скобка «(» в выражении"
  }
  if (lower.includes("unmatched ')'")) {
    return isEn ? "Unmatched closing parenthesis ')'" : "Лишняя закрывающая скобка «)»"
  }
  if (lower.includes("unterminated character class")) {
    return isEn ? "Unterminated character class '['" : "Незакрытый символьный класс «[»"
  }
  if (lower.includes("nothing to repeat")) {
    return isEn
      ? "Quantifier (*, +, ?) has nothing to repeat"
      : "Квантификатор (*, +, ?) без предшествующего символа"
  }
  if (lower.includes("range out of order")) {
    return isEn
      ? "Character range out of order (e.g. z-a instead of a-z)"
      : "Неверный диапазон символов (например z-a вместо a-z)"
  }
  if (lower.includes("invalid property name")) {
    return isEn ? "Unknown Unicode class \\p{...}" : "Неизвестный Unicode-класс \\p{...}"
  }
  if (lower.includes("escape")) {
    return isEn ? `Invalid escape sequence: ${rawMsg}` : `Некорректное экранирование: ${rawMsg}`
  }
  return rawMsg
}

export function compileJavaRegex(
  raw: string,
  options?: {
    triggerFallback?: string
    matchMode?: JavaRegexMatchMode
    locale?: "ru" | "en"
  }
): CompiledJavaRegex {
  const matchMode: JavaRegexMatchMode = options?.matchMode ?? "find"
  const triggerFallback = options?.triggerFallback ?? "@"
  const trimmed = raw.trim()
  if (!trimmed) {
    return { regex: null, error: null, javaFlags: [], matchMode }
  }

  let source = trimmed.replaceAll("<trigger>", escapeRegexLiteral(triggerFallback))

  source = expandQuoteBlocks(source).text

  const activeFlags = new Set<string>()
  let hasCaseInsensitive = false
  let hasMultiline = false
  let hasDotAll = false
  let hasComments = false

  source = source.replace(
    /\(\?([idmsuxUd]+)(?:-[idmsuxUd]+)?\)/g,
    (_, onFlags: string) => {
      for (const f of onFlags) {
        if (f === "i") {
          hasCaseInsensitive = true
          activeFlags.add("CASE_INSENSITIVE")
        } else if (f === "m") {
          hasMultiline = true
          activeFlags.add("MULTILINE")
        } else if (f === "s") {
          hasDotAll = true
          activeFlags.add("DOTALL")
        } else if (f === "u") {
          activeFlags.add("UNICODE_CASE")
        } else if (f === "U") {
          activeFlags.add("UNICODE_CHARACTER_CLASS")
        } else if (f === "x") {
          hasComments = true
          activeFlags.add("COMMENTS")
        }
      }
      return ""
    }
  )

  source = source.replace(
    /\(\?([idmsuxUd]+)(?:-[idmsuxUd]+)?:/g,
    (_, onFlags: string) => {
      for (const f of onFlags) {
        if (f === "i") {
          hasCaseInsensitive = true
          activeFlags.add("CASE_INSENSITIVE")
        } else if (f === "m") {
          hasMultiline = true
          activeFlags.add("MULTILINE")
        } else if (f === "s") {
          hasDotAll = true
          activeFlags.add("DOTALL")
        } else if (f === "u") {
          activeFlags.add("UNICODE_CASE")
        } else if (f === "U") {
          activeFlags.add("UNICODE_CHARACTER_CLASS")
        }
      }
      return "(?:"
    }
  )

  source = source.replace(/\(\?>/g, "(?:")

  if (hasComments) {
    source = stripCommentsMode(source)
  }

  let translated = ""
  let inClass = false
  let i = 0
  while (i < source.length) {
    const ch = source[i]

    if (ch === "\\" && i + 1 < source.length) {
      const next = source[i + 1]

      if (next === "x" && source[i + 2] === "{") {
        const end = source.indexOf("}", i + 3)
        if (end !== -1) {
          translated += `\\u{${source.slice(i + 3, end)}}`
          i = end + 1
          continue
        }
      }

      if ((next === "p" || next === "P") && source[i + 2] === "{") {
        const end = source.indexOf("}", i + 3)
        if (end !== -1) {
          const propName = source.slice(i + 3, end)
          translated += translateJavaPosix(propName, next === "P", inClass)
          i = end + 1
          continue
        }
      }

      if (!inClass) {
        if (next === "A") {
          translated += "^"
          i += 2
          continue
        }
        if (next === "Z") {
          translated += "(?=\\n?$)"
          i += 2
          continue
        }
        if (next === "z") {
          translated += "$"
          i += 2
          continue
        }
        if (next === "R") {
          translated += "(?:\\r\\n|[\\n\\v\\f\\r\\u0085\\u2028\\u2029])"
          i += 2
          continue
        }
      }
      if (next === "h") {
        translated += inClass ? " \\t\\u00A0" : "[ \\t\\u00A0]"
        i += 2
        continue
      }
      if (next === "H") {
        translated += inClass ? "^ \\t\\u00A0" : "[^ \\t\\u00A0]"
        i += 2
        continue
      }
      if (next === "a") {
        translated += "\\x07"
        i += 2
        continue
      }
      if (next === "e") {
        translated += "\\x1B"
        i += 2
        continue
      }

      if (!JS_VALID_SYNTAX_ESCAPES.has(next)) {
        translated += next
        i += 2
        continue
      }

      translated += ch + next
      i += 2
      continue
    }

    if (ch === "[" && !inClass) {
      inClass = true
      translated += ch
      i++
      continue
    }
    if (ch === "]" && inClass) {
      inClass = false
      translated += ch
      i++
      continue
    }

    if (inClass && ch === "-") {
      const prev2 = source[i - 2]
      const prev1 = source[i - 1]
      const next1 = source[i + 1]
      if (
        prev1 === "[" ||
        (prev1 === "^" && prev2 === "[") ||
        next1 === "]"
      ) {
        translated += "\\-"
        i++
        continue
      }
      if (i >= 3 && source[i - 2] === "-" && source[i - 3] !== "\\") {
        translated += "\\-"
        i++
        continue
      }
    }

    if (
      !inClass &&
      ch === "+" &&
      i > 0 &&
      (source[i - 1] === "*" ||
        source[i - 1] === "+" ||
        source[i - 1] === "?" ||
        source[i - 1] === "}")
    ) {
      i++
      continue
    }

    translated += ch
    i++
  }

  let jsFlags = matchMode === "matches" ? "u" : "gu"
  if (hasCaseInsensitive) jsFlags += "i"
  if (hasMultiline) jsFlags += "m"
  if (hasDotAll) jsFlags += "s"

  const finalPattern =
    matchMode === "matches" ? `^(?:${translated})$` : translated

  try {
    return {
      regex: new RegExp(finalPattern, jsFlags),
      error: null,
      javaFlags: Array.from(activeFlags),
      matchMode,
    }
  } catch (err) {
    if (!finalPattern.includes("\\p{") && !finalPattern.includes("\\P{")) {
      try {
        return {
          regex: new RegExp(finalPattern, jsFlags.replace("u", "")),
          error: null,
          javaFlags: Array.from(activeFlags),
          matchMode,
        }
      } catch (err2) {
        return {
          regex: null,
          error: humanizeRegexError(
            err2 instanceof Error
              ? err2.message
              : options?.locale === "en"
                ? "Invalid Java Regex"
                : "Некорректный Java Regex",
            options?.locale
          ),
          javaFlags: Array.from(activeFlags),
          matchMode,
        }
      }
    }
    return {
      regex: null,
      error: humanizeRegexError(
        err instanceof Error
          ? err.message
          : options?.locale === "en"
            ? "Invalid Java Regex"
            : "Некорректный Java Regex",
        options?.locale
      ),
      javaFlags: Array.from(activeFlags),
      matchMode,
    }
  }
}

export function testJavaRegexMatches(
  compiled: CompiledJavaRegex,
  sample: string
): { parts: Array<{ text: string; match: boolean }>; count: number } {
  if (!compiled.regex || !sample) {
    return { parts: [], count: 0 }
  }

  if (compiled.matchMode === "matches") {
    const re = new RegExp(compiled.regex.source, compiled.regex.flags)
    const ok = re.test(sample)
    return ok
      ? { parts: [{ text: sample, match: true }], count: 1 }
      : { parts: [{ text: sample, match: false }], count: 0 }
  }

  const parts: Array<{ text: string; match: boolean }> = []
  let last = 0
  let count = 0
  const re = new RegExp(compiled.regex.source, compiled.regex.flags)
  let m: RegExpExecArray | null = re.exec(sample)
  while (m && count < 40) {
    if (m[0].length === 0) {
      re.lastIndex++
      m = re.exec(sample)
      continue
    }
    if (m.index > last) {
      parts.push({ text: sample.slice(last, m.index), match: false })
    }
    parts.push({ text: m[0], match: true })
    last = m.index + m[0].length
    count++
    m = re.exec(sample)
  }
  if (last < sample.length) {
    parts.push({ text: sample.slice(last), match: false })
  }
  return { parts, count }
}
