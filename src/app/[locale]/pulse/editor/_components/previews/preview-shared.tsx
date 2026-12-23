"use client"

import {
  type DragEvent as ReactDragEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react"
import { Pause, Play } from "lucide-react"
import { cn } from "@/lib/utils"
import { MinecraftBackgroundCanvas, MinecraftStoneButton } from "@/app/[locale]/tools/(tools)/color-text-generator/_components/minecraft-canvas"
import { useEditorI18n } from "../../_lib/editor-i18n"
import { useEditorPlatform } from "../../_lib/editor-platform"

export const PREVIEW_BG = "/assets/backgrounds/minecraft_clouds.webp"

const HYTALE_PREVIEW_BG = "/assets/backgrounds/hytale_landscape.webp"

export const MC_ASSETS = "https://assets.mcasset.cloud/1.21.4/assets/minecraft/textures"

export function StageBackdrop({ dimAlpha = 0.2 }: { dimAlpha?: number }) {
  const { isHytale } = useEditorPlatform()
  return (
    <MinecraftBackgroundCanvas
      variant="world"
      imageSrc={isHytale ? HYTALE_PREVIEW_BG : PREVIEW_BG}
      dimAlpha={isHytale ? Math.min(dimAlpha, 0.16) : dimAlpha}
    />
  )
}

export function StageActionButton({
  children,
  className,
  square = false,
  danger = false,
}: {
  children: ReactNode
  className?: string
  square?: boolean
  danger?: boolean
}) {
  const { isHytale } = useEditorPlatform()
  if (!isHytale) {
    return (
      <MinecraftStoneButton className={className}>
        {children}
      </MinecraftStoneButton>
    )
  }

  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-md border text-xs font-medium transition-colors",
        square ? "size-8 p-0" : "h-8 px-3",
        danger
          ? "border-white/15 bg-[#17202e]/90 text-white/85 group-hover:border-red-400/50 group-hover:bg-red-950/70 group-hover:text-red-300"
          : "border-[#c8a96e]/35 bg-[#17202e]/90 text-[#eef2f8] hover:border-[#e2c488]/60 hover:bg-[#212f43]"
      )}
    >
      {children}
    </span>
  )
}

export function reorderArray<T>(list: T[], fromIdx: number, toIdx: number): T[] {
  if (
    fromIdx === toIdx ||
    fromIdx < 0 ||
    toIdx < 0 ||
    fromIdx >= list.length ||
    toIdx >= list.length
  ) {
    return list
  }
  const copy = [...list]
  const [moved] = copy.splice(fromIdx, 1)
  copy.splice(toIdx, 0, moved)
  return copy
}

export function useDragReorder(
  onReorder?: (fromIdx: number, toIdx: number) => void
) {
  const dragIdxRef = useRef<number | null>(null)
  const [dragIdx, setDragIdx] = useState<number | null>(null)
  const [dropState, setDropState] = useState<{
    idx: number
    position: "before" | "after"
  } | null>(null)

  const enabled = typeof onReorder === "function"

  const computeTargetIdx = (
    from: number,
    target: number,
    position: "before" | "after"
  ) => {
    let insertIdx = position === "before" ? target : target + 1
    if (from < insertIdx) insertIdx -= 1
    return insertIdx
  }

  const getItemProps = (idx: number) => {
    if (!enabled) return {}
    return {
      draggable: true,
      onPointerDown: (e: ReactPointerEvent) => {
        e.stopPropagation()
      },
      onDragStart: (e: ReactDragEvent) => {
        dragIdxRef.current = idx
        setDragIdx(idx)
        e.dataTransfer.effectAllowed = "move"
        e.dataTransfer.setData("text/plain", String(idx))
      },
      onDragOver: (e: ReactDragEvent) => {
        const activeFrom = dragIdxRef.current
        if (activeFrom === null) return
        e.preventDefault()
        e.dataTransfer.dropEffect = "move"
        const rect = e.currentTarget.getBoundingClientRect()
        const position: "before" | "after" =
          e.clientY < rect.top + rect.height / 2 ? "before" : "after"
        const nextTarget = computeTargetIdx(activeFrom, idx, position)
        if (nextTarget === activeFrom) {
          if (dropState !== null) setDropState(null)
          return
        }
        if (dropState?.idx !== idx || dropState.position !== position) {
          setDropState({ idx, position })
        }
      },
      onDrop: (e: ReactDragEvent) => {
        e.preventDefault()
        const rawFrom =
          dragIdxRef.current !== null
            ? dragIdxRef.current
            : Number(e.dataTransfer.getData("text/plain"))
        if (!Number.isNaN(rawFrom)) {
          const rect = e.currentTarget.getBoundingClientRect()
          const position: "before" | "after" =
            dropState && dropState.idx === idx
              ? dropState.position
              : e.clientY < rect.top + rect.height / 2
                ? "before"
                : "after"
          const nextIdx = computeTargetIdx(rawFrom, idx, position)
          if (nextIdx !== rawFrom) {
            onReorder(rawFrom, nextIdx)
          }
        }
        dragIdxRef.current = null
        setDragIdx(null)
        setDropState(null)
      },
      onDragEnd: () => {
        dragIdxRef.current = null
        setDragIdx(null)
        setDropState(null)
      },
    }
  }

  const getIndicatorPosition = (idx: number): "before" | "after" | null =>
    dropState && dropState.idx === idx ? dropState.position : null

  return {
    enabled,
    dragIdx,
    getItemProps,
    getIndicatorPosition,
  }
}

