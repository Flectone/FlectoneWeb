import { AVAILABLE_FONTS } from "./editor-presets"
import type {
  EditorDocument,
  EditorLayer,
  ImageLayer,
  LayerBounds,
  PixelLayer,
  RectLayer,
  TextLayer,
} from "./editor-types"
import { hasAnyCharStyles } from "./text-styles"

const imageCache = new Map<string, HTMLImageElement>()
const pendingCallbacks = new Map<string, Set<() => void>>()

export function completeHexColor(hexInput: string): string {
  let cleanHex = hexInput.replace(/[^0-9A-Fa-f]/g, "")
  if (cleanHex.length === 0) {
    return "#000000"
  }
  if (cleanHex.length === 3) {
    return (
      "#" +
      cleanHex
        .split("")
        .map((char) => char + char)
        .join("")
        .toLowerCase()
    )
  }
  while (cleanHex.length < 6) {
    cleanHex += cleanHex
  }
  return "#" + cleanHex.substring(0, 6).toLowerCase()
}

export function hexToRgb(hex: string): [number, number, number] {
  const full = completeHexColor(hex)
  return [
    parseInt(full.slice(1, 3), 16),
    parseInt(full.slice(3, 5), 16),
    parseInt(full.slice(5, 7), 16),
  ]
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, "0")
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase()
}

function createAngledGradient(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  colors: string[],
  angleDeg: number
): CanvasGradient | string {
  const safeColors =
    colors.length > 0 ? colors.map(completeHexColor) : ["#ffffff"]
  if (safeColors.length === 1) {
    return safeColors[0]
  }

  const rad = (angleDeg * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  const cx = x + width / 2
  const cy = y + height / 2
  const halfSpan = (Math.abs(width * cos) + Math.abs(height * sin)) / 2 || 1

  const gradient = ctx.createLinearGradient(
    cx - cos * halfSpan,
    cy - sin * halfSpan,
    cx + cos * halfSpan,
    cy + sin * halfSpan
  )

  safeColors.forEach((color, idx) => {
    gradient.addColorStop(idx / (safeColors.length - 1), color)
  })

  return gradient
}

export function loadCachedImage(
  src: string,
  onLoad?: () => void
): HTMLImageElement | null {
  const cached = imageCache.get(src)
  if (cached) {
    if (cached.complete && cached.naturalWidth > 0) {
      return cached
    }
    if (onLoad) {
      let set = pendingCallbacks.get(src)
      if (!set) {
        set = new Set()
        pendingCallbacks.set(src, set)
      }
      set.add(onLoad)
    }
    return null
  }

  if (typeof window === "undefined") {
    return null
  }

  const img = new window.Image()
  img.crossOrigin = "anonymous"
  imageCache.set(src, img)

  if (onLoad) {
    let set = pendingCallbacks.get(src)
    if (!set) {
      set = new Set()
      pendingCallbacks.set(src, set)
    }
    set.add(onLoad)
  }

  img.onload = () => {
    const cbs = pendingCallbacks.get(src)
    if (cbs) {
      cbs.forEach((cb) => cb())
      pendingCallbacks.delete(src)
    }
  }

  img.onerror = () => {
    pendingCallbacks.delete(src)
  }

  img.src = src
  if (img.complete && img.naturalWidth > 0) {
    return img
  }
  return null
}

function createOffscreen(width: number, height: number): HTMLCanvasElement {
  const c = document.createElement("canvas")
  c.width = Math.max(1, Math.ceil(width))
  c.height = Math.max(1, Math.ceil(height))
  return c
}

function getPixelContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!
  ctx.imageSmoothingEnabled = false
  return ctx
}

export interface RasterizedLayer {
  canvas: HTMLCanvasElement
  offsetX: number
  offsetY: number
  bounds: LayerBounds
}

interface RichCharRun {
  display: string
  fontCss: string
  fontSize: number
  extraBold: number
  italic: boolean
  width: number
  colorIndex: number
}

interface RichTextMaskResult {
  glyphMask: Uint8Array
  colorMap: Uint16Array
  palette: [number, number, number][]
  inkW: number
  inkH: number
  fallbackWidth: number
  fallbackHeight: number
}

