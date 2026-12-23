"use client"

import { useCurrentTheme } from "@/hooks/use-current-theme"
import { useTranslations } from "next-intl"
import PixelBlast from "./pixel-blast"
import WebGLBoundary from "@/components/shared/webgl-boundary"
import { Button } from "@/components/ui/button"
import { SiBoosty } from "react-icons/si"
import { BookOpen, Puzzle, SlidersHorizontal } from "lucide-react"
import { Link } from "@/i18n/navigation"
import { DownloadVersionButton } from "../../(info)/changelog/_components/changelog-component"

export default function HeroCard({
  latestVersion,
}: {
  latestVersion?: string
}) {
  const t = useTranslations("FlectonePulse.Main.HeroCard")
  const currentTheme = useCurrentTheme()

  return (
    <section className="relative flex w-full justify-center overflow-hidden pt-12 pb-2 sm:pt-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-full w-full max-w-5xl opacity-60"
        style={{
          maskImage:
            "radial-gradient(ellipse 72% 85% at 50% 42%, black 20%, transparent 92%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 72% 85% at 50% 42%, black 20%, transparent 92%)",
        }}
      >
        <WebGLBoundary>
          <PixelBlast
            variant="square"
            pixelSize={5}
            color={currentTheme === "dark" ? "#72c1f3" : "#3b6fbe"}
            patternScale={3}
            patternDensity={2}
            pixelSizeJitter={0}
            enableRipples
            rippleSpeed={0.4}
            rippleThickness={0.12}
            rippleIntensityScale={1.5}
            liquid={false}
            liquidStrength={0.12}
            liquidRadius={1.2}
            liquidWobbleSpeed={5}
            speed={0.35}
            edgeFade={0.25}
            transparent
          />
        </WebGLBoundary>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-full w-full max-w-4xl bg-[radial-gradient(ellipse_62%_72%_at_50%_52%,var(--background)_22%,color-mix(in_oklch,var(--background)_72%,transparent)_58%,transparent_95%)]"
      />

      <div className="container relative z-1 mx-auto flex flex-col items-center gap-6 text-center">
        <div className="max-w-3xl space-y-3">
          <h1 className="text-4xl leading-[1.06] font-bold tracking-tight sm:text-5xl lg:text-6xl [&_b]:text-primary">
            {t.rich("slogan", {
              b: (chunks) => <b>{chunks}</b>,
            })}
          </h1>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-balance text-foreground/80 sm:text-base">
            {t("description")}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <Link href={"https://boosty.to/thefaser"}>
            <Button>
              <SiBoosty />
              {t("support")}
            </Button>
          </Link>
          <Link href={"/pulse/docs"}>
            <Button variant={"secondary"}>
              <BookOpen />
              {t("documentation")}
            </Button>
          </Link>
          <Link href={"/pulse/editor"}>
            <Button variant={"secondary"}>
              <SlidersHorizontal />
              {t("editor")}
            </Button>
          </Link>
          <Link href={"/pulse/addons"}>
            <Button variant={"secondary"}>
              <Puzzle />
              {t("addons")}
            </Button>
          </Link>
          {latestVersion && (
            <DownloadVersionButton version={latestVersion} align="center" />
          )}
        </div>
      </div>
    </section>
  )
}
