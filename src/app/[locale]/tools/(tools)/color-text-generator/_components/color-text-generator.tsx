"use client"

import { useState, useRef, useEffect, useCallback, useMemo, useId } from "react"
import { flushSync } from "react-dom"
import {
  ComponentFlattener,
  TextDecoration,
} from "minimessage-js/dist/minimessage.esm.js"
import { useTranslations } from "next-intl"
import { ChevronDown, Copy, Eraser, Plus } from "lucide-react"
import { HexColorPicker } from "react-colorful"
import MinecraftChat from "@/components/assets/minecraft-chat"
import MinecraftTab from "@/components/assets/minecraft-tab"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldGroup, FieldTitle } from "@/components/ui/field"
import { ButtonGroup } from "@/components/ui/button-group"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Label } from "@/components/ui/label"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group"
import { toast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"
import {
  DEFAULT_SPRITE_VERSION,
  getSpriteUrl,
  parsePreview,
  previewMiniMessage,
  renderMiniMessagePreview,
  SPRITE_VERSIONS,
  type SpriteVersion,
} from "./minimessage-preview"

const LEGACY_COLORS = [
  { code: "0", hex: "#000000" },
  { code: "1", hex: "#0000AA" },
  { code: "2", hex: "#00AA00" },
  { code: "3", hex: "#00AAAA" },
  { code: "4", hex: "#AA0000" },
  { code: "5", hex: "#AA00AA" },
  { code: "6", hex: "#FFAA00" },
  { code: "7", hex: "#AAAAAA" },
  { code: "8", hex: "#555555" },
  { code: "9", hex: "#5555FF" },
  { code: "a", hex: "#55FF55" },
  { code: "b", hex: "#55FFFF" },
  { code: "c", hex: "#FF5555" },
  { code: "d", hex: "#FF55FF" },
  { code: "e", hex: "#FFFF55" },
  { code: "f", hex: "#FFFFFF" },
]

const LEGACY_CODE_TO_MM: Record<string, string> = {
  "0": "black",
  "1": "dark_blue",
  "2": "dark_green",
  "3": "dark_aqua",
  "4": "dark_red",
  "5": "dark_purple",
  "6": "gold",
  "7": "gray",
  "8": "dark_gray",
  "9": "blue",
  a: "green",
  b: "aqua",
  c: "red",
  d: "light_purple",
  e: "yellow",
  f: "white",
}

const OBFUSCATED_CHARS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%&"

interface MiniTag {
  label: string
  insert: string
  cursorOffset?: number
}

const MINI_TAGS: MiniTag[] = [
  {
    label: "transition",
    insert: "<transition:#ff0000:#0000ff:0>text</transition>",
    cursorOffset: -17,
  },
  {
    label: "shadow",
    insert: "<shadow:#000000:100>text</shadow>",
    cursorOffset: -13,
  },
  {
    label: "hover",
    insert: "<hover:show_text:'tooltip'>text</hover>",
    cursorOffset: -12,
  },
  {
    label: "click",
    insert: "<click:run_command:'/say hi'>text</click>",
    cursorOffset: -12,
  },
  {
    label: "insertion",
    insert: "<insertion:'text'>label</insertion>",
    cursorOffset: -17,
  },
  {
    label: "font",
    insert: "<font:minecraft:uniform>text</font>",
    cursorOffset: -11,
  },
  { label: "keybind", insert: "<key:key.jump>" },
  { label: "lang", insert: "<lang:item.minecraft.diamond>" },
  { label: "score", insert: "<score:playername:objective>" },
  { label: "selector", insert: "<selector:@s>" },
  { label: "nbt", insert: "<nbt:entity:'@s':Health>" },
]

type PreviewMode =
  "Chat" | "Sign" | "Book" | "Motd" | "Nickname" | "Lore" | "Kick" | "Tab"
const PREVIEW_MODES: PreviewMode[] = [
  "Chat",
  "Sign",
  "Book",
  "Motd",
  "Nickname",
  "Lore",
  "Kick",
  "Tab",
]
const PREVIEW_LIMITS: Partial<
  Record<PreviewMode, { lines: number; columns: number }>
> = {
  Sign: { lines: 4, columns: 16 },
  Book: { lines: 11, columns: 16 },
  Nickname: { lines: 1, columns: 16 },
}

const MOTD_ALIGNMENTS = ["left", "center", "right"] as const
type MotdAlignment = (typeof MOTD_ALIGNMENTS)[number]

const MOTD_ROW_WIDTH = 305
const MOTD_WIDTH = MOTD_ROW_WIDTH - 4 - 32 - 2
const MOTD_SPACE_WIDTH = 4
const SPRITE_SIZE = 8
const MOTD_FONT = "10px Minecraft"
const MOTD_BOLD_FONT = "10px MinecraftBold"
const TEXT_TOKENS =
  /(?:&|§)([0-9a-fklmnor])|(?:&|§)(#[0-9a-f]{6})|<\/([a-z_]+)>|<((?:[^<>"'\n]|"[^"\n]*"|'[^'\n]*')+)>|([^&§<>\n]+|[<>&§])|(\n)/gi
const NEWLINE_TAGS = /^(?:br|newline)\/?$/i
const MOTD_OBJECT = "\uFFFC"
const motdFlattener = ComponentFlattener.basic()
  .toBuilder()
  .mapper("object", () => MOTD_OBJECT)
  .build()
interface MotdEdit {
  text: string
  start: number
  end: number
}

function readMotdEdit(input: HTMLTextAreaElement): MotdEdit {
  return {
    text: input.value,
    start: input.selectionStart,
    end: input.selectionEnd,
  }
}

function truncateLineClean(line: string, maxChars: number): string {
  const trailingTag = /<([^<>]*)$/.exec(line)
  const unfinished = trailingTag?.[1].toLowerCase()
  const openSprite =
    unfinished !== undefined &&
    ("sprite".startsWith(unfinished) || unfinished.startsWith("sprite:"))
      ? trailingTag
      : null
  const complete = openSprite ? line.slice(0, openSprite.index) : line

  let allowedTextChars = maxChars
  let result = ""

  for (const [raw, , , , tag, text] of complete.matchAll(TEXT_TOKENS)) {
    let length = text?.length ?? 0
    if (tag) {
      const name = tag.split(":")[0].toLowerCase()
      if (name === "sprite") {
        length = parsePreview(raw).type === "object" ? 1 : raw.length
      } else if (
        !previewMiniMessage.tags().has(name) &&
        !NEWLINE_TAGS.test(tag)
      ) {
        length = raw.length
      }
    }

    if (length <= allowedTextChars) {
      result += raw
      allowedTextChars -= length
    } else if (allowedTextChars > 0) {
      result += raw.slice(0, allowedTextChars)
      allowedTextChars = 0
    }
  }
  return result + (openSprite?.[0] ?? "")
}

function limitInput(value: string, mode: PreviewMode): string {
  const limits = PREVIEW_LIMITS[mode]
  if (!limits) return value

  return value
    .split("\n")
    .slice(0, limits.lines)
    .map((line) => truncateLineClean(line, limits.columns))
    .join("\n")
}

function RenderedText({
  raw,
  spriteVersion,
  style,
}: Readonly<{
  raw: string
  spriteVersion: SpriteVersion
  style?: React.CSSProperties
}>) {
  const t = useTranslations("FlectoneTools.ColorTextGenerator")
  const targetRef = useRef<HTMLSpanElement>(null)
  const filterId = useId()
  const component = useMemo(() => parsePreview(toMiniMessage(raw)), [raw])

  useEffect(() => {
    const target = targetRef.current
    if (!target) return

    return renderMiniMessagePreview(component, target, filterId, spriteVersion)
  }, [component, filterId, spriteVersion])

  if (
    !raw.trim() ||
    (component.type === "text" &&
      !component.content() &&
      !component.children().length)
  ) {
    return <span style={{ ...style, opacity: 0.3 }}>{t("preview")}</span>
  }

  return (
    <span
      ref={targetRef}
      className="whitespace-pre-wrap [&_[data-mm-sprite]]:mr-[0.4em] [&_[data-mm-sprite]]:h-auto! [&_[data-mm-sprite]]:w-[0.8em]! [&_[data-mm-sprite]]:align-top! [&_[data-mm-sprite]_canvas]:h-auto!"
      style={style}
    />
  )
}

function toMiniMessage(raw: string): string {
  return raw
    .replaceAll(/[&§]([0-9a-fA-F])/g, (_, c) => {
      const n = LEGACY_CODE_TO_MM[c.toLowerCase()]
      return n ? `<${n}>` : `&${c}`
    })
    .replaceAll(/[&§](#[0-9a-fA-F]{6})/g, (_, hex) => `<${hex}>`)
    .replaceAll(/[&§]l/gi, "<bold>")
    .replaceAll(/[&§]o/gi, "<italic>")
    .replaceAll(/[&§]n/gi, "<underlined>")
    .replaceAll(/[&§]m/gi, "<strikethrough>")
    .replaceAll(/[&§]k/gi, "<obfuscated>")
    .replaceAll(/[&§]r/gi, "<reset>")
    .replaceAll("\n", "<newline>")
}

function toLegacy(raw: string): string {
  const nameToCode = Object.fromEntries(
    Object.entries(LEGACY_CODE_TO_MM).map(([k, v]) => [v, k])
  )
  return raw
    .replaceAll(/<newline>/gi, "\n")
    .replaceAll(/<([a-z_]+)>/g, (_, tag) => {
      if (nameToCode[tag]) return `&${nameToCode[tag]}`
      const map: Record<string, string> = {
        bold: "&l",
        italic: "&o",
        underlined: "&n",
        strikethrough: "&m",
        obfuscated: "&k",
        reset: "&r",
      }
      return map[tag] ?? `<${tag}>`
    })
    .replaceAll(/<(#[0-9a-fA-F]{6})>/g, (_, hex) => `&${hex}`)
}

function convertText(raw: string, isMini: boolean, doConvert: boolean): string {
  if (!doConvert) return raw
  return isMini ? toMiniMessage(raw) : toLegacy(raw).replace(/\n/g, "\\n")
}

function alignMotd(
  raw: string,
  alignment: MotdAlignment,
  measure: CanvasRenderingContext2D | null
): string {
  if (alignment === "left" || !measure) return raw

  const widths = [0]
  const boldStack: boolean[] = []
  motdFlattener.flatten(parsePreview(toMiniMessage(raw)), {
    pushStyle(style) {
      const bold = style.decoration(TextDecoration.BOLD)
      boldStack.push(
        bold === TextDecoration.State.NOT_SET
          ? (boldStack.at(-1) ?? false)
          : bold === TextDecoration.State.TRUE
      )
    },
    popStyle() {
      boldStack.pop()
    },
    component(text) {
      if (text === MOTD_OBJECT) {
        widths[widths.length - 1] += SPRITE_SIZE + MOTD_SPACE_WIDTH
        return
      }

      measure.font = boldStack.at(-1) ? MOTD_BOLD_FONT : MOTD_FONT
      text.split("\n").forEach((line, index) => {
        if (index > 0) widths.push(0)
        widths[widths.length - 1] += measure.measureText(line).width
      })
    },
  })

  const starts = [0]
  for (const token of raw.matchAll(TEXT_TOKENS)) {
    if (token[6] || (token[4] && NEWLINE_TAGS.test(token[4]))) {
      starts.push(token.index + token[0].length)
    }
  }

  return starts
    .map((start, line) => {
      const content = raw.slice(start, starts[line + 1])
      const freeWidth = Math.max(0, MOTD_WIDTH - Math.ceil(widths[line] ?? 0))
      const offset = alignment === "center" ? freeWidth / 2 : freeWidth
      const spaces = Math.floor(offset / MOTD_SPACE_WIDTH)
      return spaces && widths[line] ? `<padding:${spaces}>${content}` : content
    })
    .join("")
}

function convertMotd(raw: string, isMini: boolean, doConvert: boolean): string {
  if (!doConvert) return raw
  if (isMini) return toMiniMessage(raw)

  const legacy = /<\/[a-z_]+>/i.test(raw) ? raw : toLegacy(raw)
  return legacy.replaceAll("\n", "<newline>")
}

function ColorButton({
  color,
  onClick,
}: Readonly<{ color: (typeof LEGACY_COLORS)[number]; onClick: () => void }>) {
  const isLight = Number.parseInt(color.hex.slice(1), 16) > 0x555555
  const [isHover, setIsHover] = useState(false)
  return (
    <Button
      onMouseEnter={() => setIsHover(true)}
      onMouseLeave={() => setIsHover(false)}
      title={`&${color.code} · ${color.hex}`}
      onClick={onClick}
      size={"icon-sm"}
      className={"font-bold"}
      style={{
        backgroundColor: isHover
          ? `color-mix(${color.hex}, black 20%)`
          : color.hex,
      }}
    >
      <p
        className="font-mono text-xs"
        style={{
          color: `color-mix(${color.hex}, ${isLight ? "black 50%" : "white 90%"})`,
        }}
      >
        {color.code.length > 1 ? "" : `&${color.code}`}
      </p>
    </Button>
  )
}

function MagicButton({
  onClick,
  label,
}: Readonly<{ onClick: () => void; label: string }>) {
  const [chars, setChars] = useState(label.split(""))
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const start = () => {
    intervalRef.current = setInterval(() => {
      setChars(
        label
          .split("")
          .map(
            () =>
              OBFUSCATED_CHARS[
                Math.floor(Math.random() * OBFUSCATED_CHARS.length)
              ]
          )
      )
    }, 50)
  }

  const stop = () => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    setChars(label.split(""))
  }

  useEffect(
    () => () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    },
    []
  )

  return (
    <Button
      variant={"outline"}
      size={"sm"}
      onClick={onClick}
      onMouseEnter={start}
      onMouseLeave={stop}
      style={{ fontVariantNumeric: "tabular-nums", width: `100` }}
    >
      {chars.join("")}
    </Button>
  )
}

function GradientButton({
  onClick,
  disabled,
}: Readonly<{ onClick: () => void; disabled?: boolean }>) {
  return (
    <Button
      variant={"outline"}
      size={"sm"}
      onClick={onClick}
      disabled={disabled}
    >
      <span
        style={
          disabled
            ? {}
            : {
                background: "linear-gradient(90deg,#f00,#00f)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }
        }
      >
        gradient
      </span>
    </Button>
  )
}

function RainbowButton({
  onClick,
  disabled,
}: Readonly<{ onClick: () => void; disabled?: boolean }>) {
  const text = "rainbow"
  return (
    <Button
      variant={"outline"}
      size={"sm"}
      onClick={onClick}
      disabled={disabled}
    >
      {text.split("").map((ch, i) => (
        <span
          key={i}
          style={
            disabled
              ? undefined
              : { color: `hsl(${(i / (text.length - 1)) * 360} 100% 50%)` }
          }
        >
          {ch}
        </span>
      ))}
    </Button>
  )
}

export default function ColorTextGenerator() {
  const t = useTranslations("FlectoneTools.ColorTextGenerator")
  const tPreviews = useTranslations("FlectoneTools.ColorTextGenerator.Previews")

  const [raw, setRaw] = useState("")
  const [format, setFormat] = useState<"legacy" | "minimessage">("legacy")
  const [convertOutput, setConvertOutput] = useState(true)
  const [previewMode, setPreviewMode] = useState<PreviewMode>("Chat")
  const [spriteVersion, setSpriteVersion] = useState<SpriteVersion>(
    DEFAULT_SPRITE_VERSION
  )
  const [pickerColor, setPickerColor] = useState("#ff0000")
  const [showPicker, setShowPicker] = useState(false)
  const [motdAlignment, setMotdAlignment] = useState<MotdAlignment>("left")
  const [motdMeasure, setMotdMeasure] =
    useState<CanvasRenderingContext2D | null>(null)
  const pickerRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const motdHistory = useRef<{ undo: MotdEdit[]; redo: MotdEdit[] }>({
    undo: [],
    redo: [],
  })
  const beforeMotdInput = useRef<MotdEdit | null>(null)
  const isMotd = previewMode === "Motd"

  const applyMotdEdit = useCallback((edit: MotdEdit) => {
    const input = textareaRef.current
    if (!input) return

    flushSync(() => setRaw(edit.text))
    input.focus()
    input.setSelectionRange(edit.start, edit.end)
  }, [])

  const restoreMotdEdit = useCallback(
    (redo: boolean) => {
      const input = textareaRef.current
      if (!input) return

      const history = motdHistory.current
      const edit = (redo ? history.redo : history.undo).pop()
      if (!edit) return

      const target = redo ? history.undo : history.redo
      target.push(readMotdEdit(input))
      beforeMotdInput.current = null
      applyMotdEdit(edit)
    },
    [applyMotdEdit]
  )

  useEffect(() => {
    const input = textareaRef.current
    if (!isMotd || !input) return

    const beforeInput = (event: InputEvent) => {
      if (
        event.inputType === "historyUndo" ||
        event.inputType === "historyRedo"
      ) {
        event.preventDefault()
        restoreMotdEdit(event.inputType === "historyRedo")
      } else if (!event.isComposing || !beforeMotdInput.current) {
        beforeMotdInput.current = readMotdEdit(input)
      }
    }

    input.addEventListener("beforeinput", beforeInput)
    return () => input.removeEventListener("beforeinput", beforeInput)
  }, [isMotd, restoreMotdEdit])

  const recordMotdEdit = (edit: MotdEdit, text: string) => {
    if (edit.text === text) return
    const history = motdHistory.current
    history.undo.push(edit)
    if (history.undo.length > 100) history.undo.shift()
    history.redo.length = 0
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (isMotd && !(e.nativeEvent as InputEvent).isComposing) {
      const edit = beforeMotdInput.current ?? {
        text: raw,
        start: e.target.selectionStart,
        end: e.target.selectionEnd,
      }
      recordMotdEdit(edit, e.target.value)
      beforeMotdInput.current = null
    }
    setRaw(limitInput(e.target.value, previewMode))
  }

  const handleMotdShortcut = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.nativeEvent.isComposing) {
      return
    }

    const key = e.key.toLowerCase()
    if (key !== "z" && key !== "y") return

    e.preventDefault()
    restoreMotdEdit(e.shiftKey || key === "y")
  }

  const finishMotdComposition = (
    e: React.CompositionEvent<HTMLTextAreaElement>
  ) => {
    const edit = beforeMotdInput.current
    if (edit) recordMotdEdit(edit, e.currentTarget.value)
    beforeMotdInput.current = null
  }

  useEffect(() => {
    if (!isMotd) return

    let active = true
    Promise.allSettled([
      document.fonts.load(MOTD_FONT),
      document.fonts.load(MOTD_BOLD_FONT),
    ]).then(() => {
      if (active) {
        setMotdMeasure(document.createElement("canvas").getContext("2d"))
      }
    })
    return () => {
      active = false
    }
  }, [isMotd])

  const isMini = format === "minimessage"
  const motd = isMotd ? alignMotd(raw, motdAlignment, motdMeasure) : raw
  const output = isMotd
    ? convertMotd(motd, isMini, convertOutput)
    : convertText(raw, isMini, convertOutput)

  const editMotd = (
    text: string,
    start: number,
    end: number,
    cursorOffset = 0
  ) => {
    const input = textareaRef.current
    if (!input) return

    const edit = readMotdEdit(input)
    const next = edit.text.slice(0, start) + text + edit.text.slice(end)
    recordMotdEdit(edit, next)
    beforeMotdInput.current = null
    const cursor = start + text.length + cursorOffset
    applyMotdEdit({ text: next, start: cursor, end: cursor })
  }

  const insertAtCursor = (text: string, cursorOffset = 0) => {
    const el = textareaRef.current
    if (!el) return
    const start = el.selectionStart
    const end = el.selectionEnd
    if (isMotd) {
      editMotd(text, start, end, cursorOffset)
      return
    }

    const next = el.value.slice(0, start) + text + el.value.slice(end)
    setRaw(limitInput(next, previewMode))
    requestAnimationFrame(() => {
      el.selectionStart = el.selectionEnd = start + text.length + cursorOffset
      el.focus()
    })
  }

  const insert = (legacy: string, mini: string) =>
    insertAtCursor(isMini ? mini : legacy)

  const mc: React.CSSProperties = {
    fontFamily: "Minecraft, monospace",
    fontSize: "1em",
  }

  const renderPreview = () => {
    switch (previewMode) {
      case "Tab":
        return (
          <div className="flex h-70 items-center justify-center overflow-hidden rounded-lg bg-[url('/assets/backgrounds/minecraft_taiga.webp')] bg-cover bg-center">
            <MinecraftTab
              tabText={
                <div className="flex items-start gap-1">
                  <div className="flex items-center gap-1">
                    <RenderedText
                      spriteVersion={spriteVersion}
                      raw={raw}
                      style={{
                        ...mc,
                        color: "#FFFFFF",
                        fontSize: "1.2em",
                        marginBottom: "6px",
                        textAlign: "center",
                      }}
                    />
                  </div>
                </div>
              }
            />
          </div>
        )
      case "Chat":
        return (
          <div className="h-70 overflow-hidden rounded-lg bg-[url('/assets/backgrounds/minecraft_taiga.webp')] bg-cover bg-center">
            <MinecraftChat
              addString={
                <div className="flex items-start gap-1">
                  <div className="flex items-start gap-1">
                    <p className="text-[#ABD5E3]! [text-shadow:1.2px_1.2px_0px_#212F38]">
                      MISQZY:&#160;
                      <RenderedText
                        spriteVersion={spriteVersion}
                        raw={raw}
                        style={{
                          ...mc,
                          color: "#FFFFFF",
                          textWrap: "wrap",
                          wordBreak: "break-word",
                          overflowWrap: "break-word",
                        }}
                      />
                    </p>
                  </div>
                </div>
              }
            />
          </div>
        )
      case "Sign":
        return (
          <div className="relative flex h-70 w-full items-center justify-center overflow-hidden rounded-lg bg-black">
            <img
              src="/assets/backgrounds/minecraft_taiga.webp"
              className="absolute inset-0 h-full w-full object-cover opacity-40"
            />
            <div className="relative z-10 flex h-24 w-48 items-start justify-center">
              <img
                src="/assets/containers/sign.webp"
                className="absolute -z-1"
              />
              <RenderedText
                spriteVersion={spriteVersion}
                raw={raw}
                style={{
                  ...mc,
                  color: "#000000",
                  fontSize: "1.2em",
                  lineHeight: "1",
                  textAlign: "center",
                  marginTop: "4px",
                }}
              />
            </div>
          </div>
        )
      case "Book":
        return (
          <div className="-fd- relative flex h-70 w-full items-center justify-center overflow-hidden rounded-lg bg-black">
            <img
              src="/assets/backgrounds/minecraft_taiga.webp"
              className="absolute inset-0 h-full w-full object-cover opacity-40"
            />
            <div className="relative z-10 flex h-59 w-48 items-start justify-start">
              <img
                src="/assets/containers/book.webp"
                className="absolute -z-1 w-48"
              />
              <RenderedText
                spriteVersion={spriteVersion}
                raw={raw}
                style={{
                  ...mc,
                  color: "#2c1810",
                  lineHeight: "1",
                  marginLeft: "18px",
                  marginTop: "32px",
                }}
              />
            </div>
          </div>
        )
      case "Motd":
        return (
          <div className="@container relative flex min-h-70 w-full items-center justify-center overflow-hidden rounded-lg bg-black p-2 font-[Minecraft]">
            <img
              src="/assets/backgrounds/minecraft_dirt.webp"
              className="absolute inset-0 h-full w-full object-cover"
              alt=""
            />
            <div
              className="z-10 flex shrink-0 items-start gap-[3px] bg-black/60 p-[2px]"
              style={{
                width: MOTD_ROW_WIDTH,
                zoom: `min(3, calc(100cqw / ${MOTD_ROW_WIDTH}px))`,
              }}
            >
              <img
                src="/assets/minecraft_server_icon.webp"
                className="size-[32px] shrink-0"
                alt=""
              />
              <div className="min-w-0 flex-1 text-[10px] leading-[9px]">
                <div className="flex h-[12px] items-start justify-between pr-[5px]">
                  <p className="pt-px text-white!">
                    {tPreviews("Motd.Content.serverName")}
                  </p>
                  <div className="flex shrink-0 items-start gap-[5px]">
                    <p className="pt-px">
                      <RenderedText
                        spriteVersion={spriteVersion}
                        raw="&70&8/&76"
                      />
                    </p>
                    <img
                      src={getSpriteUrl(
                        spriteVersion,
                        "gui",
                        "server_list/ping_5"
                      )}
                      alt=""
                      width={10}
                      height={8}
                      className="h-[8px] w-[10px] [image-rendering:pixelated]"
                    />
                  </div>
                </div>
                <div
                  className="line-clamp-2 min-h-[18px] wrap-anywhere whitespace-pre-wrap"
                  style={{ width: MOTD_WIDTH }}
                >
                  <RenderedText
                    spriteVersion={spriteVersion}
                    raw={motd}
                    style={{ color: "#808080" }}
                  />
                </div>
              </div>
            </div>
          </div>
        )
      case "Nickname":
        return (
          <div className="relative flex h-70 w-full items-center justify-center overflow-hidden rounded-lg bg-black">
            <img
              src="/assets/backgrounds/minecraft_taiga.webp"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="relative z-10 flex items-center justify-center bg-black/50 px-1 text-[2em]">
              <RenderedText
                spriteVersion={spriteVersion}
                raw={raw}
                style={{ ...mc, color: "#Fff", lineHeight: "1" }}
              />
              <img
                className="absolute top-10 max-w-45"
                src="/assets/minecraft_player.webp"
              />
            </div>
          </div>
        )
      case "Lore":
        return (
          <div className="relative h-70 w-full overflow-hidden rounded-lg bg-black">
            <img
              src="/assets/backgrounds/minecraft_taiga.webp"
              className="absolute inset-0 h-full w-full object-cover opacity-50"
            />
            <div className="relative z-10 flex h-full w-full items-center justify-center">
              <div
                className="flex flex-col gap-0.5 rounded border border-[#2d0a63] bg-[#100010]/95 px-3 py-2"
                style={{ boxShadow: "0 0 8px #2d0a6380" }}
              >
                <span style={{ ...mc, color: "#FFFFFF" }}>
                  {tPreviews("Lore.Content.sword")}
                </span>
                <div className="my-1 h-px w-full bg-[#2d0a63]" />
                <RenderedText
                  spriteVersion={spriteVersion}
                  raw={raw}
                  style={{ ...mc, color: "#BE00BE", fontSize: "12px" }}
                />
                <span style={{ ...mc, color: "#AAAAAA", fontSize: "11px" }}>
                  {tPreviews("Lore.Content.mainHand")}:
                </span>
                <span style={{ ...mc, color: "#AAAAAA", fontSize: "11px" }}>
                  7 {tPreviews("Lore.Content.damage")}
                </span>
              </div>
            </div>
          </div>
        )
      case "Kick":
        return (
          <div className="relative h-70 w-full overflow-hidden rounded-lg font-[Minecraft]">
            <img
              src="/assets/backgrounds/minecraft_dirt.webp"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="relative z-10 flex h-full w-full flex-col items-center justify-center gap-4 px-8 text-center">
              <span className="leading-[1em] text-white/50 [text-shadow:2px_2px_0px_#212121]">
                {tPreviews("Kick.Content.connection")}
              </span>
              <RenderedText
                spriteVersion={spriteVersion}
                raw={raw}
                style={{
                  ...mc,
                  color: "#ffffff",
                  lineHeight: "1em",
                  textAlign: "center",
                }}
              />
              <div className="border border-black">
                <div className="border bg-[#858585] px-6 py-0.5 text-white shadow-[inset_-2px_-4px_0px_1px_rgba(0,0,0,0.1)] [text-shadow:2px_2px_0px_#505050]">
                  {tPreviews("Kick.Content.back")}
                </div>
              </div>
            </div>
          </div>
        )
    }
  }

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        showPicker &&
        pickerRef.current &&
        !pickerRef.current.contains(event.target as Node)
      ) {
        setShowPicker(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [showPicker])

  return (
    <div className="flex w-full flex-col gap-4">
      {isMotd && renderPreview()}
      <div className="flex flex-col gap-4">
        <div className="flex gap-6 max-lg:flex-col-reverse">
          <Card className="w-2/3 shrink-0 max-lg:w-full">
            <CardHeader>
              <CardTitle>{t("settings")}</CardTitle>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <Field>
                  <FieldTitle>{t("colors")}</FieldTitle>
                  <div className="relative flex flex-wrap gap-2">
                    {LEGACY_COLORS.map((c) => (
                      <ColorButton
                        key={c.code}
                        color={c}
                        onClick={() =>
                          insert(`&${c.code}`, `<${LEGACY_CODE_TO_MM[c.code]}>`)
                        }
                      />
                    ))}
                    <Button
                      title={t("addHex")}
                      size={"icon-sm"}
                      variant={"outline"}
                      onClick={() => {
                        setShowPicker(true)
                      }}
                    >
                      <Plus size={"1em"} />
                    </Button>
                    {showPicker && (
                      <div
                        ref={pickerRef}
                        className="absolute top-full left-0 z-50 mt-2 flex w-59 flex-col gap-2 rounded-xl border bg-popover p-4"
                      >
                        <HexColorPicker
                          color={pickerColor}
                          onChange={setPickerColor}
                        />
                        <div className="flex h-fit items-center gap-2">
                          <span
                            className="h-7 w-7 shrink-0 rounded-sm border"
                            style={{ backgroundColor: pickerColor }}
                          ></span>
                          <div className="flex h-7 items-center gap-1 rounded-md border px-1.5">
                            <span className="font-mono text-xs text-fd-foreground">
                              HEX:
                            </span>
                            <input
                              type="text"
                              value={pickerColor}
                              onChange={(e) => setPickerColor(e.target.value)}
                              className="w-full bg-transparent font-mono text-xs text-fd-foreground outline-none"
                            />
                          </div>
                          <Button
                            variant={"secondary"}
                            size={"icon-sm"}
                            onClick={() => {
                              insert(`&${pickerColor}`, `<${pickerColor}>`)
                              setShowPicker(false)
                              LEGACY_COLORS.push({
                                code: pickerColor,
                                hex: pickerColor,
                              })
                              LEGACY_CODE_TO_MM[pickerColor] = `${pickerColor}`
                            }}
                          >
                            <Plus />
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </Field>
                <Field>
                  <FieldTitle>{t("formats")}</FieldTitle>
                  <div className="grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-2">
                    <Button
                      variant={"outline"}
                      size={"sm"}
                      className={"font-bold"}
                      onClick={() => insert("&l", "<bold>")}
                    >
                      {t("bold")}
                    </Button>
                    <Button
                      variant={"outline"}
                      className={"italic"}
                      size={"sm"}
                      onClick={() => insert("&o", "<italic>")}
                    >
                      {t("italic")}
                    </Button>
                    <MagicButton
                      onClick={() => insert("&k", "<obfuscated>")}
                      label={t("magic")}
                    />
                    <Button
                      variant={"outline"}
                      className={"underline"}
                      size={"sm"}
                      onClick={() => insert("&n", "<underlined>")}
                    >
                      {t("underline")}
                    </Button>
                    <Button
                      variant={"outline"}
                      className={"line-through"}
                      size={"sm"}
                      onClick={() => insert("&m", "<strikethrough>")}
                    >
                      {t("strike")}
                    </Button>
                    <Button
                      variant={"outline"}
                      size={"sm"}
                      onClick={() => insert("&r", "<reset>")}
                    >
                      ⟳ {t("reset")}
                    </Button>
                    <Button
                      variant={"outline"}
                      size={"sm"}
                      onClick={() => insert("\n", "<newline>")}
                    >
                      {t("newline")}
                    </Button>

                    <ButtonGroup className="w-full">
                      <Button
                        variant="outline"
                        size="sm"
                        className="min-w-0 flex-1 px-1.5 text-xs"
                        onClick={() => insertAtCursor("<sprite:block/oak_log>")}
                      >
                        {t("sprite")}
                      </Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              variant="outline"
                              size="sm"
                              className="shrink-0 gap-1 px-1.5 text-xs tabular-nums"
                              aria-label={`${t("spriteVersion")} ${spriteVersion}`}
                            >
                              {spriteVersion}
                              <ChevronDown className="size-3" />
                            </Button>
                          }
                        />
                        <DropdownMenuContent
                          align="end"
                          className="w-24 min-w-0"
                        >
                          <DropdownMenuRadioGroup
                            value={spriteVersion}
                            onValueChange={setSpriteVersion}
                          >
                            {SPRITE_VERSIONS.map((version) => (
                              <DropdownMenuRadioItem
                                key={version}
                                value={version}
                                className="py-1 pr-6 text-xs whitespace-nowrap tabular-nums"
                                closeOnClick
                              >
                                {version}
                              </DropdownMenuRadioItem>
                            ))}
                          </DropdownMenuRadioGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </ButtonGroup>

                    {isMotd && (
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              variant="outline"
                              size="sm"
                              className="px-1.5"
                            >
                              {t("motd.alignment")}
                              <ChevronDown className="size-3" />
                            </Button>
                          }
                        />
                        <DropdownMenuContent>
                          <DropdownMenuRadioGroup
                            value={motdAlignment}
                            onValueChange={setMotdAlignment}
                          >
                            {MOTD_ALIGNMENTS.map((alignment) => (
                              <DropdownMenuRadioItem
                                key={alignment}
                                value={alignment}
                                closeOnClick
                              >
                                {t(`motd.${alignment}`)}
                              </DropdownMenuRadioItem>
                            ))}
                          </DropdownMenuRadioGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}

                    <GradientButton
                      disabled={!isMini}
                      onClick={() =>
                        insertAtCursor(
                          "<gradient:#ff0000:#0000ff>text</gradient>",
                          -15
                        )
                      }
                    />
                    <RainbowButton
                      disabled={!isMini}
                      onClick={() =>
                        insertAtCursor("<rainbow>text</rainbow>", -14)
                      }
                    />

                    {MINI_TAGS.map((tag) => (
                      <Button
                        variant={"outline"}
                        size={"sm"}
                        key={tag.label}
                        disabled={!isMini}
                        onClick={() =>
                          isMini && insertAtCursor(tag.insert, tag.cursorOffset)
                        }
                      >
                        {tag.label}
                      </Button>
                    ))}
                  </div>
                </Field>
                <Field>
                  <FieldTitle>{t("outputFormat")}</FieldTitle>
                  <div className="flex justify-start gap-4">
                    <ButtonGroup className="w-1/2">
                      {(
                        [
                          { label: "Legacy (&)", value: "legacy" },
                          { label: "MiniMessage", value: "minimessage" },
                        ] as const
                      ).map((item, key) => (
                        <Button
                          className={"w-1/2"}
                          variant={
                            format === item.value ? "default" : "secondary"
                          }
                          key={key}
                          onClick={() => {
                            setFormat(item.value)
                          }}
                        >
                          {item.label}
                        </Button>
                      ))}
                    </ButtonGroup>
                    <span className="flex items-center gap-1">
                      <Checkbox
                        checked={convertOutput}
                        onCheckedChange={() => {
                          setConvertOutput(!convertOutput)
                        }}
                      />
                      <Label>{t("convertOutput")}</Label>
                    </span>
                  </div>
                </Field>
                <Field>
                  <FieldTitle>{t("input")}</FieldTitle>
                  <InputGroup>
                    <InputGroupTextarea
                      className={cn(
                        "flex min-h-20 resize-none",
                        isMotd && "pr-8"
                      )}
                      value={raw}
                      onChange={handleInputChange}
                      onKeyDown={isMotd ? handleMotdShortcut : undefined}
                      onCompositionEnd={
                        isMotd ? finishMotdComposition : undefined
                      }
                      placeholder={t("placeholder")}
                      ref={textareaRef}
                    />
                    <InputGroupAddon
                      align="inline-end"
                      className="absolute top-0 right-0"
                    >
                      <InputGroupButton
                        onClick={() => {
                          if (isMotd) {
                            editMotd("", 0, raw.length)
                          } else {
                            setRaw("")
                          }
                        }}
                        size="icon-xs"
                      >
                        <Eraser />
                      </InputGroupButton>
                    </InputGroupAddon>
                  </InputGroup>
                </Field>
                <Field>
                  <FieldTitle>{t("output")}</FieldTitle>
                  <InputGroup>
                    <InputGroupTextarea
                      className={cn("min-h-15 resize-none", isMotd && "pr-8")}
                      value={output}
                      readOnly={isMotd}
                      onChange={isMotd ? undefined : handleInputChange}
                    />
                    <InputGroupAddon
                      align="inline-end"
                      className="absolute top-0 right-0"
                    >
                      <InputGroupButton
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(output)
                            toast.add({
                              type: "success",
                              description: t("copied"),
                            })
                          } catch (err) {
                            console.error("Не удалось скопировать:", err)
                          }
                        }}
                        variant={"ghost"}
                        size="icon-xs"
                      >
                        <Copy />
                      </InputGroupButton>
                    </InputGroupAddon>
                  </InputGroup>
                </Field>
              </FieldGroup>
            </CardContent>
          </Card>
          <div className="flex w-1/3 flex-col gap-6 max-lg:w-full">
            {!isMotd && <div className="shrink-0">{renderPreview()}</div>}

            <Card className="h-fit">
              <CardHeader>
                <CardTitle>{t("display")}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-1">
                  {PREVIEW_MODES.map((m) => (
                    <Button
                      key={m}
                      variant={previewMode === m ? "default" : "secondary"}
                      onClick={() => {
                        setPreviewMode(m)
                        if (isMotd && m !== "Motd") {
                          motdHistory.current = { undo: [], redo: [] }
                          beforeMotdInput.current = null
                        }
                        if (m !== previewMode && PREVIEW_LIMITS[m]) {
                          setRaw(limitInput(raw, m))
                        }
                      }}
                    >
                      {t(`Previews.${m}.label`)}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
