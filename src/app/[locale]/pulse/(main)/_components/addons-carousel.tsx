"use client"

import { type MouseEvent, useEffect, useState } from "react"
import { useLocale } from "next-intl"
import {
  Carousel,
  CarouselBreadcrumbs,
  CarouselContent,
  CarouselControls,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel"
import {
  AddonCard,
  AddonCardLoading,
} from "../../(info)/addons/_components/addon-card"
import AddonConsentDialog from "../../(info)/addons/_components/addon-consent-dialog"
import {
  ADDONS_API_URL,
  CONSENT_STORAGE_KEY,
  type PulseAddon,
} from "../../(info)/addons/_components/addons-config"

const CAROUSEL_SIZE = 6

function shuffleAddons<T>(items: T[]): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

export default function AddonsCarousel() {
  const [addons, setAddons] = useState<PulseAddon[]>([])
  const [loading, setLoading] = useState(true)
  const [pendingLink, setPendingLink] = useState("")
  const locale = useLocale()

  useEffect(() => {
    const controller = new AbortController()

    async function loadAddons() {
      try {
        const response = await fetch(
          `${ADDONS_API_URL}?page=0&size=${CAROUSEL_SIZE}&random=true`,
          {
            signal: controller.signal,
          }
        )
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`)
        }

        const data = await response.json()
        const rawList: PulseAddon[] = Array.isArray(data)
          ? data
          : (data.addons ?? [])
        const list = shuffleAddons(rawList).slice(0, CAROUSEL_SIZE)
        if (!controller.signal.aborted) {
          setAddons(list)
          setLoading(false)
        }
      } catch {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadAddons()

    return () => {
      controller.abort()
    }
  }, [])

  function handleLinkClick(event: MouseEvent<HTMLAnchorElement>, link: string) {
    try {
      if (localStorage.getItem(CONSENT_STORAGE_KEY) === "true") {
        return
      }
    } catch {}

    event.preventDefault()
    setPendingLink(link)
  }

  if (loading) {
    return (
      <div className="flex w-full gap-4 overflow-hidden px-4 mask-[linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
        <div className="w-[86vw] shrink-0 sm:w-[440px] lg:w-[460px]">
          <AddonCardLoading />
        </div>
        <div className="w-[86vw] shrink-0 sm:w-[440px] lg:w-[460px]">
          <AddonCardLoading />
        </div>
        <div className="w-[86vw] shrink-0 sm:w-[440px] lg:w-[460px]">
          <AddonCardLoading />
        </div>
        <div className="w-[86vw] shrink-0 sm:w-[440px] lg:w-[460px]">
          <AddonCardLoading />
        </div>
      </div>
    )
  }

  if (addons.length === 0) {
    return null
  }

  const marqueeAddons: PulseAddon[] = []
  while (marqueeAddons.length < 10) {
    marqueeAddons.push(...addons)
  }

  return (
    <>
      <Carousel
        className="w-full"
        opts={{ align: "start", loop: true }}
        infiniteScroll={35}
        fadeEdges
        showControls={false}
        showBreadcrumbs={false}
      >
        <CarouselContent>
          {marqueeAddons.map((addon, index) => (
            <CarouselItem
              key={`${addon.name}-${index}`}
              className="basis-[86vw] sm:basis-[440px] lg:basis-[460px]"
            >
              <AddonCard
                addon={addon}
                description={
                  locale === "ru" ? addon.description.ru : addon.description.en
                }
                onLinkClick={handleLinkClick}
              />
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselControls>
          <CarouselPrevious />
          <CarouselBreadcrumbs />
          <CarouselNext />
        </CarouselControls>
      </Carousel>

      <AddonConsentDialog
        pendingLink={pendingLink}
        onClose={() => setPendingLink("")}
      />
    </>
  )
}