function buildRichTextMask(layer: TextLayer): RichTextMaskResult {
  const defaultFontMeta =
    AVAILABLE_FONTS.find((f) => f.id === layer.fontId) ?? AVAILABLE_FONTS[0]
  const defaultFontSize = Math.max(6, Math.min(48, Math.round(layer.fontSize)))
  const measureCtx = getPixelContext(createOffscreen(16, 16))

  const palette: [number, number, number][] = []
  const paletteIndexMap = new Map<string, number>()
  const getColorIndex = (hex?: string): number => {
    if (!hex) return 0
    const normalized = completeHexColor(hex)
    const existing = paletteIndexMap.get(normalized)
    if (existing !== undefined) return existing
    palette.push(hexToRgb(normalized))
    const nextIdx = palette.length
    paletteIndexMap.set(normalized, nextIdx)
    return nextIdx
  }

  const lines: RichCharRun[][] = [[]]
  const text = layer.text
  let pos = 0

  while (pos < text.length) {
    const codePoint = text.codePointAt(pos)!
    const rawChar = String.fromCodePoint(codePoint)
    const step = rawChar.length

    if (rawChar === "\n") {
      lines.push([])
      pos += step
      continue
    }

    const style = layer.charStyles?.[pos] ?? null
    const fontMeta =
      AVAILABLE_FONTS.find((f) => f.id === (style?.fontId ?? layer.fontId)) ??
      defaultFontMeta
    const fontSize = Math.max(
      6,
      Math.min(48, Math.round(style?.fontSize ?? defaultFontSize))
    )
    const isBold = style?.bold ?? layer.bold
    const isItalic = style?.italic ?? layer.italic
    const extraBold = isBold && !fontMeta.isBoldNative ? 1 : 0
    const display = layer.uppercase ? rawChar.toUpperCase() : rawChar
    const fontCss = `${fontSize}px "${fontMeta.family}"`
    measureCtx.font = fontCss
    const width = Math.ceil(measureCtx.measureText(display).width)

    lines[lines.length - 1].push({
      display,
      fontCss,
      fontSize,
      extraBold,
      italic: isItalic,
      width,
      colorIndex: getColorIndex(style?.color),
    })

    pos += step
  }

  const lineWidths = lines.map((line) => {
    if (line.length === 0) return 0
    let sum = 0
    line.forEach((run, idx) => {
      sum += run.width + run.extraBold
      if (idx < line.length - 1) {
        sum += layer.letterSpacing
      }
    })
    return Math.max(1, sum)
  })

  const lineHeights = lines.map((line) => {
    const maxFont =
      line.length > 0
        ? Math.max(...line.map((run) => run.fontSize))
        : defaultFontSize
    return Math.max(maxFont + 1, Math.round(maxFont * 1.15))
  })

  const maxLineWidth = Math.max(1, ...lineWidths)
  const totalLinesHeight = lineHeights.reduce((a, b) => a + b, 0)
  const maxFontOverall = Math.max(defaultFontSize, ...lineHeights)
  const pad = Math.max(8, Math.ceil(maxFontOverall * 0.6))
  const italicExtra = Math.ceil(maxFontOverall * 0.3) + 2
  const workW = maxLineWidth + italicExtra + pad * 2
  const workH = totalLinesHeight + pad * 2

  const workMask = new Uint8Array(workW * workH)
  const workColor = new Uint16Array(workW * workH)

  let minX = workW
  let minY = workH
  let maxX = -1
  let maxY = -1

  let lineTopY = pad

  lines.forEach((line, lineIdx) => {
    const lw = lineWidths[lineIdx]
    const lh = lineHeights[lineIdx]
    const baselineY = lineTopY + lh - 1

    let cursorX = pad
    if (layer.align === "center") {
      cursorX = pad + Math.floor((maxLineWidth - lw) / 2)
    } else if (layer.align === "right") {
      cursorX = pad + (maxLineWidth - lw)
    }

    for (let i = 0; i < line.length; i++) {
      const run = line[i]
      const charPad = Math.max(4, Math.ceil(run.fontSize * 0.4))
      const scratchW = Math.max(4, run.width + charPad * 2 + 2)
      const scratchH = Math.max(4, run.fontSize + charPad * 2 + 2)
      const scratchCanvas = createOffscreen(scratchW, scratchH)
      const scratchCtx = getPixelContext(scratchCanvas)
      scratchCtx.font = run.fontCss
      scratchCtx.textBaseline = "bottom"
      scratchCtx.fillStyle = "#ffffff"
      scratchCtx.fillText(run.display, charPad, scratchH - charPad)

      const sData = scratchCtx.getImageData(0, 0, scratchW, scratchH).data
      let cMinY = scratchH
      let cMaxY = -1

      for (let sy = 0; sy < scratchH; sy++) {
        for (let sx = 0; sx < scratchW; sx++) {
          if (sData[(sy * scratchW + sx) * 4 + 3] > 110) {
            if (sy < cMinY) cMinY = sy
            if (sy > cMaxY) cMaxY = sy
          }
        }
      }

      if (cMaxY >= cMinY) {
        const cH = cMaxY - cMinY + 1
        const shearMax = run.italic ? Math.max(1, Math.floor((cH - 1) / 3)) : 0
        for (let sy = cMinY; sy <= cMaxY; sy++) {
          const shearX = run.italic
            ? Math.floor(((cMaxY - sy) / Math.max(1, cH - 1)) * shearMax)
            : 0
          const dy = baselineY - (scratchH - charPad - sy)
          if (dy < 0 || dy >= workH) continue

          for (let sx = 0; sx < scratchW; sx++) {
            if (sData[(sy * scratchW + sx) * 4 + 3] <= 110) continue
            const baseDx = cursorX + (sx - charPad) + shearX
            for (let b = 0; b <= run.extraBold; b++) {
              const dx = baseDx + b
              if (dx < 0 || dx >= workW) continue
              const idx = dy * workW + dx
              workMask[idx] = 1
              workColor[idx] = run.colorIndex
              if (dx < minX) minX = dx
              if (dx > maxX) maxX = dx
              if (dy < minY) minY = dy
              if (dy > maxY) maxY = dy
            }
          }
        }
      }

      cursorX += run.width + run.extraBold
      if (i < line.length - 1) {
        cursorX += layer.letterSpacing
      }
    }

    lineTopY += lh
  })

  if (maxX < minX || maxY < minY) {
    return {
      glyphMask: new Uint8Array(0),
      colorMap: new Uint16Array(0),
      palette,
      inkW: 0,
      inkH: 0,
      fallbackWidth: Math.max(1, maxLineWidth),
      fallbackHeight: defaultFontSize,
    }
  }

  const rawInkW = maxX - minX + 1
  const rawInkH = maxY - minY + 1
  const decoExtraBottom = layer.underline ? 2 : 0
  const inkW = rawInkW
  const inkH = rawInkH + decoExtraBottom
  const glyphMask = new Uint8Array(inkW * inkH)
  const colorMap = new Uint16Array(inkW * inkH)

  for (let y = 0; y < rawInkH; y++) {
    for (let x = 0; x < rawInkW; x++) {
      const srcIdx = (minY + y) * workW + (minX + x)
      if (workMask[srcIdx]) {
        const dstIdx = y * inkW + x
        glyphMask[dstIdx] = 1
        colorMap[dstIdx] = workColor[srcIdx]
      }
    }
  }

  if (layer.strikethrough) {
    const strikeY = Math.floor(rawInkH / 2)
    for (let x = 0; x < inkW; x++) {
      glyphMask[strikeY * inkW + x] = 1
    }
  }

  if (layer.underline) {
    const underY = rawInkH + 1
    for (let x = 0; x < inkW; x++) {
      glyphMask[underY * inkW + x] = 1
    }
  }

  return {
    glyphMask,
    colorMap,
    palette,
    inkW,
    inkH,
    fallbackWidth: maxLineWidth,
    fallbackHeight: defaultFontSize,
  }
}

