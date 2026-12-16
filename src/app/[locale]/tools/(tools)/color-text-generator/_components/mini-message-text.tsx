"use client"

import {
  type MouseEvent as ReactMouseEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react"
import { createPortal } from "react-dom"
import { Component, MiniMessage, Tag, TagResolver } from "minimessage-js"
import MinecraftTranslations from "@minimessage-js/translations"
import { useLocale, useTranslations } from "next-intl"
import {
  DEFAULT_SPRITE_VERSION,
  createSpriteTextures,
  tintSprites,
} from "@/lib/minecraft-sprites"
import type { SpriteVersion } from "@/lib/minecraft-sprites"
import { toast } from "@/components/ui/toast"
import { legacyToMiniMessage, type TextFormat } from "./legacy-format"
import {
  enhanceRenderedDom,
  prepareComponent,
  renderComponentWithFonts,
  type PreviewCapabilities,
  type TranslationMap,
} from "./mini-message-enhancer"
import { useChatInput } from "./chat-input-context"
import { MinecraftTooltipFrame } from "./minecraft-canvas"

const miniMessageComponent = MiniMessage.builder()
  .editTags((tags) =>
    tags.resolver(
      TagResolver.dynamic("padding", (args) => {
        const count = args.peek()?.asInt() ?? 0
        const spaces = Math.max(0, Math.min(512, count))

        return Tag.selfClosingInserting(Component.text(" ".repeat(spaces)))
      })
    )
  )
  .build()

const renderers = new Map<string, MiniMessage>()

function getMinimessageRenderer(
  version: SpriteVersion,
  language: "ru_ru" | "en_us"
): MiniMessage {
  const key = `${version}:${language}`
  const cached = renderers.get(key)

  if (cached) return cached

  const renderer = MiniMessage.builder()
    .resourcePacks(createSpriteTextures(version))
    .translations(MinecraftTranslations.get(language))
    .build()

  renderers.set(key, renderer)

  return renderer
}

function getTranslations(language: "ru_ru" | "en_us"): TranslationMap {
  return MinecraftTranslations.get(language) as unknown as TranslationMap
}

function renderMiniMessage(
  text: string,
  target: HTMLElement,
  filterPrefix: string,
  version: SpriteVersion,
  language: "ru_ru" | "en_us",
  capabilities: PreviewCapabilities
) {
  if (!text) {
    target.replaceChildren()
    return
  }

  const translations = getTranslations(language)
  const renderer = getMinimessageRenderer(version, language)
  const rawComponent = miniMessageComponent.deserialize(text)
  const prepared = prepareComponent(rawComponent, translations)
  const content = document.createElement("span")

  renderComponentWithFonts(prepared, content, renderer)
  const cleanupEnhanced = enhanceRenderedDom(
    content,
    translations,
    language,
    capabilities
  )

  target.replaceChildren(content)

  const cleanupTint = tintSprites(content, filterPrefix)

  return () => {
    cleanupEnhanced()
    cleanupTint()
    content.replaceChildren()
  }
}

function appendSafeTooltipNodes(source: Node, dest: Node) {
  for (const child of Array.from(source.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) {
      dest.appendChild(document.createTextNode(child.textContent ?? ""))
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      const el = child as HTMLElement
      const tag = el.tagName.toUpperCase()
      if (tag === "BR") {
        dest.appendChild(document.createElement("br"))
      } else if (tag === "SPAN") {
        const clone = document.createElement("span")
        if (el.getAttribute("style")) {
          clone.setAttribute("style", el.getAttribute("style") ?? "")
        }
        appendSafeTooltipNodes(el, clone)
        dest.appendChild(clone)
      } else {
        appendSafeTooltipNodes(el, dest)
      }
    }
  }
}

interface FloatingTooltipState {
  html: string
  x: number
  y: number
  source: string
}

function MinecraftFloatingTooltip({
  tooltip,
}: {
  tooltip: FloatingTooltipState
}) {
  const contentRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = contentRef.current
    if (!container) return

    container.replaceChildren()
    const parsed = new DOMParser().parseFromString(tooltip.html, "text/html")
    appendSafeTooltipNodes(parsed.body, container)
  }, [tooltip.html])

  const viewportW = typeof window !== "undefined" ? window.innerWidth : 1024
  const viewportH = typeof window !== "undefined" ? window.innerHeight : 768
  const flipLeft = tooltip.x + 280 > viewportW
  const left = flipLeft ? Math.max(8, tooltip.x - 14) : tooltip.x + 14
  const top = Math.max(8, Math.min(viewportH - 80, tooltip.y - 16))

  return createPortal(
    <div
      className="pointer-events-none fixed z-50"
      style={{
        left,
        top,
        transform: flipLeft ? "translateX(-100%)" : undefined,
      }}
    >
      <MinecraftTooltipFrame>
        <div
          ref={contentRef}
          className="minimessage max-w-xs font-[Minecraft] text-base leading-snug wrap-break-word whitespace-pre-wrap text-white [text-shadow:2px_2px_0px_rgba(0,0,0,0.65)]"
        />
      </MinecraftTooltipFrame>
    </div>,
    document.body
  )
}

interface MiniMessageTextProps {
  text: string
  format?: TextFormat
  className?: string
  spriteVersion?: SpriteVersion
  language?: string
  interactive?: boolean
  capabilities?: PreviewCapabilities
}

const ALL_ENABLED_CAPABILITIES: PreviewCapabilities = {
  hover: true,
  click: true,
  insert: true,
  scoreNbtSelector: true,
}

const ALL_DISABLED_CAPABILITIES: PreviewCapabilities = {
  hover: false,
  click: false,
  insert: false,
  scoreNbtSelector: false,
}