function useElementSize(ref: React.RefObject<HTMLCanvasElement | null>) {
  const [size, setSize] = useState({ width: 0, height: 0 })

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => {
      const rect = el.getBoundingClientRect()
      const width = Math.round(rect.width)
      const height = Math.round(rect.height)
      setSize((prev) =>
        prev.width === width && prev.height === height
          ? prev
          : { width, height }
      )
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])

  return size
}

export function VanillaMinecraftTooltip({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { width, height } = useElementSize(canvasRef)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || width === 0 || height === 0) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    ctx.save()
    ctx.scale(dpr, dpr)
    ctx.imageSmoothingEnabled = false
    ctx.clearRect(0, 0, width, height)

    const p = 2
    ctx.fillStyle = "rgba(16, 0, 16, 0.94)"
    ctx.fillRect(p, 0, width - p * 2, height)
    ctx.fillRect(0, p, width, height - p * 2)

    const grad = ctx.createLinearGradient(0, p, 0, height - p)
    grad.addColorStop(0, "rgba(80, 0, 255, 0.65)")
    grad.addColorStop(1, "rgba(40, 0, 127, 0.65)")

    ctx.fillStyle = grad
    ctx.fillRect(p, p, width - p * 2, p)
    ctx.fillRect(p, height - p * 2, width - p * 2, p)
    ctx.fillRect(p, p, p, height - p * 2)
    ctx.fillRect(width - p * 2, p, p, height - p * 2)

    ctx.restore()
  }, [width, height])

  return (
    <div
      className={cn(
        "relative w-fit max-w-full px-3 py-2 font-[Minecraft] select-none",
        className
      )}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full [image-rendering:pixelated]"
      />
      <div className="relative z-10 flex flex-col gap-0.5 text-left">
        {children}
      </div>
    </div>
  )
}

export function MinecraftBlinkingCursor() {
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const id = window.setInterval(() => setVisible((v) => !v), 530)
    return () => window.clearInterval(id)
  }, [])
  return (
    <span style={{ visibility: visible ? "visible" : "hidden" }}>_</span>
  )
}

const ANIMATED_ITEM_FRAME_MAP: Record<string, string> = {
  compass: "compass_00",
  recovery_compass: "recovery_compass_00",
  clock: "clock_00",
}

function MinecraftItemImg({
  resolved,
  size,
  className,
}: {
  resolved: string
  size: number
  className?: string
}) {
  const [stage, setStage] = useState(0)
  const isGlassPane = resolved.endsWith("_glass_pane") || resolved === "glass_pane"
  const glassBlockName = isGlassPane ? resolved.replace(/_pane$/, "") : null
  const candidates = glassBlockName
    ? [
        `${MC_ASSETS}/block/${glassBlockName}.png`,
        `${MC_ASSETS}/item/${resolved}.png`,
        `${MC_ASSETS}/block/${resolved}.png`,
        "/assets/sprites/paper.png",
      ]
    : [
        `${MC_ASSETS}/item/${resolved}.png`,
        `${MC_ASSETS}/block/${resolved}.png`,
        "/assets/sprites/paper.png",
      ]
  const src = candidates[Math.min(stage, candidates.length - 1)]

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={resolved}
      width={size}
      height={size}
      loading="lazy"
      onError={() => {
        setStage((s) => (s < candidates.length - 1 ? s + 1 : s))
      }}
      className={cn(
        "shrink-0 object-contain [image-rendering:pixelated]",
        className
      )}
      style={{ width: size, height: size }}
    />
  )
}

