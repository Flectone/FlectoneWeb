"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { AlignCenter, AlignLeft, AlignRight, ChevronDown } from "lucide-react"
import MiniMessageText from "./mini-message-text"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import ColorTextGeneratorInput from "./color-text-generator-input"
import { PREVIEW_CONFIG, PREVIEW_MODES, type PreviewMode } from "./previews"
import {
  convertLegacyToMiniMessage,
  convertMiniMessageToLegacy,
  type TextFormat,
} from "./legacy-format"
import { applyPreviewLimits, clearFontMeasureCache } from "./minecraft-limits"
import {
  DEFAULT_SPRITE_VERSION,
  SPRITE_VERSIONS,
  type SpriteVersion,
} from "@/lib/minecraft-sprites"

const STORAGE_KEY = "flectone:color-text-generator:v1"

type MotdAlign = "left" | "center" | "right"

interface SavedGeneratorState {
  text?: unknown
  format?: unknown
  spriteVersion?: unknown
  previewMode?: unknown
  motdAlign?: unknown
}

function isPreviewMode(value: unknown): value is PreviewMode {
  return (
    typeof value === "string" &&
    (PREVIEW_MODES as readonly string[]).includes(value)
  )
}

function isSpriteVersion(value: unknown): value is SpriteVersion {
  return (
    typeof value === "string" &&
    (SPRITE_VERSIONS as readonly string[]).includes(value)
  )
}

function isTextFormat(value: unknown): value is TextFormat {
  return value === "minimessage" || value === "legacy"
}

function isMotdAlign(value: unknown): value is MotdAlign {
  return value === "left" || value === "center" || value === "right"
}

const MOTD_ALIGN_OPTIONS: Array<{
  value: MotdAlign
  Icon: typeof AlignLeft
}> = [
  { value: "left", Icon: AlignLeft },
  { value: "center", Icon: AlignCenter },
  { value: "right", Icon: AlignRight },
]

const MOTD_ALIGN_CLASS: Record<MotdAlign, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
}

function PreviewSpriteIcon({ src }: { src: string }) {
  return (
    <Image
      src={src}
      alt=""
      width={16}
      height={16}
      unoptimized
      className="size-4 shrink-0 object-contain [image-rendering:pixelated]"
    />
  )
}

export default function ColorTextGenerator() {
  const t = useTranslations("FlectoneTools.ColorTextGenerator")
  const [text, setText] = useState("")
  const [format, setFormat] = useState<TextFormat>("minimessage")
  const [spriteVersion, setSpriteVersion] = useState<SpriteVersion>(
    DEFAULT_SPRITE_VERSION
  )
  const [previewMode, setPreviewMode] = useState<PreviewMode>("Chat")
  const [motdAlign, setMotdAlign] = useState<MotdAlign>("left")
  const [fontsVersion, setFontsVersion] = useState(0)
  const storageReadyRef = useRef(false)

  useEffect(() => {
    let active = true

    queueMicrotask(() => {
      if (!active) return
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY)
        if (raw) {
          const parsed = JSON.parse(raw) as SavedGeneratorState
          if (typeof parsed.text === "string") setText(parsed.text)
          if (isTextFormat(parsed.format)) setFormat(parsed.format)
          if (isSpriteVersion(parsed.spriteVersion)) {
            setSpriteVersion(parsed.spriteVersion)
          }
          if (isPreviewMode(parsed.previewMode)) {
            setPreviewMode(parsed.previewMode)
          }
          if (isMotdAlign(parsed.motdAlign)) setMotdAlign(parsed.motdAlign)
        }
      } catch {
      } finally {
        storageReadyRef.current = true
      }
    })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!storageReadyRef.current) return
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          text,
          format,
          spriteVersion,
          previewMode,
          motdAlign,
        })
      )
    } catch {}
  }, [text, format, spriteVersion, previewMode, motdAlign])

  useEffect(() => {
    if (typeof document === "undefined" || !("fonts" in document)) return
    let active = true

    Promise.all([
      document.fonts.load("28px Minecraft"),
      document.fonts.load("28px MinecraftBold"),
      document.fonts.ready,
    ])
      .then(() => {
        if (!active) return
        clearFontMeasureCache()
        setFontsVersion((v) => v + 1)
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [])

  const handleFormatChange = (nextFormat: TextFormat) => {
    if (nextFormat === format) return

    setText((current) =>
      nextFormat === "legacy"
        ? convertMiniMessageToLegacy(current)
        : convertLegacyToMiniMessage(current)
    )
    setFormat(nextFormat)
  }

  const {
    Component: ActivePreview,
    textClassName,
    icon: activeIcon,
    capabilities,
  } = PREVIEW_CONFIG[previewMode]

  const resolvedTextClassName =
    previewMode === "Motd"
      ? `${textClassName} ${MOTD_ALIGN_CLASS[motdAlign]}`
      : textClassName

  const limitInfo = useMemo(() => {
    void fontsVersion
    return applyPreviewLimits(text, format, previewMode)
  }, [text, format, previewMode, fontsVersion])

  return (
    <div className="space-y-4">
      <div className="relative w-full">
        <ActivePreview>
          <MiniMessageText
            text={limitInfo.text}
            format={format}
            spriteVersion={spriteVersion}
            capabilities={capabilities}
            className={resolvedTextClassName}
          />
        </ActivePreview>

        {previewMode === "Motd" && (
          <div className="absolute top-3 left-3 z-20">
            <ButtonGroup className="shadow-sm">
              {MOTD_ALIGN_OPTIONS.map(({ value, Icon }) => (
                <Button
                  key={value}
                  size="icon-sm"
                  variant={motdAlign === value ? "default" : "secondary"}
                  onClick={() => setMotdAlign(value)}
                  aria-label={t(`Previews.Motd.Align.${value}`)}
                  title={t(`Previews.Motd.Align.${value}`)}
                >
                  <Icon />
                </Button>
              ))}
            </ButtonGroup>
          </div>
        )}

        <div className="absolute top-3 right-3 z-20">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="secondary"
                  size="sm"
                  className="gap-2 shadow-sm"
                />
              }
            >
              <PreviewSpriteIcon src={activeIcon} />
              {t(`Previews.${previewMode}.label`)}
              <ChevronDown className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuGroup>
                <DropdownMenuLabel>{t("display")}</DropdownMenuLabel>
                <DropdownMenuRadioGroup
                  value={previewMode}
                  onValueChange={(value) =>
                    setPreviewMode(value as PreviewMode)
                  }
                >
                  {PREVIEW_MODES.map((mode) => (
                    <DropdownMenuRadioItem
                      key={mode}
                      value={mode}
                      className="cursor-pointer gap-2"
                    >
                      <PreviewSpriteIcon src={PREVIEW_CONFIG[mode].icon} />
                      {t(`Previews.${mode}.label`)}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{t("input")}</CardTitle>
        </CardHeader>
        <CardContent>
          <ColorTextGeneratorInput
            value={text}
            onChange={setText}
            format={format}
            onFormatChange={handleFormatChange}
            spriteVersion={spriteVersion}
            onSpriteVersionChange={setSpriteVersion}
          />
        </CardContent>
      </Card>
    </div>
  )
}
