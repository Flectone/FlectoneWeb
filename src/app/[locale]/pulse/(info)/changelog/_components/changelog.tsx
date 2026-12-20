"use client"

import {
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { ChevronDown } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import {
  VersionCard,
  VersionCardSkeleton,
  type ChangelogItem,
} from "./changelog-component"

const INITIAL_BATCH_SIZE = 6
const LOAD_MORE_BATCH_SIZE = 6

interface ChangelogProps {
  items: ChangelogItem[]
}

function resolveVersionFromHash(
  rawHash: string,
  items: ChangelogItem[],
  versionPrefix: string
): string | null {
  const hash = decodeURIComponent(rawHash.replace(/^#/, "")).trim()
  if (!hash) return null

  const directMatch = items.find((item) => item.version === hash)
  if (directMatch) return directMatch.version

  const normalizedPrefix = `${versionPrefix.toLowerCase()}-`
  const lowerHash = hash.toLowerCase()

  const legacyMatch = items.find((item) => {
    const stripped = item.version.replaceAll(".", "")
    return (
      lowerHash === `${normalizedPrefix}${stripped}` ||
      lowerHash === `version-${stripped}` ||
      lowerHash === `версия-${stripped}` ||
      lowerHash === `v${item.version}`
    )
  })

  return legacyMatch ? legacyMatch.version : null
}

export default function Changelog({ items }: ChangelogProps) {
  const t = useTranslations("FlectonePulse.Changelog")

  const [visibleCount, setVisibleCount] = useState(() =>
    Math.min(INITIAL_BATCH_SIZE, items.length)
  )

  const sentinelRef = useRef<HTMLDivElement>(null)
  const pendingScrollTargetRef = useRef<string | null>(null)

  const versionIndexMap = useMemo(() => {
    const map = new Map<string, number>()
    items.forEach((item, index) => map.set(item.version, index))
    return map
  }, [items])

  const visibleItems = useMemo(
    () => items.slice(0, visibleCount),
    [items, visibleCount]
  )

  const hasMore = visibleCount < items.length

  const scrollToVersionElement = useCallback(
    (version: string, behavior: ScrollBehavior = "instant") => {
      const element = document.getElementById(version)
      if (!element) return false

      element.scrollIntoView({ behavior, block: "start" })
      window.history.replaceState(null, "", `#${version}`)
      return true
    },
    []
  )

  const handleLoadMore = useCallback(() => {
    startTransition(() => {
      setVisibleCount((prev) =>
        Math.min(prev + LOAD_MORE_BATCH_SIZE, items.length)
      )
    })
  }, [items.length])

  useEffect(() => {
    const versionPrefix = t("version")

    const navigateToCurrentHash = (behavior: ScrollBehavior) => {
      const targetVersion = resolveVersionFromHash(
        window.location.hash,
        items,
        versionPrefix
      )
      if (!targetVersion) return

      const targetIndex = versionIndexMap.get(targetVersion)
      if (targetIndex === undefined) return

      pendingScrollTargetRef.current = targetVersion

      setVisibleCount((prev) => {
        if (targetIndex >= prev) {
          return Math.min(items.length, targetIndex + LOAD_MORE_BATCH_SIZE)
        }
        return prev
      })

      if (document.getElementById(targetVersion)) {
        if (scrollToVersionElement(targetVersion, behavior)) {
          pendingScrollTargetRef.current = null
        }
      }
    }

    const frameId = requestAnimationFrame(() =>
      navigateToCurrentHash("instant")
    )
    const onHashChange = () => navigateToCurrentHash("smooth")
    window.addEventListener("hashchange", onHashChange)

    return () => {
      cancelAnimationFrame(frameId)
      window.removeEventListener("hashchange", onHashChange)
    }
  }, [items, scrollToVersionElement, t, versionIndexMap])

  useEffect(() => {
    const target = pendingScrollTargetRef.current
    if (!target) return

    const frameId = requestAnimationFrame(() => {
      if (scrollToVersionElement(target, "instant")) {
        pendingScrollTargetRef.current = null
      }
    })

    return () => cancelAnimationFrame(frameId)
  }, [visibleCount, scrollToVersionElement])

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel || !hasMore) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          startTransition(() => {
            setVisibleCount((prev) =>
              Math.min(prev + LOAD_MORE_BATCH_SIZE, items.length)
            )
          })
        }
      },
      {
        rootMargin: "600px 0px",
      }
    )

    observer.observe(sentinel)

    return () => observer.disconnect()
  }, [hasMore, items.length, visibleCount])

  return (
    <div className="flex w-full flex-col gap-6">
      {visibleItems.map((item, index) => (
        <VersionCard key={item.version} item={item} isLatest={index === 0} />
      ))}

      {hasMore && (
        <div ref={sentinelRef} className="flex flex-col gap-4">
          <VersionCardSkeleton />
          <div className="flex justify-center">
            <Button variant="outline" size="sm" onClick={handleLoadMore}>
              <ChevronDown className="size-4" />
              <span>{t("loadMore")}</span>
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