function rasterizeTextLayer(layer: TextLayer): RasterizedLayer | null {
  const rawText = layer.uppercase ? layer.text.toUpperCase() : layer.text
  if (!rawText) {
    return null
  }

  const fontMeta =
    AVAILABLE_FONTS.find((f) => f.id === layer.fontId) ?? AVAILABLE_FONTS[0]
  const fontSize = Math.max(6, Math.min(48, Math.round(layer.fontSize)))

  let glyphMask: Uint8Array
  let colorMap: Uint16Array | null = null
  let colorPalette: [number, number, number][] = []
  let inkW: number
  let inkH: number

  if (hasAnyCharStyles(layer.charStyles)) {
    const rich = buildRichTextMask(layer)
    if (rich.inkW === 0 || rich.inkH === 0) {
      const emptyCanvas = createOffscreen(
        rich.fallbackWidth,
        rich.fallbackHeight
      )
      return {
        canvas: emptyCanvas,
        offsetX: layer.x,
        offsetY: layer.y,
        bounds: {
          x: layer.x,
          y: layer.y,
          width: rich.fallbackWidth,
          height: rich.fallbackHeight,
        },
      }
    }
    glyphMask = rich.glyphMask
    colorMap = rich.colorMap
    colorPalette = rich.palette
    inkW = rich.inkW
    inkH = rich.inkH
  } else {
    const fontCss = `${fontSize}px "${fontMeta.family}"`
    const lines = rawText.split("\n")
    const lineHeight = Math.max(fontSize + 1, Math.round(fontSize * 1.15))

    const measureCanvas = createOffscreen(16, 16)
    const measureCtx = getPixelContext(measureCanvas)
    measureCtx.font = fontCss

    const extraBold = layer.bold && !fontMeta.isBoldNative ? 1 : 0
    const italicPad = layer.italic ? Math.ceil(fontSize * 0.25) + 1 : 0

    const measureLineWidth = (line: string) => {
      if (!line) return 0
      if (layer.letterSpacing === 0) {
        return Math.ceil(measureCtx.measureText(line).width) + extraBold
      }
      let total = 0
      const chars = Array.from(line)
      chars.forEach((ch, idx) => {
        total += Math.ceil(measureCtx.measureText(ch).width)
        if (idx < chars.length - 1) {
          total += layer.letterSpacing
        }
      })
      return Math.max(1, total + extraBold)
    }

    const lineWidths = lines.map(measureLineWidth)
    const maxLineWidth = Math.max(1, ...lineWidths)
    const pad = Math.max(8, Math.ceil(fontSize * 0.6))
    const workWidth = maxLineWidth + italicPad + pad * 2
    const workHeight = lines.length * lineHeight + pad * 2

    const maskCanvas = createOffscreen(workWidth, workHeight)
    const maskCtx = getPixelContext(maskCanvas)
    maskCtx.font = fontCss
    maskCtx.textBaseline = "top"
    maskCtx.fillStyle = "#ffffff"

    lines.forEach((line, lineIdx) => {
      const lw = lineWidths[lineIdx]
      let lineX = pad
      if (layer.align === "center") {
        lineX = pad + Math.floor((maxLineWidth - lw) / 2)
      } else if (layer.align === "right") {
        lineX = pad + (maxLineWidth - lw)
      }
      const lineY = pad + lineIdx * lineHeight

      if (layer.letterSpacing === 0) {
        maskCtx.fillText(line, lineX, lineY)
      } else {
        let cursorX = lineX
        for (const ch of Array.from(line)) {
          maskCtx.fillText(ch, cursorX, lineY)
          cursorX +=
            Math.ceil(maskCtx.measureText(ch).width) + layer.letterSpacing
        }
      }
    })

    const rawData = maskCtx.getImageData(0, 0, workWidth, workHeight)
    const rd = rawData.data
    const binary = new Uint8Array(workWidth * workHeight)

    let minX = workWidth
    let minY = workHeight
    let maxX = -1
    let maxY = -1

    for (let py = 0; py < workHeight; py++) {
      for (let px = 0; px < workWidth; px++) {
        const alpha = rd[(py * workWidth + px) * 4 + 3]
        if (alpha > 110) {
          binary[py * workWidth + px] = 1
          if (px < minX) minX = px
          if (px > maxX) maxX = px
          if (py < minY) minY = py
          if (py > maxY) maxY = py
        }
      }
    }

    if (maxX < minX || maxY < minY) {
      const emptyCanvas = createOffscreen(Math.max(1, maxLineWidth), fontSize)
      return {
        canvas: emptyCanvas,
        offsetX: layer.x,
        offsetY: layer.y,
        bounds: {
          x: layer.x,
          y: layer.y,
          width: Math.max(1, maxLineWidth),
          height: fontSize,
        },
      }
    }

    inkW = maxX - minX + 1
    inkH = maxY - minY + 1

    const shearShiftMax = layer.italic
      ? Math.max(1, Math.floor((inkH - 1) / 3))
      : 0
    const decoExtraBottom = layer.underline ? 2 : 0
    const glyphW = inkW + extraBold + shearShiftMax
    const glyphH = inkH + decoExtraBottom

    glyphMask = new Uint8Array(glyphW * glyphH)

    for (let y = 0; y < inkH; y++) {
      const shearX = layer.italic
        ? Math.floor(((inkH - 1 - y) / Math.max(1, inkH - 1)) * shearShiftMax)
        : 0
      for (let x = 0; x < inkW; x++) {
        if (binary[(minY + y) * workWidth + (minX + x)]) {
          const gx = x + shearX
          if (gx >= 0 && gx < glyphW) {
            glyphMask[y * glyphW + gx] = 1
          }
          if (extraBold && gx + 1 < glyphW) {
            glyphMask[y * glyphW + gx + 1] = 1
          }
        }
      }
    }

    if (layer.strikethrough) {
      const strikeY = Math.floor(inkH / 2)
      for (let x = 0; x < glyphW; x++) {
        glyphMask[strikeY * glyphW + x] = 1
      }
    }

    if (layer.underline) {
      const underY = inkH + 1
      for (let x = 0; x < glyphW; x++) {
        glyphMask[underY * glyphW + x] = 1
      }
    }

    inkW = glyphW
    inkH = glyphH
  }

  const outlinePad = layer.outlineEnabled ? 1 : 0
  const shadowLeft = layer.shadowEnabled ? Math.max(0, -layer.shadowOffsetX) : 0
  const shadowRight = layer.shadowEnabled ? Math.max(0, layer.shadowOffsetX) : 0
  const shadowTop = layer.shadowEnabled ? Math.max(0, -layer.shadowOffsetY) : 0
  const shadowBottom = layer.shadowEnabled
    ? Math.max(0, layer.shadowOffsetY)
    : 0

  const extraLeft = outlinePad + shadowLeft
  const extraTop = outlinePad + shadowTop
  const outW = inkW + outlinePad * 2 + shadowLeft + shadowRight
  const outH = inkH + outlinePad * 2 + shadowTop + shadowBottom

  const outCanvas = createOffscreen(outW, outH)
  const outCtx = getPixelContext(outCanvas)

  const fillCanvas = createOffscreen(inkW, inkH)
  const fillCtx = getPixelContext(fillCanvas)
  fillCtx.fillStyle = createAngledGradient(
    fillCtx,
    0,
    0,
    inkW,
    inkH,
    layer.colors,
    layer.gradientAngle
  )
  fillCtx.fillRect(0, 0, inkW, inkH)
  const fillData = fillCtx.getImageData(0, 0, inkW, inkH)
  const fd = fillData.data
  for (let i = 0; i < inkW * inkH; i++) {
    if (glyphMask[i]) {
      if (colorMap && colorMap[i] > 0) {
        const rgb = colorPalette[colorMap[i] - 1]
        fd[i * 4] = rgb[0]
        fd[i * 4 + 1] = rgb[1]
        fd[i * 4 + 2] = rgb[2]
      }
      fd[i * 4 + 3] = 255
    } else {
      fd[i * 4 + 3] = 0
    }
  }
  fillCtx.putImageData(fillData, 0, 0)

  const outlineMask = layer.outlineEnabled
    ? new Uint8Array((inkW + 2) * (inkH + 2))
    : null

  if (outlineMask) {
    const ow = inkW + 2
    const offsets =
      layer.outlineMode === "8-way"
        ? [
            [-1, -1],
            [0, -1],
            [1, -1],
            [-1, 0],
            [1, 0],
            [-1, 1],
            [0, 1],
            [1, 1],
          ]
        : [
            [0, -1],
            [-1, 0],
            [1, 0],
            [0, 1],
          ]

    for (let y = 0; y < inkH; y++) {
      for (let x = 0; x < inkW; x++) {
        if (!glyphMask[y * inkW + x]) continue
        for (const [dx, dy] of offsets) {
          const nx = x + 1 + dx
          const ny = y + 1 + dy
          outlineMask[ny * ow + nx] = 1
        }
      }
    }
    for (let y = 0; y < inkH; y++) {
      for (let x = 0; x < inkW; x++) {
        if (glyphMask[y * inkW + x]) {
          outlineMask[(y + 1) * ow + (x + 1)] = 0
        }
      }
    }
  }

  if (layer.shadowEnabled && layer.shadowOpacity > 0) {
    const [sr, sg, sb] = hexToRgb(layer.shadowColor)
    const sa = Math.round(255 * Math.max(0, Math.min(1, layer.shadowOpacity)))
    const shadowW = inkW + outlinePad * 2
    const shadowH = inkH + outlinePad * 2
    const shadowCanvas = createOffscreen(shadowW, shadowH)
    const shadowCtx = getPixelContext(shadowCanvas)
    const sImg = shadowCtx.createImageData(shadowW, shadowH)
    const sd = sImg.data

    for (let y = 0; y < inkH; y++) {
      for (let x = 0; x < inkW; x++) {
        if (glyphMask[y * inkW + x]) {
          const idx = ((y + outlinePad) * shadowW + (x + outlinePad)) * 4
          sd[idx] = sr
          sd[idx + 1] = sg
          sd[idx + 2] = sb
          sd[idx + 3] = sa
        }
      }
    }

    if (outlineMask) {
      for (let y = 0; y < shadowH; y++) {
        for (let x = 0; x < shadowW; x++) {
          if (outlineMask[y * shadowW + x]) {
            const idx = (y * shadowW + x) * 4
            sd[idx] = sr
            sd[idx + 1] = sg
            sd[idx + 2] = sb
            sd[idx + 3] = sa
          }
        }
      }
    }

    shadowCtx.putImageData(sImg, 0, 0)
    outCtx.drawImage(
      shadowCanvas,
      shadowLeft + layer.shadowOffsetX,
      shadowTop + layer.shadowOffsetY
    )
  }

  if (outlineMask) {
    const [or, og, ob] = hexToRgb(layer.outlineColor)
    const ow = inkW + 2
    const oh = inkH + 2
    const outlineCanvas = createOffscreen(ow, oh)
    const outlineCtx = getPixelContext(outlineCanvas)
    const oImg = outlineCtx.createImageData(ow, oh)
    const od = oImg.data
    for (let i = 0; i < ow * oh; i++) {
      if (outlineMask[i]) {
        od[i * 4] = or
        od[i * 4 + 1] = og
        od[i * 4 + 2] = ob
        od[i * 4 + 3] = 255
      }
    }
    outlineCtx.putImageData(oImg, 0, 0)
    outCtx.drawImage(outlineCanvas, shadowLeft, shadowTop)
  }

  outCtx.drawImage(fillCanvas, extraLeft, extraTop)

  return {
    canvas: outCanvas,
    offsetX: layer.x - extraLeft,
    offsetY: layer.y - extraTop,
    bounds: {
      x: layer.x,
      y: layer.y,
      width: inkW,
      height: inkH,
    },
  }
}

