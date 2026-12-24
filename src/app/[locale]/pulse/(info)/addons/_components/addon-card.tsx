"use client"

import { type MouseEvent, useEffect, useRef, useState } from "react"
import Container from "@/components/shared/container"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { Puzzle } from "lucide-react"
import type { PulseAddon } from "./addons-config"
import { useTranslations } from "next-intl"

interface AddonCardProps {
  addon: PulseAddon
  description: string
  onLinkClick: (event: MouseEvent<HTMLAnchorElement>, link: string) => void
}

export function AddonCardLoading() {
  return (
    <Container className="flex h-full w-full items-center gap-4">
      <Skeleton className="size-18 shrink-0 rounded-lg" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="h-5 w-16 shrink-0" />
        </div>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
      </div>
    </Container>
  )
}

export function AddonCard({ addon, description, onLinkClick }: AddonCardProps) {
  const t = useTranslations("FlectonePulse.Addons")
  const [imageError, setImageError] = useState(false)
  const [isTruncated, setIsTruncated] = useState(false)
  const descriptionRef = useRef<HTMLParagraphElement>(null)
  const showAvatar = Boolean(addon.avatar) && !imageError
  const projectUrl = addon.projectUrl

  useEffect(() => {
    const element = descriptionRef.current
    if (!element) return

    const checkTruncation = () => {
      setIsTruncated(element.scrollHeight > element.clientHeight + 1)
    }

    const observer = new ResizeObserver(checkTruncation)
    observer.observe(element)

    return () => {
      observer.disconnect()
    }
  }, [description])

  const card = (
    <Container
      className={cn(
        "flex h-full w-full items-center gap-4 transition",
        projectUrl && "cursor-pointer hover:bg-muted-card"
      )}
    >
      <div className="flex size-18 shrink-0 overflow-hidden rounded-lg border bg-muted">
        {showAvatar ? (
          <img
            src={addon.avatar ?? ""}
            alt={addon.name}
            loading="lazy"
            decoding="async"
            onError={() => setImageError(true)}
            className="size-full rounded-sm object-cover"
          />
        ) : (
          <span
            className="flex size-full items-center justify-center"
            style={{
              color: "var(--color-primary)",
            }}
          >
            <Puzzle className="size-12" />
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden text-start">
        <div className="flex items-baseline gap-1.5">
          <h2 className="min-w-0 truncate text-lg leading-tight font-bold">
            {addon.name}
          </h2>
          {addon.author && (
            <span className="shrink-0 leading-tight text-muted-foreground">
              {t("byAuthor", { author: addon.author })}
            </span>
          )}
        </div>
        <Tooltip disabled={!isTruncated}>
          <TooltipTrigger
            render={
              <p
                ref={descriptionRef}
                className={cn(
                  "mt-1 line-clamp-2 text-sm leading-snug",
                  isTruncated && "cursor-help"
                )}
              />
            }
          >
            {description}
          </TooltipTrigger>
          <TooltipContent side="bottom" className="max-w-sm">
            <p className="text-foreground">{description}</p>
          </TooltipContent>
        </Tooltip>
      </div>
    </Container>
  )

  if (!projectUrl) {
    return card
  }

  return (
    <a
      href={projectUrl}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(event) => onLinkClick(event, projectUrl)}
      className="block h-full w-full"
    >
      {card}
    </a>
  )
}
