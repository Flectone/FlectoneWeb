"use client"

import { type ReactNode, useEffect, useRef, useState } from "react"

const imageCache = new Map<string, Promise<HTMLImageElement>>()
const loadedImages = new Map<string, HTMLImageElement>()

function loadImage(src: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(src)
  if (cached) return cached

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      loadedImages.set(src, img)
      resolve(img)
    }
    img.onerror = reject
    img.src = src
  })

  imageCache.set(src, promise)
  return promise
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number
) {
  const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight)
  const drawW = img.naturalWidth * scale
  const drawH = img.naturalHeight * scale
  const dx = (width - drawW) / 2
  const dy = (height - drawH) / 2
  ctx.drawImage(img, dx, dy, drawW, drawH)
}

function useCanvasSize(ref: React.RefObject<HTMLCanvasElement | null>) {
  const [size, setSize] = useState({ width: 0, height: 0 })

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return

    const update = () => {
      const rect = canvas.getBoundingClientRect()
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
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [ref])

  return size
}

interface BackgroundCanvasProps {
  variant: "world" | "dirt"
  imageSrc?: string
  dimAlpha?: number
  className?: string
}

export function MinecraftBackgroundCanvas({
  variant,
  imageSrc = "/assets/backgrounds/minecraft_taiga.webp",
  dimAlpha = 0,
  className = "",
}: BackgroundCanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { width, height } = useCanvasSize(ref)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas || width === 0 || height === 0) return

    let cancelled = false
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const src =
      variant === "world" ? imageSrc : "/assets/backgrounds/minecraft_dirt.webp"

    const draw = (img: HTMLImageElement) => {
      if (cancelled) return

      ctx.save()
      ctx.scale(dpr, dpr)
      ctx.imageSmoothingEnabled = false
      ctx.clearRect(0, 0, width, height)

      drawCoverImage(ctx, img, width, height)

      if (variant === "dirt") {
        ctx.fillStyle = "rgba(0, 0, 0, 0.72)"
        ctx.fillRect(0, 0, width, height)
      } else if (dimAlpha > 0) {
        ctx.fillStyle = `rgba(0, 0, 0, ${dimAlpha})`
        ctx.fillRect(0, 0, width, height)
      }

      ctx.restore()
    }

    const ready = loadedImages.get(src)
    if (ready) {
      draw(ready)
    } else {
      loadImage(src)
        .then(draw)
        .catch(() => {})
    }

    return () => {
      cancelled = true
    }
  }, [variant, imageSrc, dimAlpha, width, height])

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full [image-rendering:pixelated] ${className}`}
    />
  )
}

export function MinecraftPingCanvas({
  bars = 5,
  className = "h-3.5 w-4.5",
}: {
  bars?: number
  className?: string
}) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    ctx.imageSmoothingEnabled = false
    ctx.clearRect(0, 0, 18, 14)

    const heights = [4, 6, 8, 10, 12]
    for (let i = 0; i < 5; i++) {
      const h = heights[i]
      const x = i * 4
      const y = 12 - h
      const active = i < bars

      ctx.fillStyle = active ? "#00870F" : "#383838"
      ctx.fillRect(x, y + 2, 2, h)

      ctx.fillStyle = active ? "#00FF21" : "#5B5B5B"
      ctx.fillRect(x, y, 2, h)
    }
  }, [bars])

  return (
    <canvas
      ref={ref}
      width={18}
      height={14}
      aria-hidden="true"
      className={`shrink-0 [image-rendering:pixelated] ${className}`}
    />
  )
}

interface MinecraftStoneButtonProps {
  children: ReactNode
  className?: string
}

export function MinecraftStoneButton({
  children,
  className = "",
}: MinecraftStoneButtonProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { width, height } = useCanvasSize(canvasRef)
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

    ctx.fillStyle = hovered ? "#7E88BF" : "#727272"
    ctx.fillRect(p, p, width - p * 2, height - p * 2)

    for (let y = p; y < height - p; y += p) {
      for (let x = p; x < width - p; x += p) {
        const hash = ((x * 73856093) ^ (y * 19349663)) & 15
        if (hash === 0 || hash === 1) {
          ctx.fillStyle = hovered
            ? "rgba(255, 255, 255, 0.08)"
            : "rgba(255, 255, 255, 0.06)"
          ctx.fillRect(x, y, p, p)
        } else if (hash === 2 || hash === 3) {
          ctx.fillStyle = "rgba(0, 0, 0, 0.08)"
          ctx.fillRect(x, y, p, p)
        }
      }
    }

    ctx.fillStyle = hovered
      ? "rgba(255, 255, 255, 0.35)"
      : "rgba(255, 255, 255, 0.28)"
    ctx.fillRect(p, p, width - p * 2, p)
    ctx.fillRect(p, p, p, height - p * 2)

    ctx.fillStyle = hovered ? "rgba(24, 28, 60, 0.45)" : "rgba(0, 0, 0, 0.38)"
    ctx.fillRect(p, height - p * 3, width - p * 2, p * 2)
    ctx.fillRect(width - p * 2, p, p, height - p * 2)

    ctx.restore()
  }, [width, height, hovered])

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`relative flex h-11 cursor-pointer items-center justify-center select-none ${className}`}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full [image-rendering:pixelated]"
      />
      <span
        className={`relative z-10 font-[Minecraft] text-lg tracking-wide [text-shadow:2px_2px_0px_#3F3F3F] sm:text-xl ${
          hovered ? "text-[#FFFFA0]" : "text-white"
        }`}
      >
        {children}
      </span>
    </div>
  )
}

export function MinecraftTooltipFrame({ children }: { children: ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { width, height } = useCanvasSize(canvasRef)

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
    const bg = "rgba(16, 0, 16, 0.94)"

    ctx.fillStyle = bg
    ctx.fillRect(p, 0, width - p * 2, height)
    ctx.fillRect(0, p, width, height - p * 2)

    const borderGrad = ctx.createLinearGradient(0, p, 0, height - p)
    borderGrad.addColorStop(0, "rgba(80, 0, 255, 0.65)")
    borderGrad.addColorStop(1, "rgba(40, 0, 127, 0.65)")

    ctx.fillStyle = borderGrad
    ctx.fillRect(p, p, width - p * 2, p)
    ctx.fillRect(p, height - p * 2, width - p * 2, p)
    ctx.fillRect(p, p, p, height - p * 2)
    ctx.fillRect(width - p * 2, p, p, height - p * 2)

    ctx.restore()
  }, [width, height])

  return (
    <div className="relative max-w-full min-w-0 px-3.5 py-2.5 sm:min-w-68">
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full [image-rendering:pixelated]"
      />
      <div className="relative z-10 flex flex-col gap-0.5">{children}</div>
    </div>
  )
}

export function MinecraftPixelImageCanvas({
  src,
  width,
  height,
  className = "",
}: {
  src: string
  width: number
  height: number
  className?: string
}) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    let cancelled = false

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    loadImage(src)
      .then((img) => {
        if (cancelled) return
        ctx.imageSmoothingEnabled = false
        ctx.clearRect(0, 0, width, height)
        ctx.drawImage(img, 0, 0, width, height)
      })
      .catch(() => {})

    return () => {
      cancelled = true
    }
  }, [src, width, height])

  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      aria-hidden="true"
      className={`pointer-events-none [image-rendering:pixelated] ${className}`}
    />
  )
}

export function MinecraftSignPostCanvas() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    ctx.imageSmoothingEnabled = false
    const w = 24
    const h = 60
    ctx.clearRect(0, 0, w, h)

    const stripes = [
      "#6B5130",
      "#8B6B42",
      "#9D7B4E",
      "#85663E",
      "#795C36",
      "#634A2B",
    ]
    const colW = w / stripes.length
    stripes.forEach((color, idx) => {
      ctx.fillStyle = color
      ctx.fillRect(idx * colW, 0, colW, h)
    })

    ctx.fillStyle = "rgba(0, 0, 0, 0.35)"
    ctx.fillRect(0, 0, w, 6)
  }, [])

  return (
    <canvas
      ref={ref}
      width={24}
      height={60}
      aria-hidden="true"
      className="pointer-events-none h-14 w-6 [image-rendering:pixelated]"
    />
  )
}