function isPixelInsideCutRect(
  px: number,
  py: number,
  width: number,
  height: number,
  cut: number
): boolean {
  if (px < 0 || py < 0 || px >= width || py >= height) return false
  if (cut <= 0) return true
  const dx = Math.min(px, width - 1 - px)
  const dy = Math.min(py, height - 1 - py)
  return dx + dy >= cut
}

function rasterizeRectLayer(layer: RectLayer): RasterizedLayer {
  const w = Math.max(1, Math.round(layer.width))
  const h = Math.max(1, Math.round(layer.height))
  const cut = Math.max(
    0,
    Math.min(Math.floor(Math.min(w, h) / 2), Math.round(layer.cornerCut))
  )

  const canvas = createOffscreen(w, h)
  const ctx = getPixelContext(canvas)

  let fillPixels: Uint8ClampedArray | null = null
  if (layer.fillEnabled) {
    const fc = createOffscreen(w, h)
    const fctx = getPixelContext(fc)
    fctx.fillStyle = createAngledGradient(
      fctx,
      0,
      0,
      w,
      h,
      layer.colors,
      layer.gradientAngle
    )
    fctx.fillRect(0, 0, w, h)
    fillPixels = fctx.getImageData(0, 0, w, h).data
  }

  let borderPixels: Uint8ClampedArray | null = null
  if (layer.borderEnabled) {
    const bc = createOffscreen(w, h)
    const bctx = getPixelContext(bc)
    bctx.fillStyle = createAngledGradient(
      bctx,
      0,
      0,
      w,
      h,
      layer.borderColors,
      layer.borderGradientAngle
    )
    bctx.fillRect(0, 0, w, h)
    borderPixels = bctx.getImageData(0, 0, w, h).data
  }

  const bt = layer.borderSame ? layer.borderTop : layer.borderTop
  const br = layer.borderSame ? layer.borderTop : layer.borderRight
  const bb = layer.borderSame ? layer.borderTop : layer.borderBottom
  const bl = layer.borderSame ? layer.borderTop : layer.borderLeft

  const outImg = ctx.createImageData(w, h)
  const od = outImg.data

  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      if (!isPixelInsideCutRect(px, py, w, h, cut)) continue
      const idx = (py * w + px) * 4

      let isBorder = false
      if (layer.borderEnabled && borderPixels) {
        if (
          (bt > 0 && py < bt) ||
          (bb > 0 && py >= h - bb) ||
          (bl > 0 && px < bl) ||
          (br > 0 && px >= w - br)
        ) {
          isBorder = true
        } else if (cut > 0) {
          const maxEdge = Math.max(bt, br, bb, bl)
          if (maxEdge > 0) {
            const dx = Math.min(px, w - 1 - px)
            const dy = Math.min(py, h - 1 - py)
            if (dx + dy < cut + maxEdge) {
              isBorder = true
            }
          }
        }
      }

      if (isBorder && borderPixels) {
        od[idx] = borderPixels[idx]
        od[idx + 1] = borderPixels[idx + 1]
        od[idx + 2] = borderPixels[idx + 2]
        od[idx + 3] = 255
      } else if (layer.fillEnabled && fillPixels) {
        od[idx] = fillPixels[idx]
        od[idx + 1] = fillPixels[idx + 1]
        od[idx + 2] = fillPixels[idx + 2]
        od[idx + 3] = fillPixels[idx + 3]
      }
    }
  }

  ctx.putImageData(outImg, 0, 0)

  return {
    canvas,
    offsetX: layer.x,
    offsetY: layer.y,
    bounds: {
      x: layer.x,
      y: layer.y,
      width: w,
      height: h,
    },
  }
}

