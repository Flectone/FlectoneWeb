import { Component, type MiniMessage } from "minimessage-js"

export type TranslationMap = Record<string, string>

export interface PreviewCapabilities {
  hover: boolean
  click: boolean
  allowedClickActions?: readonly string[]
  insert: boolean
  scoreNbtSelector: boolean
}

const DEFAULT_CAPABILITIES: PreviewCapabilities = {
  hover: true,
  click: true,
  insert: true,
  scoreNbtSelector: true,
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
}

function normalizeFontKey(fontKey: string): string {
  return fontKey.startsWith("minecraft:") ? fontKey.slice(10) : fontKey
}

function resolveFontFamily(fontKey: string): string | null {
  const name = normalizeFontKey(fontKey).toLowerCase()
  switch (name) {
    case "uniform":
      return '"MinecraftUniform", monospace'
    case "alt":
      return '"MinecraftAlt", "MinecraftUniform", monospace'
    case "illageralt":
      return '"MinecraftIllagerAlt", "MinecraftUniform", monospace'
    case "smallcaps":
      return '"MinecraftSmallCaps", "Minecraft", "MinecraftUniform", monospace'
    case "default":
      return '"Minecraft", "MinecraftDefault", "MinecraftUniform", monospace'
    default:
      return null
  }
}

export function prepareComponent(
  component: Component,
  translations: TranslationMap
): Component {
  const transformedChildren = component
    .children()
    .map((child) => prepareComponent(child, translations))

  if (component.type === "translatable") {
    const key = component.key()
    const fallback = component.fallback()
    if (fallback !== null && !(key in translations)) {
      return Component.text(fallback)
        .style(component.style())
        .children(transformedChildren)
    }
    return component.children(transformedChildren)
  }

  return component.children(transformedChildren)
}

function hasAnyFont(component: Component): boolean {
  if (component.style().font() !== null) return true
  return component.children().some(hasAnyFont)
}

export function renderComponentWithFonts(
  component: Component,
  target: HTMLElement,
  renderer: MiniMessage
): void {
  if (!hasAnyFont(component)) {
    renderer.toHTML(component, target)
    return
  }

  const children = component.children()
  const shallow = component.children([])

  const temp = document.createElement("span")
  renderer.toHTML(shallow, temp)

  const renderedNode = temp.firstElementChild as HTMLElement | null
  if (!renderedNode) {
    for (const child of children) {
      renderComponentWithFonts(child, target, renderer)
    }
    return
  }

  const fontKey = component.style().font()?.asString()
  if (fontKey) {
    renderedNode.dataset.mcFont = fontKey
    const family = resolveFontFamily(fontKey)
    if (family) {
      renderedNode.style.fontFamily = family
    }
  }

  target.appendChild(renderedNode)

  for (const child of children) {
    renderComponentWithFonts(child, renderedNode, renderer)
  }
}

const KNOWN_NBT_VALUES: Record<string, string> = {
  health: "20.0f",
  foodlevel: "20",
  xplevel: "30",
  air: "300s",
  dimension: '"minecraft:overworld"',
  pos: "[0.0d, 64.0d, 0.0d]",
  selecteditemslot: "0",
  gametype: "0",
  customname: '"Custom"',
}

const SELECTOR_PREVIEW_NAMES: Record<string, string[]> = {
  "@p": ["MISQZY"],
  "@s": ["MISQZY"],
  "@r": ["TheFaser"],
  "@a": ["TheFaser", "Realepi_Bars_", "MISQZY"],
  "@e": ["MISQZY", "Pig", "Zombie"],
}

interface MiscJsonPayload {
  score?: { name?: string; objective?: string }
  nbt?: string
  block?: string
  entity?: string
  storage?: string
  selector?: string
  separator?: string | { text?: string }
}

function resolveSelectorSeparator(
  separator: MiscJsonPayload["separator"]
): string {
  if (typeof separator === "string") return separator
  if (
    separator &&
    typeof separator === "object" &&
    typeof separator.text === "string"
  ) {
    return separator.text
  }
  return ", "
}

function enhanceShowItemTooltip(
  rawTooltip: string,
  translations: TranslationMap
): string | null {
  const match =
    /^<span>([a-z0-9_.-]+:[a-z0-9_/.-]+)(?: x(\d+))?<\/span>$/i.exec(
      rawTooltip.trim()
    )
  if (!match) return null

  const itemId = match[1]
  const count = match[2] ? Number.parseInt(match[2], 10) : 1
  const [namespace, path] = itemId.split(":")
  const itemName =
    translations[`item.${namespace}.${path}`] ??
    translations[`block.${namespace}.${path}`] ??
    itemId

  const countSuffix =
    count > 1 ? ` <span style="color: #aaaaaa;">×${count}</span>` : ""

  return `<span style="color: #ffffff;">${escapeHtml(itemName)}</span>${countSuffix}<br/><span style="color: #555555;">${escapeHtml(itemId)}</span>`
}

