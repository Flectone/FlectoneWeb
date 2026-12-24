"use client"

import { useEffect, type ComponentProps } from "react"
import {
  ImageZoom,
  type ImageZoomProps,
} from "fumadocs-ui/components/image-zoom"
import { cn } from "@/lib/utils"

const IGNORED_TARGET_SELECTOR =
  "[data-ramka-media], button, a, [data-ramka-caption]"

let mountedCount = 0
let activePress: { x: number; y: number; content: Element } | null = null

function handlePointerDown(event: PointerEvent) {
  if (event.button !== 0 || !(event.target instanceof Element)) {
    activePress = null
    return
  }

  const content = event.target.closest("[data-ramka-content][data-open]")
  if (!content || event.target.closest(IGNORED_TARGET_SELECTOR)) {
    activePress = null
    return
  }

  activePress = { x: event.clientX, y: event.clientY, content }
}

function handleClick(event: MouseEvent) {
  const start = activePress
  activePress = null
  if (!start || !(event.target instanceof Element)) return

  const content = event.target.closest("[data-ramka-content][data-open]")
  if (
    content !== start.content ||
    event.target.closest(IGNORED_TARGET_SELECTOR)
  ) {
    return
  }

  if (Math.hypot(event.clientX - start.x, event.clientY - start.y) >= 6) return

  const closeButton = content.querySelector("[data-ramka-close]")
  if (closeButton instanceof HTMLElement) {
    closeButton.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 })
    )
  }
}

export default function DocsImageZoom({ className, ...props }: ImageZoomProps) {
  useEffect(() => {
    if (mountedCount === 0) {
      document.addEventListener("pointerdown", handlePointerDown, true)
      document.addEventListener("click", handleClick, true)
    }
    mountedCount += 1

    return () => {
      mountedCount -= 1
      if (mountedCount === 0) {
        activePress = null
        document.removeEventListener("pointerdown", handlePointerDown, true)
        document.removeEventListener("click", handleClick, true)
      }
    }
  }, [])

  const unoptimizedImage = { unoptimized: true } as Partial<ImageZoomProps>
  const unoptimizedZoom = { unoptimized: true } as ComponentProps<"img">

  return (
    <ImageZoom
      {...props}
      {...unoptimizedImage}
      zoomInProps={unoptimizedZoom}
      className={cn("my-2! h-auto w-fit rounded-lg", className)}
    />
  )
}