function rasterizeImageLayer(
  layer: ImageLayer,
  onImageLoad?: () => void
): RasterizedLayer | null {
  const w = Math.max(1, Math.round(layer.width))
  const h = Math.max(1, Math.round(layer.height))
  const img = loadCachedImage(layer.src, onImageLoad)
  const canvas = createOffscreen(w, h)
  const ctx = getPixelContext(canvas)

  if (img) {
    ctx.save()
    ctx.translate(layer.flipX ? w : 0, layer.flipY ? h : 0)
    ctx.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1)
    ctx.drawImage(img, 0, 0, w, h)
    ctx.restore()

    if (layer.pixelateThreshold || layer.tintEnabled) {
      const imgData = ctx.getImageData(0, 0, w, h)
      const d = imgData.data
      const [tr, tg, tb] = hexToRgb(layer.tintColor)

      for (let i = 0; i < d.length; i += 4) {
        if (layer.pixelateThreshold) {
          d[i + 3] = d[i + 3] > 127 ? 255 : 0
        }
        if (layer.tintEnabled && d[i + 3] > 0) {
          d[i] = Math.round((d[i] * tr) / 255)
          d[i + 1] = Math.round((d[i + 1] * tg) / 255)
          d[i + 2] = Math.round((d[i + 2] * tb) / 255)
        }
      }
      ctx.putImageData(imgData, 0, 0)
    }
  }

  return {
    canvas,
    offsetX: layer.x,
    offsetY: layer.y,
    bounds: {
      x: layer.x,
      y: layer.y,
      width: w,
      height: h,
    },
  }
}

