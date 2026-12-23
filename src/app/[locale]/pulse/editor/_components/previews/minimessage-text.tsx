"use client"

import {
  Component,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { createPortal } from "react-dom"
import RawMiniMessageText from "@/app/[locale]/tools/(tools)/color-text-generator/_components/mini-message-text"
import { useEditorPlatform } from "../../_lib/editor-platform"
import { useEditorMedia } from "../module-header"
import {
  resolveSessionTexture,
  stripHytaleUnsupportedTags,
} from "../../_lib/minimessage-helper"
import { VanillaMinecraftTooltip } from "./preview-shared"

const ASTRAL_REGEX = /[\u{10000}-\u{10FFFF}]/gu

const PUA_BASE = 0xe200

function shieldAstralChars(text: string): {
  safeText: string
  tokens: Map<string, string>
} {
  const tokens = new Map<string, string>()
  let idx = 0
  const safeText = text.replace(ASTRAL_REGEX, (match) => {
    let candidate = String.fromCharCode(PUA_BASE + (idx % 2000))
    while (text.includes(candidate) && idx < 4000) {
      idx++
      candidate = String.fromCharCode(PUA_BASE + (idx % 2000))
    }
    idx++
    tokens.set(candidate, match)
    return candidate
  })
  return { safeText, tokens }
}

function restoreTextNodes(root: HTMLElement, tokens: Map<string, string>) {
  if (tokens.size === 0) return
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  let node: Node | null = walker.nextNode()
  while (node) {
    const val = node.nodeValue
    if (val) {
      let next = val
      for (const [key, emoji] of tokens) {
        if (next.includes(key)) {
          next = next.replaceAll(key, emoji)
        }
      }
      if (next !== val) node.nodeValue = next
    }
    node = walker.nextNode()
  }
}

function fixUnderlines(root: HTMLElement) {
  const applyUnderlineToLeaves = (parent: HTMLElement) => {
    for (const child of Array.from(parent.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) {
        if ((child.nodeValue ?? "").length === 0) continue
        const wrap = document.createElement("span")
        wrap.dataset.fpUnderlineLeaf = "1"
        wrap.style.textDecorationLine = "underline"
        wrap.style.textDecorationColor = "currentColor"
        wrap.style.textDecorationThickness = "2px"
        wrap.style.textUnderlineOffset = "2px"
        parent.insertBefore(wrap, child)
        wrap.appendChild(child)
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        const el = child as HTMLElement
        const tag = el.tagName.toUpperCase()
        if (
          tag === "BR" ||
          tag === "IMG" ||
          el.hasAttribute("data-mm-sprite") ||
          el.hasAttribute("data-mc-player-head") ||
          el.hasAttribute("data-mm-player-head")
        ) {
          continue
        }
        if (
          el.style.textDecoration === "none" &&
          el.dataset.fpUnderlineCleared !== "1"
        ) {
          continue
        }
        if (el.children.length === 0) {
          el.style.textDecorationLine = "underline"
          el.style.textDecorationColor = "currentColor"
          el.style.textDecorationThickness = "2px"
          el.style.textUnderlineOffset = "2px"
        } else {
          applyUnderlineToLeaves(el)
        }
      }
    }
  }

  const candidates = root.querySelectorAll<HTMLElement>(
    '[style*="underline"], u'
  )
  for (const el of Array.from(candidates)) {
    if (el.dataset.fpUnderlineLeaf === "1") continue
    const deco = el.style.textDecoration || el.style.textDecorationLine || ""
    const hasUnderline = el.tagName === "U" || deco.includes("underline")
    if (!hasUnderline) continue

    if (el.children.length === 0) {
      el.style.textDecorationLine = "underline"
      el.style.textDecorationColor = "currentColor"
      el.style.textDecorationThickness = "2px"
      el.style.textUnderlineOffset = "2px"
    } else {
      const hasLineThrough = deco.includes("line-through")
      el.style.textDecoration = hasLineThrough ? "line-through" : "none"
      el.dataset.fpUnderlineCleared = "1"
      applyUnderlineToLeaves(el)
    }
  }
}

function preserveTrailingLineBreak(root: HTMLElement) {
  const findLastMeaningful = (node: Node): Node | null => {
    for (let child = node.lastChild; child; child = child.previousSibling) {
      if (child.nodeType === Node.TEXT_NODE) {
        if ((child.nodeValue ?? "").length > 0) return child
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        const el = child as HTMLElement
        if (
          el.tagName === "BR" ||
          el.tagName === "IMG" ||
          el.dataset.fpTrailingBrSpacer === "1" ||
          el.hasAttribute("data-mm-sprite") ||
          el.hasAttribute("data-mc-player-head")
        ) {
          return el
        }
        const deep = findLastMeaningful(el)
        if (deep) return deep
      }
    }
    return null
  }

  const last = findLastMeaningful(root)
  if (
    last &&
    last.nodeType === Node.ELEMENT_NODE &&
    (last as HTMLElement).tagName === "BR"
  ) {
    const next = last.nextSibling as HTMLElement | null
    if (next && next.dataset?.fpTrailingBrSpacer === "1") return
    const spacer = document.createElement("span")
    spacer.dataset.fpTrailingBrSpacer = "1"
    spacer.textContent = "\u200B"
    last.parentNode?.insertBefore(spacer, last.nextSibling)
  }
}

function computeMinecraftPixelShadow(cssColor: string): string {
  const rgbMatch = cssColor.match(
    /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i
  )
  if (rgbMatch) {
    const r = Math.floor(Number(rgbMatch[1]) * 0.25)
    const g = Math.floor(Number(rgbMatch[2]) * 0.25)
    const b = Math.floor(Number(rgbMatch[3]) * 0.25)
    return `rgb(${r}, ${g}, ${b})`
  }
  const hexMatch = cssColor.trim().match(/^#([0-9a-f]{6})$/i)
  if (hexMatch) {
    const n = Number.parseInt(hexMatch[1], 16)
    const r = Math.floor(((n >> 16) & 255) * 0.25)
    const g = Math.floor(((n >> 8) & 255) * 0.25)
    const b = Math.floor((n & 255) * 0.25)
    return `rgb(${r}, ${g}, ${b})`
  }
  return "rgba(0, 0, 0, 0.55)"
}

function decodeMojangSkinUrl(base64Value: string): string | null {
  try {
    const raw = atob(base64Value.trim())
    const parsed = JSON.parse(raw) as {
      textures?: { SKIN?: { url?: string } }
    }
    const url = parsed?.textures?.SKIN?.url
    if (typeof url !== "string" || !url) return null
    if (url.startsWith("http://textures.minecraft.net/")) {
      return `https://${url.slice("http://".length)}`
    }
    return url
  } catch {
    return null
  }
}

function enhanceSessionTextures(root: HTMLElement) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const matches: Text[] = []
  let node = walker.nextNode()
  while (node) {
    if (node.nodeValue && node.nodeValue.includes("\uE301")) {
      matches.push(node as Text)
    }
    node = walker.nextNode()
  }
  if (matches.length === 0) return

  for (const textNode of matches) {
    const parent = textNode.parentElement
    if (!parent || parent.dataset.fpTexture === "1") continue
    const val = textNode.nodeValue ?? ""
    const frag = document.createDocumentFragment()
    const parts = val.split(/(\uE301[^\uE302]+\uE302)/)
    for (const part of parts) {
      if (!part) continue
      if (part.startsWith("\uE301") && part.endsWith("\uE302")) {
        const fileName = part.slice(1, -1)
        const resolved = resolveSessionTexture(fileName)
        if (!resolved) continue

        if (resolved.kind === "json") {
          let maxX = 0
          let maxY = 0
          const decodedFrames: Array<{ x: number; y: number; url: string }> = []
          for (const f of resolved.frames) {
            const url = decodeMojangSkinUrl(f.value)
            if (!url) continue
            if (f.x > maxX) maxX = f.x
            if (f.y > maxY) maxY = f.y
            decodedFrames.push({ x: f.x, y: f.y, url })
          }
          if (decodedFrames.length === 0) continue

          const cols = maxX + 1
          const rows = maxY + 1
          const grid = document.createElement("span")
          grid.dataset.fpTexture = "1"
          grid.dataset.fpTextureKind = "json"
          grid.style.display = "inline-grid"
          grid.style.gridTemplateColumns = `repeat(${cols}, 1em)`
          grid.style.gridTemplateRows = `repeat(${rows}, 1em)`
          grid.style.verticalAlign = "middle"
          grid.style.lineHeight = "1"
          grid.style.columnGap = "0"
          grid.style.rowGap = "0.125em"

          for (const frame of decodedFrames) {
            const cell = document.createElement("span")
            cell.style.display = "block"
            cell.style.width = "1em"
            cell.style.height = "1em"
            cell.style.gridColumn = String(frame.x + 1)
            cell.style.gridRow = String(frame.y + 1)
            cell.style.backgroundImage = `url("${frame.url}")`
            cell.style.backgroundSize = "800% 800%"
            cell.style.backgroundPosition = "-1em -1em"
            cell.style.backgroundRepeat = "no-repeat"
            cell.style.imageRendering = "pixelated"
            cell.style.filter = "drop-shadow(rgba(0, 0, 0, 0.7) 2px 2px 0px)"
            grid.appendChild(cell)
          }
          frag.appendChild(grid)
        } else {
          const grid = document.createElement("span")
          grid.dataset.fpTexture = "1"
          grid.dataset.fpTextureKind = "png"
          grid.style.display = "inline-grid"
          grid.style.verticalAlign = "middle"
          grid.style.lineHeight = "1"
          grid.style.columnGap = "0"
          grid.style.rowGap = "0.125em"

          const probe = new Image()
          probe.onload = () => {
            if (!grid.isConnected) return
            const cols = Math.max(1, Math.round(probe.naturalWidth / 8))
            const rows = Math.max(1, Math.round(probe.naturalHeight / 8))
            grid.style.gridTemplateColumns = `repeat(${cols}, 1em)`
            grid.style.gridTemplateRows = `repeat(${rows}, 1em)`

            const cells = document.createDocumentFragment()
            for (let y = 0; y < rows; y++) {
              for (let x = 0; x < cols; x++) {
                const cell = document.createElement("span")
                cell.style.display = "block"
                cell.style.width = "1em"
                cell.style.height = "1em"
                cell.style.gridColumn = String(x + 1)
                cell.style.gridRow = String(y + 1)
                cell.style.backgroundImage = `url("${resolved.src}")`
                cell.style.backgroundSize = `${cols * 100}% ${rows * 100}%`
                cell.style.backgroundPosition = `-${x}em -${y}em`
                cell.style.backgroundRepeat = "no-repeat"
                cell.style.imageRendering = "pixelated"
                cell.style.filter = "drop-shadow(rgba(0, 0, 0, 0.7) 2px 2px 0px)"
                cells.appendChild(cell)
              }
            }
            grid.replaceChildren(cells)
          }
          probe.src = resolved.src
          frag.appendChild(grid)
        }
      } else {
        frag.appendChild(document.createTextNode(part))
      }
    }
    parent.replaceChild(frag, textNode)
  }
}

function enhanceGreetingPixels(root: HTMLElement) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const matches: Text[] = []
  let node = walker.nextNode()
  while (node) {
    if (node.nodeValue && node.nodeValue.includes("\uE300")) {
      matches.push(node as Text)
    }
    node = walker.nextNode()
  }
  if (matches.length === 0) return

  const renderedRoot = root.firstElementChild as HTMLElement | null
  if (renderedRoot) {
    renderedRoot.style.lineHeight = "1.125"
  }
  if (root.parentElement) {
    root.parentElement.style.lineHeight = "1.125"
  }

  for (const textNode of matches) {
    const parent = textNode.parentElement
    if (!parent || parent.dataset.fpPixel === "1") continue
    const val = textNode.nodeValue ?? ""
    if (!val.includes("\uE300")) continue
    const bg =
      parent.style.color || getComputedStyle(parent).color || "#ffffff"
    const shadow = computeMinecraftPixelShadow(bg)
    const frag = document.createDocumentFragment()
    for (const part of val.split(/(\uE300)/)) {
      if (!part) continue
      if (part === "\uE300") {
        const px = document.createElement("span")
        px.dataset.fpPixel = "1"
        px.style.display = "inline-block"
        px.style.width = "1em"
        px.style.height = "1em"
        px.style.backgroundColor = bg
        px.style.verticalAlign = "-0.125em"
        px.style.marginRight = "0.125em"
        px.style.boxShadow = `0.125em 0.125em 0 ${shadow}`
        px.style.lineHeight = "1"
        frag.appendChild(px)
      } else {
        frag.appendChild(document.createTextNode(part))
      }
    }
    parent.replaceChild(frag, textNode)
  }
}