interface PlayerHeadPayload {
  name?: string
  id?: string
  texture?: string
  hat?: boolean
}

const VANILLA_HEAD_TEXTURE_RE =
  /^minecraft:entity\/player\/(?:wide|slim)\/(?:alex|ari|efe|kai|makena|noor|steve|sunny|zuri)$/i

const HEAD_CACHE_LIMIT = 256
const headDataCache = new Map<string, string | null>()
const headInFlight = new Map<string, Promise<string | null>>()

let fallbackHeadDataUrl: string | null = null

function getFallbackHeadUrl(): string {
  if (fallbackHeadDataUrl) return fallbackHeadDataUrl
  if (typeof document === "undefined") return ""

  const canvas = document.createElement("canvas")
  canvas.width = 8
  canvas.height = 8
  const ctx = canvas.getContext("2d")
  if (!ctx) return ""

  ctx.fillStyle = "#C69674"
  ctx.fillRect(0, 0, 8, 8)
  ctx.fillStyle = "#3B2716"
  ctx.fillRect(0, 0, 8, 2)
  ctx.fillRect(0, 2, 1, 2)
  ctx.fillRect(7, 2, 1, 2)
  ctx.fillStyle = "#FFFFFF"
  ctx.fillRect(1, 4, 1, 1)
  ctx.fillRect(6, 4, 1, 1)
  ctx.fillStyle = "#4A3A8C"
  ctx.fillRect(2, 4, 1, 1)
  ctx.fillRect(5, 4, 1, 1)
  ctx.fillStyle = "#6E4730"
  ctx.fillRect(2, 6, 4, 1)
  ctx.fillRect(3, 7, 2, 1)

  fallbackHeadDataUrl = canvas.toDataURL("image/png")
  return fallbackHeadDataUrl
}

function headCacheKey(identifier: string, hat: boolean): string {
  const normalized =
    /^[A-Za-z0-9_]{1,16}$/.test(identifier) ||
    /^[0-9a-f-]{32,36}$/i.test(identifier)
      ? identifier.toLowerCase()
      : identifier
  return `${normalized}:${hat ? "1" : "0"}`
}

function fetchPlayerHead(
  identifier: string,
  hat: boolean
): Promise<string | null> {
  const key = headCacheKey(identifier, hat)

  if (headDataCache.has(key)) {
    return Promise.resolve(headDataCache.get(key) ?? null)
  }

  const pending = headInFlight.get(key)
  if (pending) return pending

  const url = `/api/mojang/info?username=${encodeURIComponent(identifier)}&hat=${hat ? "true" : "false"}`
  const request = fetch(url)
    .then(async (res) => {
      if (!res.ok) return null
      const data = (await res.json()) as { headSrc?: string | null }
      return typeof data.headSrc === "string" ? data.headSrc : null
    })
    .catch(() => null)
    .then((src) => {
      headInFlight.delete(key)
      headDataCache.set(key, src)
      if (headDataCache.size > HEAD_CACHE_LIMIT) {
        const oldest = headDataCache.keys().next().value
        if (oldest !== undefined) headDataCache.delete(oldest)
      }
      return src
    })

  headInFlight.set(key, request)
  return request
}

function enhancePlayerHeads(root: HTMLElement): () => void {
  const timers: ReturnType<typeof setTimeout>[] = []
  let disposed = false

  for (const el of root.querySelectorAll<HTMLElement>(
    "[data-mm-player-head]"
  )) {
    const raw = el.dataset.mmPlayerHead
    if (!raw) continue

    let payload: PlayerHeadPayload
    try {
      payload = JSON.parse(raw) as PlayerHeadPayload
    } catch {
      continue
    }

    if (payload.texture && VANILLA_HEAD_TEXTURE_RE.test(payload.texture)) {
      continue
    }

    const identifier = payload.name ?? payload.id ?? payload.texture
    if (!identifier) {
      continue
    }

    const hat = payload.hat !== false
    const cacheKey = headCacheKey(identifier, hat)

    el.removeAttribute("data-mm-player-head")
    el.dataset.mcPlayerHead = identifier
    el.style.display = "inline-block"
    el.style.width = "1em"
    el.style.height = "1em"
    el.style.verticalAlign = "-0.16em"

    const img = document.createElement("img")
    img.alt = identifier
    img.style.display = "block"
    img.style.width = "100%"
    img.style.height = "100%"
    img.style.objectFit = "contain"
    img.style.imageRendering = "pixelated"

    const cached = headDataCache.get(cacheKey)
    if (cached !== undefined) {
      img.src = cached ?? getFallbackHeadUrl()
      el.replaceChildren(img)
      continue
    }

    img.src = getFallbackHeadUrl()
    el.replaceChildren(img)

    const timer = setTimeout(() => {
      if (disposed) return
      fetchPlayerHead(identifier, hat).then((src) => {
        if (disposed || !img.isConnected) return
        if (src) {
          img.src = src
        }
      })
    }, 250)

    timers.push(timer)
  }

  return () => {
    disposed = true
    for (const timer of timers) {
      clearTimeout(timer)
    }
  }
}

