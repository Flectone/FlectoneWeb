"use client"

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import {
  GripVertical,
  RotateCcw,
  Trash2,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { MinecraftBackgroundCanvas, MinecraftStoneButton } from "@/app/[locale]/tools/(tools)/color-text-generator/_components/minecraft-canvas"
import { getAtPath } from "../../_lib/bundle-diff"
import type { PulseConfigBundle } from "../../_lib/bundle-types"
import { useEditorI18n } from "../../_lib/editor-i18n"
import { useEditorPlatform } from "../../_lib/editor-platform"
import {
  resolveFlectoneMiniMessage,
  type PulseMessageContext,
} from "../../_lib/minimessage-helper"
import type { DestinationValue, ToastStyle } from "../../_lib/types"
import {
  HYTALE_STAGE_PCT_PER_BLOCK,
  Hytale3DPlayer,
  Minecraft3DPlayer,
  PLAYER_FEET_PCT,
  PLAYER_HEAD_TOP_PCT,
  STAGE_PCT_PER_BLOCK,
} from "../minecraft-3d-player"
import { MiniMessageText } from "./minimessage-text"
import { FrameAnimationControls, MC_ASSETS, MinecraftBlinkingCursor, MinecraftItemSprite, PREVIEW_BG, StageActionButton, StageBackdrop, useDragReorder } from "./preview-shared"

interface CanvasMessageNode {
  id: string
  label: string
  prefixMiniMessage?: string
  literalPrefix?: string
  rawText: string
  slot?: "chat" | "destination"
  context?: PulseMessageContext
}

export function InteractiveChatNodesCanvas({
  nodes,
  activeId,
  onSelect,
  onReorder,
  onAdd,
  addLabel,
  onDeleteActive,
  deleteLabel,
  destination,
  fcolors,
  bundle,
  lang = "ru_ru",
  sampleMessage,
  extraPreviewLine,
}: {
  nodes: CanvasMessageNode[]
  activeId: string
  onSelect: (id: string) => void
  onReorder?: (fromIdx: number, toIdx: number) => void
  onAdd?: () => void
  addLabel?: string
  onDeleteActive?: () => void
  deleteLabel?: string
  destination?: DestinationValue
  fcolors: Record<string, string>
  bundle?: PulseConfigBundle
  lang?: string
  sampleMessage?: string
  extraPreviewLine?: string
}) {
  const { t } = useEditorI18n()
  const { isHytale } = useEditorPlatform()
  const resolvedAddLabel = addLabel ?? t("common.add")
  const resolvedDeleteLabel = deleteLabel ?? t("common.delete")
  const chatListRef = useRef<HTMLDivElement>(null)
  const dnd = useDragReorder(onReorder)
  const destinationNodes = nodes.filter((n) => n.slot === "destination")
  const chatNodes = nodes.filter((n) => n.slot !== "destination")

  const listIdentity = `${chatNodes.length}:${chatNodes[0]?.id ?? ""}`
  const [pagedState, setPagedState] = useState<{ key: string; limit: number }>({
    key: listIdentity,
    limit: 40,
  })
  const baseLimit = pagedState.key === listIdentity ? pagedState.limit : 40
  const activeIdx = chatNodes.findIndex((n) => n.id === activeId)
  const effectiveLimit = Math.max(
    baseLimit,
    activeIdx >= 0 ? activeIdx + 12 : 40
  )
  const visibleChatNodes =
    chatNodes.length > effectiveLimit
      ? chatNodes.slice(0, effectiveLimit)
      : chatNodes
  const remainingCount = chatNodes.length - visibleChatNodes.length

  useEffect(() => {
    const container = chatListRef.current
    if (!container) return
    const activeBtn = container.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!activeBtn) return
    const targetTop =
      activeBtn.offsetTop -
      Math.max(0, (container.clientHeight - activeBtn.offsetHeight) / 2)
    container.scrollTop = Math.max(0, targetTop)
  }, [listIdentity])

  const renderLine = (
    node: CanvasMessageNode,
    compact = false,
    reorderIdx?: number
  ) => {
    const active = node.id === activeId
    const resolved = resolveFlectoneMiniMessage(node.rawText || " ", fcolors, {
      bundle,
      lang,
      message: sampleMessage,
      context: node.context,
    })
    const canDrag = dnd.enabled && typeof reorderIdx === "number"
    const indicator = canDrag ? dnd.getIndicatorPosition(reorderIdx) : null
    const isDragging = canDrag && dnd.dragIdx === reorderIdx

    return (
      <button
        key={node.id}
        type="button"
        aria-label={node.label}
        aria-pressed={active}
        onClick={() => onSelect(node.id)}
        {...(canDrag ? dnd.getItemProps(reorderIdx) : {})}
        className={cn(
          "group relative block min-w-0 border-l-[3px] px-2.5 py-1 text-left leading-[1.35] text-white [overflow-wrap:anywhere] transition-all outline-none",
          isHytale
            ? "rounded-xs text-[14.5px] [text-shadow:0_1px_2px_rgba(0,0,0,0.65)]"
            : "text-base [text-shadow:2px_2px_0px_rgba(0,0,0,0.7)]",
          canDrag ? "cursor-grab pr-7 active:cursor-grabbing" : "cursor-pointer",
          compact ? "w-fit max-w-full" : "w-full",
          isDragging
            ? "opacity-35"
            : active
              ? isHytale
                ? "border-[#e0c078] bg-[#192334]/88 opacity-100"
                : "border-[#6BB6FF] bg-black/68 opacity-100"
              : isHytale
                ? compact
                  ? "border-transparent bg-[#0e1520]/80 opacity-85 hover:bg-[#192334]/90 hover:opacity-100"
                  : "border-transparent bg-transparent opacity-65 hover:bg-white/6 hover:opacity-95"
                : "border-transparent bg-black/52 opacity-55 hover:bg-black/60 hover:opacity-95"
        )}
      >
        {indicator === "before" && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-30 h-[2px] bg-[#6BB6FF] shadow-[0_0_6px_#6BB6FF]"
          />
        )}
        {indicator === "after" && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-[2px] bg-[#6BB6FF] shadow-[0_0_6px_#6BB6FF]"
          />
        )}
        {node.prefixMiniMessage || node.literalPrefix ? (
          <span
            className={cn(
              "block w-full leading-[1.35] whitespace-pre-wrap text-white [overflow-wrap:anywhere]",
              isHytale
                ? "text-[14.5px] [text-shadow:0_1px_2px_rgba(0,0,0,0.65)]"
                : "text-base [text-shadow:2px_2px_0px_rgba(0,0,0,0.7)]"
            )}
          >
            {node.prefixMiniMessage && (
              <MiniMessageText
                text={resolveFlectoneMiniMessage(node.prefixMiniMessage, fcolors, {
                  bundle,
                  lang,
                  message: sampleMessage,
                })}
                className="inline"
              />
            )}
            {node.literalPrefix && (
              <span className="text-[#A6D8FF]">{node.literalPrefix}</span>
            )}
            <MiniMessageText text={resolved} className="inline" />
          </span>
        ) : (
          <MiniMessageText
            text={resolved}
            className={cn(
              "block w-full leading-[1.35] whitespace-pre-wrap text-white [overflow-wrap:anywhere]",
              isHytale
                ? "text-[14.5px] [text-shadow:0_1px_2px_rgba(0,0,0,0.65)]"
                : "text-base [text-shadow:2px_2px_0px_rgba(0,0,0,0.7)]"
            )}
          />
        )}
        {canDrag && (
          <GripVertical
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-1.5 size-3.5 -translate-y-1/2 text-white/60 opacity-0 transition-opacity group-hover:opacity-80"
          />
        )}
      </button>
    )
  }

  const destNode = destinationNodes[0]
  const destActive = Boolean(destNode && destNode.id === activeId)
  const destResolved = destNode
    ? resolveFlectoneMiniMessage(destNode.rawText || " ", fcolors, {
        bundle,
        lang,
        message: sampleMessage,
        context: destNode.context,
      })
    : ""
  const destSubtextResolved =
    destNode && destination?.subtext
      ? resolveFlectoneMiniMessage(destination.subtext, fcolors, {
          bundle,
          lang,
          message: sampleMessage,
          context: destNode.context,
        })
      : ""
  const destBossColor = (destination?.boss_bar?.color ?? "BLUE").toLowerCase()
  const destBossHealth = Math.max(
    0,
    Math.min(100, (destination?.boss_bar?.health ?? 1) * 100)
  )
  const destToastLang: "ru_ru" | "en_us" = lang.startsWith("en")
    ? "en_us"
    : "ru_ru"
  const destToastHeader =
    TOAST_HEADERS[destToastLang][destination?.toast?.style ?? "TASK"] ??
    TOAST_HEADERS[destToastLang].TASK

  const hasDestOverlay = Boolean(
    destNode &&
      destination &&
      destination.type !== "CHAT" &&
      destination.type !== "HEAD_TEXT"
  )

  return (
    <div className="relative flex h-[340px] w-full flex-col justify-between overflow-hidden rounded-lg bg-black p-3 font-[Minecraft] ring-1 ring-foreground/10 select-none sm:h-[380px]">
      <StageBackdrop dimAlpha={destination?.type === "TITLE" ? 0.28 : 0.2} />

      {hasDestOverlay && destNode && destination && (
        <div
          className={cn(
            "relative z-10 flex min-h-0 flex-1 px-2",
            destination.type === "BOSS_BAR"
              ? "items-start justify-center pt-2"
              : destination.type === "TOAST"
                ? "items-start justify-end pt-1"
                : "items-center justify-center"
          )}
        >
          <button
            type="button"
            aria-label={destNode.label}
            aria-pressed={destActive}
            onClick={() => onSelect(destNode.id)}
            className={cn(
              "max-w-full cursor-pointer rounded-md px-3 py-1.5 transition-all outline-none",
              destActive
                ? isHytale
                  ? "bg-[#192334]/55 opacity-100 ring-2 ring-[#e0c078]"
                  : "bg-black/35 opacity-100 ring-2 ring-[#6BB6FF]"
                : "opacity-75 hover:bg-black/25 hover:opacity-100"
            )}
          >
            {destination.type === "TITLE" && (
              <div className="flex flex-col items-center gap-1 text-center">
                <MiniMessageText
                  text={destResolved}
                  className={cn(
                    "inline-block max-w-full truncate leading-tight font-bold whitespace-nowrap text-white",
                    isHytale
                      ? "text-xl tracking-wide [text-shadow:0_2px_12px_rgba(0,0,0,0.75)] sm:text-2xl"
                      : "text-xl [text-shadow:3px_3px_0px_rgba(0,0,0,0.8)] sm:text-2xl"
                  )}
                />
                {destSubtextResolved && (
                  <MiniMessageText
                    text={destSubtextResolved}
                    className="inline-block max-w-full truncate text-sm whitespace-nowrap text-white [text-shadow:2px_2px_0px_rgba(0,0,0,0.75)] sm:text-base"
                  />
                )}
              </div>
            )}
            {destination.type === "SUBTITLE" && (
              <div className="flex flex-col items-center gap-1 text-center">
                {destSubtextResolved && (
                  <MiniMessageText
                    text={destSubtextResolved}
                    className={cn(
                      "inline-block max-w-full truncate leading-tight font-bold whitespace-nowrap text-white",
                      isHytale
                        ? "text-xl tracking-wide [text-shadow:0_2px_12px_rgba(0,0,0,0.75)] sm:text-2xl"
                        : "text-xl [text-shadow:3px_3px_0px_rgba(0,0,0,0.8)] sm:text-2xl"
                    )}
                  />
                )}
                <MiniMessageText
                  text={destResolved}
                  className={cn(
                    "inline-block max-w-full truncate text-base whitespace-nowrap text-white sm:text-lg",
                    isHytale
                      ? "[text-shadow:0_1px_6px_rgba(0,0,0,0.75)]"
                      : "[text-shadow:2px_2px_0px_rgba(0,0,0,0.75)]"
                  )}
                />
              </div>
            )}
            {destination.type === "ACTION_BAR" && (
              <div className="text-center">
                <MiniMessageText
                  text={destResolved}
                  className="inline-block max-w-full truncate text-base leading-snug whitespace-nowrap text-white [text-shadow:2px_2px_0px_rgba(0,0,0,0.75)] sm:text-lg"
                />
              </div>
            )}
            {destination.type === "BOSS_BAR" && (
              <div className="flex w-[320px] max-w-full flex-col items-center">
                <MiniMessageText
                  text={destResolved}
                  className="mb-1 inline-block max-w-full truncate text-[15px] leading-none whitespace-nowrap text-white [text-shadow:2px_2px_0px_rgba(0,0,0,0.75)]"
                />
                <div className="relative h-[10px] w-full">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`${MC_ASSETS}/gui/sprites/boss_bar/${destBossColor}_background.png`}
                    alt=""
                    className="absolute inset-0 h-full w-full object-fill [image-rendering:pixelated]"
                  />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`${MC_ASSETS}/gui/sprites/boss_bar/${destBossColor}_progress.png`}
                    alt=""
                    className="absolute inset-0 h-full w-full object-fill [image-rendering:pixelated]"
                    style={{ clipPath: `inset(0 ${100 - destBossHealth}% 0 0)` }}
                  />
                </div>
              </div>
            )}
            {destination.type === "TOAST" && (
              <div className="relative h-[60px] w-[300px] max-w-full text-left">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`${MC_ASSETS}/gui/sprites/toast/advancement.png`}
                  alt="Toast"
                  className="absolute inset-0 h-full w-full object-fill [image-rendering:pixelated]"
                />
                <div className="relative z-10 flex h-full items-center gap-2.5 pr-3 pl-3.5">
                  <MinecraftItemSprite
                    material={destination.toast?.icon ?? "minecraft:bell"}
                    size={28}
                  />
                  <div className="min-w-0 flex-1 overflow-hidden">
                    <div
                      className="truncate text-[13px] leading-[1.2]"
                      style={{ color: destToastHeader.color }}
                    >
                      {destSubtextResolved ? (
                        <MiniMessageText
                          text={destSubtextResolved}
                          className="text-[13px] leading-[1.2]"
                        />
                      ) : (
                        destToastHeader.text
                      )}
                    </div>
                    <div className="truncate text-[13px] leading-[1.2] text-white">
                      <MiniMessageText
                        text={destResolved}
                        className="text-[13px] leading-[1.2] text-white"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </button>
        </div>
      )}

      <div className="relative z-10 mt-auto flex w-full max-w-[40rem] flex-col">
        <div
          ref={chatListRef}
          onScroll={(e) => {
            if (remainingCount <= 0) return
            const el = e.currentTarget
            if (el.scrollHeight - el.scrollTop - el.clientHeight < 120) {
              setPagedState({
                key: listIdentity,
                limit: effectiveLimit + 40,
              })
            }
          }}
          className={cn(
            "flex w-full flex-col overflow-x-hidden overflow-y-auto [scrollbar-color:rgba(255,255,255,0.28)_transparent] [scrollbar-width:thin]",
            hasDestOverlay
              ? "max-h-[168px] sm:max-h-[196px]"
              : "max-h-[268px] sm:max-h-[304px]",
            isHytale
              ? "gap-0.5 rounded-md border border-white/10 bg-[#0e1520]/78 p-1.5 backdrop-blur-[2px]"
              : "gap-0"
          )}
        >
          {visibleChatNodes.map((node, idx) => renderLine(node, false, idx))}
          {remainingCount > 0 && (
            <button
              type="button"
              onClick={() =>
                setPagedState({
                  key: listIdentity,
                  limit: effectiveLimit + 60,
                })
              }
              className="w-full cursor-pointer border-l-[3px] border-transparent bg-black/55 px-2.5 py-1.5 text-left font-sans text-xs text-white/75 transition hover:bg-black/70 hover:text-white"
            >
              {t("surfacePreview.showMore", { remainingCount })}
            </button>
          )}
          {extraPreviewLine && (
            <div
              className={cn(
                "w-full min-w-0 border-l-[3px] border-transparent px-2.5 py-1 leading-[1.35] text-white [overflow-wrap:anywhere]",
                isHytale
                  ? "text-[14.5px] [text-shadow:0_1px_2px_rgba(0,0,0,0.65)]"
                  : "bg-black/55 text-base [text-shadow:2px_2px_0px_rgba(0,0,0,0.7)]"
              )}
            >
              <MiniMessageText
                text={resolveFlectoneMiniMessage(extraPreviewLine, fcolors, {
                  bundle,
                  lang,
                  message: sampleMessage,
                })}
                className={cn(
                  "block w-full leading-[1.35] whitespace-pre-wrap text-white [overflow-wrap:anywhere]",
                  isHytale
                    ? "text-[14.5px] [text-shadow:0_1px_2px_rgba(0,0,0,0.65)]"
                    : "text-base [text-shadow:2px_2px_0px_rgba(0,0,0,0.7)]"
                )}
              />
            </div>
          )}
        </div>
        <div className="mt-2 flex w-full items-center gap-1.5">
          <div
            className={cn(
              "flex h-8 min-w-0 flex-1 items-center px-2.5 leading-none text-white/85",
              isHytale
                ? "rounded-md border border-white/10 bg-[#0d141f]/82 text-sm"
                : "bg-black/55 text-base [text-shadow:2px_2px_0px_rgba(0,0,0,0.7)]"
            )}
          >
            <MinecraftBlinkingCursor />
          </div>
          {onAdd && (
            <button
              type="button"
              onClick={onAdd}
              className="shrink-0 cursor-pointer outline-none"
            >
              <StageActionButton className="h-8! px-3.5 [&_span]:text-[0.95rem]! [&_span]:tracking-normal!">
                + {resolvedAddLabel}
              </StageActionButton>
            </button>
          )}
          {onDeleteActive && (
            <button
              type="button"
              aria-label={resolvedDeleteLabel}
              onClick={onDeleteActive}
              className="group shrink-0 cursor-pointer outline-none"
            >
              <StageActionButton
                square
                danger
                className="size-8! p-0! group-hover:[&_span]:text-[#FF5555]!"
              >
                <Trash2 className={cn("size-4", !isHytale && "drop-shadow-[2px_2px_0_#3F3F3F]")} />
              </StageActionButton>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

const TOAST_HEADERS: Record<
  "ru_ru" | "en_us",
  Record<ToastStyle, { text: string; color: string }>
> = {
  ru_ru: {
    TASK: { text: "Достижение получено!", color: "#FFFF00" },
    GOAL: { text: "Цель достигнута!", color: "#FFFF00" },
    CHALLENGE: { text: "Испытание завершено!", color: "#FF55FF" },
  },
  en_us: {
    TASK: { text: "Advancement Made!", color: "#FFFF00" },
    GOAL: { text: "Goal Reached!", color: "#FFFF00" },
    CHALLENGE: { text: "Challenge Complete!", color: "#FF55FF" },
  },
}

function splitBubbleChunks(
  text: string,
  maxLength = 30,
  maxCount = 3
): string[] {
  const safeMax = Math.max(8, maxLength)
  const safeCount = Math.max(1, Math.min(6, maxCount))
  if (text.includes("<br>") || text.includes("\n")) {
    return text.split(/<br\s*\/?>|\n/i).slice(0, safeCount)
  }
  const plain = text.replace(/<[^>]+>/g, "")
  if (plain.length <= safeMax) return [text]
  const words = text.split(" ")
  const lines: string[] = []
  let cur = ""
  let curLen = 0
  for (const w of words) {
    const wLen = w.replace(/<[^>]+>/g, "").length
    if (cur && curLen + 1 + wLen > safeMax) {
      lines.push(cur)
      cur = w
      curLen = wLen
    } else {
      cur = cur ? `${cur} ${w}` : w
      curLen += (cur ? 1 : 0) + wLen
    }
  }
  if (cur) lines.push(cur)
  return lines.slice(0, safeCount)
}

export function LiveMinecraftSurfacePreview({
  rawText,
  destination,
  fcolors,
  sampleMessage,
  context,
  bundle,
  lang = "ru_ru",
  hideVanillaNametag = false,
  headLayerMode = "head_text",
  bubbleOptions,
  interactiveLines,
  selectedLineIdx,
  onSelectLine,
  onReorderLine,
  onAddLine,
  onDeleteActiveLine,
}: {
  rawText: string
  destination: DestinationValue
  fcolors: Record<string, string>
  sampleMessage?: string
  context?: PulseMessageContext
  bundle?: PulseConfigBundle
  lang?: string
  hideVanillaNametag?: boolean
  headLayerMode?: "head_text" | "nameplate" | "scoreboard" | "belowname"
  bubbleOptions?: {
    maxLength?: number
    maxCount?: number
    animationTime?: number
    offsetY?: number
    space?: number
    scale?: number
    row?: number
    movable?: boolean
  }
  interactiveLines?: string[]
  selectedLineIdx?: number
  onSelectLine?: (idx: number) => void
  onReorderLine?: (fromIdx: number, toIdx: number) => void
  onAddLine?: () => void
  onDeleteActiveLine?: () => void
}) {
  const { t } = useEditorI18n()
  const { isHytale } = useEditorPlatform()
  const lineDnd = useDragReorder(onReorderLine)
  const resolvedSampleMessage =
    sampleMessage ??
    (isHytale
      ? lang.startsWith("en")
        ? "Anyone up for exploring a dungeon?"
        : "Кто пойдёт исследовать данж?"
      : lang.startsWith("en")
        ? "Hey! Selling elytra for 12 diamonds"
        : "Привет! Продам элитры за 12 алмазов")
  const [animSeq, setAnimSeq] = useState(0)

  const animTriggerKey = `${rawText}|${resolvedSampleMessage}|${bubbleOptions?.maxLength ?? ""}|${bubbleOptions?.scale ?? ""}|${bubbleOptions?.offsetY ?? ""}|${bubbleOptions?.space ?? ""}|${bubbleOptions?.animationTime ?? ""}|${animSeq}`

  const isSingleLineSurface =
    destination.type === "ACTION_BAR" ||
    destination.type === "TITLE" ||
    destination.type === "SUBTITLE" ||
    destination.type === "BOSS_BAR" ||
    destination.type === "TOAST"

  const stripLineBreaks = (s: string) =>
    s.replace(/(?:<br\s*\/?>|<newline>|\r?\n)+/gi, " ").trim()

  const effectiveRawText = isSingleLineSurface
    ? stripLineBreaks(rawText)
    : rawText

  const resolved = resolveFlectoneMiniMessage(effectiveRawText, fcolors, {
    displayName: "TheFaser",
    player: "TheFaser",
    message: resolvedSampleMessage,
    context,
    bundle,
    lang,
  })

  const bubbleLines = useMemo(() => {
    if (
      destination.type !== "HEAD_TEXT" ||
      hideVanillaNametag ||
      !bubbleOptions ||
      !rawText.includes("<message>")
    ) {
      return [resolved]
    }
    const chunks = splitBubbleChunks(
      resolvedSampleMessage,
      bubbleOptions.maxLength ?? 30,
      bubbleOptions.maxCount ?? 3
    )
    return chunks.map((chunk) =>
      resolveFlectoneMiniMessage(rawText, fcolors, {
        displayName: "TheFaser",
        player: "TheFaser",
        message: chunk,
        bundle,
        lang,
      })
    )
  }, [
    destination.type,
    hideVanillaNametag,
    resolved,
    resolvedSampleMessage,
    bubbleOptions,
    rawText,
    fcolors,
    bundle,
    lang,
  ])

  const subtextResolved = destination.subtext
    ? resolveFlectoneMiniMessage(
        isSingleLineSurface
          ? stripLineBreaks(destination.subtext)
          : destination.subtext,
        fcolors,
        {
          displayName: "TheFaser",
          player: "TheFaser",
          message: resolvedSampleMessage,
          bundle,
          lang,
        }
      )
    : ""

  const bossColorName = (destination.boss_bar?.color ?? "BLUE").toLowerCase()
  const overlayName = destination.boss_bar?.overlay ?? "PROGRESS"
  const notchFile =
    overlayName !== "PROGRESS" ? overlayName.toLowerCase() : null
  const healthPct = Math.max(
    0,
    Math.min(100, Math.round((destination.boss_bar?.health ?? 1) * 100))
  )

  const toastStyle = destination.toast?.style ?? "TASK"
  const toastHeader = TOAST_HEADERS[lang === "en_us" ? "en_us" : "ru_ru"][toastStyle]

  const isTransparentHeadBg = (bg: string) =>
    isHytale ||
    /^#[0-9a-fA-F]{6}00$/i.test(bg) ||
    bg === "transparent" ||
    bg === "0"

  const headScale = isHytale
    ? 1
    : Math.max(
        0.55,
        Math.min(1.6, bubbleOptions?.scale ?? destination.head_text?.scale ?? 1)
      )
  const headBg = isHytale
    ? "#00000000"
    : (destination.head_text?.background ?? "#00000040")
  const isTransparentBg = isTransparentHeadBg(headBg)
  const animTicks = isHytale
    ? 0
    : (bubbleOptions?.animationTime ?? destination.head_text?.animation_time ?? 5)
  const animMs = animTicks > 0 ? Math.max(50, Math.min(2000, animTicks * 50)) : 0
  const effectiveOffsetY =
    bubbleOptions?.offsetY ??
    destination.head_text?.offset_y ??
    (isHytale ? 1.8 : 0.2)
  const effectiveSpace =
    bubbleOptions?.space ??
    destination.head_text?.space ??
    (isHytale ? 0.25 : 0.3)

  const calcHeadRowBottomPct = (
    row: number,
    offsetY: number,
    space: number,
    scale: number
  ) =>
    isHytale
      ? PLAYER_FEET_PCT +
        (offsetY + 0.08 + row * space) * HYTALE_STAGE_PCT_PER_BLOCK
      : PLAYER_HEAD_TOP_PCT +
        (offsetY + row * space * scale) * STAGE_PCT_PER_BLOCK

  const getHeadTextRowBottomPct = (row: number) =>
    calcHeadRowBottomPct(row, effectiveOffsetY, effectiveSpace, headScale)

  const vanillaNametagBottomPct = PLAYER_HEAD_TOP_PCT + 0.08 * STAGE_PCT_PER_BLOCK

  const activeLoc =
    bundle?.localizations[lang] ??
    bundle?.localizations.ru_ru ??
    bundle?.localizations.en_us

  const scoreboardEnabled = Boolean(
    getAtPath(bundle?.message, "scoreboard.enable") ?? true
  )
  const scoreboardNameVisible = Boolean(
    getAtPath(bundle?.message, "scoreboard.name_visible") ?? false
  )
  const showVanillaNametag =
    !hideVanillaNametag && (!scoreboardEnabled || scoreboardNameVisible)

  const resolvedVanillaNametag = useMemo(() => {
    if (!showVanillaNametag) return ""
    if (!scoreboardEnabled) return "TheFaser"
    const teamColor = String(
      getAtPath(bundle?.message, "scoreboard.color") ?? "<white>"
    )
    const prefix = String(getAtPath(activeLoc, "message.scoreboard.prefix") ?? "")
    const suffix = String(getAtPath(activeLoc, "message.scoreboard.suffix") ?? "")
    return resolveFlectoneMiniMessage(
      `${prefix}${teamColor}TheFaser${suffix}`,
      fcolors,
      {
        displayName: "TheFaser",
        player: "TheFaser",
        bundle,
        lang,
      }
    )
  }, [showVanillaNametag, scoreboardEnabled, bundle, activeLoc, fcolors, lang])

  const objectiveEnabled = Boolean(
    getAtPath(bundle?.message, "scoreboard.objective.enable") ?? true
  )
  const belowNameEnabled = Boolean(
    getAtPath(bundle?.message, "scoreboard.objective.belowname.enable") ?? false
  )
  const showBelowName =
    !isHytale && showVanillaNametag && objectiveEnabled && belowNameEnabled

  const resolvedBelowName = useMemo(() => {
    if (!showBelowName) return ""
    const rawScore = String(
      getAtPath(activeLoc, "message.scoreboard.objective.belowname.score") ??
        "<replacement:ping>"
    )
    const rawScoreFormat = String(
      getAtPath(activeLoc, "message.scoreboard.objective.belowname.score_format") ??
        "<fcolor:1><score>"
    )
    const rawDisplayFormat = String(
      getAtPath(
        activeLoc,
        "message.scoreboard.objective.belowname.display_format"
      ) ?? "<fcolor:1>мс"
    )
    const scoreVal = rawScore.includes("ping") ? "24" : rawScore || "24"
    const combined = [
      rawScoreFormat.replaceAll("<score>", scoreVal).trim(),
      rawDisplayFormat.trim(),
    ]
      .filter(Boolean)
      .join(" ")
    return resolveFlectoneMiniMessage(combined, fcolors, {
      displayName: "TheFaser",
      player: "TheFaser",
      bundle,
      lang,
    })
  }, [showBelowName, activeLoc, fcolors, bundle, lang])

  const nameplateLayer = useMemo(() => {
    if (
      headLayerMode === "nameplate" ||
      headLayerMode === "scoreboard" ||
      !bundle
    ) {
      return { items: [], fixedRows: new Set<number>() }
    }
    const npEnabled = Boolean(getAtPath(bundle.message, "nameplate.enable") ?? false)
    if (!npEnabled) {
      return { items: [], fixedRows: new Set<number>() }
    }
    const npDestType = String(
      getAtPath(bundle.message, "nameplate.destination.type") ?? "HEAD_TEXT"
    ).toUpperCase()
    if (npDestType !== "HEAD_TEXT") {
      return { items: [], fixedRows: new Set<number>() }
    }
    const npValuesRaw = getAtPath(activeLoc, "message.nameplate.values")
    const npLines = Array.isArray(npValuesRaw)
      ? npValuesRaw.map((v) => String(v ?? "")).filter((v) => v.length > 0)
      : []
    if (npLines.length === 0) {
      return { items: [], fixedRows: new Set<number>() }
    }

    const npMovable = Boolean(
      getAtPath(bundle.message, "nameplate.destination.movable") ?? false
    )
    const npBaseRow = Number(
      getAtPath(bundle.message, "nameplate.destination.row") ?? 0
    )
    const npOffsetY = Number(
      getAtPath(bundle.message, "nameplate.destination.modern.offset_y") ??
        (isHytale ? 1.8 : 0.2)
    )
    const npSpace = Number(
      getAtPath(bundle.message, "nameplate.destination.modern.space") ??
        (isHytale ? 0.25 : 0.3)
    )
    const npScale = isHytale
      ? 1
      : Math.max(
          0.55,
          Math.min(
            1.6,
            Number(
              getAtPath(bundle.message, "nameplate.destination.modern.scale") ?? 1
            )
          )
        )
    const npBg = isHytale
      ? "#00000000"
      : String(
          getAtPath(bundle.message, "nameplate.destination.modern.background") ??
            "#00000000"
        )
    const npHasShadow = Boolean(
      getAtPath(bundle.message, "nameplate.destination.modern.has_shadow") ?? true
    )

    const fixedRows = new Set<number>()
    const items = npLines.map((rawLine, idx) => {
      const row = npBaseRow + (npLines.length - 1 - idx)
      if (!npMovable) {
        fixedRows.add(row)
      }
      return {
        row,
        text: resolveFlectoneMiniMessage(rawLine, fcolors, {
          displayName: "TheFaser",
          player: "TheFaser",
          bundle,
          lang,
        }),
        offsetY: npOffsetY,
        space: npSpace,
        scale: npScale,
        bg: npBg,
        hasShadow: npHasShadow,
      }
    })

    return { items, fixedRows }
  }, [headLayerMode, bundle, activeLoc, isHytale, fcolors, lang])

  const activeBaseRow = bubbleOptions?.row ?? destination.head_text?.row ?? 0
  const activeMovable =
    bubbleOptions?.movable ?? destination.head_text?.movable ?? true

  const assignedBubbleRows = useMemo(() => {
    const rows: number[] = new Array(bubbleLines.length)
    let cursor = activeBaseRow
    for (let i = bubbleLines.length - 1; i >= 0; i--) {
      if (activeMovable) {
        while (nameplateLayer.fixedRows.has(cursor)) {
          cursor++
        }
      }
      rows[i] = cursor
      cursor++
    }
    return rows
  }, [bubbleLines.length, activeBaseRow, activeMovable, nameplateLayer.fixedRows])

  const showActiveHeadLayer =
    headLayerMode === "head_text" || headLayerMode === "nameplate"

  return (
    <div className="relative h-[340px] w-full overflow-hidden rounded-lg bg-black font-[Minecraft] ring-1 ring-foreground/10 select-none sm:h-[380px]">
      <StageBackdrop dimAlpha={destination.type === "TITLE" ? 0.3 : 0.2} />

      {destination.type === "CHAT" && (
        <div className="relative z-10 flex h-full flex-col justify-end p-3">
          <div className="flex w-full max-w-[40rem] flex-col">
            <div
              className={cn(
                "flex max-h-[268px] w-full flex-col overflow-x-hidden overflow-y-auto [scrollbar-color:rgba(255,255,255,0.28)_transparent] [scrollbar-width:thin] sm:max-h-[304px]",
                isHytale
                  ? "gap-0.5 rounded-md border border-white/10 bg-[#0e1520]/78 p-1.5 backdrop-blur-[2px]"
                  : "gap-[1px]"
              )}
            >
              <div
                className={cn(
                  "w-full min-w-0 border-l-[3px] px-2.5 py-1 leading-[1.35] text-white [overflow-wrap:anywhere]",
                  isHytale
                    ? "rounded-xs border-[#e0c078] bg-[#192334]/88 text-[14.5px] [text-shadow:0_1px_2px_rgba(0,0,0,0.65)]"
                    : "border-[#6BB6FF] bg-black/68 text-base [text-shadow:2px_2px_0px_rgba(0,0,0,0.7)]"
                )}
              >
                <MiniMessageText
                  text={resolved}
                  className={cn(
                    "block w-full leading-[1.35] whitespace-pre-wrap text-white [overflow-wrap:anywhere]",
                    isHytale
                      ? "text-[14.5px] [text-shadow:0_1px_2px_rgba(0,0,0,0.65)]"
                      : "text-base [text-shadow:2px_2px_0px_rgba(0,0,0,0.7)]"
                  )}
                />
              </div>
            </div>
            <div
              className={cn(
                "mt-2 flex h-8 w-full items-center px-2.5 leading-none text-white/85",
                isHytale
                  ? "rounded-md border border-white/10 bg-[#0d141f]/82 text-sm"
                  : "bg-black/55 text-base [text-shadow:2px_2px_0px_rgba(0,0,0,0.7)]"
              )}
            >
              <MinecraftBlinkingCursor />
            </div>
          </div>
        </div>
      )}

      {destination.type === "ACTION_BAR" && (
        <div className="relative z-10 flex h-full flex-col items-center justify-end pb-2">
          {isHytale ? (
            <>
              <div className="mb-4 max-w-[92%] rounded border border-white/10 bg-[#1E1E1E]/60 px-3.5 py-1.5 text-center backdrop-blur-[2px] sm:mb-5">
                <MiniMessageText
                  text={resolved}
                  className="inline-block max-w-full truncate text-[15px] leading-snug whitespace-nowrap text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.6)] sm:text-base"
                />
              </div>
              <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#0e1520]/80 p-1.5">
                {Array.from({ length: 9 }).map((_, idx) => (
                  <div
                    key={idx}
                    className={cn(
                      "size-7 rounded-sm border sm:size-8",
                      idx === 0
                        ? "border-[#e0c078]/80 bg-[#233247]/90"
                        : "border-white/10 bg-[#141d2b]/75"
                    )}
                  />
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="mb-4 max-w-[96%] overflow-hidden text-center sm:mb-5">
                <MiniMessageText
                  text={resolved}
                  className="inline-block max-w-full truncate text-base leading-snug whitespace-nowrap text-white [text-shadow:2px_2px_0px_rgba(0,0,0,0.75)] sm:text-lg"
                />
              </div>
              <div className="relative aspect-[182/22] w-full max-w-[364px] px-2">
                <div className="relative h-full w-full">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`${MC_ASSETS}/gui/sprites/hud/hotbar.png`}
                    alt="Hotbar"
                    className="h-full w-full object-fill [image-rendering:pixelated]"
                  />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`${MC_ASSETS}/gui/sprites/hud/hotbar_selection.png`}
                    alt="Hotbar selection"
                    className="pointer-events-none absolute -top-[4%] -left-[0.5%] aspect-square h-[108%] [image-rendering:pixelated]"
                  />
                  <div className="pointer-events-none absolute top-[14%] left-[1.6%] aspect-square w-[8.8%]">
                    <MinecraftItemSprite
                      material="minecraft:diamond_sword"
                      size={32}
                      className="size-full"
                    />
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {destination.type === "TITLE" && (
        <div className="relative z-10 flex h-full flex-col items-center justify-center gap-2 px-4 text-center">
          <div
            className={cn(
              "max-w-full overflow-hidden leading-tight font-bold text-white",
              isHytale
                ? "text-2xl tracking-wide [text-shadow:0_2px_12px_rgba(0,0,0,0.75)] sm:text-3xl"
                : "text-2xl [text-shadow:3px_3px_0px_rgba(0,0,0,0.8)] sm:text-3xl"
            )}
          >
            <MiniMessageText
              text={resolved}
              className={cn(
                "inline-block max-w-full truncate leading-tight font-bold whitespace-nowrap text-white",
                isHytale
                  ? "text-2xl tracking-wide [text-shadow:0_2px_12px_rgba(0,0,0,0.75)] sm:text-3xl"
                  : "text-2xl [text-shadow:3px_3px_0px_rgba(0,0,0,0.8)] sm:text-3xl"
              )}
            />
          </div>
          {subtextResolved && (
            <div
              className={cn(
                "max-w-full overflow-hidden text-base text-white sm:text-lg",
                isHytale
                  ? "[text-shadow:0_1px_6px_rgba(0,0,0,0.75)]"
                  : "[text-shadow:2px_2px_0px_rgba(0,0,0,0.75)]"
              )}
            >
              <MiniMessageText
                text={subtextResolved}
                className={cn(
                  "inline-block max-w-full truncate text-base whitespace-nowrap text-white sm:text-lg",
                  isHytale
                    ? "[text-shadow:0_1px_6px_rgba(0,0,0,0.75)]"
                    : "[text-shadow:2px_2px_0px_rgba(0,0,0,0.75)]"
                )}
              />
            </div>
          )}
        </div>
      )}

      {destination.type === "SUBTITLE" && (
        <div className="relative z-10 flex h-full flex-col items-center justify-center gap-2 px-4 text-center">
          {subtextResolved && (
            <div
              className={cn(
                "max-w-full overflow-hidden leading-tight font-bold text-white",
                isHytale
                  ? "text-2xl tracking-wide [text-shadow:0_2px_12px_rgba(0,0,0,0.75)] sm:text-3xl"
                  : "text-2xl [text-shadow:3px_3px_0px_rgba(0,0,0,0.8)] sm:text-3xl"
              )}
            >
              <MiniMessageText
                text={subtextResolved}
                className={cn(
                  "inline-block max-w-full truncate leading-tight font-bold whitespace-nowrap text-white",
                  isHytale
                    ? "text-2xl tracking-wide [text-shadow:0_2px_12px_rgba(0,0,0,0.75)] sm:text-3xl"
                    : "text-2xl [text-shadow:3px_3px_0px_rgba(0,0,0,0.8)] sm:text-3xl"
                )}
              />
            </div>
          )}
          <div
            className={cn(
              "max-w-full overflow-hidden text-base text-white sm:text-lg",
              isHytale
                ? "[text-shadow:0_1px_6px_rgba(0,0,0,0.75)]"
                : "[text-shadow:2px_2px_0px_rgba(0,0,0,0.75)]"
            )}
          >
            <MiniMessageText
              text={resolved}
              className={cn(
                "inline-block max-w-full truncate text-base whitespace-nowrap text-white sm:text-lg",
                isHytale
                  ? "[text-shadow:0_1px_6px_rgba(0,0,0,0.75)]"
                  : "[text-shadow:2px_2px_0px_rgba(0,0,0,0.75)]"
              )}
            />
          </div>
        </div>
      )}

      {destination.type === "BOSS_BAR" && (
        <div className="relative z-10 flex h-full flex-col items-center justify-start px-5 pt-7">
          <div className="mb-1.5 max-w-[96%] overflow-hidden text-center text-[16px] leading-none text-white [text-shadow:2px_2px_0px_rgba(0,0,0,0.75)]">
            <MiniMessageText
              text={resolved}
              className="inline-block max-w-full truncate text-[16px] leading-none whitespace-nowrap text-white [text-shadow:2px_2px_0px_rgba(0,0,0,0.75)]"
            />
          </div>
          <div className="relative h-[10px] w-full max-w-[364px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`${MC_ASSETS}/gui/sprites/boss_bar/${bossColorName}_background.png`}
              alt=""
              className="absolute inset-0 h-full w-full object-fill [image-rendering:pixelated]"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`${MC_ASSETS}/gui/sprites/boss_bar/${bossColorName}_progress.png`}
              alt=""
              className="absolute inset-0 h-full w-full object-fill [image-rendering:pixelated]"
              style={{ clipPath: `inset(0 ${100 - healthPct}% 0 0)` }}
            />
            {notchFile && (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`${MC_ASSETS}/gui/sprites/boss_bar/${notchFile}_background.png`}
                  alt=""
                  className="pointer-events-none absolute inset-0 h-full w-full object-fill [image-rendering:pixelated]"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`${MC_ASSETS}/gui/sprites/boss_bar/${notchFile}_progress.png`}
                  alt=""
                  className="pointer-events-none absolute inset-0 h-full w-full object-fill [image-rendering:pixelated]"
                  style={{ clipPath: `inset(0 ${100 - healthPct}% 0 0)` }}
                />
              </>
            )}
          </div>
        </div>
      )}

      {destination.type === "TOAST" && (
        <div
          className={cn(
            "relative z-10 flex h-full justify-end p-3",
            isHytale ? "items-end" : "items-start"
          )}
        >
          {isHytale ? (
            <div className="flex w-[300px] max-w-full items-center gap-3.5 rounded-lg border border-white/10 bg-[#232d2b]/92 px-4 py-3 shadow-xl backdrop-blur-xs">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-black/25 font-mono text-[10px] text-white/60">
                {destination.toast?.icon ? (
                  <span className="truncate px-1">
                    {destination.toast.icon.split("_").pop()?.slice(0, 5)}
                  </span>
                ) : (
                  "UI"
                )}
              </div>
              <div className="min-w-0 flex-1 overflow-hidden">
                <div className="truncate text-[15px] leading-snug font-bold text-white">
                  <MiniMessageText
                    text={resolved}
                    className="text-[15px] leading-snug font-bold text-white"
                  />
                </div>
                {subtextResolved && (
                  <div className="truncate text-[13px] leading-snug text-white/60">
                    <MiniMessageText
                      text={subtextResolved}
                      className="text-[13px] leading-snug text-white/60"
                    />
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="relative h-[64px] w-[320px] max-w-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`${MC_ASSETS}/gui/sprites/toast/advancement.png`}
                alt="Minecraft Advancement Toast"
                className="absolute inset-0 h-full w-full object-fill [image-rendering:pixelated]"
              />
              <div className="relative z-10 flex h-full items-center gap-3 pr-3.5 pl-4">
                <MinecraftItemSprite
                  material={destination.toast?.icon ?? "minecraft:bell"}
                  size={32}
                />
                <div className="min-w-0 flex-1 overflow-hidden">
                  <div
                    className="truncate text-[14px] leading-[1.25]"
                    style={{ color: toastHeader.color }}
                  >
                    {subtextResolved ? (
                      <MiniMessageText
                        text={subtextResolved}
                        className="text-[14px] leading-[1.25]"
                      />
                    ) : (
                      toastHeader.text
                    )}
                  </div>
                  <div className="truncate text-[14px] leading-[1.25] text-white">
                    <MiniMessageText
                      text={resolved}
                      className="text-[14px] leading-[1.25] text-white"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {destination.type === "HEAD_TEXT" && (
        <div className="relative z-10 h-full w-full overflow-hidden">
          <style>{`
            @keyframes fpBubbleScaleIn {
              0% { transform: scale(0); }
              100% { transform: scale(${headScale.toFixed(2)}); }
            }
          `}</style>

          {isHytale ? (
            <Hytale3DPlayer className="absolute inset-0 h-full w-full" />
          ) : (
            <Minecraft3DPlayer className="absolute inset-0 h-full w-full" />
          )}

          {headLayerMode === "head_text" && !isHytale && (
            <button
              type="button"
              onClick={() => setAnimSeq((s) => s + 1)}
              className="absolute top-2.5 right-2.5 z-20 inline-flex cursor-pointer items-center gap-1 rounded-md bg-black/65 px-2 py-1 font-sans text-xs text-white/90 ring-1 ring-white/15 transition hover:bg-black/85"
            >
              <RotateCcw className="size-3" />
              {t("common.animation")}
            </button>
          )}

          {showBelowName && resolvedBelowName.trim().length > 0 && (
            <div
              className="pointer-events-none absolute inset-x-0 z-10 flex justify-center px-3"
              style={{ bottom: `${vanillaNametagBottomPct.toFixed(2)}%` }}
            >
              <div
                className="bg-black/25 px-2.5 py-0.5 text-[15px] leading-[19px] text-white"
                style={{ textShadow: "2px 2px 0px rgba(0,0,0,0.65)" }}
              >
                <MiniMessageText
                  text={resolvedBelowName}
                  className="text-[15px] leading-[19px] text-white"
                />
              </div>
            </div>
          )}

          {showVanillaNametag && resolvedVanillaNametag.trim().length > 0 && (
            <div
              className="pointer-events-none absolute inset-x-0 z-10 flex justify-center px-3"
              style={{
                bottom: `${(
                  vanillaNametagBottomPct +
                  (showBelowName ? 0.28 * STAGE_PCT_PER_BLOCK : 0)
                ).toFixed(2)}%`,
              }}
            >
              {isHytale ? (
                <div className="px-2 py-0.5 text-[15px] leading-[19px] font-medium text-white [text-shadow:0_1px_4px_rgba(0,0,0,0.85)]">
                  <MiniMessageText
                    text={resolvedVanillaNametag}
                    className="text-[15px] leading-[19px] text-white"
                  />
                </div>
              ) : (
                <div
                  className="bg-black/25 px-2.5 py-0.5 text-[15px] leading-[19px] text-white"
                  style={{ textShadow: "2px 2px 0px rgba(0,0,0,0.65)" }}
                >
                  <MiniMessageText
                    text={resolvedVanillaNametag}
                    className="text-[15px] leading-[19px] text-white"
                  />
                </div>
              )}
            </div>
          )}

          {nameplateLayer.items.map((item, idx) => {
            const bottomPct = calcHeadRowBottomPct(
              item.row,
              item.offsetY,
              item.space,
              item.scale
            )
            const transparentNpBg = isTransparentHeadBg(item.bg)
            return (
              <div
                key={`np-${idx}-${item.row}`}
                className="pointer-events-none absolute inset-x-0 z-10 flex justify-center px-3"
                style={{ bottom: `${bottomPct.toFixed(2)}%` }}
              >
                <div
                  className={cn(
                    "max-w-[95%] overflow-hidden text-center whitespace-nowrap text-white",
                    isHytale
                      ? "px-2.5 py-0.5 text-[15px] leading-[19px] font-medium"
                      : "px-1.5 py-[1px] text-[15px] leading-[18px]"
                  )}
                  style={{
                    transformOrigin: "bottom center",
                    transform:
                      item.scale !== 1 ? `scale(${item.scale})` : undefined,
                    backgroundColor: transparentNpBg ? "transparent" : item.bg,
                    textShadow: isHytale
                      ? "0 1px 4px rgba(0,0,0,0.85)"
                      : item.hasShadow
                        ? "2px 2px 0px rgba(0,0,0,0.65)"
                        : "none",
                  }}
                >
                  <MiniMessageText
                    text={item.text}
                    className={cn(
                      "block truncate whitespace-nowrap text-white",
                      isHytale
                        ? "text-[15px] leading-[19px]"
                        : "text-[15px] leading-[18px]"
                    )}
                  />
                </div>
              </div>
            )
          })}

          {showActiveHeadLayer &&
          interactiveLines &&
          interactiveLines.length > 0 &&
          onSelectLine ? (
            <>
              {interactiveLines.map((rawLine, idx) => {
                const row = activeBaseRow + (interactiveLines.length - 1 - idx)
                const bottomPct = getHeadTextRowBottomPct(row)
                const isActive = idx === (selectedLineIdx ?? 0)
                const indicator = lineDnd.getIndicatorPosition(idx)
                const isDragging = lineDnd.dragIdx === idx
                const resolvedLine = resolveFlectoneMiniMessage(
                  rawLine || " ",
                  fcolors,
                  {
                    displayName: "TheFaser",
                    player: "TheFaser",
                    message: resolvedSampleMessage,
                    bundle,
                    lang,
                  }
                )
                return (
                  <div
                    key={idx}
                    className="pointer-events-none absolute inset-x-0 z-10 flex justify-center px-3"
                    style={{ bottom: `${bottomPct.toFixed(2)}%` }}
                  >
                    <button
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => onSelectLine(idx)}
                      {...lineDnd.getItemProps(idx)}
                      className={cn(
                        "group pointer-events-auto relative max-w-[95%] overflow-hidden border-l-[3px] text-center whitespace-nowrap text-white transition-all outline-none",
                        isHytale
                          ? "px-2.5 py-0.5 text-[15px] leading-[19px]"
                          : "px-1.5 py-[1px] text-[15px] leading-[18px]",
                        lineDnd.enabled
                          ? "cursor-grab active:cursor-grabbing"
                          : "cursor-pointer",
                        isDragging
                          ? "opacity-35"
                          : isActive
                            ? isHytale
                              ? "rounded-xs border-[#e0c078] opacity-100"
                              : "border-[#6BB6FF] opacity-100"
                            : "border-transparent opacity-60 hover:opacity-95"
                      )}
                      style={{
                        transformOrigin: "bottom center",
                        transform: headScale !== 1 ? `scale(${headScale})` : undefined,
                        backgroundColor: isTransparentBg
                          ? "transparent"
                          : headBg,
                        textShadow: isHytale
                          ? "0 1px 4px rgba(0,0,0,0.85)"
                          : destination.head_text?.has_shadow !== false
                            ? "2px 2px 0px rgba(0,0,0,0.65)"
                            : "none",
                      }}
                    >
                      {indicator === "before" && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 top-0 z-30 h-[2px] bg-[#6BB6FF] shadow-[0_0_6px_#6BB6FF]"
                        />
                      )}
                      {indicator === "after" && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-[2px] bg-[#6BB6FF] shadow-[0_0_6px_#6BB6FF]"
                        />
                      )}
                      {lineDnd.enabled && (
                        <GripVertical
                          aria-hidden="true"
                          className="pointer-events-none absolute top-1/2 -left-4 size-3.5 -translate-y-1/2 text-white/80 opacity-0 drop-shadow-[1px_1px_0_rgba(0,0,0,0.85)] transition-opacity group-hover:opacity-85"
                        />
                      )}
                      <MiniMessageText
                        text={resolvedLine}
                        className={cn(
                          "block truncate whitespace-nowrap text-white",
                          isHytale
                            ? "text-[15px] leading-[19px]"
                            : "text-[15px] leading-[18px]"
                        )}
                      />
                    </button>
                  </div>
                )
              })}
            </>
          ) : (
            showActiveHeadLayer &&
            resolved.trim().length > 0 && (
              <>
                {bubbleLines.map((line, i) => {
                  const row = assignedBubbleRows[i] ?? bubbleLines.length - 1 - i
                  const bottomPct = getHeadTextRowBottomPct(row)
                  return (
                    <div
                      key={`${animTriggerKey}-${i}`}
                      className="pointer-events-none absolute inset-x-0 z-10 flex justify-center px-3"
                      style={{ bottom: `${bottomPct.toFixed(2)}%` }}
                    >
                      <div
                        className={cn(
                          "max-w-[95%] overflow-hidden text-center whitespace-nowrap text-white",
                          isHytale
                            ? "px-2.5 py-0.5 text-[15px] leading-[19px] font-medium"
                            : "px-1.5 py-[1px] text-[15px] leading-[18px]"
                        )}
                        style={{
                          transformOrigin: "bottom center",
                          transform: `scale(${headScale})`,
                          animation:
                            headLayerMode === "head_text" && animMs > 0
                              ? `fpBubbleScaleIn ${animMs}ms linear forwards`
                              : undefined,
                          backgroundColor: isTransparentBg ? "transparent" : headBg,
                          textShadow: isHytale
                            ? "0 1px 4px rgba(0,0,0,0.85)"
                            : destination.head_text?.has_shadow !== false
                              ? "2px 2px 0px rgba(0,0,0,0.65)"
                              : "none",
                        }}
                      >
                        <MiniMessageText
                          text={line}
                          className={cn(
                            "block truncate whitespace-nowrap text-white",
                            isHytale
                              ? "text-[15px] leading-[19px]"
                              : "text-[15px] leading-[18px]"
                          )}
                        />
                      </div>
                    </div>
                  )
                })}
              </>
            )
          )}

          {(onAddLine || onDeleteActiveLine) && (
            <div className="absolute right-3 bottom-3 z-20 flex items-center gap-1.5">
              {onAddLine && (
                <button
                  type="button"
                  onClick={onAddLine}
                  className="shrink-0 cursor-pointer outline-none"
                >
                  <StageActionButton className="h-8! px-3.5 [&_span]:text-[15px]! [&_span]:tracking-normal!">
                    {t("common.line")}
                  </StageActionButton>
                </button>
              )}
              {onDeleteActiveLine && (
                <button
                  type="button"
                  aria-label={t("common.deleteLine")}
                  onClick={onDeleteActiveLine}
                  className="group shrink-0 cursor-pointer outline-none"
                >
                  <StageActionButton
                    square
                    danger
                    className="size-8! p-0! group-hover:[&_span]:text-[#FF5555]!"
                  >
                    <Trash2
                      className={cn(
                        "size-4",
                        !isHytale && "drop-shadow-[2px_2px_0_#3F3F3F]"
                      )}
                    />
                  </StageActionButton>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function LiveRightClickPreview({
  rawText,
  fcolors,
  bundle,
  lang = "ru_ru",
}: {
  rawText: string
  fcolors: Record<string, string>
  bundle?: PulseConfigBundle
  lang?: string
}) {
  const resolved = resolveFlectoneMiniMessage(
    rawText || "<fcolor:1>◁ <target> ▷",
    fcolors,
    {
      displayName: "TheFaser",
      player: "TheFaser",
      bundle,
      lang,
      targetAsDisplayName: true,
    }
  )

  return (
    <div className="relative flex h-[340px] w-full flex-col items-center justify-end overflow-hidden rounded-lg bg-black font-[Minecraft] ring-1 ring-foreground/10 select-none sm:h-[380px]">
      <MinecraftBackgroundCanvas
        variant="world"
        imageSrc={PREVIEW_BG}
        dimAlpha={0.28}
      />

      <Minecraft3DPlayer className="absolute inset-0 z-10 h-full w-full" />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[54%] left-1/2 z-20 -translate-x-1/2 -translate-y-1/2 mix-blend-difference"
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 11 11"
          shapeRendering="crispEdges"
        >
          <rect x="5" y="0" width="1" height="11" fill="#FFFFFF" />
          <rect x="0" y="5" width="11" height="1" fill="#FFFFFF" />
        </svg>
      </div>

      <div className="relative z-20 mb-3 max-w-[94%] shrink-0 text-center">
        <MiniMessageText
          text={resolved}
          className="text-base leading-snug whitespace-pre-wrap text-white [text-shadow:2px_2px_0px_rgba(0,0,0,0.75)] sm:text-lg"
        />
      </div>
    </div>
  )
}

interface BossBarNode {
  id: string
  label: string
  rawText: string
  color: string
  overlay?: string
  health?: number
}

export function InteractiveBossBarCanvas({
  bars,
  activeId,
  onSelect,
  onAdd,
  addLabel,
  onDeleteActive,
  fcolors,
  bundle,
  lang = "ru_ru",
}: {
  bars: BossBarNode[]
  activeId: string
  onSelect: (id: string) => void
  onAdd?: () => void
  addLabel?: string
  onDeleteActive?: () => void
  fcolors: Record<string, string>
  bundle?: PulseConfigBundle
  lang?: string
}) {
  const { t } = useEditorI18n()
  const resolvedAddLabel = addLabel ?? t("common.bossBar")
  const resolvedDeleteLabel = t("surfacePreview.deleteBossBar")
  return (
    <div className="relative flex min-h-[340px] w-full flex-col items-center justify-between overflow-hidden rounded-lg bg-black px-4 py-3.5 font-[Minecraft] ring-1 ring-foreground/10 select-none sm:min-h-[380px]">
      <MinecraftBackgroundCanvas
        variant="world"
        imageSrc={PREVIEW_BG}
        dimAlpha={0.2}
      />

      <div className="relative z-10 flex max-h-[296px] w-full max-w-[420px] flex-col gap-1.5 overflow-y-auto pr-1 [scrollbar-color:rgba(255,255,255,0.28)_transparent] [scrollbar-width:thin]">
        {bars.map((bar) => {
          const isActive = bar.id === activeId
          const colorName = (bar.color || "PURPLE").toLowerCase()
          const overlayName = bar.overlay ?? "PROGRESS"
          const notchFile =
            overlayName !== "PROGRESS" ? overlayName.toLowerCase() : null
          const healthPct = Math.max(
            0,
            Math.min(100, Math.round((bar.health ?? 0.85) * 100))
          )
          const singleLine = (bar.rawText || bar.label).replace(
            /(?:<br\s*\/?>|<newline>|\r?\n)+/gi,
            " "
          )
          const resolved = resolveFlectoneMiniMessage(singleLine, fcolors, {
            bundle,
            lang,
          })

          return (
            <button
              key={bar.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => onSelect(bar.id)}
              className={cn(
                "flex w-full cursor-pointer flex-col items-center border-l-[3px] px-3 py-1.5 transition-all outline-none",
                isActive
                  ? "border-[#6BB6FF] bg-black/55 opacity-100"
                  : "border-transparent bg-black/25 opacity-55 hover:bg-black/40 hover:opacity-95"
              )}
            >
              <div className="mb-1 max-w-full overflow-hidden text-center text-[15px] leading-none text-white [text-shadow:2px_2px_0px_rgba(0,0,0,0.75)]">
                <MiniMessageText
                  text={resolved}
                  className="inline-block max-w-full truncate text-[15px] leading-none whitespace-nowrap text-white [text-shadow:2px_2px_0px_rgba(0,0,0,0.75)]"
                />
              </div>
              <div className="relative h-[10px] w-full max-w-[364px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`${MC_ASSETS}/gui/sprites/boss_bar/${colorName}_background.png`}
                  alt=""
                  className="absolute inset-0 h-full w-full object-fill [image-rendering:pixelated]"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`${MC_ASSETS}/gui/sprites/boss_bar/${colorName}_progress.png`}
                  alt=""
                  className="absolute inset-0 h-full w-full object-fill [image-rendering:pixelated]"
                  style={{ clipPath: `inset(0 ${100 - healthPct}% 0 0)` }}
                />
                {notchFile && (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`${MC_ASSETS}/gui/sprites/boss_bar/${notchFile}_background.png`}
                      alt=""
                      className="pointer-events-none absolute inset-0 h-full w-full object-fill [image-rendering:pixelated]"
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`${MC_ASSETS}/gui/sprites/boss_bar/${notchFile}_progress.png`}
                      alt=""
                      className="pointer-events-none absolute inset-0 h-full w-full object-fill [image-rendering:pixelated]"
                      style={{ clipPath: `inset(0 ${100 - healthPct}% 0 0)` }}
                    />
                  </>
                )}
              </div>
            </button>
          )
        })}
      </div>

      {(onAdd || onDeleteActive) && (
        <div className="relative z-10 mt-3 flex items-center gap-1.5 self-end">
          {onAdd && (
            <button
              type="button"
              onClick={onAdd}
              className="shrink-0 cursor-pointer outline-none"
            >
              <MinecraftStoneButton className="h-8! px-3.5 [&_span]:text-[15px]! [&_span]:tracking-normal!">
                + {resolvedAddLabel}
              </MinecraftStoneButton>
            </button>
          )}
          {onDeleteActive && (
            <button
              type="button"
              aria-label={resolvedDeleteLabel}
              onClick={onDeleteActive}
              className="group shrink-0 cursor-pointer outline-none"
            >
              <MinecraftStoneButton className="size-8! p-0! group-hover:[&_span]:text-[#FF5555]!">
                <Trash2 className="size-4 drop-shadow-[2px_2px_0_#3F3F3F]" />
              </MinecraftStoneButton>
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export function LiveAnimationPreview({
  frames,
  intervalTicks = 4,
  fcolors,
  bundle,
  lang = "ru_ru",
}: {
  frames: string[]
  intervalTicks?: number
  fcolors: Record<string, string>
  bundle?: PulseConfigBundle
  lang?: string
}) {
  const safeFrames =
    frames.length > 0
      ? frames
      : ["<gradient:#A6D8FF:#4DA6FF>FlectonePulse</gradient>"]
  const [playing, setPlaying] = useState(true)
  const [frameIdx, setFrameIdx] = useState(0)

  useEffect(() => {
    if (!playing || safeFrames.length <= 1) return
    const ms = Math.max(50, Math.min(2000, Math.max(1, intervalTicks) * 50))
    const timer = setInterval(() => {
      setFrameIdx((i) => (i + 1) % safeFrames.length)
    }, ms)
    return () => clearInterval(timer)
  }, [playing, safeFrames.length, intervalTicks])

  const safeIdx = frameIdx % safeFrames.length
  const currentFrame = safeFrames[safeIdx] ?? safeFrames[0]

  return (
    <div className="relative flex h-[340px] w-full flex-col items-center justify-center overflow-hidden rounded-lg bg-black p-5 font-[Minecraft] ring-1 ring-foreground/10 select-none sm:h-[380px]">
      <StageBackdrop dimAlpha={0.35} />
      <div className="relative z-10 rounded-md bg-black/55 px-5 py-3 text-center">
        <MiniMessageText
          text={resolveFlectoneMiniMessage(currentFrame, fcolors, {
            bundle,
            lang,
          })}
          className="text-xl leading-snug text-white [text-shadow:2px_2px_0px_rgba(0,0,0,0.75)] sm:text-2xl"
        />
      </div>
      <FrameAnimationControls
        frameIdx={safeIdx}
        total={safeFrames.length}
        playing={playing}
        onToggle={() => setPlaying((p) => !p)}
      />
    </div>
  )
}
