"use client"

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react"
import { useTranslations } from "next-intl"
import { Check, ChevronDown, Copy, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { toast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"
import { FONTS, convertFontText, type FontId } from "./fonts-data"
import { MinecraftBackgroundCanvas } from "../../color-text-generator/_components/minecraft-canvas"

const MINECRAFT_FONT_STYLE: CSSProperties = {
  fontFamily: '"Minecraft", "MinecraftDefault", "MinecraftUniform", sans-serif',
  fontVariantEmoji: "text",
}

const COMBINING_MARK_REGEX = /\p{Mn}/u
const WIDE_COMBINING_MARKS = new Set(["ꦶ", "ᩘ", "഻", "ᯱ", "᩸", "ၴ", "꣭"])
const ZERO_LSB_COMBINING_MARKS = new Set(["ٚ", "ؗ", "ࠝ"])

const FONT_SAMPLES = FONTS.map((font) => ({
  id: font.id,
  sample: convertFontText("Hello World!", {
    fontId: font.id,
    preserveTags: false,
  }),
}))

function renderFontPreview(text: string, fontId: FontId) {
  if (fontId === "regional_indicator") {
    return [...text].map((char, index) => <span key={index}>{char}</span>)
  }

  if (fontId !== "combining" || !COMBINING_MARK_REGEX.test(text)) {
    return text
  }

  return [...text].map((char, index) => {
    if (!COMBINING_MARK_REGEX.test(char)) {
      return char
    }

    const spacingClass = WIDE_COMBINING_MARKS.has(char)
      ? "w-[1em] pl-[1em]"
      : ZERO_LSB_COMBINING_MARKS.has(char)
        ? "w-[0.55em]"
        : "w-[0.55em] pl-[0.55em]"

    return (
      <span
        key={index}
        className={cn("inline-block align-baseline", spacingClass)}
      >
        {char}
      </span>
    )
  })
}

export default function FontConverter() {
  const t = useTranslations("FlectoneTools.FontConverter")

  const [input, setInput] = useState("")
  const [fontId, setFontId] = useState<FontId>("small")
  const [preserveTags, setPreserveTags] = useState(true)
  const [copiedOutput, setCopiedOutput] = useState(false)
  const chatScrollRef = useRef<HTMLDivElement>(null)

  const output = useMemo(
    () => convertFontText(input, { fontId, preserveTags }),
    [input, fontId, preserveTags]
  )

  useEffect(() => {
    const el = chatScrollRef.current
    if (!el) return
    el.scrollTop = el.scrollHeight
  }, [output, fontId])

  const handleCopyOutput = async () => {
    if (!output) return
    try {
      await navigator.clipboard.writeText(output)
      setCopiedOutput(true)
      toast.add({ type: "success", description: t("copied") })
      setTimeout(() => setCopiedOutput(false), 1800)
    } catch (err) {
      console.error(err)
    }
  }

  const activeFont =
    FONT_SAMPLES.find((item) => item.id === fontId) ?? FONT_SAMPLES[0]

  return (
    <div className="grid w-full grid-cols-2 items-stretch gap-6 max-lg:grid-cols-1">
      <Card className="flex h-full min-w-0 flex-col">
        <CardHeader className="flex min-h-6 items-center justify-between">
          <CardTitle>{t("normalText")}</CardTitle>
          <TooltipProvider delay={200}>
            <Tooltip>
              <TooltipTrigger
                render={
                  <div className="flex items-center gap-2.5">
                    <Switch
                      id="preserve-tags"
                      checked={preserveTags}
                      onCheckedChange={setPreserveTags}
                    />
                    <Label
                      htmlFor="preserve-tags"
                      className="cursor-pointer text-sm"
                    >
                      {t("preserveTags")}
                    </Label>
                  </div>
                }
              />
              <TooltipContent side="top">
                {t("preserveTagsTooltip")}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </CardHeader>
        <CardContent className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="relative flex flex-1">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("inputPlaceholder")}
              style={MINECRAFT_FONT_STYLE}
              className="[field-sizing:fixed] h-52 max-h-52 flex-1 resize-none overflow-y-auto pr-10 text-base leading-relaxed md:text-base"
            />
            {input.length > 0 && (
              <Button
                size="icon-xs"
                variant="secondary"
                onClick={() => setInput("")}
                title={t("clear")}
                aria-label={t("clear")}
                className="absolute top-2 right-2"
              >
                <Trash2 />
              </Button>
            )}
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="secondary"
                  aria-label={t(`Fonts.${activeFont.id}`)}
                  title={t(`Fonts.${activeFont.id}`)}
                  className="w-full justify-between px-3 font-normal"
                >
                  <span
                    style={MINECRAFT_FONT_STYLE}
                    className="truncate text-base leading-none"
                  >
                    {renderFontPreview(activeFont.sample, activeFont.id)}
                  </span>
                  <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                </Button>
              }
            />
            <DropdownMenuContent className="max-h-52 scrollbar-thin">
              <DropdownMenuRadioGroup
                value={fontId}
                onValueChange={(value) => setFontId(value as FontId)}
              >
                {FONT_SAMPLES.map(({ id, sample }) => {
                  const label = t(`Fonts.${id}`)

                  return (
                    <DropdownMenuRadioItem
                      key={id}
                      value={id}
                      title={label}
                      aria-label={label}
                      className="cursor-pointer py-2"
                    >
                      <span
                        style={MINECRAFT_FONT_STYLE}
                        className="truncate text-base leading-none"
                      >
                        {renderFontPreview(sample, id)}
                      </span>
                    </DropdownMenuRadioItem>
                  )
                })}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </CardContent>
      </Card>

      <Card className="flex h-full min-w-0 flex-col">
        <CardHeader className="flex min-h-6 items-center justify-between">
          <CardTitle>{t("convertedText")}</CardTitle>
          <CardAction className="flex items-center gap-2 self-center">
            <Button
              size="xs"
              variant={copiedOutput ? "default" : "secondary"}
              disabled={!output}
              onClick={handleCopyOutput}
            >
              {copiedOutput ? <Check /> : <Copy />}
              {copiedOutput ? t("copiedShort") : t("copy")}
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="flex min-w-0 flex-1 flex-col">
          <div className="relative min-h-64 flex-1">
            <div className="absolute inset-0 flex flex-col justify-end overflow-hidden rounded-lg bg-black font-[Minecraft] select-none">
              <MinecraftBackgroundCanvas
                variant="world"
                imageSrc="/assets/backgrounds/minecraft_taiga.webp"
              />

              <div className="relative z-10 mb-5 flex max-h-[calc(100%-3.25rem)] w-full max-w-[92%] items-stretch bg-black/55 py-1 pr-0.5 pl-1.5">
                <div
                  ref={chatScrollRef}
                  className="min-w-0 flex-1 [scrollbar-width:none] overflow-y-auto [&::-webkit-scrollbar]:hidden"
                >
                  <div className="min-h-6 text-lg leading-[1.25] wrap-anywhere whitespace-pre-wrap text-white [text-shadow:2px_2px_0px_rgba(0,0,0,0.65)]">
                    <span className="mr-1.5 text-[#85CCF7] [text-shadow:2px_2px_0px_#212F38]">
                      TheFaser:
                    </span>
                    {output ? (
                      <span
                        style={MINECRAFT_FONT_STYLE}
                        className="select-text"
                      >
                        {renderFontPreview(output, fontId)}
                      </span>
                    ) : (
                      <span className="text-white/50">{t("outputEmpty")}</span>
                    )}
                  </div>
                </div>
                <div className="ml-1.5 w-0.75 shrink-0 self-stretch bg-white/30" />
              </div>

              <div className="relative z-10 flex h-7 w-full shrink-0 items-center overflow-hidden bg-black/55 px-1.5 text-lg whitespace-nowrap text-white/90 [text-shadow:2px_2px_0px_rgba(0,0,0,0.65)]">
                <span className="animate-pulse">_</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
