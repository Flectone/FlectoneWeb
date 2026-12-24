"use client"

import { GripVertical, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  MinecraftBackgroundCanvas,
  MinecraftPixelImageCanvas,
  MinecraftStoneButton,
} from "@/app/[locale]/tools/(tools)/color-text-generator/_components/minecraft-canvas"
import type { PulseConfigBundle } from "../../_lib/bundle-types"
import { useEditorI18n } from "../../_lib/editor-i18n"
import { useEditorPlatform } from "../../_lib/editor-platform"
import {
  resolveFlectoneMiniMessage,
  type PulseMessageContext,
} from "../../_lib/minimessage-helper"
import { MiniMessageText } from "./minimessage-text"
import { FrameAnimationControls, MC_ASSETS, MinecraftGuiButton, MinecraftItemSprite, PREVIEW_BG, StageBackdrop, useDragReorder, useFrameTicker, VanillaMinecraftTooltip } from "./preview-shared"

export function LiveKickScreenPreview({
  rawText,
  fcolors,
  bundle,
  lang = "ru_ru",
  context,
  onBack,
}: {
  rawText: string
  fcolors: Record<string, string>
  bundle?: PulseConfigBundle
  lang?: string
  context?: PulseMessageContext
  onBack?: () => void
}) {
  const { isHytale } = useEditorPlatform()
  return (
    <div className="relative flex min-h-[340px] w-full flex-col items-center justify-center overflow-hidden rounded-lg bg-black px-5 py-6 font-[Minecraft] ring-1 ring-foreground/10 select-none sm:min-h-[380px]">
      <StageBackdrop dimAlpha={0.78} />
      <div
        className={cn(
          "relative z-10 flex w-full max-w-md flex-col items-center gap-3 text-center",
          isHytale &&
            "rounded-xl border border-[#c8a96e]/30 bg-[#111824]/92 px-6 py-6 shadow-2xl backdrop-blur-xs"
        )}
      >
        <span
          className={cn(
            "text-sm",
            isHytale
              ? "font-semibold tracking-wide text-[#e2c488]"
              : "text-[#AAAAAA] [text-shadow:2px_2px_0px_#2A2A2A]"
          )}
        >
          {lang === "ru_ru" ? "Соединение потеряно" : "Connection Lost"}
        </span>
        <div className="w-full">
          <MiniMessageText
            text={resolveFlectoneMiniMessage(rawText, fcolors, {
              bundle,
              lang,
              context,
            })}
            className={cn(
              "text-sm leading-snug whitespace-pre-wrap text-white",
              isHytale ? "" : "[text-shadow:2px_2px_0px_rgba(0,0,0,0.75)]"
            )}
          />
        </div>
        {isHytale ? (
          <button
            type="button"
            onClick={onBack}
            className="mt-2 inline-flex h-9 w-full max-w-72 cursor-pointer items-center justify-center rounded-md border border-[#c8a96e]/40 bg-[#1a2638] px-4 text-sm font-medium text-[#eef2f8] transition hover:border-[#e2c488]/70 hover:bg-[#233248]"
          >
            {lang === "ru_ru"
              ? "Вернуться к списку серверов"
              : "Back to Server List"}
          </button>
        ) : onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="mt-2 w-full max-w-80 cursor-pointer outline-none"
          >
            <MinecraftGuiButton className="w-full px-2.5 text-xs sm:px-4 sm:text-sm">
              {lang === "ru_ru"
                ? "Вернуться к списку серверов"
                : "Back to Server List"}
            </MinecraftGuiButton>
          </button>
        ) : (
          <MinecraftGuiButton className="mt-2 w-full max-w-80 px-2.5 text-xs sm:px-4 sm:text-sm">
            {lang === "ru_ru"
              ? "Вернуться к списку серверов"
              : "Back to Server List"}
          </MinecraftGuiButton>
        )}
      </div>
    </div>
  )
}

