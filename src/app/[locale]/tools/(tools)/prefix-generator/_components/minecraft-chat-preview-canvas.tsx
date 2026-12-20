"use client"

import React, { useEffect, useRef, useState } from "react"

const TAIGA_BG_SRC = "/assets/backgrounds/minecraft_taiga.webp"
let cachedBgImage: HTMLImageElement | null = null
let bgLoadPromise: Promise<HTMLImageElement> | null = null

function loadTaigaBackground(): Promise<HTMLImageElement> {
  if (
    cachedBgImage &&
    cachedBgImage.complete &&
    cachedBgImage.naturalWidth > 0
  ) {
    return Promise.resolve(cachedBgImage)
  }
  if (bgLoadPromise) return bgLoadPromise

  bgLoadPromise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new window.Image()
    img.onload = () => {
      cachedBgImage = img
      resolve(img)
    }
    img.onerror = reject
    img.src = TAIGA_BG_SRC
  })
  return bgLoadPromise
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

interface MinecraftChatPreviewCanvasProps {
  masterCanvasRef: React.RefObject<HTMLCanvasElement | null>
  prefixWidth: number
  prefixHeight: number
  scale: 1 | 2
  nickname?: string
  message: string
  renderVersion: number
}

export function MinecraftChatPreviewCanvas({
  masterCanvasRef,
  prefixWidth,
  prefixHeight,
  scale,
  nickname = "TheFaser",
  message,
  renderVersion,
}: MinecraftChatPreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })

  const displayPrefixH = prefixHeight * scale
  const fontSize = scale === 2 ? 20 : 10
  const barHeight = Math.max(fontSize + 12, displayPrefixH + 10)
  const containerHeight = Math.max(60, barHeight + 20)

  useEffect(() => {
    const canvas = canvasRef.current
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
  }, [containerHeight])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || size.width === 0 || size.height === 0) return

    let cancelled = false

    const draw = (bgImg: HTMLImageElement | null) => {
      if (cancelled) return

      const dpr = Math.max(
        1,
        Math.min(2, Math.round(window.devicePixelRatio || 1))
      )
      canvas.width = size.width * dpr
      canvas.height = size.height * dpr

      const ctx = canvas.getContext("2d")
      if (!ctx) return

      ctx.save()
      ctx.scale(dpr, dpr)
      ctx.imageSmoothingEnabled = false
      ctx.clearRect(0, 0, size.width, size.height)

      if (bgImg) {
        drawCoverImage(ctx, bgImg, size.width, size.height)
      } else {
        ctx.fillStyle = "#141414"
        ctx.fillRect(0, 0, size.width, size.height)
      }

      const barY = Math.round((size.height - barHeight) / 2)
      ctx.fillStyle = "rgba(0, 0, 0, 0.55)"
      ctx.fillRect(0, barY, size.width, barHeight)

      ctx.fillStyle = "rgba(255, 255, 255, 0.3)"
      ctx.fillRect(size.width - 5, barY + 2, 3, barHeight - 4)

      const padLeft = 8
      const master = masterCanvasRef.current
      const actualPrefixW =
        master && master.width > 0 ? master.width * scale : prefixWidth * scale
      const actualPrefixH =
        master && master.height > 0
          ? master.height * scale
          : prefixHeight * scale
      const prefixY = Math.round(barY + (barHeight - actualPrefixH) / 2)

      if (master && master.width > 0 && master.height > 0) {
        ctx.imageSmoothingEnabled = false
        ctx.drawImage(master, padLeft, prefixY, actualPrefixW, actualPrefixH)
      }

      const gap = scale === 2 ? 6 : 4
      const textX = padLeft + actualPrefixW + gap
      const shadowOffset = scale === 2 ? 2 : 1

      ctx.font = `${fontSize}px "Minecraft"`
      ctx.textBaseline = "alphabetic"

      const capMetrics = ctx.measureText("H")
      const capHeight =
        capMetrics.actualBoundingBoxAscent > 0
          ? capMetrics.actualBoundingBoxAscent
          : Math.round(fontSize * 0.7)
      const baselineY = Math.round(barY + (barHeight + capHeight) / 2)

      const nickText = `${nickname}:`
      const nickWidth = Math.ceil(ctx.measureText(nickText).width)

      ctx.fillStyle = "#212F38"
      ctx.fillText(nickText, textX + shadowOffset, baselineY + shadowOffset)
      ctx.fillStyle = "#85CCF7"
      ctx.fillText(nickText, textX, baselineY)

      const msgX = textX + nickWidth + gap
      ctx.fillStyle = "rgba(0, 0, 0, 0.65)"
      ctx.fillText(message, msgX + shadowOffset, baselineY + shadowOffset)
      ctx.fillStyle = "#FFFFFF"
      ctx.fillText(message, msgX, baselineY)

      ctx.restore()
    }

    const renderAll = async () => {
      try {
        await document.fonts.ready
      } catch {
        return
      }
      if (cachedBgImage) {
        draw(cachedBgImage)
      } else {
        draw(null)
        loadTaigaBackground()
          .then((img) => draw(img))
          .catch(() => {})
      }
    }

    renderAll()

    return () => {
      cancelled = true
    }
  }, [
    size.width,
    size.height,
    barHeight,
    fontSize,
    masterCanvasRef,
    prefixWidth,
    prefixHeight,
    scale,
    nickname,
    message,
    renderVersion,
  ])

  return (
    <div
      className="relative w-full overflow-hidden rounded-lg bg-black select-none"
      style={{ height: `${containerHeight}px` }}
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full [image-rendering:pixelated]"
      />
    </div>
  )
}
