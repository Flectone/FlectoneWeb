"use client"

import { useState, useRef, useEffect, useCallback, useId } from "react"
import { flushSync } from "react-dom"
import { useTranslations } from "next-intl"
import { Copy, Eraser, Plus } from "lucide-react"
import { HexColorPicker } from "react-colorful"
import MinecraftChat from "@/components/assets/minecraft-chat"
import MinecraftTab from "@/components/assets/minecraft-tab"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Field,
  FieldContent,
  FieldGroup,
  FieldTitle,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ButtonGroup } from "@/components/ui/button-group"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupTextarea,
} from "@/components/ui/input-group"
import { toast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"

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

const MM_COLOR_TO_HEX: Record<string, string> = {
  black: "#000000",
  dark_blue: "#0000AA",
  dark_green: "#00AA00",
  dark_aqua: "#00AAAA",
  dark_red: "#AA0000",
  dark_purple: "#AA00AA",
  gold: "#FFAA00",
  gray: "#AAAAAA",
  dark_gray: "#555555",
  blue: "#5555FF",
  green: "#55FF55",
  aqua: "#55FFFF",
  red: "#FF5555",
  light_purple: "#FF55FF",
  yellow: "#FFFF55",
  white: "#FFFFFF",
}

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
    label: "gradient",
    insert: "<gradient:#ff0000:#0000ff>text</gradient>",
    cursorOffset: -15,
  },
  { label: "rainbow", insert: "<rainbow>text</rainbow>", cursorOffset: -14 },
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
  { label: "keybind", insert: "<key:key.jump>", cursorOffset: 0 },
  { label: "lang", insert: "<lang:item.minecraft.diamond>", cursorOffset: 0 },
  { label: "score", insert: "<score:playername:objective>", cursorOffset: 0 },
  { label: "selector", insert: "<selector:@s>", cursorOffset: 0 },
  { label: "nbt", insert: "<nbt:entity:'@s':Health>", cursorOffset: 0 },
  { label: "newline", insert: "<newline>", cursorOffset: 0 },
]

const KNOWN_TAGS = new Set([
  ...MINI_TAGS.map((t) => t.label.toLowerCase()),
  "bold",
  "italic",
  "underlined",
  "strikethrough",
  "obfuscated",
  "reset",
  "newline",
  "rainbow",
  "gradient",
  "transition",
  "hover",
  "click",
  "key",
  "lang",
  "score",
  "selector",
  "nbt",
  "font",
  "insertion",
  "shadow",
])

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
const MINI_TAG_NAMES: Record<string, string> = {
  c: "color",
  b: "bold",
  i: "italic",
  em: "italic",
  u: "underlined",
  st: "strikethrough",
  obf: "obfuscated",
}

interface Sprite {
  atlas: string
  id: string
}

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

interface ParsedNode {
  text: string
  sprite?: Sprite
  padding?: number
  color: string | null
  bold: boolean
  italic: boolean
  underline: boolean
  strikethrough: boolean
  obfuscated: boolean
  gradient: string[] | null
  gradientPhase: number
  rainbow: boolean
  rainbowPhase: number
  transition: { colors: string[]; phase: number } | null
  hoverText: string | null
  clickAction: string | null
  clickValue: string | null
  newline: boolean
}

interface ParserState {
  color: string | null
  bold: boolean
  italic: boolean
  underline: boolean
  strikethrough: boolean
  obfuscated: boolean
  gradient: string[] | null
  gradientPhase: number
  rainbow: boolean
  rainbowPhase: number
  transition: { colors: string[]; phase: number } | null
  hoverText: string | null
  clickAction: string | null
  clickValue: string | null
}

function emptyState(): ParserState {
  return {
    color: null,
    bold: false,
    italic: false,
    underline: false,
    strikethrough: false,
    obfuscated: false,
    gradient: null,
    gradientPhase: 0,
    rainbow: false,
    rainbowPhase: 0,
    transition: null,
    hoverText: null,
    clickAction: null,
    clickValue: null,
  }
}

function resolveColor(s: string): string | null {
  if (MM_COLOR_TO_HEX[s.toLowerCase()]) return MM_COLOR_TO_HEX[s.toLowerCase()]
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s
  return null
}

function miniTagName(tag: string): string {
  const name = tag.split(":")[0].toLowerCase()
  return MINI_TAG_NAMES[name] ?? name
}

function miniTagColor(tag: string): string | null {
  return resolveColor(tag.replace(/^(?:c|color):/i, ""))
}