function rasterizePixelLayer(layer: PixelLayer): RasterizedLayer | null {
  const entries = Object.entries(layer.pixels)
  if (entries.length === 0) {
    return null
  }

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  const parsed: [number, number, string][] = []
  for (const [key, color] of entries) {
    const [sx, sy] = key.split(",")
    const px = Number(sx)
    const py = Number(sy)
    if (Number.isNaN(px) || Number.isNaN(py)) continue
    parsed.push([px, py, color])
    if (px < minX) minX = px
    if (py < minY) minY = py
    if (px > maxX) maxX = px
    if (py > maxY) maxY = py
  }

  if (parsed.length === 0) {
    return null
  }

  const w = maxX - minX + 1
  const h = maxY - minY + 1
  const canvas = createOffscreen(w, h)
  const ctx = getPixelContext(canvas)

  for (const [px, py, color] of parsed) {
    ctx.fillStyle = color
    ctx.fillRect(px - minX, py - minY, 1, 1)
  }

  return {
    canvas,
    offsetX: layer.x + minX,
    offsetY: layer.y + minY,
    bounds: {
      x: layer.x + minX,
      y: layer.y + minY,
      width: w,
      height: h,
    },
  }
}

export function rasterizeLayer(
  layer: EditorLayer,
  onImageLoad?: () => void
): RasterizedLayer | null {
  switch (layer.type) {
    case "text":
      return rasterizeTextLayer(layer)
    case "rect":
      return rasterizeRectLayer(layer)
    case "image":
      return rasterizeImageLayer(layer, onImageLoad)
    case "pixel":
      return rasterizePixelLayer(layer)
  }
}

