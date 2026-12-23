"use client"

import { type ReactNode } from "react"
import { GripVertical, Trash2, Upload } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  MinecraftBackgroundCanvas,
  MinecraftPingCanvas,
  MinecraftPixelImageCanvas,
  MinecraftStoneButton,
} from "@/app/[locale]/tools/(tools)/color-text-generator/_components/minecraft-canvas"
import type { PulseConfigBundle } from "../../_lib/bundle-types"
import { useEditorI18n } from "../../_lib/editor-i18n"
import { useEditorPlatform } from "../../_lib/editor-platform"
import {
  resolveFlectoneMiniMessage,
  resolvePlainFlectoneText,
  resolveSessionImageSrc,
} from "../../_lib/minimessage-helper"
import type { DiscordEmbedConfig } from "../../_lib/types"
import { MiniMessageText } from "./minimessage-text"
import { useEditorMedia } from "../module-header"
import { FrameAnimationControls, PREVIEW_BG, StageActionButton, StageBackdrop, useDragReorder, useFrameTicker, VanillaMinecraftTooltip } from "./preview-shared"

export function LiveTabPreview({
  headerFrames,
  footerFrames,
  playerFormat,
  periodTicks = 80,
  fcolors,
  bundle,
  lang = "ru_ru",
  onlineMode = true,
  forcedFrameIdx,
  activeSection,
  onSelectSection,
  tabObjective,
}: {
  headerFrames: string[]
  footerFrames: string[]
  playerFormat?: string
  periodTicks?: number
  fcolors: Record<string, string>
  bundle?: PulseConfigBundle
  lang?: string
  onlineMode?: boolean
  forcedFrameIdx?: number | null
  activeSection?: "header" | "player" | "footer"
  onSelectSection?: (next: "header" | "player" | "footer") => void
  tabObjective?: {
    score: string
    scoreFormat: string
  } | null
}) {

  const totalFrames = Math.max(headerFrames.length, footerFrames.length, 1)
  const { frameIdx, playing, setPlaying } = useFrameTicker(
    totalFrames,
    periodTicks
  )
  const effectiveIdx =
    typeof forcedFrameIdx === "number"
      ? forcedFrameIdx % totalFrames
      : frameIdx
  const header =
    headerFrames[effectiveIdx % Math.max(1, headerFrames.length)] ??
    "<fcolor:2><bold>FlectonePulse</bold>"
  const footer =
    footerFrames[effectiveIdx % Math.max(1, footerFrames.length)] ??
    (lang.startsWith("ru")
      ? "<fcolor:1>Онлайн <online>, TPS <tps>"
      : "<fcolor:1>Online <online>, TPS <tps>")

  const players = [
    { name: "TheFaser", namemcId: "4ebc9a34fb5e55be", ping: 5, ms: 24 },
    { name: "Realepi_Bars_", namemcId: "df64f2e4705dfd18", ping: 5, ms: 41 },
    { name: "vpllll", ping: 4, ms: 68 },
  ]

  return (
    <div className="relative flex min-h-[340px] w-full items-center justify-center overflow-hidden rounded-lg bg-black p-5 font-[Minecraft] ring-1 ring-foreground/10 select-none sm:min-h-[380px]">
      <MinecraftBackgroundCanvas
        variant="world"
        imageSrc={PREVIEW_BG}
        dimAlpha={0.22}
      />

      <div className="relative z-10 flex w-fit max-w-[94%] min-w-[230px] flex-col items-center gap-1.5 bg-black/62 px-2.5 py-2 text-center">
        {(header.trim() || onSelectSection) && (
          <div
            role={onSelectSection ? "button" : undefined}
            tabIndex={onSelectSection ? 0 : undefined}
            onClick={() => onSelectSection?.("header")}
            onKeyDown={(e) => {
              if (onSelectSection && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault()
                onSelectSection("header")
              }
            }}
            className={cn(
              "w-full border-l-[3px] px-2 py-1 text-[15px] leading-[19px] text-white [text-shadow:2px_2px_0px_rgba(0,0,0,0.75)] transition-all",
              onSelectSection
                ? activeSection === "header"
                  ? "cursor-pointer border-[#6BB6FF] bg-black/68 opacity-100"
                  : "cursor-pointer border-transparent opacity-55 hover:bg-black/35 hover:opacity-95"
                : "border-transparent"
            )}
          >
            <MiniMessageText
              text={resolveFlectoneMiniMessage(header || " ", fcolors, {
                bundle,
                lang,
              })}
              className="text-[15px] leading-[19px] whitespace-pre-wrap text-white [text-shadow:2px_2px_0px_rgba(0,0,0,0.75)]"
            />
          </div>
        )}

        <div
          role={onSelectSection ? "button" : undefined}
          tabIndex={onSelectSection ? 0 : undefined}
          onClick={() => onSelectSection?.("player")}
          onKeyDown={(e) => {
            if (onSelectSection && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault()
              onSelectSection("player")
            }
          }}
          className={cn(
            "flex w-full flex-col gap-[2px] border-l-[3px] py-0.5 pr-1 pl-1.5 transition-all",
            onSelectSection
              ? activeSection === "player"
                ? "cursor-pointer border-[#6BB6FF] bg-black/68 opacity-100"
                : "cursor-pointer border-transparent opacity-55 hover:bg-black/35 hover:opacity-95"
              : "border-transparent"
          )}
        >
          {players.map((p) => (
            <div
              key={p.name}
              className={cn(
                "flex h-[18px] items-center justify-between gap-3 bg-white/14 pr-1",
                onlineMode ? "pl-0.5" : "pl-1.5"
              )}
            >
              <div className="flex min-w-0 items-center gap-1.5">
                {onlineMode &&
                  (p.namemcId ? (
                    <MinecraftPixelImageCanvas
                      src={`https://s.namemc.com/2d/skin/face.png?id=${p.namemcId}&scale=4`}
                      width={16}
                      height={16}
                      className="size-4 shrink-0"
                    />
                  ) : (
                    <span className="inline-flex size-4 shrink-0 items-center justify-center overflow-hidden">
                      <MiniMessageText
                        text={`<head:${p.name}>`}
                        className="block text-[16px] leading-none"
                      />
                    </span>
                  ))}
                {playerFormat ? (
                  <div className="truncate text-[15px] leading-[1.2]">
                    <MiniMessageText
                      text={resolveFlectoneMiniMessage(playerFormat, fcolors, {
                        displayName: p.name,
                        player: p.name,
                        bundle,
                        lang,
                        stripPlayerHead: onlineMode,
                      })}
                      className="text-[15px] leading-[1.2] text-white [text-shadow:2px_2px_0px_rgba(0,0,0,0.75)]"
                    />
                  </div>
                ) : (
                  <span className="truncate text-[15px] leading-[1.2] text-[#85CCF7] [text-shadow:2px_2px_0px_#212F38]">
                    {p.name}
                  </span>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {tabObjective && tabObjective.scoreFormat.trim().length > 0 && (
                  <div className="text-[15px] leading-none">
                    <MiniMessageText
                      text={resolveFlectoneMiniMessage(
                        tabObjective.scoreFormat.replaceAll(
                          "<score>",
                          tabObjective.score.includes("ping")
                            ? String(p.ms)
                            : tabObjective.score || String(p.ms)
                        ),
                        fcolors,
                        {
                          displayName: p.name,
                          player: p.name,
                          bundle,
                          lang,
                        }
                      )}
                      className="text-[15px] leading-none text-white [text-shadow:2px_2px_0px_rgba(0,0,0,0.75)]"
                    />
                  </div>
                )}
                <MinecraftPingCanvas bars={p.ping} />
              </div>
            </div>
          ))}
        </div>

        {(footer.trim() || onSelectSection) && (
          <div
            role={onSelectSection ? "button" : undefined}
            tabIndex={onSelectSection ? 0 : undefined}
            onClick={() => onSelectSection?.("footer")}
            onKeyDown={(e) => {
              if (onSelectSection && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault()
                onSelectSection("footer")
              }
            }}
            className={cn(
              "w-full border-l-[3px] px-2 py-1 text-[15px] leading-[19px] text-white [text-shadow:2px_2px_0px_rgba(0,0,0,0.75)] transition-all",
              onSelectSection
                ? activeSection === "footer"
                  ? "cursor-pointer border-[#6BB6FF] bg-black/68 opacity-100"
                  : "cursor-pointer border-transparent opacity-55 hover:bg-black/35 hover:opacity-95"
                : "border-transparent"
            )}
          >
            <MiniMessageText
              text={resolveFlectoneMiniMessage(footer || " ", fcolors, {
                bundle,
                lang,
              })}
              className="text-[15px] leading-[19px] whitespace-pre-wrap text-white [text-shadow:2px_2px_0px_rgba(0,0,0,0.75)]"
            />
          </div>
        )}
      </div>

      {typeof forcedFrameIdx !== "number" && (
        <FrameAnimationControls
          frameIdx={effectiveIdx}
          total={totalFrames}
          playing={playing}
          onToggle={() => setPlaying((p) => !p)}
        />
      )}
    </div>
  )
}

export function LiveSidebarPreview({
  frames,
  background,
  hytaleLayout,
  periodTicks = 80,
  fcolors,
  bundle,
  lang = "ru_ru",
  forcedFrameIdx,
  selectedLineIdx,
  onSelectLine,
  onReorderLine,
  onAddLine,
  onDeleteActiveLine,
}: {
  frames: string[][]
  background?: string
  hytaleLayout?: {
    width?: number
    height?: number
    top?: number
    right?: number
    labelTop?: number
    labelLeft?: number
  }
  periodTicks?: number
  fcolors: Record<string, string>
  bundle?: PulseConfigBundle
  lang?: string
  forcedFrameIdx?: number | null
  selectedLineIdx?: number | null
  onSelectLine?: (lineIdx: number) => void
  onReorderLine?: (fromIdx: number, toIdx: number) => void
  onAddLine?: () => void
  onDeleteActiveLine?: () => void
}) {
  const { t } = useEditorI18n()
  const { isHytale } = useEditorPlatform()
  const dnd = useDragReorder(onReorderLine)
  const safeFrames =
    frames.length > 0
      ? frames
      : [
          [
            " ",
            lang.startsWith("ru")
              ? "<fcolor:1>Пинг <replacement:ping>"
              : "<fcolor:1>Ping <replacement:ping>",
            " ",
            "<fcolor:1>FlectonePulse",
          ],
        ]
  const { frameIdx, playing, setPlaying } = useFrameTicker(
    safeFrames.length,
    periodTicks
  )
  const effectiveIdx =
    typeof forcedFrameIdx === "number"
      ? forcedFrameIdx % safeFrames.length
      : frameIdx
  const lines = safeFrames[effectiveIdx] ?? safeFrames[0]
  const titleLine = lines[0] ?? " "
  const bodyLines = lines.slice(1)

  const hytaleBg = background?.trim() || "#1E1E1E60"
  const hytalePanelWidth = Math.max(
    60,
    Math.min(600, Math.round(hytaleLayout?.width ?? 250))
  )
  const hytalePanelHeight = Math.max(
    40,
    Math.min(480, Math.round(hytaleLayout?.height ?? 300))
  )
  const hytaleTopPx = Math.max(
    0,
    Math.min(320, Math.round((hytaleLayout?.top ?? 300) * 0.16))
  )
  const hytaleRightPx = Math.max(
    0,
    Math.min(300, Math.round(hytaleLayout?.right ?? 5))
  )
  const hytaleLabelTopPx = Math.max(
    0,
    Math.min(80, Math.round(hytaleLayout?.labelTop ?? 0))
  )
  const hytaleLabelLeftPx = Math.max(
    0,
    Math.min(80, Math.round(hytaleLayout?.labelLeft ?? 4))
  )

  return (
    <div
      className={cn(
        "relative flex w-full overflow-hidden rounded-lg bg-black font-[Minecraft] ring-1 ring-foreground/10 select-none",
        isHytale
          ? "min-h-[340px] items-start justify-end p-0 sm:min-h-[380px]"
          : "min-h-[340px] items-center justify-end pt-4 pr-0 pb-14 pl-4 sm:min-h-[380px]"
      )}
    >
      <StageBackdrop dimAlpha={isHytale ? 0.06 : 0.28} />

      {isHytale ? (
        <div
          className="absolute z-10 flex max-w-[calc(100%-10px)] flex-col justify-start overflow-hidden rounded-none"
          style={{
            top: `${hytaleTopPx}px`,
            right: `${hytaleRightPx}px`,
            width: `${hytalePanelWidth}px`,
            height: `${hytalePanelHeight}px`,
            backgroundColor: hytaleBg,
          }}
        >
          {lines.map((line, idx) => {
            const indicator = dnd.getIndicatorPosition(idx)
            const isDragging = dnd.dragIdx === idx
            const isSelected = selectedLineIdx === idx
            return (
              <button
                key={`${effectiveIdx}-${idx}`}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectLine?.(idx)}
                {...dnd.getItemProps(idx)}
                style={{
                  paddingLeft: `${hytaleLabelLeftPx}px`,
                  paddingTop: `${hytaleLabelTopPx}px`,
                  boxShadow:
                    onSelectLine && isSelected
                      ? "inset 2px 0 0 #e0c078"
                      : undefined,
                }}
                className={cn(
                  "group relative flex min-h-[22px] w-full shrink-0 items-center justify-start pr-1.5 text-left text-[14.5px] leading-[22px] transition-colors",
                  isDragging
                    ? "opacity-35"
                    : onSelectLine &&
                        selectedLineIdx !== null &&
                        selectedLineIdx !== undefined
                      ? isSelected
                        ? dnd.enabled
                          ? "cursor-grab bg-white/10 opacity-100 active:cursor-grabbing"
                          : "cursor-pointer bg-white/10 opacity-100"
                        : dnd.enabled
                          ? "cursor-grab opacity-85 hover:bg-white/6 hover:opacity-100 active:cursor-grabbing"
                          : "cursor-pointer opacity-85 hover:bg-white/6 hover:opacity-100"
                      : ""
                )}
              >
                {indicator === "before" && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 z-30 h-[2px] bg-[#e0c078]"
                  />
                )}
                {indicator === "after" && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-[2px] bg-[#e0c078]"
                  />
                )}
                {line.trim() ? (
                  <MiniMessageText
                    text={resolveFlectoneMiniMessage(line, fcolors, {
                      bundle,
                      lang,
                    })}
                    className="text-[14.5px] leading-[22px] whitespace-pre text-white"
                  />
                ) : (
                  <span>&nbsp;</span>
                )}
              </button>
            )
          })}
        </div>
      ) : (
      <div className="relative z-10 flex w-fit max-w-[92%] min-w-[165px] flex-col gap-0 overflow-hidden">
        {(() => {
          const titleIndicator = dnd.getIndicatorPosition(0)
          const titleDragging = dnd.dragIdx === 0
          return (
            <button
              type="button"
              aria-pressed={selectedLineIdx === 0}
              onClick={() => onSelectLine?.(0)}
              {...dnd.getItemProps(0)}
              className={cn(
                "group relative flex min-h-[22px] w-full items-center justify-center border-l-[3px] px-2 text-center text-[15px] leading-[20px] transition-all",
                titleDragging
                  ? "opacity-35"
                  : onSelectLine &&
                      selectedLineIdx !== null &&
                      selectedLineIdx !== undefined
                    ? selectedLineIdx === 0
                      ? dnd.enabled
                        ? "cursor-grab border-[#6BB6FF] bg-black/78 opacity-100 active:cursor-grabbing"
                        : "cursor-pointer border-[#6BB6FF] bg-black/78 opacity-100"
                      : dnd.enabled
                        ? "cursor-grab border-transparent bg-black/62 opacity-55 hover:bg-black/70 hover:opacity-95 active:cursor-grabbing"
                        : "cursor-pointer border-transparent bg-black/62 opacity-55 hover:bg-black/70 hover:opacity-95"
                    : "border-transparent bg-black/62"
              )}
            >
              {titleIndicator === "before" && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 z-30 h-[2px] bg-[#6BB6FF] shadow-[0_0_6px_#6BB6FF]"
                />
              )}
              {titleIndicator === "after" && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-[2px] bg-[#6BB6FF] shadow-[0_0_6px_#6BB6FF]"
                />
              )}
              {dnd.enabled && (
                <GripVertical
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 -left-4 size-3.5 -translate-y-1/2 text-white/80 opacity-0 drop-shadow-[1px_1px_0_rgba(0,0,0,0.85)] transition-opacity group-hover:opacity-85"
                />
              )}
              {titleLine.trim() ? (
                <MiniMessageText
                  text={resolveFlectoneMiniMessage(titleLine, fcolors, {
                    bundle,
                    lang,
                  })}
                  className="text-[15px] leading-[20px] whitespace-pre text-white [text-shadow:none]"
                />
              ) : (
                <span>&nbsp;</span>
              )}
            </button>
          )
        })()}

        <div className="flex flex-col bg-black/48 pb-0.5">
          {bodyLines.map((line, i) => {
            const actualIdx = i + 1
            const indicator = dnd.getIndicatorPosition(actualIdx)
            const isDragging = dnd.dragIdx === actualIdx
            return (
              <button
                key={`${effectiveIdx}-${actualIdx}`}
                type="button"
                aria-pressed={selectedLineIdx === actualIdx}
                onClick={() => onSelectLine?.(actualIdx)}
                {...dnd.getItemProps(actualIdx)}
                className={cn(
                  "group relative flex min-h-[20px] w-full items-center justify-start border-l-[3px] px-2 text-left text-[15px] leading-[20px] transition-all",
                  isDragging
                    ? "opacity-35"
                    : onSelectLine &&
                        selectedLineIdx !== null &&
                        selectedLineIdx !== undefined
                      ? selectedLineIdx === actualIdx
                        ? dnd.enabled
                          ? "cursor-grab border-[#6BB6FF] bg-black/72 opacity-100 active:cursor-grabbing"
                          : "cursor-pointer border-[#6BB6FF] bg-black/72 opacity-100"
                        : dnd.enabled
                          ? "cursor-grab border-transparent opacity-55 hover:bg-black/60 hover:opacity-95 active:cursor-grabbing"
                          : "cursor-pointer border-transparent opacity-55 hover:bg-black/60 hover:opacity-95"
                      : "border-transparent"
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
                {dnd.enabled && (
                  <GripVertical
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 -left-4 size-3.5 -translate-y-1/2 text-white/80 opacity-0 drop-shadow-[1px_1px_0_rgba(0,0,0,0.85)] transition-opacity group-hover:opacity-85"
                  />
                )}
                {line.trim() ? (
                  <MiniMessageText
                    text={resolveFlectoneMiniMessage(line, fcolors, {
                      bundle,
                      lang,
                    })}
                    className="text-[15px] leading-[20px] whitespace-pre text-white [text-shadow:none]"
                  />
                ) : (
                  <span>&nbsp;</span>
                )}
              </button>
            )
          })}
        </div>
      </div>
      )}

      {(onAddLine || onDeleteActiveLine) && (
        <div className="absolute bottom-3 left-3 z-20 flex items-center gap-1.5">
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
                <Trash2 className={cn("size-4", !isHytale && "drop-shadow-[2px_2px_0_#3F3F3F]")} />
              </StageActionButton>
            </button>
          )}
        </div>
      )}

      {typeof forcedFrameIdx !== "number" && (
        <FrameAnimationControls
          frameIdx={effectiveIdx}
          total={safeFrames.length}
          playing={playing}
          onToggle={() => setPlaying((p) => !p)}
        />
      )}
    </div>
  )
}

const DEFAULT_PULSE_ICONS: Record<string, string> = {
  "server-icon-1.png": "/assets/flectonepulse/images/server-icon-1.png",
  "server-icon-2.png": "/assets/flectonepulse/images/server-icon-2.png",
  "maintenance.png": "/assets/flectonepulse/images/maintenance.png",
}

export type MotdInteractivePart = "motd" | "players" | "version"

export function LiveMotdPreview({
  frames,
  onlineText,
  fcolors,
  bundle,
  lang = "ru_ru",
  forcedFrameIdx,
  activePart,
  onSelectPart,
  versionName,
  playerSamples,
  onClickIcon,
  onAddFrame,
  onDeleteFrame,
}: {
  frames: string[][]
  onlineText: string
  fcolors: Record<string, string>
  bundle?: PulseConfigBundle
  lang?: string
  forcedFrameIdx?: number | null
  activePart?: MotdInteractivePart
  onSelectPart?: (part: MotdInteractivePart) => void
  versionName?: string
  playerSamples?: string[]
  onClickIcon?: () => void
  onAddFrame?: () => void
  onDeleteFrame?: () => void
}) {
  const { t } = useEditorI18n()
  const safeFrames =
    frames.length > 0
      ? frames
      : [
          [
            "<fcolor:2>FlectonePulse",
            lang.startsWith("ru")
              ? "<fcolor:1>Добро пожаловать на сервер!"
              : "<fcolor:1>Welcome to the server!",
          ],
        ]
  const { frameIdx, playing, setPlaying } = useFrameTicker(safeFrames.length, 70)
  const effectiveIdx =
    typeof forcedFrameIdx === "number"
      ? forcedFrameIdx % safeFrames.length
      : frameIdx
  const current = safeFrames[effectiveIdx] ?? safeFrames[0]
  const motdText = (() => {
    const lines = [...current]
    while (lines.length > 1 && lines[lines.length - 1] === "") {
      lines.pop()
    }
    return lines.join("<br>")
  })()
  const isInteractive = typeof onSelectPart === "function"
  const expandedSamples = (playerSamples ?? []).flatMap((line) =>
    line.trim() === "<players>"
      ? ["TheFaser", "vpllll", "Realepi_Bars_"]
      : [line]
  )
  const showSamplesTooltip =
    activePart === "players" && expandedSamples.length > 0

  const { mediaRevision } = useEditorMedia()
  const resolvedServerIconSrc = (() => {
    void mediaRevision
    const statusObj = bundle?.message?.status
    if (statusObj && typeof statusObj === "object" && !Array.isArray(statusObj)) {
      const iconObj = (statusObj as Record<string, unknown>).icon
      if (iconObj && typeof iconObj === "object" && !Array.isArray(iconObj)) {
        const enabled = (iconObj as Record<string, unknown>).enable !== false
        const vals = (iconObj as Record<string, unknown>).values
        if (enabled && Array.isArray(vals)) {
          const resolved: string[] = []
          for (const entry of vals) {
            if (typeof entry !== "string") continue
            const found =
              resolveSessionImageSrc(entry) ??
              DEFAULT_PULSE_ICONS[entry.trim().toLowerCase()]
            if (found) resolved.push(found)
          }
          if (resolved.length > 0) {
            return resolved[effectiveIdx % resolved.length] ?? resolved[0]
          }
        }
      }
    }
    return "/assets/minecraft_server_icon.webp"
  })()

  return (
    <div className="relative flex min-h-[340px] w-full flex-col items-center justify-center overflow-hidden rounded-lg bg-black px-3 py-6 font-[Minecraft] ring-1 ring-foreground/10 select-none sm:min-h-[380px] sm:px-4">
      <MinecraftBackgroundCanvas
        variant="world"
        imageSrc={PREVIEW_BG}
        dimAlpha={0.78}
      />

      <div className="relative z-10 w-full max-w-[610px]">
      <div className="flex w-full items-start gap-2 overflow-hidden bg-black/55 px-2 py-2 sm:gap-3 sm:px-2.5">
        {onClickIcon ? (
          <button
            type="button"
            onClick={onClickIcon}
            aria-label={t("statusStudio.uploadPng")}
            className="group relative size-12 shrink-0 cursor-pointer overflow-hidden outline-none sm:size-16"
          >
            <MinecraftPixelImageCanvas
              src={resolvedServerIconSrc}
              width={64}
              height={64}
              className="size-12 sm:size-16"
            />
            <span className="absolute inset-0 flex items-center justify-center bg-black/55 opacity-0 transition-opacity group-hover:opacity-100">
              <Upload className="size-4 text-white sm:size-5" />
            </span>
          </button>
        ) : (
          <MinecraftPixelImageCanvas
            src={resolvedServerIconSrc}
            width={64}
            height={64}
            className="size-12 shrink-0 sm:size-16"
          />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-nowrap items-center justify-between gap-2">
            <span className="min-w-0 truncate text-[13px] leading-[17px] text-white [text-shadow:2px_2px_0px_#3F3F3F] sm:text-[16px] sm:leading-[20px]">
              Flectone Server
            </span>
            <div className="flex shrink-0 items-center gap-1.5 text-[13px] leading-[17px] sm:gap-2 sm:text-[16px] sm:leading-[20px]">
              {isInteractive ? (
                <>
                  {versionName !== undefined && (
                    <button
                      type="button"
                      aria-pressed={activePart === "version"}
                      onClick={() => onSelectPart("version")}
                      className={cn(
                        "max-w-[115px] min-w-0 cursor-pointer truncate border-l-[3px] px-1 py-0.5 text-[12px] leading-[16px] text-[#FF5555] transition-all outline-none [text-shadow:2px_2px_0px_#3F1515] sm:max-w-none sm:px-1.5 sm:text-[14px] sm:leading-[18px]",
                        activePart === "version"
                          ? "border-[#6BB6FF] bg-black/68 opacity-100"
                          : "border-transparent opacity-55 hover:bg-black/40 hover:opacity-95"
                      )}
                    >
                      <MiniMessageText
                        text={resolveFlectoneMiniMessage(
                          versionName || "1.21.4",
                          fcolors,
                          { bundle, lang }
                        )}
                        className="truncate text-[12px] leading-[16px] sm:text-[14px] sm:leading-[18px]"
                      />
                    </button>
                  )}
                  <button
                    type="button"
                    aria-pressed={activePart === "players"}
                    onClick={() => onSelectPart("players")}
                    className={cn(
                      "flex shrink-0 cursor-pointer items-center gap-1.5 border-l-[3px] px-1 py-0.5 text-[#AAAAAA] transition-all outline-none [text-shadow:2px_2px_0px_#2A2A2A] sm:gap-2 sm:px-1.5",
                      activePart === "players"
                        ? "border-[#6BB6FF] bg-black/68 opacity-100"
                        : "border-transparent opacity-55 hover:bg-black/40 hover:opacity-95"
                    )}
                  >
                    <span>{onlineText}</span>
                    <MinecraftPingCanvas bars={5} />
                  </button>
                </>
              ) : (
                <div className="flex shrink-0 items-center gap-1.5 text-[#AAAAAA] [text-shadow:2px_2px_0px_#2A2A2A] sm:gap-2">
                  <span>{onlineText}</span>
                  <MinecraftPingCanvas bars={5} />
                </div>
              )}
            </div>
          </div>

          <div className="mt-1 text-[13px] leading-[18px] text-[#AAAAAA] [text-shadow:2px_2px_0px_rgba(0,0,0,0.75)] sm:text-[16px] sm:leading-[20px]">
            {isInteractive ? (
              <button
                type="button"
                aria-pressed={activePart === "motd"}
                onClick={() => onSelectPart("motd")}
                className={cn(
                  "flex h-[38px] w-full cursor-pointer flex-col items-start justify-start overflow-hidden border-l-[3px] px-1.5 py-0.5 text-left transition-all outline-none sm:h-[42px]",
                  activePart === "motd"
                    ? "border-[#6BB6FF] bg-black/68 opacity-100"
                    : "border-transparent opacity-55 hover:bg-black/40 hover:opacity-95"
                )}
              >
                {motdText.trim().length > 0 ? (
                  <MiniMessageText
                    text={resolveFlectoneMiniMessage(motdText, fcolors, {
                      bundle,
                      lang,
                    })}
                    className="block w-full text-[13px] leading-[18px] wrap-break-word whitespace-pre-wrap sm:text-[16px] sm:leading-[20px]"
                  />
                ) : (
                  <span className="block text-[13px] leading-[18px] sm:text-[16px] sm:leading-[20px]">
                    &nbsp;
                  </span>
                )}
              </button>
            ) : (
              <div className="h-[38px] overflow-hidden py-0.5 sm:h-[42px]">
                {motdText.trim().length > 0 ? (
                  <MiniMessageText
                    text={resolveFlectoneMiniMessage(motdText, fcolors, {
                      bundle,
                      lang,
                    })}
                    className="block w-full text-[13px] leading-[18px] wrap-break-word whitespace-pre-wrap sm:text-[16px] sm:leading-[20px]"
                  />
                ) : (
                  <span>&nbsp;</span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {showSamplesTooltip && (
        <div className="pointer-events-none absolute top-[34px] right-2 z-20 sm:top-[38px]">
          <VanillaMinecraftTooltip className="px-2.5 py-1.5">
            {expandedSamples.map((s, idx) => (
              <div
                key={idx}
                className="text-[14px] leading-[18px] text-white [text-shadow:2px_2px_0px_rgba(0,0,0,0.65)]"
              >
                <MiniMessageText
                  text={resolveFlectoneMiniMessage(s || " ", fcolors, {
                    bundle,
                    lang,
                  })}
                  className="text-[14px] leading-[18px]"
                />
              </div>
            ))}
          </VanillaMinecraftTooltip>
        </div>
      )}
      </div>

      {(onAddFrame || onDeleteFrame) && (
        <div className="absolute right-3 bottom-3 z-20 flex items-center gap-1.5">
          {onAddFrame && (
            <button
              type="button"
              onClick={onAddFrame}
              className="shrink-0 cursor-pointer outline-none"
            >
              <MinecraftStoneButton className="h-8! px-3.5 [&_span]:text-[15px]! [&_span]:tracking-normal!">
                + MOTD
              </MinecraftStoneButton>
            </button>
          )}
          {onDeleteFrame && (
            <button
              type="button"
              aria-label={t("hudSocialPreviews.deleteMotd")}
              onClick={onDeleteFrame}
              className="group shrink-0 cursor-pointer outline-none"
            >
              <MinecraftStoneButton className="size-8! p-0! group-hover:[&_span]:text-[#FF5555]!">
                <Trash2 className="size-4 drop-shadow-[2px_2px_0_#3F3F3F]" />
              </MinecraftStoneButton>
            </button>
          )}
        </div>
      )}

      {typeof forcedFrameIdx !== "number" && (
        <FrameAnimationControls
          frameIdx={effectiveIdx}
          total={safeFrames.length}
          playing={playing}
          onToggle={() => setPlaying((p) => !p)}
        />
      )}
    </div>
  )
}

export function LiveTelegramPreview({
  rawText,
  parseMode = "NONE",
  fcolors,
  bundle,
  lang = "ru_ru",
}: {
  rawText: string
  parseMode?: string
  fcolors: Record<string, string>
  bundle?: PulseConfigBundle
  lang?: string
}) {
  const { isHytale } = useEditorPlatform()
  const gameName = isHytale ? "Hytale" : "Minecraft"
  const fallbackTemplate = lang.startsWith("ru")
    ? `<display_name>: Привет из ${gameName}!`
    : `<display_name>: Hello from ${gameName}!`
  const fallbackMsg = resolvePlainFlectoneText(
    fallbackTemplate,
    fcolors,
    bundle,
    lang
  )
  const source = rawText || fallbackTemplate
  const clean =
    parseMode === "HTML"
      ? (() => {
          const shielded = source.replace(
            /<(\/?(?:b|i|code|u|s))>/gi,
            "\uE010$1\uE011"
          )
          const resolved = resolvePlainFlectoneText(
            shielded,
            fcolors,
            bundle,
            lang
          )
          return (
            resolved.replace(/\uE010(\/?(?:b|i|code|u|s))\uE011/gi, "<$1>") ||
            fallbackMsg
          )
        })()
      : resolvePlainFlectoneText(source, fcolors, bundle, lang) || fallbackMsg

  const renderBody = () => {
    if (parseMode === "HTML") {
      const parts = clean.split(/(<b>.*?<\/b>|<i>.*?<\/i>|<code>.*?<\/code>|<u>.*?<\/u>|<s>.*?<\/s>)/g)
      return parts.map((part, i) => {
        if (part.startsWith("<b>") && part.endsWith("</b>"))
          return <strong key={i}>{part.slice(3, -4)}</strong>
        if (part.startsWith("<i>") && part.endsWith("</i>"))
          return <em key={i}>{part.slice(3, -4)}</em>
        if (part.startsWith("<code>") && part.endsWith("</code>"))
          return (
            <code key={i} className="rounded bg-black/30 px-1 py-0.5 font-mono text-xs">
              {part.slice(6, -7)}
            </code>
          )
        if (part.startsWith("<u>") && part.endsWith("</u>"))
          return <u key={i}>{part.slice(3, -4)}</u>
        if (part.startsWith("<s>") && part.endsWith("</s>"))
          return <s key={i}>{part.slice(3, -4)}</s>
        return <span key={i}>{part}</span>
      })
    }
    if (parseMode === "MARKDOWN" || parseMode === "MARKDOWN_V2") {
      return renderDiscordMarkdown(clean)
    }
    return clean
  }

  return (
    <div className="rounded-lg bg-[#0E1621] p-4 text-sm text-white ring-1 ring-foreground/10">
      <div className="max-w-sm rounded-2xl rounded-tl-sm bg-[#182533] px-3.5 py-2.5 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#64B5F6]">
            FlectonePulse Bot
          </span>
          {parseMode !== "NONE" && (
            <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-white/65">
              {parseMode}
            </span>
          )}
        </div>
        <div className="mt-1 leading-relaxed whitespace-pre-wrap text-white/95">
          {renderBody()}
        </div>
        <div className="mt-1 text-right text-xs text-white/45">18:42</div>
      </div>
    </div>
  )
}

export function LiveTwitchPreview({
  rawText,
  channelName = "faseri4ka",
  fcolors,
  bundle,
  lang = "ru_ru",
}: {
  rawText: string
  channelName?: string
  fcolors: Record<string, string>
  bundle?: PulseConfigBundle
  lang?: string
}) {
  const { t } = useEditorI18n()
  const fallbackTemplate = lang.startsWith("ru")
    ? "<display_name>: Привет с сервера!"
    : "<display_name>: Hello from the server!"
  const clean =
    resolvePlainFlectoneText(
      rawText || fallbackTemplate,
      fcolors,
      bundle,
      lang
    ) || resolvePlainFlectoneText(fallbackTemplate, fcolors, bundle, lang)

  return (
    <div className="rounded-lg bg-[#18181B] p-4 font-sans text-sm text-[#EFEFF1] ring-1 ring-foreground/10">
      <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#ADADB8]">
        <span className="uppercase">{t("hudSocialPreviews.twitchStreamChat")}</span>
        <span className="font-mono text-[#BF94FF]">#{channelName}</span>
      </div>
      <div className="rounded-md bg-[#1F1F23] px-3 py-2 text-sm leading-relaxed">
        <span className="mr-1.5 inline-block rounded-xs bg-[#9147FF] px-1.5 py-0.5 text-xs font-bold text-white">
          BOT
        </span>
        <span className="font-bold text-[#BF94FF]">FlectonePulse</span>:{" "}
        <span>{clean}</span>
      </div>
    </div>
  )
}

function renderDiscordMarkdown(text: string): ReactNode {
  const tokens = text.split(
    /(\*\*[^*]+\*\*|\*[^*]+\*|__[^_]+__|~~[^~]+~~|`[^`]+`)/g
  )
  return tokens.map((tok, i) => {
    if (tok.startsWith("**") && tok.endsWith("**") && tok.length > 4)
      return <strong key={i}>{tok.slice(2, -2)}</strong>
    if (tok.startsWith("*") && tok.endsWith("*") && tok.length > 2)
      return <em key={i}>{tok.slice(1, -1)}</em>
    if (tok.startsWith("__") && tok.endsWith("__") && tok.length > 4)
      return <u key={i}>{tok.slice(2, -2)}</u>
    if (tok.startsWith("~~") && tok.endsWith("~~") && tok.length > 4)
      return <s key={i}>{tok.slice(2, -2)}</s>
    if (tok.startsWith("`") && tok.endsWith("`") && tok.length > 2)
      return (
        <code
          key={i}
          className="rounded bg-[#1E1F22] px-1 py-0.5 font-mono text-[0.85em] text-[#DBDEE1]"
        >
          {tok.slice(1, -1)}
        </code>
      )
    return <span key={i}>{tok}</span>
  })
}

const DEFAULT_PLAYER_AVATAR_URL =
  "https://s.namemc.com/2d/skin/face.png?id=4ebc9a34fb5e55be&scale=8"

function resolveDiscordMediaUrl(raw?: string): string | null {
  if (!raw?.trim()) return null
  const t = raw.trim()
  if (t.includes("<avatar>") || t.includes("<skin>")) {
    return DEFAULT_PLAYER_AVATAR_URL
  }
  if (/^https?:\/\//i.test(t)) return t
  return null
}

export function LiveDiscordEmbedPreview({
  embed,
  fcolors = {},
  bundle,
  lang = "ru_ru",
}: {
  embed: DiscordEmbedConfig
  fcolors?: Record<string, string>
  bundle?: PulseConfigBundle
  lang?: string
}) {
  const { t } = useEditorI18n()
  const resolveVars = (s: string) =>
    resolvePlainFlectoneText(s, fcolors, bundle, lang)

  const webhookAvatarUrl = resolveDiscordMediaUrl(embed.webhookAvatar)
  const authorIconUrl = resolveDiscordMediaUrl(embed.authorIconUrl)
  const thumbnailUrl = resolveDiscordMediaUrl(embed.thumbnail)
  const imageUrl = resolveDiscordMediaUrl(embed.image)
  const footerIconUrl = resolveDiscordMediaUrl(embed.footerIconUrl)

  const visibleFields = embed.fields.filter(
    (f) => f.name.trim().length > 0 || f.value.trim().length > 0
  )
  const hasTopBlock = Boolean(
    embed.authorName || embed.title || embed.description || thumbnailUrl
  )

  const hasEmbedContent =
    embed.embedEnabled !== false &&
    Boolean(
      hasTopBlock ||
        embed.footerText ||
        imageUrl ||
        embed.timestamp ||
        visibleFields.length > 0
    )

  return (
    <div className="rounded-lg bg-[#313338] p-4 font-sans text-sm text-[#DBDEE1] ring-1 ring-foreground/10">
      <div className="flex items-start gap-3">
        {webhookAvatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={webhookAvatarUrl}
            alt={embed.webhookName || "Webhook"}
            className="size-10 shrink-0 rounded-full bg-[#1E1F22] object-cover"
          />
        ) : (
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#5865F2] text-xs font-bold text-white">
            FP
          </div>
        )}
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-white">
              {embed.webhookName
                ? resolveVars(embed.webhookName)
                : "FlectonePulse"}
            </span>
            <span className="rounded bg-[#5865F2] px-1 py-0.5 text-[10px] font-semibold text-white">
              APP
            </span>
            <span className="text-xs text-[#949BA4]">
              {t("hudSocialPreviews.todayAt18422")}
            </span>
          </div>

          {embed.content && (
            <div className="text-sm leading-relaxed whitespace-pre-wrap text-[#DBDEE1]">
              {renderDiscordMarkdown(resolveVars(embed.content))}
            </div>
          )}

          {hasEmbedContent && (
            <div
              className="max-w-lg space-y-2.5 rounded bg-[#2B2D31] p-3.5"
              style={{ borderLeft: `4px solid ${embed.color || "#6BB6FF"}` }}
            >
              {hasTopBlock && (
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    {embed.authorName && (
                      <div className="flex items-center gap-2 text-xs font-semibold text-white">
                        {authorIconUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={authorIconUrl}
                            alt=""
                            className="size-5 rounded-full object-cover"
                          />
                        )}
                        <span
                          className={
                            embed.authorUrl ? "text-[#00A8FC] hover:underline" : ""
                          }
                        >
                          {resolveVars(embed.authorName)}
                        </span>
                      </div>
                    )}

                    {embed.title && (
                      <div
                        className={cn(
                          "font-bold",
                          embed.url ? "text-[#00A8FC] hover:underline" : "text-white"
                        )}
                      >
                        {resolveVars(embed.title)}
                      </div>
                    )}

                    {embed.description && (
                      <div className="text-xs leading-relaxed whitespace-pre-wrap text-[#DBDEE1]">
                        {renderDiscordMarkdown(resolveVars(embed.description))}
                      </div>
                    )}
                  </div>

                  {thumbnailUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={thumbnailUrl}
                      alt=""
                      className="size-16 shrink-0 rounded object-cover"
                    />
                  )}
                </div>
              )}

              {visibleFields.length > 0 && (
                <div className="grid grid-cols-12 gap-2.5">
                  {visibleFields.map((f, idx) => (
                    <div
                      key={idx}
                      className={
                        f.inline ? "col-span-12 sm:col-span-4" : "col-span-12"
                      }
                    >
                      {f.name && (
                        <div className="text-xs font-semibold text-white">
                          {renderDiscordMarkdown(resolveVars(f.name))}
                        </div>
                      )}
                      {f.value && (
                        <div className="mt-0.5 text-xs whitespace-pre-wrap text-[#DBDEE1]">
                          {renderDiscordMarkdown(resolveVars(f.value))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imageUrl}
                  alt=""
                  className="max-h-48 w-full rounded object-cover"
                />
              )}

              {(embed.footerText || embed.timestamp) && (
                <div className="flex items-center gap-1.5 text-xs text-[#949BA4]">
                  {footerIconUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={footerIconUrl}
                      alt=""
                      className="size-4 rounded-full object-cover"
                    />
                  )}
                  {embed.footerText && (
                    <span>{resolveVars(embed.footerText)}</span>
                  )}
                  {embed.footerText && embed.timestamp && <span>•</span>}
                  {embed.timestamp && (
                    <span>{t("hudSocialPreviews.todayAt1842")}</span>
                  )}
                </div>
              )}
            </div>
          )}

          {!embed.content && !hasEmbedContent && (
            <div className="text-xs italic text-[#949BA4]">
              {t("hudSocialPreviews.emptyMessageEnterTextOr")}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