export function enhanceRenderedDom(
  root: HTMLElement,
  translations: TranslationMap,
  locale: "ru_ru" | "en_us",
  capabilities: PreviewCapabilities = DEFAULT_CAPABILITIES
): () => void {
  const isRu = locale === "ru_ru"

  for (const el of root.querySelectorAll<HTMLElement>("[data-mm-misc]")) {
    if (!capabilities.scoreNbtSelector) {
      el.replaceChildren()
      continue
    }

    const raw = el.dataset.mmMisc
    if (!raw) continue

    let data: MiscJsonPayload
    try {
      data = JSON.parse(raw) as MiscJsonPayload
    } catch {
      continue
    }

    if (data.score) {
      const name = data.score.name ?? "player"
      const objective = data.score.objective ?? "objective"
      const textNode = document.createTextNode("0")
      el.insertBefore(textNode, el.firstChild)
      if (capabilities.hover) {
        el.style.borderBottom = "1px dotted currentColor"
        if (!el.dataset.mcTooltip) {
          const label = isRu ? "Счёт" : "Score"
          el.dataset.mcTooltip = `<span style="color: #ffffff;">${label}</span><br/><span style="color: #aaaaaa;">${escapeHtml(name)}</span> <span style="color: #555555;">•</span> <span style="color: #55ff55;">${escapeHtml(objective)}</span>`
        }
      }
      continue
    }

    if (typeof data.nbt === "string") {
      const path = data.nbt
      const sourceType = data.block
        ? "block"
        : data.entity
          ? "entity"
          : "storage"
      const sourceTarget = data.block ?? data.entity ?? data.storage ?? ""
      const previewValue = KNOWN_NBT_VALUES[path.toLowerCase()] ?? `{${path}}`
      const textNode = document.createTextNode(previewValue)
      el.insertBefore(textNode, el.firstChild)
      if (capabilities.hover) {
        el.style.borderBottom = "1px dotted currentColor"
        if (!el.dataset.mcTooltip) {
          el.dataset.mcTooltip = `<span style="color: #ffffff;">NBT (${sourceType})</span><br/><span style="color: #aaaaaa;">${escapeHtml(sourceTarget)}</span> <span style="color: #555555;">→</span> <span style="color: #ffaa00;">${escapeHtml(path)}</span>`
        }
      }
      continue
    }

    if (typeof data.selector === "string") {
      const pattern = data.selector
      const base = pattern.slice(0, 2).toLowerCase()
      const names = SELECTOR_PREVIEW_NAMES[base]
      if (names) {
        const separator = resolveSelectorSeparator(data.separator)
        const resolved = names.join(separator)
        if (el.firstChild && el.firstChild.nodeType === Node.TEXT_NODE) {
          el.firstChild.textContent = resolved
        } else {
          el.insertBefore(document.createTextNode(resolved), el.firstChild)
        }
      }
      if (capabilities.hover) {
        el.style.borderBottom = "1px dotted currentColor"
        if (!el.dataset.mcTooltip) {
          const label = isRu ? "Селектор" : "Selector"
          el.dataset.mcTooltip = `<span style="color: #ffffff;">${label}</span><br/><span style="color: #55ffff;">${escapeHtml(pattern)}</span>`
        }
      }
    }
  }

  for (const el of root.querySelectorAll<HTMLElement>("[data-mc-tooltip]")) {
    if (!capabilities.hover) {
      el.removeAttribute("data-mc-tooltip")
      continue
    }

    const raw = el.dataset.mcTooltip
    if (!raw) continue
    const enhanced = enhanceShowItemTooltip(raw, translations)
    if (enhanced) {
      el.dataset.mcTooltip = enhanced
    }
  }

  for (const el of root.querySelectorAll<HTMLElement>(
    "[data-mc-click-action]"
  )) {
    const action = el.dataset.mcClickAction ?? ""
    const allowed =
      capabilities.click &&
      (!capabilities.allowedClickActions ||
        capabilities.allowedClickActions.includes(action))

    if (!allowed) {
      el.removeAttribute("data-mc-click-action")
      el.removeAttribute("data-mc-click-value")
      el.removeAttribute("data-mc-click-nbt")
      continue
    }

    el.style.cursor = "pointer"
  }

  for (const el of root.querySelectorAll<HTMLElement>("[data-mc-insertion]")) {
    if (!capabilities.insert) {
      el.removeAttribute("data-mc-insertion")
      continue
    }

    el.style.cursor = "pointer"
  }

  return enhancePlayerHeads(root)
}