function parseSprite(tag: string): Sprite | undefined {
  const match =
    /^sprite:("[^"]+"|'[^']+'|[^:'"]+)(?::("[^"]+"|'[^']+'|[^:'"]+))?$/i.exec(
      tag.replace(/\/$/, "")
    )
  if (!match) return

  const args = match
    .slice(1)
    .map((part) => part?.replace(/^(['"])(.*)\1$/, "$2"))
  const [atlas, id] = args[1] ? [args[0], args[1]] : ["blocks", args[0]]
  const key = /^(?:[a-z0-9_.-]+:)?[a-z0-9_-]+(?:[./][a-z0-9_-]+)*$/
  if (atlas && id && key.test(atlas) && key.test(id)) return { atlas, id }
}

function parseNodes(raw: string, isMotd = false): ParsedNode[] {
  const nodes: ParsedNode[] = []
  const stack: Array<{ tag: string; savedState: ParserState }> = []
  let state = emptyState()

  for (const m of raw.matchAll(TEXT_TOKENS)) {
    if (m[1] !== undefined) {
      const code = m[1].toLowerCase()
      if (code === "r") {
        state = emptyState()
      } else if (LEGACY_CODE_TO_MM[code]) {
        state = {
          ...state,
          color: MM_COLOR_TO_HEX[LEGACY_CODE_TO_MM[code]],
          gradient: null,
          rainbow: false,
          transition: null,
        }
      } else {
        if (code === "l") state = { ...state, bold: true }
        if (code === "o") state = { ...state, italic: true }
        if (code === "n") state = { ...state, underline: true }
        if (code === "m") state = { ...state, strikethrough: true }
        if (code === "k") state = { ...state, obfuscated: true }
      }
    } else if (m[2] !== undefined) {
      state = {
        ...state,
        color: m[2],
        gradient: null,
        rainbow: false,
        transition: null,
      }
    } else if (m[3] !== undefined) {
      const tag = miniTagName(m[3])
      const idx = [...stack]
        .reverse()
        .findIndex((s) => s.tag === tag || s.tag.startsWith(tag + ":"))
      if (idx !== -1) {
        const ri = stack.length - 1 - idx
        state = { ...stack[ri].savedState }
        stack.splice(ri, 1)
      }
    } else if (m[4] !== undefined) {
      const raw_tag = m[4]
      const lower = raw_tag.toLowerCase()
      const tagName = miniTagName(raw_tag)
      const color = miniTagColor(raw_tag)

      if (tagName === "sprite") {
        const sprite = parseSprite(raw_tag)
        if (sprite) {
          nodes.push({ text: "", sprite, ...state, newline: false })
          continue
        }
      }

      if (isMotd) {
        const padding = /^padding:(\d+)$/i.exec(raw_tag)
        if (padding) {
          const count = Math.min(512, Number(padding[1]))
          nodes.push({ text: "", padding: count, ...state, newline: false })
          continue
        }
      }

      if (NEWLINE_TAGS.test(lower)) {
        nodes.push({ text: "\n", ...state, newline: true })
        continue
      }

      if (!KNOWN_TAGS.has(tagName) && color === null) {
        nodes.push({ text: `<${raw_tag}>`, ...state, newline: false })
        continue
      }

      stack.push({ tag: tagName, savedState: { ...state } })
      const next = { ...state }

      if (color) {
        Object.assign(next, {
          color,
          gradient: null,
          rainbow: false,
          transition: null,
        })
      } else if (lower.startsWith("gradient:")) {
        const parts = raw_tag.slice(9).split(":")
        const maybePhase = Number.parseFloat(parts.at(-1) as string)
        const hasPhase =
          !Number.isNaN(maybePhase) &&
          /^-?\d*\.?\d+$/.test(parts.at(-1) as string)
        const colors = (hasPhase ? parts.slice(0, -1) : parts).map(
          (p) => resolveColor(p) ?? p
        )
        Object.assign(next, {
          gradient: colors,
          gradientPhase: hasPhase ? maybePhase : 0,
          color: null,
          rainbow: false,
          transition: null,
        })
      } else if (lower.startsWith("rainbow")) {
        Object.assign(next, {
          rainbow: true,
          rainbowPhase: parseFloat(raw_tag.slice(8)) || 0,
          color: null,
          gradient: null,
          transition: null,
        })
      } else if (lower.startsWith("transition:")) {
        const parts = raw_tag.slice(11).split(":")
        const maybePhase = Number.parseFloat(parts.at(-1) as string)
        const hasPhase = !Number.isNaN(maybePhase)
        const colors = (hasPhase ? parts.slice(0, -1) : parts).map(
          (p) => resolveColor(p) ?? p
        )
        Object.assign(next, {
          transition: { colors, phase: hasPhase ? maybePhase : 0 },
          color: null,
          gradient: null,
          rainbow: false,
        })
      } else if (tagName === "bold") {
        next.bold = true
      } else if (tagName === "italic") {
        next.italic = true
      } else if (tagName === "underlined") {
        next.underline = true
      } else if (tagName === "strikethrough") {
        next.strikethrough = true
      } else if (tagName === "obfuscated") {
        next.obfuscated = true
      } else if (lower === "reset") {
        Object.assign(next, emptyState())
      } else if (lower.startsWith("hover:show_text:")) {
        next.hoverText = raw_tag.slice(16).replaceAll(/^['"]|['"]$/g, "")
        next.underline = true
      } else if (
        lower.startsWith("hover:show_item:") ||
        lower.startsWith("hover:show_entity:")
      ) {
        next.hoverText = raw_tag.replaceAll(/^['"]|['"]$/g, "")
        next.underline = true
      } else if (lower.startsWith("click:")) {
        const rest = raw_tag.slice(6)
        const ci = rest.indexOf(":")
        if (ci !== -1) {
          next.clickAction = rest.slice(0, ci)
          next.clickValue = rest.slice(ci + 1).replaceAll(/^['"]|['"]$/g, "")
          next.underline = true
        }
      }

      state = next
    } else if (m[5] !== undefined) {
      if (m[5]) nodes.push({ text: m[5], ...state, newline: false })
    } else if (m[6] !== undefined) {
      nodes.push({ text: "\n", ...state, newline: true })
    }
  }

  return nodes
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
      if (parseSprite(tag)) {
        length = 1
      } else if (
        !KNOWN_TAGS.has(miniTagName(tag)) &&
        !NEWLINE_TAGS.test(tag) &&
        !miniTagColor(tag)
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

function hexToRgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.replace("#", ""), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function rgbToHex(r: number, g: number, b: number): string {
  return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")
}

function lerpColor(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a)
  const [br, bg, bb] = hexToRgb(b)
  return rgbToHex(
    Math.round(ar + (br - ar) * t),
    Math.round(ag + (bg - ag) * t),
    Math.round(ab + (bb - ab) * t)
  )
}

function gradientColor(colors: string[], t: number): string {
  if (colors.length === 1) return colors[0]
  const scaled = t * (colors.length - 1)
  const i = Math.min(Math.floor(scaled), colors.length - 2)
  return lerpColor(colors[i], colors[i + 1], scaled - i)
}

function hslToHex(h: number): string {
  const s = 1,
    l = 0.5
  const q = l * (1 + s)
  const p = 2 * l - q
  const hue2rgb = (t: number) => {
    if (t < 0) t += 1
    if (t > 1) t -= 1
    if (t < 1 / 6) return p + (q - p) * 6 * t
    if (t < 1 / 2) return q
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6
    return p
  }
  return rgbToHex(
    Math.round(hue2rgb(h + 1 / 3) * 255),
    Math.round(hue2rgb(h) * 255),
    Math.round(hue2rgb(h - 1 / 3) * 255)
  )
}

function rainbowAt(t: number, phase = 0): string {
  return hslToHex((((t + phase) % 1) + 1) % 1)
}

function ObfuscatedSpan({
  text,
  style,
}: Readonly<{ text: string; style?: React.CSSProperties }>) {
  const random = () =>
    text
      .split("")
      .map(
        () =>
          OBFUSCATED_CHARS[Math.floor(Math.random() * OBFUSCATED_CHARS.length)]
      )
  const [chars, setChars] = useState(random)

  useEffect(() => {
    const id = setInterval(() => setChars(random()), 50)
    return () => clearInterval(id)
  }, [random, text])

  return (
    <span
      style={{
        ...style,
        fontVariantNumeric: "tabular-nums",
        display: "inline-block",
      }}
    >
      {chars.join("")}
    </span>
  )
}

function GradientSpan({
  text,
  colors,
  phase,
  style,
}: Readonly<{
  text: string
  colors: string[]
  phase: number
  style?: React.CSSProperties
}>) {
  return (
    <span style={style}>
      {text.split("").map((ch, i) => (
        <span
          key={i}
          style={{
            color: gradientColor(
              colors,
              text.length <= 1 ? 0 : (i / (text.length - 1) + phase) % 1
            ),
          }}
        >
          {ch}
        </span>
      ))}
    </span>
  )
}

function RainbowSpan({
  text,
  phase,
  style,
}: Readonly<{ text: string; phase: number; style?: React.CSSProperties }>) {
  return (
    <span style={style}>
      {text.split("").map((ch, i) => (
        <span
          key={i}
          style={{
            color: rainbowAt(
              text.length <= 1 ? 0 : i / (text.length - 1),
              phase
            ),
          }}
        >
          {ch}
        </span>
      ))}
    </span>
  )
}

function HoverTooltip({
  children,
  text,
}: Readonly<{ children: React.ReactNode; text: string }>) {
  const [show, setShow] = useState(false)
  return (
    <span
      className="relative cursor-default"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
    >
      {children}
      {show && (
        <span className="pointer-events-none absolute bottom-full left-0 z-50 mb-1 whitespace-nowrap">
          <span
            className="block px-2 py-1 text-xs"
            style={{
              background: "#100010",
              border: "1px solid #2d0a63",
              boxShadow: "2px 2px 0 #2d0a63",
              fontFamily: "Minecraft, monospace",
              color: "#fff",
            }}
          >
            <RenderedText raw={text} />
          </span>
        </span>
      )}
    </span>
  )
}

function getSpriteUrl({ atlas, id }: Sprite): string | undefined {
  const vanillaAtlas = atlas.replace(/^minecraft:/, "")
  const vanillaId = id.replace(/^minecraft:/, "")
  if (vanillaId.includes(":")) return

  let texture = vanillaId
  switch (vanillaAtlas) {
    case "blocks":
    case "items":
      break
    case "gui":
      texture = `gui/sprites/${vanillaId}`
      break
    case "mob_effects":
      texture = `mob_effect/${vanillaId}`
      break
    case "particles":
      texture = `particle/${vanillaId}`
      break
    case "paintings":
      texture = `painting/${vanillaId}`
      break
    default:
      return
  }

  return `https://raw.githubusercontent.com/misode/mcmeta/1.21.9-assets/assets/minecraft/textures/${texture}.png`
}

function SpritePreview({
  sprite,
  color,
}: Readonly<{ sprite: Sprite; color: string | null }>) {
  const filterId = useId()
  const [failed, setFailed] = useState(false)
  const src = getSpriteUrl(sprite)

  return (
    <>
      <span
        className="relative inline-block w-[0.8em] align-top"
        title={`${sprite.atlas}:${sprite.id}`}
      >
        {color && src && !failed && (
          <svg width="0" height="0" aria-hidden="true" className="absolute">
            <filter id={filterId} colorInterpolationFilters="sRGB">
              <feFlood floodColor={color} result="tint" />
              <feComposite
                in="SourceGraphic"
                in2="tint"
                operator="arithmetic"
                k1={1}
              />
            </filter>
          </svg>
        )}
        {src && !failed ? (
          <img
            src={src}
            alt={sprite.id}
            width={SPRITE_SIZE}
            height={SPRITE_SIZE}
            className="block h-auto w-full [image-rendering:pixelated]"
            style={color ? { filter: `url("#${filterId}")` } : undefined}
            onError={() => setFailed(true)}
          />
        ) : (
          <span
            aria-label={sprite.id}
            role="img"
            className="block aspect-square w-full border border-current"
          />
        )}
      </span>{" "}
    </>
  )
}

function RenderedText({
  raw,
  style,
  isSignMode = false,
  isMotd = false,
}: Readonly<{
  raw: string
  style?: React.CSSProperties
  isSignMode?: boolean
  isMotd?: boolean
}>) {
  const t = useTranslations("FlectoneTools.ColorTextGenerator")

  const nodes = parseNodes(raw, isMotd)
  if (!nodes.length || !raw.trim())
    return <span style={{ ...style, opacity: 0.3 }}>{t("preview")}</span>
  return (
    <span style={style}>
      {nodes.map((node, i) => {
        if (node.newline) return <br key={i} />
        if (node.sprite) {
          return (
            <SpritePreview
              key={`${i}:${node.sprite.atlas}:${node.sprite.id}`}
              sprite={node.sprite}
              color={node.color}
            />
          )
        }
        if (node.padding !== undefined) {
          return (
            <span
              key={i}
              className="inline-block"
              style={{ width: node.padding * MOTD_SPACE_WIDTH }}
            />
          )
        }

        const fmt: React.CSSProperties = {
          fontWeight: node.bold && !isMotd ? "bold" : undefined,
          fontFamily:
            node.bold && isMotd ? "MinecraftBold, monospace" : undefined,
          fontStyle: node.italic ? "italic" : undefined,
          textDecoration:
            [
              node.underline && "underline",
              node.strikethrough && "line-through",
            ]
              .filter(Boolean)
              .join(" ") || undefined,
        }

        let inner: React.ReactNode
        if (node.obfuscated)
          inner = (
            <ObfuscatedSpan
              text={node.text}
              style={{ ...fmt, color: node.color ?? undefined }}
            />
          )
        else if (node.gradient)
          inner = (
            <GradientSpan
              text={node.text}
              colors={node.gradient}
              phase={node.gradientPhase}
              style={fmt}
            />
          )
        else if (node.rainbow)
          inner = (
            <RainbowSpan
              text={node.text}
              phase={node.rainbowPhase}
              style={fmt}
            />
          )
        else if (node.transition)
          inner = (
            <span
              style={{
                ...fmt,
                color: gradientColor(
                  node.transition.colors,
                  node.transition.phase
                ),
              }}
            >
              {node.text}
            </span>
          )
        else
          inner = (
            <span style={{ ...fmt, color: node.color ?? undefined }}>
              {node.text}
            </span>
          )
        if (node.hoverText)
          inner = (
            <HoverTooltip key={i} text={node.hoverText}>
              {inner}
            </HoverTooltip>
          )
        return <span key={i}>{inner}</span>
      })}
    </span>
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
  for (const node of parseNodes(raw, true)) {
    if (node.newline) {
      widths.push(0)
      continue
    }

    measure.font = node.bold ? MOTD_BOLD_FONT : MOTD_FONT
    const width = node.sprite
      ? SPRITE_SIZE + MOTD_SPACE_WIDTH
      : node.padding !== undefined
        ? node.padding * MOTD_SPACE_WIDTH
        : measure.measureText(node.text).width
    widths[widths.length - 1] += width
  }

  const starts = [0]
  for (const token of raw.matchAll(TEXT_TOKENS)) {
    if (token[6] || (token[4] && NEWLINE_TAGS.test(token[4]))) {
      starts.push(token.index + token[0].length)
    }
  }

  return starts
    .map((start, line) => {
      const content = raw.slice(start, starts[line + 1])
      const freeWidth = Math.max(0, MOTD_WIDTH - Math.ceil(widths[line]))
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
          style={disabled ? {} : { color: rainbowAt(i / (text.length - 1)) }}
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

  const insert = (legacy: string, mini: string, cursorOffset = 0) =>
    insertAtCursor(isMini ? mini : legacy, cursorOffset)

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
                isSignMode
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
                      <RenderedText raw="&70&8/&76" />
                    </p>
                    <img
                      src={getSpriteUrl({
                        atlas: "gui",
                        id: "server_list/ping_5",
                      })}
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
                    raw={motd}
                    style={{ color: "#808080" }}
                    isMotd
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

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => insertAtCursor("<sprite:block/oak_log>")}
                    >
                      {t("sprite")}
                    </Button>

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

                    {MINI_TAGS.filter(
                      (tag) =>
                        !["gradient", "rainbow", "newline"].includes(tag.label)
                    ).map((tag) => (
                      <Button
                        variant={"outline"}
                        size={"sm"}
                        key={tag.label}
                        disabled={!isMini}
                        onClick={() =>
                          isMini &&
                          insertAtCursor(tag.insert, tag.cursorOffset ?? 220)
                        }
                      >
                        {tag.label}
                      </Button>
                    ))}
                  </div>
                  {isMotd && (
                    <ButtonGroup aria-label={t("motd.alignment")}>
                      {MOTD_ALIGNMENTS.map((alignment) => (
                        <Button
                          key={alignment}
                          size="sm"
                          variant={
                            alignment === motdAlignment ? "default" : "outline"
                          }
                          aria-pressed={alignment === motdAlignment}
                          onClick={() => setMotdAlignment(alignment)}
                        >
                          {t(`motd.${alignment}`)}
                        </Button>
                      ))}
                    </ButtonGroup>
                  )}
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