function fixAnimatedSprites(root: HTMLElement, cleanups: Array<() => void>) {
  const canvases = root.querySelectorAll<HTMLCanvasElement>(
    "[data-mm-sprite] canvas"
  )
  for (const canvas of Array.from(canvases)) {
    if (canvas.dataset.fpAnimSprite === "1" || canvas.dataset.fpAnimSprite === "pending") {
      continue
    }
    const w = canvas.width
    const h = canvas.height
    if (w <= 0 || h <= w || h % w !== 0) continue

    const frameCount = h / w
    canvas.dataset.fpAnimSprite = "pending"

    let cancelled = false
    let rafId = 0
    let intervalId: number | null = null
    let attempts = 0

    const tryCapture = () => {
      if (cancelled || !canvas.isConnected) return
      const curW = canvas.width
      const curH = canvas.height
      if (curW <= 0 || curH <= curW || curH % curW !== 0) return

      const ctx = canvas.getContext("2d")
      if (!ctx) return

      let hasPixels = false
      try {
        const data = ctx.getImageData(0, 0, curW, curH).data
        for (let i = 3; i < data.length; i += 4) {
          if (data[i] > 0) {
            hasPixels = true
            break
          }
        }
      } catch {
        canvas.dataset.fpAnimSprite = "1"
        return
      }

      if (!hasPixels) {
        if (++attempts < 90) {
          rafId = window.requestAnimationFrame(tryCapture)
        }
        return
      }

      const sheet = document.createElement("canvas")
      sheet.width = curW
      sheet.height = curH
      const sheetCtx = sheet.getContext("2d")
      if (!sheetCtx) return
      sheetCtx.drawImage(canvas, 0, 0)

      canvas.dataset.fpAnimSprite = "1"
      canvas.width = curW
      canvas.height = curW

      const drawFrame = (idx: number) => {
        const c = canvas.getContext("2d")
        if (!c) return
        c.imageSmoothingEnabled = false
        c.clearRect(0, 0, curW, curW)
        c.drawImage(sheet, 0, idx * curW, curW, curW, 0, 0, curW, curW)
      }

      let frame = 0
      drawFrame(0)
      intervalId = window.setInterval(() => {
        if (cancelled || !canvas.isConnected) {
          if (intervalId !== null) window.clearInterval(intervalId)
          return
        }
        frame = (frame + 1) % frameCount
        drawFrame(frame)
      }, 180)
    }

    rafId = window.requestAnimationFrame(tryCapture)
    cleanups.push(() => {
      cancelled = true
      if (rafId) window.cancelAnimationFrame(rafId)
      if (intervalId !== null) window.clearInterval(intervalId)
    })
  }
}

