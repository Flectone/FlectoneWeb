"use client"

import * as React from "react"
import useEmblaCarousel, {
  type UseEmblaCarouselType,
} from "embla-carousel-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

type CarouselApi = UseEmblaCarouselType[1]
type UseCarouselParameters = Parameters<typeof useEmblaCarousel>
type CarouselOptions = UseCarouselParameters[0]
type CarouselPlugin = UseCarouselParameters[1]

type CarouselProps = {
  opts?: CarouselOptions
  plugins?: CarouselPlugin
  orientation?: "horizontal" | "vertical"
  setApi?: (api: CarouselApi) => void
  autoplay?: boolean | number
  infiniteScroll?: boolean | number
  fadeEdges?: boolean
  showControls?: boolean
  showBreadcrumbs?: boolean
}

type CarouselContextProps = {
  carouselRef: ReturnType<typeof useEmblaCarousel>[0]
  api: ReturnType<typeof useEmblaCarousel>[1]
  scrollPrev: () => void
  scrollNext: () => void
  canScrollPrev: boolean
  canScrollNext: boolean
  fadeEdges: boolean
  showControls: boolean
  showBreadcrumbs: boolean
} & CarouselProps

const CarouselContext = React.createContext<CarouselContextProps | null>(null)

function useCarousel() {
  const context = React.useContext(CarouselContext)

  if (!context) {
    throw new Error("useCarousel must be used within a <Carousel />")
  }

  return context
}

function Carousel({
  orientation = "horizontal",
  opts,
  setApi,
  plugins,
  autoplay = false,
  infiniteScroll = false,
  fadeEdges = false,
  showControls = true,
  showBreadcrumbs = true,
  className,
  children,
  onMouseEnter,
  onMouseLeave,
  ...props
}: React.ComponentProps<"div"> & CarouselProps) {
  const infiniteScrollSpeed =
    typeof infiniteScroll === "number"
      ? infiniteScroll
      : infiniteScroll
        ? 45
        : 0
  const [carouselRef, api] = useEmblaCarousel(
    {
      ...opts,
      loop: opts?.loop ?? infiniteScrollSpeed > 0,
      dragFree: opts?.dragFree ?? infiniteScrollSpeed > 0,
      axis: orientation === "horizontal" ? "x" : "y",
    },
    plugins
  )
  const [canScrollPrev, setCanScrollPrev] = React.useState(false)
  const [canScrollNext, setCanScrollNext] = React.useState(false)
  const [isPaused, setIsPaused] = React.useState(false)
  const [isDocumentHidden, setIsDocumentHidden] = React.useState(false)
  const isPausedRef = React.useRef(false)
  const isDocumentHiddenRef = React.useRef(false)
  const autoplayDelay =
    infiniteScrollSpeed > 0
      ? 0
      : typeof autoplay === "number"
        ? autoplay
        : autoplay
          ? 5000
          : 0

  const onSelect = React.useCallback((api: CarouselApi) => {
    if (!api) return
    setCanScrollPrev(api.canScrollPrev())
    setCanScrollNext(api.canScrollNext())
  }, [])

  const scrollPrev = React.useCallback(() => {
    api?.scrollPrev()
  }, [api])

  const scrollNext = React.useCallback(() => {
    api?.scrollNext()
  }, [api])

  const handleKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault()
        scrollPrev()
      } else if (event.key === "ArrowRight") {
        event.preventDefault()
        scrollNext()
      }
    },
    [scrollPrev, scrollNext]
  )

  React.useEffect(() => {
    if (!api || !setApi) return
    setApi(api)
  }, [api, setApi])

  React.useEffect(() => {
    if (!api) return
    onSelect(api)
    api.on("reInit", onSelect)
    api.on("select", onSelect)

    return () => {
      api?.off("reInit", onSelect)
      api?.off("select", onSelect)
    }
  }, [api, onSelect])

  React.useEffect(() => {
    isPausedRef.current = isPaused
  }, [isPaused])

  React.useEffect(() => {
    const syncVisibility = () => {
      const hidden = document.hidden
      isDocumentHiddenRef.current = hidden
      setIsDocumentHidden(hidden)
    }

    isDocumentHiddenRef.current = document.hidden
    document.addEventListener("visibilitychange", syncVisibility)

    return () => {
      document.removeEventListener("visibilitychange", syncVisibility)
    }
  }, [])

  React.useEffect(() => {
    if (!api || infiniteScrollSpeed <= 0) return

    let frameId = 0
    let lastTime = 0

    const step = (time: number) => {
      const engine = api.internalEngine()
      if (
        !isPausedRef.current &&
        !isDocumentHiddenRef.current &&
        !engine.dragHandler.pointerDown() &&
        engine.scrollBody.settled() &&
        engine.slideLooper.canLoop()
      ) {
        if (lastTime > 0) {
          const deltaSeconds = Math.min((time - lastTime) / 1000, 0.05)
          const move = infiniteScrollSpeed * deltaSeconds

          engine.location.subtract(move)
          engine.target.set(engine.location)
          engine.offsetLocation.set(engine.location)
          engine.previousLocation.set(engine.location)
          engine.scrollLooper.loop(-1)
          engine.slideLooper.loop()
          engine.translate.to(engine.location.get())
        }
        lastTime = time
      } else {
        lastTime = 0
      }

      frameId = requestAnimationFrame(step)
    }

    frameId = requestAnimationFrame(step)

    return () => {
      cancelAnimationFrame(frameId)
    }
  }, [api, infiniteScrollSpeed])

  React.useEffect(() => {
    if (!api || autoplayDelay <= 0 || isPaused || isDocumentHidden) return

    const interval = setInterval(() => {
      if (document.hidden || !api.internalEngine().scrollBody.settled()) {
        return
      }
      if (api.canScrollNext()) {
        api.scrollNext()
      } else {
        api.scrollTo(0)
      }
    }, autoplayDelay)

    return () => {
      clearInterval(interval)
    }
  }, [api, autoplayDelay, isPaused, isDocumentHidden])

  return (
    <CarouselContext.Provider
      value={{
        carouselRef,
        api: api,
        opts,
        orientation:
          orientation || (opts?.axis === "y" ? "vertical" : "horizontal"),
        scrollPrev,
        scrollNext,
        canScrollPrev,
        canScrollNext,
        fadeEdges,
        showControls,
        showBreadcrumbs,
      }}
    >
      <div
        onKeyDownCapture={handleKeyDown}
        onMouseEnter={(event) => {
          setIsPaused(true)
          onMouseEnter?.(event)
        }}
        onMouseLeave={(event) => {
          setIsPaused(false)
          onMouseLeave?.(event)
        }}
        className={cn("relative", className)}
        role="region"
        aria-roledescription="carousel"
        data-slot="carousel"
        {...props}
      >
        {children}
      </div>
    </CarouselContext.Provider>
  )
}