export default function MiniMessageText({
  text,
  format = "minimessage",
  className = "",
  spriteVersion = DEFAULT_SPRITE_VERSION,
  interactive = true,
  capabilities,
}: MiniMessageTextProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "")
  const locale = useLocale()
  const tInteractive = useTranslations(
    "FlectoneTools.ColorTextGenerator.Interactive"
  )
  const chatInput = useChatInput()
  const [tooltip, setTooltip] = useState<FloatingTooltipState | null>(null)

  const resolvedCapabilities = capabilities
    ? interactive
      ? capabilities
      : { ...capabilities, hover: false, click: false, insert: false }
    : interactive
      ? ALL_ENABLED_CAPABILITIES
      : ALL_DISABLED_CAPABILITIES

  const canHover = resolvedCapabilities.hover
  const canClick = resolvedCapabilities.click
  const canInsert = resolvedCapabilities.insert
  const canScoreNbtSelector = resolvedCapabilities.scoreNbtSelector
  const allowedClickActions = resolvedCapabilities.allowedClickActions
  const allowedClickKey = allowedClickActions?.join(",") ?? "*"

  useEffect(() => {
    const el = ref.current

    if (!el) return

    const source = format === "legacy" ? legacyToMiniMessage(text) : text

    return renderMiniMessage(
      source,
      el,
      `mm-${id}`,
      spriteVersion,
      locale == "ru" ? "ru_ru" : "en_us",
      {
        hover: canHover,
        click: canClick,
        allowedClickActions,
        insert: canInsert,
        scoreNbtSelector: canScoreNbtSelector,
      }
    )
  }, [
    text,
    format,
    spriteVersion,
    id,
    locale,
    canHover,
    canClick,
    canInsert,
    canScoreNbtSelector,
    allowedClickKey,
    allowedClickActions,
  ])

  const activeTooltip =
    canHover && text && tooltip && tooltip.source === text ? tooltip : null

  useEffect(() => {
    if (!activeTooltip) return

    const hide = () => setTooltip(null)
    window.addEventListener("blur", hide)
    window.addEventListener("scroll", hide, true)
    return () => {
      window.removeEventListener("blur", hide)
      window.removeEventListener("scroll", hide, true)
    }
  }, [activeTooltip])

  const handleMouseMove = (e: ReactMouseEvent<HTMLSpanElement>) => {
    if (!canHover) return

    const target = (e.target as HTMLElement | null)?.closest<HTMLElement>(
      "[data-mc-tooltip]"
    )
    const html = target?.dataset.mcTooltip

    if (!html) {
      if (tooltip) setTooltip(null)
      return
    }

    setTooltip({ html, x: e.clientX, y: e.clientY, source: text })
  }

  const handleMouseLeave = () => {
    if (tooltip) setTooltip(null)
  }

  const handleClick = async (e: ReactMouseEvent<HTMLSpanElement>) => {
    if (!canClick && !canInsert) return

    const origin = e.target as HTMLElement | null
    if (!origin) return

    const insertEl = canInsert
      ? origin.closest<HTMLElement>("[data-mc-insertion]")
      : null
    const clickEl = canClick
      ? origin.closest<HTMLElement>("[data-mc-click-action]")
      : null

    if (canInsert && e.shiftKey && insertEl?.dataset.mcInsertion) {
      const value = insertEl.dataset.mcInsertion
      chatInput?.appendChatInput(value)
      try {
        await navigator.clipboard.writeText(value)
      } catch {}
      toast.add({
        type: "success",
        description: tInteractive("inserted", { value }),
      })
      return
    }

    if (canClick && clickEl?.dataset.mcClickAction) {
      const action = clickEl.dataset.mcClickAction
      if (allowedClickActions && !allowedClickActions.includes(action)) {
        return
      }
      const value = clickEl.dataset.mcClickValue ?? ""
      const nbt = clickEl.dataset.mcClickNbt

      switch (action) {
        case "copy_to_clipboard":
          try {
            await navigator.clipboard.writeText(value)
            toast.add({
              type: "success",
              description: tInteractive("copiedValue", { value }),
            })
          } catch {
            toast.add({
              type: "info",
              description: tInteractive("copiedValue", { value }),
            })
          }
          break
        case "open_url":
          if (/^https?:\/\//i.test(value)) {
            window.open(value, "_blank", "noopener,noreferrer")
          }
          toast.add({
            type: "info",
            description: tInteractive("openUrl", { value }),
          })
          break
        case "open_file":
          toast.add({
            type: "info",
            description: tInteractive("openFile", { value }),
          })
          break
        case "run_command":
          toast.add({
            type: "info",
            description: tInteractive("runCommand", { value }),
          })
          break
        case "suggest_command":
          chatInput?.setChatInput(value)
          toast.add({
            type: "info",
            description: tInteractive("suggestCommand", { value }),
          })
          break
        case "change_page":
          toast.add({
            type: "info",
            description: tInteractive("changePage", { value }),
          })
          break
        case "custom":
          toast.add({
            type: "info",
            description: tInteractive("custom", {
              value: nbt ? `${value} (${nbt})` : value,
            }),
          })
          break
      }
      return
    }

    if (canInsert && insertEl?.dataset.mcInsertion) {
      toast.add({
        type: "info",
        description: tInteractive("insertHint", {
          value: insertEl.dataset.mcInsertion,
        }),
      })
    }
  }

  return (
    <>
      <span
        ref={ref}
        className={`minimessage ${className}`}
        onMouseMove={canHover ? handleMouseMove : undefined}
        onMouseLeave={canHover ? handleMouseLeave : undefined}
        onClick={canClick || canInsert ? handleClick : undefined}
      />
      {activeTooltip && <MinecraftFloatingTooltip tooltip={activeTooltip} />}
    </>
  )
}