class MiniMessageErrorBoundary extends Component<
  { fallback: string; className?: string; children: ReactNode },
  { hasError: boolean; lastFallback: string }
> {
  constructor(props: {
    fallback: string
    className?: string
    children: ReactNode
  }) {
    super(props)
    this.state = { hasError: false, lastFallback: props.fallback }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  static getDerivedStateFromProps(
    props: { fallback: string },
    state: { hasError: boolean; lastFallback: string }
  ) {
    if (props.fallback !== state.lastFallback) {
      return { hasError: false, lastFallback: props.fallback }
    }
    return null
  }

  render() {
    if (this.state.hasError) {
      return (
        <span className={this.props.className}>
          {this.props.fallback.replace(/<[^>]+>/g, "")}
        </span>
      )
    }
    return this.props.children
  }
}

function appendSafeEditorTooltipNodes(source: Node, dest: Node) {
  for (const child of Array.from(source.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) {
      dest.appendChild(document.createTextNode(child.textContent ?? ""))
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      const el = child as HTMLElement
      const tag = el.tagName.toUpperCase()
      if (tag === "BR") {
        dest.appendChild(document.createElement("br"))
      } else if (tag === "IMG") {
        const src = el.getAttribute("src") ?? ""
        if (src.startsWith("/") || src.startsWith("https://") || src.startsWith("data:image/")) {
          const img = document.createElement("img")
          img.src = src
          img.alt = el.getAttribute("alt") ?? ""
          const style = el.getAttribute("style")
          if (style) img.setAttribute("style", style)
          img.style.imageRendering = "pixelated"
          dest.appendChild(img)
        }
      } else if (tag === "SPAN") {
        const clone = document.createElement("span")
        const style = el.getAttribute("style")
        if (style) clone.setAttribute("style", style)
        for (const attr of [
          "data-mm-player-head",
          "data-mc-player-head",
          "data-mm-sprite",
          "data-mc-font",
        ]) {
          const val = el.getAttribute(attr)
          if (val !== null) clone.setAttribute(attr, val)
        }
        appendSafeEditorTooltipNodes(el, clone)
        dest.appendChild(clone)
      } else {
        appendSafeEditorTooltipNodes(el, dest)
      }
    }
  }
}

const tooltipHeadCache = new Map<string, string | null>()

const tooltipHeadPending = new Map<string, Promise<string | null>>()

function fetchTooltipHeadSrc(identifier: string, hat: boolean): Promise<string | null> {
  const key = `${identifier.toLowerCase()}:${hat ? "1" : "0"}`
  if (tooltipHeadCache.has(key)) {
    return Promise.resolve(tooltipHeadCache.get(key) ?? null)
  }
  const existing = tooltipHeadPending.get(key)
  if (existing) return existing

  const req = fetch(
    `/api/mojang/info?username=${encodeURIComponent(identifier)}&hat=${hat ? "true" : "false"}`
  )
    .then(async (res) => {
      if (!res.ok) return null
      const data = (await res.json()) as { headSrc?: string | null }
      return typeof data.headSrc === "string" ? data.headSrc : null
    })
    .catch(() => null)
    .then((src) => {
      tooltipHeadCache.set(key, src)
      tooltipHeadPending.delete(key)
      return src
    })

  tooltipHeadPending.set(key, req)
  return req
}

function hydrateTooltipPlayerHeads(container: HTMLElement): () => void {
  let cancelled = false
  for (const el of container.querySelectorAll<HTMLElement>("[data-mm-player-head]")) {
    const raw = el.dataset.mmPlayerHead
    if (!raw) continue
    let payload: { name?: string; uuid?: string; hat?: boolean }
    try {
      payload = JSON.parse(raw) as { name?: string; uuid?: string; hat?: boolean }
    } catch {
      continue
    }
    const identifier = (payload.name || payload.uuid || "").trim()
    if (!identifier) continue
    const hat = payload.hat !== false

    el.style.display = "inline-block"
    el.style.width = "1em"
    el.style.height = "1em"
    el.style.verticalAlign = "0em"

    const applyImg = (src: string | null) => {
      if (cancelled || !src) return
      const img = document.createElement("img")
      img.src = src
      img.alt = identifier
      img.style.width = "100%"
      img.style.height = "100%"
      img.style.display = "block"
      img.style.imageRendering = "pixelated"
      el.replaceChildren(img)
    }

    const cacheKey = `${identifier.toLowerCase()}:${hat ? "1" : "0"}`
    if (tooltipHeadCache.has(cacheKey)) {
      applyImg(tooltipHeadCache.get(cacheKey) ?? null)
    } else {
      void fetchTooltipHeadSrc(identifier, hat).then(applyImg)
    }
  }
  return () => {
    cancelled = true
  }
}

function fixBrokenMojanglesGlyphs(root: HTMLElement) {
  const UNIFONT_GLYPHS = /([\u2690\u2691]+)/g
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const nodes: Text[] = []
  let cur: Node | null
  while ((cur = walker.nextNode())) {
    const textNode = cur as Text
    const parent = textNode.parentElement
    if (!parent || parent.closest("[data-fp-unifont]")) continue
    if (textNode.nodeValue && UNIFONT_GLYPHS.test(textNode.nodeValue)) {
      nodes.push(textNode)
    }
    UNIFONT_GLYPHS.lastIndex = 0
  }
  for (const textNode of nodes) {
    const parent = textNode.parentNode
    const val = textNode.nodeValue
    if (!parent || !val) continue
    const frag = document.createDocumentFragment()
    let last = 0
    UNIFONT_GLYPHS.lastIndex = 0
    let match: RegExpExecArray | null
    while ((match = UNIFONT_GLYPHS.exec(val)) !== null) {
      if (match.index > last) {
        frag.appendChild(document.createTextNode(val.slice(last, match.index)))
      }
      const span = document.createElement("span")
      span.dataset.fpUnifont = "1"
      span.style.fontFamily = '"MinecraftJavaUniform", monospace'
      span.textContent = match[1]
      frag.appendChild(span)
      last = match.index + match[0].length
    }
    if (last < val.length) {
      frag.appendChild(document.createTextNode(val.slice(last)))
    }
    parent.replaceChild(frag, textNode)
  }
}

function DynamicMinecraftHoverTooltip({
  html,
  x,
  y,
}: {
  html: string
  x: number
  y: number
}) {
  const contentRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = contentRef.current
    if (!container) return
    container.replaceChildren()
    const parsed = new DOMParser().parseFromString(html, "text/html")
    appendSafeEditorTooltipNodes(parsed.body, container)
    return hydrateTooltipPlayerHeads(container)
  }, [html])

  const viewportW = typeof window !== "undefined" ? window.innerWidth : 1024
  const viewportH = typeof window !== "undefined" ? window.innerHeight : 768
  const flipLeft = x + 220 > viewportW
  const left = flipLeft ? Math.max(8, x - 14) : x + 14
  const top = Math.max(8, Math.min(viewportH - 80, y - 16))

  return createPortal(
    <div
      className="fp-editor-root pointer-events-none fixed z-50"
      style={{
        left,
        top,
        transform: flipLeft ? "translateX(-100%)" : undefined,
      }}
    >
      <VanillaMinecraftTooltip className="max-w-md px-2.5 py-1.5">
        <div
          ref={contentRef}
          className="minimessage w-fit font-[Minecraft] text-[15px] leading-snug wrap-break-word whitespace-pre-wrap text-white [text-shadow:2px_2px_0px_rgba(0,0,0,0.65)]"
        />
      </VanillaMinecraftTooltip>
    </div>,
    document.body
  )
}

