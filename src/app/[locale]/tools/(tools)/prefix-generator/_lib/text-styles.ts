import type { TextCharStyle, TextLayer } from "./editor-types"

function compactStyle(
  style: TextCharStyle | null | undefined
): TextCharStyle | null {
  if (!style) return null
  const next: TextCharStyle = {}
  if (style.fontId !== undefined) next.fontId = style.fontId
  if (style.fontSize !== undefined) next.fontSize = style.fontSize
  if (style.color !== undefined) next.color = style.color
  if (style.bold !== undefined) next.bold = style.bold
  if (style.italic !== undefined) next.italic = style.italic
  return Object.keys(next).length > 0 ? next : null
}

export function cloneCharStyles(
  styles?: (TextCharStyle | null)[]
): (TextCharStyle | null)[] | undefined {
  if (!styles) return undefined
  const cloned = styles.map((item) => (item ? { ...item } : null))
  return hasAnyCharStyles(cloned) ? cloned : undefined
}

export function hasAnyCharStyles(styles?: (TextCharStyle | null)[]): boolean {
  if (!styles || styles.length === 0) return false
  return styles.some((item) => compactStyle(item) !== null)
}

export function normalizeCharStyles(
  styles: (TextCharStyle | null)[]
): (TextCharStyle | null)[] | undefined {
  const cleaned = styles.map(compactStyle)
  return hasAnyCharStyles(cleaned) ? cleaned : undefined
}

export function syncTextStyles(
  prevText: string,
  nextText: string,
  prevStyles?: (TextCharStyle | null)[]
): (TextCharStyle | null)[] | undefined {
  if (!hasAnyCharStyles(prevStyles)) return undefined
  if (prevText === nextText) return cloneCharStyles(prevStyles)

  const styles = prevStyles ?? []
  let prefix = 0
  const minLen = Math.min(prevText.length, nextText.length)
  while (prefix < minLen && prevText[prefix] === nextText[prefix]) {
    prefix += 1
  }

  let prevSuffix = prevText.length
  let nextSuffix = nextText.length
  while (
    prevSuffix > prefix &&
    nextSuffix > prefix &&
    prevText[prevSuffix - 1] === nextText[nextSuffix - 1]
  ) {
    prevSuffix -= 1
    nextSuffix -= 1
  }

  const insertedCount = nextSuffix - prefix
  const inheritSource =
    prefix > 0 ? styles[prefix - 1] : (styles[prefix] ?? null)
  const nextStyles: (TextCharStyle | null)[] = []

  for (let i = 0; i < prefix; i++) {
    nextStyles.push(styles[i] ? { ...styles[i] } : null)
  }
  for (let i = 0; i < insertedCount; i++) {
    nextStyles.push(inheritSource ? { ...inheritSource } : null)
  }
  for (let i = prevSuffix; i < prevText.length; i++) {
    nextStyles.push(styles[i] ? { ...styles[i] } : null)
  }

  if (nextStyles.length > nextText.length) {
    nextStyles.length = nextText.length
  }
  while (nextStyles.length < nextText.length) {
    nextStyles.push(null)
  }

  return normalizeCharStyles(nextStyles)
}

export function applyStyleToRange(
  textLength: number,
  prevStyles: (TextCharStyle | null)[] | undefined,
  start: number,
  end: number,
  patch: Partial<TextCharStyle>
): (TextCharStyle | null)[] | undefined {
  const safeStart = Math.max(0, Math.min(textLength, start))
  const safeEnd = Math.max(safeStart, Math.min(textLength, end))
  if (safeEnd <= safeStart) return cloneCharStyles(prevStyles)

  const next: (TextCharStyle | null)[] = Array.from(
    { length: textLength },
    (_, idx) => {
      const existing = prevStyles?.[idx]
      return existing ? { ...existing } : null
    }
  )

  for (let i = safeStart; i < safeEnd; i++) {
    const merged: TextCharStyle = { ...(next[i] ?? {}) }
    if ("fontId" in patch) {
      if (patch.fontId === undefined) delete merged.fontId
      else merged.fontId = patch.fontId
    }
    if ("fontSize" in patch) {
      if (patch.fontSize === undefined) delete merged.fontSize
      else merged.fontSize = patch.fontSize
    }
    if ("color" in patch) {
      if (patch.color === undefined) delete merged.color
      else merged.color = patch.color
    }
    if ("bold" in patch) {
      if (patch.bold === undefined) delete merged.bold
      else merged.bold = patch.bold
    }
    if ("italic" in patch) {
      if (patch.italic === undefined) delete merged.italic
      else merged.italic = patch.italic
    }
    next[i] = compactStyle(merged)
  }

  return normalizeCharStyles(next)
}

export interface RangeStyleSummary {
  fontId: string
  fontSize: number
  color: string | null
  bold: boolean
  italic: boolean
}

export function getRangeStyleSummary(
  layer: TextLayer,
  start: number,
  end: number
): RangeStyleSummary {
  const safeStart = Math.max(0, Math.min(layer.text.length, start))
  const safeEnd = Math.max(safeStart, Math.min(layer.text.length, end))
  if (safeEnd <= safeStart || !hasAnyCharStyles(layer.charStyles)) {
    return {
      fontId: layer.fontId,
      fontSize: layer.fontSize,
      color: null,
      bold: layer.bold,
      italic: layer.italic,
    }
  }

  const first = layer.charStyles?.[safeStart] ?? null
  return {
    fontId: first?.fontId ?? layer.fontId,
    fontSize: first?.fontSize ?? layer.fontSize,
    color: first?.color ?? null,
    bold: first?.bold ?? layer.bold,
    italic: first?.italic ?? layer.italic,
  }
}
