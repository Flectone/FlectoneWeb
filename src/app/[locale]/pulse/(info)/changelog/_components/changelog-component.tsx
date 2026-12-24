"use client"

import { memo, type ReactNode } from "react"
import Image from "next/image"
import {
  Bug,
  Calendar,
  ChevronDown,
  Download,
  ExternalLink,
  Package,
  Send,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react"
import { Link } from "@/i18n/navigation"
import { BsHexagonFill } from "react-icons/bs"
import {
  SiBuiltbybit,
  SiCurseforge,
  SiGithub,
  SiModrinth,
  SiSpigotmc,
} from "react-icons/si"
import { useLocale, useTranslations } from "next-intl"
import Callout from "@/components/shared/callout"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

export interface ChangelogItem {
  version: string
  date: string
  authors: string[]
  warning?: string | null
  features?: string[]
  refactors?: string[]
  fixes?: string[]
  dependencies?: string[]
}

type SectionKey = "features" | "refactors" | "fixes" | "dependencies"

interface SectionMeta {
  key: SectionKey
  translationKey: "features" | "refactors" | "bugFixes" | "dependencies"
  icon: LucideIcon
  iconContainerClass: string
  dotClass: string
}

interface DownloadPlatform {
  name: string
  href: string
  icon: ReactNode
  colorClass?: string
}

const SECTIONS: SectionMeta[] = [
  {
    key: "features",
    translationKey: "features",
    icon: Zap,
    iconContainerClass: "bg-success/15 text-success",
    dotClass: "bg-success",
  },
  {
    key: "refactors",
    translationKey: "refactors",
    icon: Wrench,
    iconContainerClass: "bg-warning/15 text-warning",
    dotClass: "bg-warning",
  },
  {
    key: "fixes",
    translationKey: "bugFixes",
    icon: Bug,
    iconContainerClass: "bg-error/15 text-error",
    dotClass: "bg-error",
  },
  {
    key: "dependencies",
    translationKey: "dependencies",
    icon: Package,
    iconContainerClass: "bg-primary/15 text-primary",
    dotClass: "bg-primary",
  },
]

function compareVersions(a: string, b: string): number {
  const partsA = a.split(".").map((n) => Number.parseInt(n, 10) || 0)
  const partsB = b.split(".").map((n) => Number.parseInt(n, 10) || 0)
  const length = Math.max(partsA.length, partsB.length)

  for (let i = 0; i < length; i++) {
    const numA = partsA[i] ?? 0
    const numB = partsB[i] ?? 0
    if (numA !== numB) return numA - numB
  }

  return 0
}

function getDownloadPlatforms(version: string): {
  minecraft: DownloadPlatform[]
  hytale: DownloadPlatform[]
} {
  const hasPublicMirrors = compareVersions(version, "0.1.0") >= 0
  const hasHytale = compareVersions(version, "1.8.0") >= 0

  const minecraft: DownloadPlatform[] = [
    {
      name: "GitHub",
      href: `https://github.com/Flectone/FlectonePulse/releases/tag/v${version}`,
      icon: <SiGithub className="size-4" />,
      colorClass: "text-foreground",
    },
  ]

  if (hasPublicMirrors) {
    minecraft.push(
      {
        name: "Modrinth",
        href: `https://modrinth.com/plugin/flectonepulse/version/${version}`,
        icon: <SiModrinth className="size-4" />,
        colorClass: "text-green-400",
      },
      {
        name: "Hangar",
        href: `https://hangar.papermc.io/TheFaser/FlectonePulse/versions/${version}`,
        icon: <Send className="size-4" />,
        colorClass: "text-primary",
      },
      {
        name: "CurseForge",
        href: "https://www.curseforge.com/minecraft/bukkit-plugins/flectonepulse/files",
        icon: <SiCurseforge className="size-4" />,
        colorClass: "text-muted-foreground",
      },
      {
        name: "Spigot",
        href: "https://www.spigotmc.org/resources/flectonepulse.121618/history",
        icon: <SiSpigotmc className="size-4" />,
        colorClass: "text-orange-400",
      },
      {
        name: "SpigotRU",
        href: "https://spigotmc.ru/resources/flectonepulse.2912/history",
        icon: <SiSpigotmc className="size-4" />,
        colorClass: "text-orange-400",
      },
      {
        name: "BuiltByBit",
        href: "https://builtbybit.com/resources/flectonepulse.59937/history",
        icon: <SiBuiltbybit className="size-4" />,
        colorClass: "text-indigo-500",
      },
      {
        name: "Voxel (Polymart)",
        href: "https://polymart.org/resource/flectonepulse.7203/updates",
        icon: <BsHexagonFill className="size-4" />,
        colorClass: "text-purple-400",
      }
    )
  }

  const hytale: DownloadPlatform[] = hasHytale
    ? [
        {
          name: "CurseForge",
          href: "https://www.curseforge.com/hytale/mods/flectonepulse/files",
          icon: <SiCurseforge className="size-4" />,
          colorClass: "text-muted-foreground",
        },
        {
          name: "ModTale",
          href: "https://modtale.net/mod/flectonepulse-hytale-edition-83535d1b-4837-4b01-9fd5-8307f3c007b5",
          icon: <BsHexagonFill className="size-4" />,
          colorClass: "text-sky-600",
        },
        {
          name: "SpigotRU",
          href: "https://spigotmc.ru/resources/flectonepulse-hytale-edition.4938/history",
          icon: <SiSpigotmc className="size-4" />,
          colorClass: "text-orange-400",
        },
      ]
    : []

  return { minecraft, hytale }
}

const INLINE_TOKEN_REGEX = /`([^`]+)`|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g

export function renderInlineFormatting(text: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let lastIndex = 0
  let match: RegExpExecArray | null

  INLINE_TOKEN_REGEX.lastIndex = 0

  while ((match = INLINE_TOKEN_REGEX.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index))
    }

    if (match[1] !== undefined) {
      nodes.push(
        <code
          key={`code-${match.index}`}
          className="rounded-sm bg-muted px-1.5 py-0.5 text-[0.92em] text-foreground"
        >
          {match[1]}
        </code>
      )
    } else if (match[2] !== undefined && match[3] !== undefined) {
      nodes.push(
        <a
          key={`link-${match.index}`}
          href={match[3]}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-foreground underline decoration-primary/70 underline-offset-4 transition-colors hover:text-primary hover:decoration-primary"
        >
          {match[2]}
        </a>
      )
    }

    lastIndex = match.index + match[0].length
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex))
  }

  return nodes
}

function formatDate(dateStr: string, localeValue: string) {
  const userLocale = localeValue === "en" ? "en-US" : "ru-RU"

  return new Date(dateStr).toLocaleDateString(userLocale, {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  })
}

function PlatformMenuItem({ platform }: { platform: DownloadPlatform }) {
  return (
    <DropdownMenuItem
      className="cursor-pointer justify-between"
      render={
        <a href={platform.href} target="_blank" rel="noopener noreferrer" />
      }
    >
      <span className="flex items-center gap-2">
        <span className={cn("flex shrink-0 items-center", platform.colorClass)}>
          {platform.icon}
        </span>
        <span>{platform.name}</span>
      </span>
      <ExternalLink className="size-3.5 text-muted-foreground/70 group-focus/dropdown-menu-item:text-accent-foreground" />
    </DropdownMenuItem>
  )
}

export function DownloadVersionButton({
  version,
  size = "default",
  hideLabelOnMobile = false,
  align = "end",
}: {
  version: string
  size?: "default" | "sm"
  hideLabelOnMobile?: boolean
  align?: "start" | "center" | "end"
}) {
  const t = useTranslations("FlectonePulse.Changelog")
  const { minecraft, hytale } = getDownloadPlatforms(version)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="secondary"
            size={size}
            aria-label={`${t("download")} v${version}`}
            className="gap-1.5"
          >
            <Download className={size === "sm" ? "size-3.5" : undefined} />
            <span className={hideLabelOnMobile ? "max-sm:hidden" : undefined}>
              {t("download")}
            </span>
            <ChevronDown className="size-3.5 opacity-70" />
          </Button>
        }
      />
      <DropdownMenuContent align={align} className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Minecraft</DropdownMenuLabel>
          {minecraft.map((platform) => (
            <PlatformMenuItem key={`mc-${platform.name}`} platform={platform} />
          ))}
        </DropdownMenuGroup>

        {hytale.length > 0 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel>Hytale</DropdownMenuLabel>
              {hytale.map((platform) => (
                <PlatformMenuItem
                  key={`ht-${platform.name}`}
                  platform={platform}
                />
              ))}
            </DropdownMenuGroup>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

interface VersionCardProps {
  item: ChangelogItem
  compact?: boolean
}

export const VersionCard = memo(function VersionCard({
  item,
  compact = false,
}: VersionCardProps) {
  const t = useTranslations("FlectonePulse.Changelog")
  const tMain = useTranslations("FlectonePulse.Main.Changelog")
  const locale = useLocale()

  const legacyAnchorId = `${t("version").toLowerCase()}-${item.version.replaceAll(".", "")}`
  const hasSections = SECTIONS.some(({ key }) => (item[key]?.length ?? 0) > 0)
  const totalItems = SECTIONS.reduce(
    (sum, { key }) => sum + (item[key]?.length ?? 0),
    0
  )
  const shouldFadeCompact = compact && totalItems > 4

  return (
    <Card
      id={item.version}
      data-version-card={item.version}
      className={cn(
        "relative flex w-full scroll-mt-20 flex-col gap-0 border py-0 shadow-none ring-0",
        compact && "h-full"
      )}
    >
      <span
        id={legacyAnchorId}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 size-0 scroll-mt-20"
      />

      <CardHeader className="gap-1.5 border-b py-5 [.border-b]:pb-5">
        <CardTitle className="flex flex-wrap items-center gap-2 text-lg leading-tight font-bold sm:text-xl">
          <span>
            {t("version")} {item.version}
          </span>
        </CardTitle>

        {item.date && (
          <CardDescription className="flex items-center gap-1.5 text-sm">
            <Calendar className="size-3.5 shrink-0" />
            <time dateTime={item.date}>{formatDate(item.date, locale)}</time>
          </CardDescription>
        )}

        <CardAction className="flex items-center gap-2">
          {compact && (
            <Link href="/pulse/changelog">
              <Button variant="secondary" size="sm">
                {tMain("allChanges")}
              </Button>
            </Link>
          )}
          <DownloadVersionButton
            version={item.version}
            size="sm"
            hideLabelOnMobile
          />
        </CardAction>
      </CardHeader>

      {(item.warning || hasSections) && (
        <CardContent
          className={cn(
            "gap-5 py-5",
            shouldFadeCompact && "relative max-h-64 flex-1 overflow-hidden"
          )}
        >
          {item.warning && (
            <Callout type="warn" margin="none" title={t("warning")}>
              {renderInlineFormatting(item.warning)}
            </Callout>
          )}

          {SECTIONS.map(
            ({
              key,
              translationKey,
              icon: Icon,
              iconContainerClass,
              dotClass,
            }) => {
              const list = item[key]
              if (!list || list.length === 0) return null

              return (
                <div key={key} className="flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "flex size-7 shrink-0 items-center justify-center rounded-lg",
                        iconContainerClass
                      )}
                    >
                      <Icon className="size-4" />
                    </span>
                    <h3 className="text-sm font-semibold text-foreground sm:text-base">
                      {t(translationKey)}
                    </h3>
                  </div>

                  <ul className="flex flex-col gap-2 pl-1">
                    {list.map((text, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground"
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "mt-2 size-1.5 shrink-0 rounded-full",
                            dotClass
                          )}
                        />
                        <span className="min-w-0 flex-1 wrap-break-word">
                          {renderInlineFormatting(text)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            }
          )}

          {shouldFadeCompact && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-linear-to-t from-card via-card/85 to-transparent"
            />
          )}
        </CardContent>
      )}

      {item.authors.length > 0 && (
        <CardFooter className="flex flex-wrap items-center gap-2 border-t py-4 [.border-t]:pt-4">
          {item.authors.map((username) => (
            <a
              key={username}
              href={`https://github.com/${username}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border bg-muted/40 py-1 pr-2.5 pl-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Image
                width={20}
                height={20}
                src={`https://github.com/${username}.png?size=40`}
                alt={username}
                className="size-5 rounded-full"
              />
              <span>{username}</span>
            </a>
          ))}
        </CardFooter>
      )}
    </Card>
  )
})

export function VersionCardSkeleton() {
  return (
    <Card className="gap-0 border py-0 shadow-none ring-0">
      <CardHeader className="gap-2 border-b py-5 [.border-b]:pb-5">
        <div className="flex items-center gap-2">
          <Skeleton className="h-6 w-36" />
        </div>
        <Skeleton className="h-4 w-28" />
        <CardAction className="flex items-center gap-2">
          <Skeleton className="h-8 w-28 rounded-md" />
        </CardAction>
      </CardHeader>
      <CardContent className="gap-4 py-5">
        <div className="flex items-center gap-2">
          <Skeleton className="size-7 rounded-lg" />
          <Skeleton className="h-5 w-36" />
        </div>
        <div className="flex flex-col gap-2.5 pl-1">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-4/5" />
        </div>
      </CardContent>
      <CardFooter className="border-t py-4 [.border-t]:pt-4">
        <Skeleton className="h-7 w-24 rounded-full" />
      </CardFooter>
    </Card>
  )
}