export function MiniMessageText({
  text,
  className,
}: {
  text: string
  className?: string
}) {
  const { isHytale } = useEditorPlatform()
  const { mediaRevision } = useEditorMedia()
  const containerRef = useRef<HTMLSpanElement>(null)
  const effectiveText = useMemo(
    () => (isHytale ? stripHytaleUnsupportedTags(text) : text),
    [isHytale, text]
  )
  const { safeText, tokens } = useMemo(
    () => shieldAstralChars(effectiveText),
    [effectiveText]
  )
  const [hoverTip, setHoverTip] = useState<{
    html: string
    x: number
    y: number
    source: string
  } | null>(null)

  const activeTip =
    !isHytale && hoverTip && hoverTip.source === text ? hoverTip : null

  useEffect(() => {
    if (!activeTip) return
    const hide = () => setHoverTip(null)
    window.addEventListener("blur", hide)
    window.addEventListener("scroll", hide, true)
    return () => {
      window.removeEventListener("blur", hide)
      window.removeEventListener("scroll", hide, true)
    }
  }, [activeTip])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    let observer: MutationObserver | null = null
    const spriteCleanups: Array<() => void> = []
    const postProcess = () => {
      observer?.disconnect()
      if (tokens.size > 0) restoreTextNodes(el, tokens)
      fixUnderlines(el)
      preserveTrailingLineBreak(el)
      enhanceGreetingPixels(el)
      enhanceSessionTextures(el)
      fixBrokenMojanglesGlyphs(el)
      fixAnimatedSprites(el, spriteCleanups)
      observer?.observe(el, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["width", "height"],
      })
    }

    observer = new MutationObserver(postProcess)
    postProcess()
    return () => {
      observer?.disconnect()
      for (const cleanup of spriteCleanups) cleanup()
    }
  }, [safeText, tokens, mediaRevision])

  const handleMouseMoveCapture = (e: ReactMouseEvent<HTMLSpanElement>) => {
    if (isHytale) return
    const target = (e.target as HTMLElement | null)?.closest<HTMLElement>(
      "[data-mc-tooltip]"
    )
    const html = target?.dataset.mcTooltip
    if (html) {
      e.stopPropagation()
      setHoverTip({ html, x: e.clientX, y: e.clientY, source: text })
    } else if (hoverTip) {
      setHoverTip(null)
    }
  }

  return (
    <>
      <span
        ref={containerRef}
        className="contents"
        onMouseMoveCapture={handleMouseMoveCapture}
        onMouseLeave={() => {
          if (hoverTip) setHoverTip(null)
        }}
      >
        <MiniMessageErrorBoundary fallback={text} className={className}>
          <RawMiniMessageText
            key={mediaRevision}
            text={safeText}
            className={className}
          />
        </MiniMessageErrorBoundary>
      </span>
      {activeTip && (
        <DynamicMinecraftHoverTooltip
          html={activeTip.html}
          x={activeTip.x}
          y={activeTip.y}
        />
      )}
    </>
  )
}