export interface RenderResult {
  boundsMap: Map<string, LayerBounds>
  rasterMap: Map<string, RasterizedLayer>
}

export function renderDocumentToCanvas(
  doc: EditorDocument,
  targetCanvas: HTMLCanvasElement,
  onImageLoad?: () => void
): RenderResult {
  const width = Math.max(1, Math.round(doc.width))
  const height = Math.max(1, Math.round(doc.height))

  if (targetCanvas.width !== width) targetCanvas.width = width
  if (targetCanvas.height !== height) targetCanvas.height = height

  const ctx = getPixelContext(targetCanvas)
  ctx.clearRect(0, 0, width, height)

  const boundsMap = new Map<string, LayerBounds>()
  const rasterMap = new Map<string, RasterizedLayer>()

  for (const layer of doc.layers) {
    const raster = rasterizeLayer(layer, onImageLoad)
    if (raster) {
      boundsMap.set(layer.id, raster.bounds)
      rasterMap.set(layer.id, raster)

      if (layer.visible && layer.opacity > 0) {
        ctx.save()
        ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity))
        ctx.imageSmoothingEnabled = false
        ctx.drawImage(raster.canvas, raster.offsetX, raster.offsetY)
        ctx.restore()
      }
    } else if (layer.type === "pixel") {
      boundsMap.set(layer.id, {
        x: layer.x,
        y: layer.y,
        width: 0,
        height: 0,
      })
    }
  }

  return { boundsMap, rasterMap }
}