export function LiveBookPreview({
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
  return (
    <div className="relative flex h-[340px] w-full flex-col items-center justify-center gap-3 overflow-hidden rounded-lg bg-black py-3 font-[Minecraft] ring-1 ring-foreground/10 select-none sm:h-[380px]">
      <MinecraftBackgroundCanvas
        variant="world"
        imageSrc={PREVIEW_BG}
        dimAlpha={0.55}
      />
      <div className="relative z-10 h-56 w-44 shadow-[0_10px_24px_rgba(0,0,0,0.65)] sm:h-60 sm:w-48">
        <MinecraftPixelImageCanvas
          src="/assets/containers/book.webp"
          width={192}
          height={240}
          className="absolute inset-0 h-full w-full"
        />
        <span className="absolute top-4 right-5 z-10 text-[11px] leading-none text-black/80">
          {lang === "ru_ru" ? "Стр. 1 из 1" : "Page 1 of 1"}
        </span>
        <div className="absolute top-9 right-5 bottom-7 left-6 z-10 overflow-hidden">
          <MiniMessageText
            text={resolveFlectoneMiniMessage(
              rawText ||
                (lang.startsWith("ru")
                  ? "<gradient:#5e4fa2:#f79459>Привет из книги!</gradient><br><dark_gray>Поддержка MiniMessage"
                  : "<gradient:#5e4fa2:#f79459>Hello from a book!</gradient><br><dark_gray>MiniMessage supported"),
              fcolors,
              { bundle, lang }
            )}
            className="text-xs leading-snug whitespace-pre-wrap text-black"
          />
        </div>
      </div>
      <div className="relative z-10 flex w-48 gap-2">
        <MinecraftGuiButton className="h-8 flex-1 text-xs">
          {lang === "ru_ru" ? "Подписать" : "Sign"}
        </MinecraftGuiButton>
        <MinecraftGuiButton className="h-8 flex-1 text-xs">
          {lang === "ru_ru" ? "Готово" : "Done"}
        </MinecraftGuiButton>
      </div>
    </div>
  )
}

export function LiveSignPreview({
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
  const sample =
    rawText !== ""
      ? rawText
      : lang.startsWith("ru")
        ? "<bold><color:#1D3557>FlectonePulse</bold>\nМагазин спавна\n<color:#007700>Открыто 24/7"
        : "<bold><color:#1D3557>FlectonePulse</bold>\nSpawn Shop\n<color:#007700>Open 24/7"

  const rawLines = sample.split(/\r?\n|<br\s*\/?>/i).slice(0, 4)
  const signRows = [0, 1, 2, 3].map((idx) => rawLines[idx] ?? "")

  return (
    <div className="relative flex h-[340px] w-full flex-col items-center justify-between overflow-hidden rounded-lg bg-black px-4 py-5 font-[Minecraft] ring-1 ring-foreground/10 select-none sm:h-[380px]">
      <MinecraftBackgroundCanvas
        variant="world"
        imageSrc={PREVIEW_BG}
        dimAlpha={0.72}
      />

      <span className="relative z-10 text-[15px] text-white [text-shadow:2px_2px_0px_#3F3F3F] sm:text-base">
        {lang === "ru_ru" ? "Редактирование таблички" : "Edit Sign Message"}
      </span>

      <div className="relative z-10 mb-6 aspect-[2/1] w-full max-w-[248px]">
        <MinecraftPixelImageCanvas
          src="/assets/containers/sign.webp"
          width={248}
          height={124}
          className="absolute inset-0 h-full w-full"
        />
        <div className="relative z-10 grid h-full w-full grid-rows-4 px-2 py-[6.5%]">
          {signRows.map((line, idx) => (
            <div
              key={idx}
              className="flex items-center justify-center overflow-hidden text-center"
            >
              {line ? (
                <MiniMessageText
                  text={resolveFlectoneMiniMessage(line, fcolors, {
                    bundle,
                    lang,
                  })}
                  className="truncate text-[16px] leading-none whitespace-pre text-black"
                />
              ) : (
                <span className="text-[16px] leading-none">&nbsp;</span>
              )}
            </div>
          ))}
        </div>
      </div>

      <MinecraftGuiButton className="relative z-10 h-9 w-full max-w-[300px] text-sm">
        {lang === "ru_ru" ? "Готово" : "Done"}
      </MinecraftGuiButton>
    </div>
  )
}

export function LiveAnvilPreview({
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
  const sample =
    rawText ||
    (lang.startsWith("ru")
      ? "<gradient:#6BB6FF:#C77DFF>Меч Легенды</gradient>"
      : "<gradient:#6BB6FF:#C77DFF>Blade of Legends</gradient>")
  const resolved = resolveFlectoneMiniMessage(sample, fcolors, { bundle, lang })

  return (
    <div className="relative flex min-h-[340px] w-full flex-col items-center justify-center gap-3 overflow-hidden rounded-lg bg-black p-3 font-[Minecraft] ring-1 ring-foreground/10 select-none sm:min-h-[380px] sm:p-4">
      <MinecraftBackgroundCanvas
        variant="world"
        imageSrc={PREVIEW_BG}
        dimAlpha={0.58}
      />

      <div className="relative z-10 flex h-[130px] w-full items-center justify-center sm:h-[166px]">
        <div className="relative h-[166px] w-[352px] shrink-0 origin-center scale-[0.76] overflow-hidden rounded-xs shadow-[0_12px_28px_rgba(0,0,0,0.75)] sm:scale-100">
          <div
            className="absolute inset-0 [image-rendering:pixelated]"
            style={{
              backgroundImage: `url(${MC_ASSETS}/gui/container/anvil.png)`,
              backgroundSize: "512px 512px",
              backgroundPosition: "0px 0px",
              backgroundRepeat: "no-repeat",
            }}
          />

          <span className="absolute top-[13px] right-[12px] left-[118px] truncate text-[12px] leading-none whitespace-nowrap text-[#404040]">
            {lang === "ru_ru" ? "Ремонт и переименование" : "Repair & Name"}
          </span>

          <div className="absolute top-[40px] left-[118px] flex h-[32px] w-[220px] items-center pr-2.5 pb-[2px] pl-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`${MC_ASSETS}/gui/sprites/container/anvil/text_field.png`}
              alt=""
              className="pointer-events-none absolute inset-0 h-full w-full object-fill [image-rendering:pixelated]"
            />
            <div className="relative z-10 flex min-w-0 items-center truncate">
              <MiniMessageText
                text={resolved}
                className="text-[14px] leading-tight text-white [text-shadow:1.5px_1.5px_0px_#000000]"
              />
            </div>
          </div>

          <div className="absolute top-[94px] left-[54px] flex size-[32px] items-center justify-center">
            <MinecraftItemSprite material="minecraft:diamond_sword" size={28} />
          </div>

          <div className="absolute top-[94px] left-[268px] flex size-[32px] items-center justify-center">
            <MinecraftItemSprite material="minecraft:diamond_sword" size={28} />
          </div>

          <span className="absolute right-[16px] bottom-[10px] text-[14px] leading-none text-[#80FF20] [text-shadow:1.5px_1.5px_0px_#1E3E08]">
            {lang === "ru_ru" ? "Цена: 1" : "Enchantment Cost: 1"}
          </span>
        </div>
      </div>

      <div className="relative z-10">
        <VanillaMinecraftTooltip>
          <div className="text-[15px] leading-[1.3] text-white [text-shadow:2px_2px_0px_#3F3F3F]">
            <MiniMessageText
              text={resolved}
              className="text-[15px] leading-[1.3]"
            />
          </div>
          <div className="mt-2 text-[14px] leading-[1.3] text-[#AAAAAA] [text-shadow:2px_2px_0px_#2A2A2A]">
            {lang === "ru_ru" ? "В ведущей руке:" : "When in Main Hand:"}
          </div>
          <div className="pl-2 text-[14px] leading-[1.3] text-[#00AA00] [text-shadow:2px_2px_0px_#002A00]">
            {lang === "ru_ru" ? "7 Урон" : "7 Attack Damage"}
          </div>
          <div className="pl-2 text-[14px] leading-[1.3] text-[#00AA00] [text-shadow:2px_2px_0px_#002A00]">
            {lang === "ru_ru" ? "1.6 Скорость атаки" : "1.6 Attack Speed"}
          </div>
        </VanillaMinecraftTooltip>
      </div>
    </div>
  )
}

export function LiveF3BrandPreview({
  frames,
  periodTicks = 60,
  fcolors,
  bundle,
  lang = "ru_ru",
  forcedFrameIdx,
  onAddFrame,
  onDeleteActiveFrame,
}: {
  frames: string[]
  periodTicks?: number
  fcolors: Record<string, string>
  bundle?: PulseConfigBundle
  lang?: string
  forcedFrameIdx?: number | null
  onAddFrame?: () => void
  onDeleteActiveFrame?: () => void
}) {
  const { t } = useEditorI18n()
  const safeFrames =
    frames.length > 0 ? frames : ["<color:#55FFFF>FlectonePulse</color>"]
  const { frameIdx, playing, setPlaying } = useFrameTicker(
    safeFrames.length,
    periodTicks
  )
  const effectiveIdx =
    typeof forcedFrameIdx === "number"
      ? forcedFrameIdx % safeFrames.length
      : frameIdx
  const currentBrand = safeFrames[effectiveIdx] ?? safeFrames[0]

  return (
    <div className="relative h-[340px] w-full overflow-hidden rounded-lg bg-black p-3 font-[Minecraft] ring-1 ring-foreground/10 select-none sm:h-[380px]">
      <MinecraftBackgroundCanvas
        variant="world"
        imageSrc={PREVIEW_BG}
        dimAlpha={0.1}
      />
      <div className="relative z-10 flex max-w-full flex-col items-start gap-[2px] text-[11px] leading-[1.25] text-[#E0E0E0] sm:text-[13px]">
        <span className="max-w-full truncate bg-[#505050]/85 px-1.5 py-[1px]">
          Minecraft 1.21.4 (1.21.4/vanilla)
        </span>
        <span className="max-w-full truncate bg-[#505050]/85 px-1.5 py-[1px]">
          144 fps T: inf vsync B: 2
        </span>
        <span className="max-w-full break-words border-l-[3px] border-[#6BB6FF] bg-[#505050]/95 px-1.5 py-[1px]">
          &quot;
          <MiniMessageText
            text={resolveFlectoneMiniMessage(currentBrand, fcolors, {
              bundle,
              lang,
            })}
            className="text-[11px] leading-[1.25] text-[#E0E0E0] sm:text-[13px]"
          />
          &quot; server
        </span>
        <span className="max-w-full truncate bg-[#505050]/85 px-1.5 py-[1px]">
          C: 184/10000 (s) D: 12, pC: 000, pU: 00
        </span>
        <span className="max-w-full truncate bg-[#505050]/85 px-1.5 py-[1px]">
          XYZ: 128.500 / 64.00000 / -256.250
        </span>
      </div>
      {(onAddFrame || onDeleteActiveFrame) && (
        <div className="absolute right-3 bottom-3 z-20 flex items-center gap-1.5">
          {onAddFrame && (
            <button
              type="button"
              onClick={onAddFrame}
              className="shrink-0 cursor-pointer outline-none"
            >
              <MinecraftStoneButton className="h-8! px-3.5 [&_span]:text-[15px]! [&_span]:tracking-normal!">
                {t("gameScreensPreview.frame")}
              </MinecraftStoneButton>
            </button>
          )}
          {onDeleteActiveFrame && (
            <button
              type="button"
              aria-label={t("gameScreensPreview.deleteFrame")}
              onClick={onDeleteActiveFrame}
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

export function LiveServerLinksPreview({
  links,
  fcolors,
  bundle,
  lang = "ru_ru",
  activeIdx,
  onSelect,
  onReorder,
  onAdd,
  onDeleteActive,
}: {
  links: Array<{ key?: string; label: string; url: string }>
  fcolors: Record<string, string>
  bundle?: PulseConfigBundle
  lang?: string
  activeIdx?: number
  onSelect?: (idx: number) => void
  onReorder?: (fromIdx: number, toIdx: number) => void
  onAdd?: () => void
  onDeleteActive?: () => void
}) {
  const { t } = useEditorI18n()
  const dnd = useDragReorder(onReorder)
  const safeLinks =
    links.length > 0
      ? links
      : [
          {
            label: "<fcolor:1>Server information",
            url: "https://flectone.net",
          },
          {
            label: "<fcolor:1>Support server",
            url: "https://boosty.to/thefaser",
          },
        ]

  const isInteractive = typeof onSelect === "function"

  return (
    <div className="relative flex min-h-[340px] w-full flex-col items-center justify-between overflow-hidden rounded-lg bg-black px-4 py-5 font-[Minecraft] ring-1 ring-foreground/10 select-none sm:min-h-[380px] sm:px-5">
      <MinecraftBackgroundCanvas
        variant="world"
        imageSrc={PREVIEW_BG}
        dimAlpha={0.75}
      />

      <div className="relative z-10 flex items-center gap-3">
        <span className="text-base text-white [text-shadow:2px_2px_0px_#3F3F3F] sm:text-lg">
          {lang === "ru_ru" ? "Ссылки сервера" : "Server Links"}
        </span>
        <MinecraftGuiButton square className="h-7 w-7">
          <svg
            width="14"
            height="14"
            viewBox="0 0 11 11"
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            <rect x="5" y="1" width="1" height="1" fill="#FBD750" />
            <rect x="4" y="2" width="3" height="2" fill="#FBD750" />
            <rect x="3" y="4" width="5" height="2" fill="#FBD750" />
            <rect x="2" y="6" width="7" height="2" fill="#FBD750" />
            <rect x="1" y="8" width="9" height="2" fill="#E5B935" />
            <rect x="5" y="4" width="1" height="3" fill="#3F2A00" />
            <rect x="5" y="8" width="1" height="1" fill="#3F2A00" />
          </svg>
        </MinecraftGuiButton>
      </div>

      <div className="relative z-10 my-3 flex max-h-[210px] w-full max-w-[400px] flex-col gap-2 overflow-y-auto px-1 sm:px-4 sm:pr-1 [scrollbar-color:rgba(255,255,255,0.28)_transparent] [scrollbar-width:thin]">
        {safeLinks.map((l, idx) => {
          const isActive = isInteractive && idx === (activeIdx ?? 0)
          const indicator = dnd.getIndicatorPosition(idx)
          const isDragging = dnd.dragIdx === idx
          return (
            <button
              key={l.key ?? `${idx}:${l.url}`}
              type="button"
              aria-pressed={isInteractive ? isActive : undefined}
              onClick={() => onSelect?.(idx)}
              {...dnd.getItemProps(idx)}
              className={cn(
                "group relative w-full border-l-[3px] pl-1.5 text-left transition-all outline-none",
                isDragging
                  ? "opacity-35"
                  : isInteractive
                    ? isActive
                      ? dnd.enabled
                        ? "cursor-grab border-[#6BB6FF] opacity-100 active:cursor-grabbing"
                        : "cursor-pointer border-[#6BB6FF] opacity-100"
                      : dnd.enabled
                        ? "cursor-grab border-transparent opacity-55 hover:opacity-95 active:cursor-grabbing"
                        : "cursor-pointer border-transparent opacity-55 hover:opacity-95"
                    : "border-transparent"
              )}
            >
              {indicator === "before" && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 -top-1 z-30 h-[2px] bg-[#6BB6FF] shadow-[0_0_6px_#6BB6FF]"
                />
              )}
              {indicator === "after" && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 -bottom-1 z-30 h-[2px] bg-[#6BB6FF] shadow-[0_0_6px_#6BB6FF]"
                />
              )}
              {dnd.enabled && (
                <GripVertical
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 -left-4 size-3.5 -translate-y-1/2 text-white/80 opacity-0 drop-shadow-[1px_1px_0_rgba(0,0,0,0.85)] transition-opacity group-hover:opacity-85"
                />
              )}
              <MinecraftGuiButton className="h-10 w-full px-2.5 text-xs sm:px-4 sm:text-base">
                <MiniMessageText
                  text={resolveFlectoneMiniMessage(l.label || " ", fcolors, {
                    bundle,
                    lang,
                  })}
                  className="truncate text-xs text-white [text-shadow:2px_2px_0px_#3F3F3F] sm:text-base"
                />
              </MinecraftGuiButton>
            </button>
          )
        })}
      </div>

      <div className="relative z-10 flex w-full max-w-[400px] items-center justify-center gap-2">
        {onAdd ? (
          <>
            <button
              type="button"
              onClick={onAdd}
              className="shrink-0 cursor-pointer outline-none"
            >
              <MinecraftStoneButton className="h-8! px-3.5 [&_span]:text-[15px]! [&_span]:tracking-normal!">
                {t("gameScreensPreview.link")}
              </MinecraftStoneButton>
            </button>
            {onDeleteActive && (
              <button
                type="button"
                aria-label={t("gameScreensPreview.deleteLink")}
                onClick={onDeleteActive}
                className="group shrink-0 cursor-pointer outline-none"
              >
                <MinecraftStoneButton className="size-8! p-0! group-hover:[&_span]:text-[#FF5555]!">
                  <Trash2 className="size-4 drop-shadow-[2px_2px_0_#3F3F3F]" />
                </MinecraftStoneButton>
              </button>
            )}
          </>
        ) : (
          <MinecraftGuiButton className="h-9 w-52 max-w-full text-sm">
            {lang === "ru_ru" ? "Готово" : "Done"}
          </MinecraftGuiButton>
        )}
      </div>
    </div>
  )
}