function CarouselContent({ className, ...props }: React.ComponentProps<"div">) {
  const { carouselRef, orientation, fadeEdges } = useCarousel()

  return (
    <div
      ref={carouselRef}
      className={cn(
        "overflow-hidden",
        fadeEdges &&
          (orientation === "horizontal"
            ? "mask-[linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]"
            : "mask-[linear-gradient(to_bottom,transparent,black_10%,black_90%,transparent)]")
      )}
      data-slot="carousel-content"
    >
      <div
        className={cn(
          "flex",
          orientation === "horizontal" ? "-ml-4" : "-mt-4 flex-col",
          className
        )}
        {...props}
      />
    </div>
  )
}

function CarouselItem({ className, ...props }: React.ComponentProps<"div">) {
  const { orientation } = useCarousel()

  return (
    <div
      role="group"
      aria-roledescription="slide"
      data-slot="carousel-item"
      className={cn(
        "min-w-0 shrink-0 grow-0 basis-full",
        orientation === "horizontal" ? "pl-4" : "pt-4",
        className
      )}
      {...props}
    />
  )
}

function CarouselPrevious({
  className,
  variant = "secondary",
  size = "icon-xs",
  ...props
}: React.ComponentProps<typeof Button>) {
  const { orientation, scrollPrev, canScrollPrev, showControls } = useCarousel()

  if (!showControls) return null

  return (
    <Button
      data-slot="carousel-previous"
      variant={variant}
      size={size}
      className={cn(
        "touch-manipulation",
        orientation === "horizontal"
          ? ""
          : "-top-12 left-1/2 -translate-x-1/2 rotate-90",
        className
      )}
      disabled={!canScrollPrev}
      onClick={scrollPrev}
      {...props}
    >
      <ChevronLeftIcon />
      <span className="sr-only">Previous slide</span>
    </Button>
  )
}

function CarouselNext({
  className,
  variant = "secondary",
  size = "icon-xs",
  ...props
}: React.ComponentProps<typeof Button>) {
  const { orientation, scrollNext, canScrollNext, showControls } = useCarousel()

  if (!showControls) return null

  return (
    <Button
      data-slot="carousel-next"
      variant={variant}
      size={size}
      className={cn(
        "touch-manipulation",
        orientation === "horizontal"
          ? ""
          : "-bottom-12 left-1/2 -translate-x-1/2 rotate-90",
        className
      )}
      disabled={!canScrollNext}
      onClick={scrollNext}
      {...props}
    >
      <ChevronRightIcon />
      <span className="sr-only">Next slide</span>
    </Button>
  )
}

function CarouselBreadcrumbs({ className }: React.ComponentProps<"div">) {
  const { api, showBreadcrumbs } = useCarousel()
  const [selectedIndex, setSelectedIndex] = React.useState(0)
  const [scrollSnaps, setScrollSnaps] = React.useState<number[]>([])

  const onDotButtonClick = React.useCallback(
    (index: number) => {
      api?.scrollTo(index)
    },
    [api]
  )

  React.useEffect(() => {
    if (!api) return

    setScrollSnaps(api.scrollSnapList())

    const onSelect = () => {
      setSelectedIndex(api.selectedScrollSnap())
    }

    onSelect()
    api.on("select", onSelect)
    api.on("reInit", onSelect)

    return () => {
      api.off("select", onSelect)
      api.off("reInit", onSelect)
    }
  }, [api])

  if (!showBreadcrumbs || scrollSnaps.length <= 1) return null

  return (
    <div
      data-slot="carousel-breadcrumbs"
      className={cn("flex items-center justify-center gap-2", className)}
    >
      {scrollSnaps.map((_, index) => (
        <button
          key={index}
          type="button"
          onClick={() => onDotButtonClick(index)}
          aria-label={`Go to slide ${index + 1}`}
          aria-current={index === selectedIndex}
          data-slot="carousel-breadcrumb"
          className={cn(
            "h-1.5 rounded-full transition-all duration-300",
            index === selectedIndex
              ? "w-6 bg-foreground"
              : "w-1.5 bg-muted-foreground/40 hover:bg-muted-foreground/60"
          )}
        />
      ))}
    </div>
  )
}

function CarouselControls({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) {
  const { showControls, showBreadcrumbs } = useCarousel()

  if (!showControls && !showBreadcrumbs) return null

  return (
    <div
      data-slot="carousel-controls"
      className={cn(
        "mt-2 flex w-full items-center justify-center gap-2",
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export {
  type CarouselApi,
  Carousel,
  CarouselContent,
  CarouselControls,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
  CarouselBreadcrumbs,
  useCarousel,
}