export function hitTestLayers(
  doc: EditorDocument,
  rasterMap: Map<string, RasterizedLayer>,
  px: number,
  py: number
): string | null {
  for (let i = doc.layers.length - 1; i >= 0; i--) {
    const layer = doc.layers[i]
    if (!layer.visible || layer.locked) continue
    const raster = rasterMap.get(layer.id)
    if (!raster) continue

    const localX = px - raster.offsetX
    const localY = py - raster.offsetY
    if (
      localX >= 0 &&
      localY >= 0 &&
      localX < raster.canvas.width &&
      localY < raster.canvas.height
    ) {
      const ctx = raster.canvas.getContext("2d", { willReadFrequently: true })
      if (ctx) {
        const pixel = ctx.getImageData(localX, localY, 1, 1).data
        if (pixel[3] > 10) {
          return layer.id
        }
      }
    }
  }

  for (let i = doc.layers.length - 1; i >= 0; i--) {
    const layer = doc.layers[i]
    if (!layer.visible || layer.locked) continue
    const raster = rasterMap.get(layer.id)
    if (!raster) continue
    const { x, y, width, height } = raster.bounds
    if (px >= x && py >= y && px < x + width && py < y + height) {
      return layer.id
    }
  }

  return null
}

export function floodFillPixelLayer(
  layer: PixelLayer,
  canvasWidth: number,
  canvasHeight: number,
  canvasX: number,
  canvasY: number,
  fillColor: string
): Record<string, string> {
  if (
    canvasX < 0 ||
    canvasY < 0 ||
    canvasX >= canvasWidth ||
    canvasY >= canvasHeight
  ) {
    return layer.pixels
  }

  const next = { ...layer.pixels }
  const startLocalX = canvasX - layer.x
  const startLocalY = canvasY - layer.y
  const targetColor = next[`${startLocalX},${startLocalY}`] ?? null
  const normalizedFill = completeHexColor(fillColor).toUpperCase()

  if (targetColor && targetColor.toUpperCase() === normalizedFill) {
    return layer.pixels
  }

  const queue: [number, number][] = [[canvasX, canvasY]]
  const visited = new Set<string>()
  const maxSteps = canvasWidth * canvasHeight + 16
  let steps = 0

  while (queue.length > 0 && steps < maxSteps) {
    const [cx, cy] = queue.shift()!
    const visitKey = `${cx},${cy}`
    if (visited.has(visitKey)) continue
    visited.add(visitKey)
    steps += 1

    if (cx < 0 || cy < 0 || cx >= canvasWidth || cy >= canvasHeight) continue

    const lx = cx - layer.x
    const ly = cy - layer.y
    const key = `${lx},${ly}`
    const current = next[key] ?? null

    const matches =
      targetColor === null
        ? current === null
        : current !== null &&
          current.toUpperCase() === targetColor.toUpperCase()

    if (!matches) continue

    next[key] = normalizedFill
    queue.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1])
  }

  return next
}

export function exportScaledCanvasDataUrl(
  sourceCanvas: HTMLCanvasElement,
  scale = 1
): string {
  const safeScale = Math.max(1, Math.round(scale))
  if (safeScale === 1) {
    return sourceCanvas.toDataURL("image/png")
  }
  const scaled = createOffscreen(
    sourceCanvas.width * safeScale,
    sourceCanvas.height * safeScale
  )
  const ctx = getPixelContext(scaled)
  ctx.drawImage(sourceCanvas, 0, 0, scaled.width, scaled.height)
  return scaled.toDataURL("image/png")
}

export function computeTrimBounds(
  canvas: HTMLCanvasElement
): LayerBounds | null {
  const w = canvas.width
  const h = canvas.height
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (!ctx) return null
  const data = ctx.getImageData(0, 0, w, h).data

  let minX = w
  let minY = h
  let maxX = -1
  let maxY = -1

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 0) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return null
  }

  return {
    x: minX,
    y: minY,
    width: maxX - minX + 1,
    height: maxY - minY + 1,
  }
}