export function MinecraftItemSprite({
  material,
  size = 24,
  className,
}: {
  material: string
  size?: number
  className?: string
}) {
  const clean = material
    .replace(/^minecraft:/i, "")
    .toLowerCase()
    .trim()
    .replace(/_glass_plane$/, "_glass_pane")
    .replace(/^glass_plane$/, "glass_pane")
    .replace(/^light_grey_/, "light_gray_")
    .replace(/^grey_/, "gray_")
  const resolved = ANIMATED_ITEM_FRAME_MAP[clean] ?? (clean || "paper")
  return (
    <MinecraftItemImg
      key={resolved}
      resolved={resolved}
      size={size}
      className={className}
    />
  )
}

export function MinecraftGuiButton({
  children,
  className,
  square = false,
}: {
  children: ReactNode
  className?: string
  square?: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { width, height } = useElementSize(canvasRef)
  const [hovered, setHovered] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || width === 0 || height === 0) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    ctx.save()
    ctx.scale(dpr, dpr)
    ctx.imageSmoothingEnabled = false

    const p = 2
    ctx.fillStyle = hovered ? "#FFFFFF" : "#000000"
    ctx.fillRect(0, 0, width, height)

    ctx.fillStyle = "#727272"
    ctx.fillRect(p, p, width - p * 2, height - p * 2)

    for (let y = p; y < height - p; y += p) {
      for (let x = p; x < width - p; x += p) {
        const hash = ((x * 73856093) ^ (y * 19349663)) & 15
        if (hash === 0 || hash === 1) {
          ctx.fillStyle = "rgba(255, 255, 255, 0.06)"
          ctx.fillRect(x, y, p, p)
        } else if (hash === 2 || hash === 3) {
          ctx.fillStyle = "rgba(0, 0, 0, 0.08)"
          ctx.fillRect(x, y, p, p)
        }
      }
    }

    ctx.fillStyle = "rgba(255, 255, 255, 0.28)"
    ctx.fillRect(p, p, width - p * 2, p)
    ctx.fillRect(p, p, p, height - p * 2)

    ctx.fillStyle = "rgba(0, 0, 0, 0.36)"
    ctx.fillRect(p, height - p * 3, width - p * 2, p * 2)
    ctx.fillRect(width - p * 2, p, p, height - p * 2)

    ctx.restore()
  }, [width, height, hovered])

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={cn(
        "relative flex h-9 cursor-pointer items-center justify-center font-[Minecraft] text-sm text-white select-none [text-shadow:2px_2px_0px_#3F3F3F]",
        square ? "w-9 px-0" : "px-4",
        className
      )}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full [image-rendering:pixelated]"
      />
      <span className="relative z-10 flex min-w-0 max-w-full items-center justify-center gap-1.5 truncate">
        {children}
      </span>
    </div>
  )
}

export function useFrameTicker(frameCount: number, periodTicks = 60) {
  const [playing, setPlaying] = useState(true)
  const [frameIdx, setFrameIdx] = useState(0)

  useEffect(() => {
    if (!playing || frameCount <= 1) return
    const ms = Math.max(
      900,
      Math.min(4500, Math.round((periodTicks / 20) * 1000))
    )
    const timer = setInterval(() => {
      setFrameIdx((i) => (i + 1) % frameCount)
    }, ms)
    return () => clearInterval(timer)
  }, [playing, frameCount, periodTicks])

  const safeIdx = frameCount > 0 ? frameIdx % frameCount : 0
  return { frameIdx: safeIdx, setFrameIdx, playing, setPlaying }
}

export function FrameAnimationControls({
  frameIdx,
  total,
  playing,
  onToggle,
}: {
  frameIdx: number
  total: number
  playing: boolean
  onToggle: () => void
}) {
  const { t } = useEditorI18n()
  if (total <= 1) return null
  return (
    <button
      type="button"
      onClick={onToggle}
      className="absolute right-2.5 bottom-2.5 z-20 inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-black/70 px-2 py-1 font-sans text-xs text-white/90 ring-1 ring-white/15 backdrop-blur-xs transition hover:bg-black/85"
    >
      {playing ? <Pause className="size-3" /> : <Play className="size-3" />}
      <span>
        {t("previewShared.frame", { value: frameIdx + 1, total })}
      </span>
    </button>
  )
}
