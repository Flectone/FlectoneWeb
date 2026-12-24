"use client"

import {
  Fragment,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import { useTranslations } from "next-intl"
import { useEditorI18n } from "../_lib/editor-i18n"
import { useEditorPlatform } from "../_lib/editor-platform"
import { copyTextToClipboard } from "../_lib/clipboard"
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Eraser,
  Plus,
  Sparkles,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { toast } from "@/components/ui/toast"
import { useClipboard } from "@/hooks/use-clipboard"
import {
  INSERT_TAG_GROUPS,
  type InsertMenuEntry,
  type TagSnippet,
} from "@/app/[locale]/tools/(tools)/color-text-generator/_components/mini-message-tags"
import MiniMessageText from "@/app/[locale]/tools/(tools)/color-text-generator/_components/mini-message-text"

type FormatTag = "bold" | "i" | "u" | "st" | "obf"

const FORMAT_SHORTCUTS_BY_KEY: Record<string, FormatTag> = {
  b: "bold",
  i: "i",
  u: "u",
  m: "obf",
}

const FORMAT_SHORTCUTS_BY_CODE: Record<string, FormatTag> = {
  KeyB: "bold",
  KeyI: "i",
  KeyU: "u",
  KeyM: "obf",
}

interface PulseCustomTagItem {
  id: string
  label: string
  hint: string
  swatch?: string
  snippet: TagSnippet
}

interface PulseCustomGroup {
  id: string
  label: string
  items: PulseCustomTagItem[]
}

function getFlectonePulseTagGroups(
  isEn: boolean,
  isHytale = false
): PulseCustomGroup[] {
  const tagItems: PulseCustomTagItem[] = [
    ...(!isHytale
      ? [
          {
            id: "player_head_or",
            label: isEn ? "Player head" : "Голова игрока",
            hint: "<player_head_or:''>",
            snippet: {
              kind: "insert" as const,
              text: "<white><player_head_or:''></white>",
            },
          },
          {
            id: "sprite_or",
            label: isEn ? "Sprite (icon 1.21.9+)" : "Спрайт (иконка 1.21.9+)",
            hint: "<sprite_or:...>",
            snippet: {
              kind: "insert" as const,
              text: "<sprite_or:'✦':gui:icon/chat_modified>",
              select: "gui:icon/chat_modified",
            },
          },
        ]
      : []),
    {
      id: "padding",
      label: isEn ? "Alignment (padding)" : "Выравнивание (padding)",
      hint: "<padding:...>",
      snippet: {
        kind: "insert",
        text: isEn ? "<padding:CENTER:6:text>" : "<padding:CENTER:6:текст>",
        select: isEn ? "text" : "текст",
      },
    },
    {
      id: "rep-ping",
      label: isEn ? "Player ping" : "Пинг игрока",
      hint: "<replacement:ping>",
      snippet: { kind: "insert", text: "<replacement:ping>" },
    },
    {
      id: "rep-tps",
      label: isEn ? "Server TPS" : "TPS сервера",
      hint: "<replacement:tps>",
      snippet: { kind: "insert", text: "<replacement:tps>" },
    },
    {
      id: "rep-online",
      label: isEn ? "Online players" : "Онлайн сервера",
      hint: "<replacement:online>",
      snippet: { kind: "insert", text: "<replacement:online>" },
    },
    {
      id: "animation",
      label: isEn ? "Animation" : "Анимация",
      hint: "<animation:...>",
      snippet: {
        kind: "insert",
        text: "<animation:example>",
        select: "example",
      },
    },
    {
      id: "condition",
      label: isEn ? "Condition" : "Условие",
      hint: "<condition:...>",
      snippet: {
        kind: "insert",
        text: "<condition:example>",
        select: "example",
      },
    },
    {
      id: "br",
      label: isEn ? "Line break" : "Перенос строки",
      hint: "<br>",
      snippet: { kind: "insert", text: "<br>" },
    },
  ]

  return [
    {
      id: "fp-colors",
      label: isEn ? "FColor Palette" : "Палитра FColor",
      items: [
        {
          id: "fcolor-1",
          label: isEn ? "Primary color (fcolor:1)" : "Основной цвет (fcolor:1)",
          hint: "<fcolor:1>",
          swatch: "#A6D8FF",
          snippet: { kind: "insert", text: "<fcolor:1>" },
        },
        {
          id: "fcolor-2",
          label: isEn ? "Accent color (fcolor:2)" : "Акцентный цвет (fcolor:2)",
          hint: "<fcolor:2>",
          swatch: "#6BB6FF",
          snippet: { kind: "insert", text: "<fcolor:2>" },
        },
        {
          id: "fcolor-3",
          label: isEn ? "Local text (fcolor:3)" : "Текст локального (fcolor:3)",
          hint: "<fcolor:3>",
          swatch: "#EAF6FF",
          snippet: { kind: "insert", text: "<fcolor:3>" },
        },
        {
          id: "fcolor-4",
          label: isEn ? "Global text (fcolor:4)" : "Текст глобального (fcolor:4)",
          hint: "<fcolor:4>",
          swatch: "#FFFFFF",
          snippet: { kind: "insert", text: "<fcolor:4>" },
        },
      ],
    },
    {
      id: "fp-placeholders",
      label: isEn ? "FlectonePulse Placeholders" : "Плейсхолдеры FlectonePulse",
      items: [
        {
          id: "display_name",
          label: isEn ? "Display name" : "Отображаемое имя",
          hint: "<display_name>",
          snippet: { kind: "insert", text: "<display_name>" },
        },
        {
          id: "nickname",
          label: isEn ? "Player nickname" : "Никнейм игрока",
          hint: "<nickname>",
          snippet: { kind: "insert", text: "<nickname>" },
        },
        {
          id: "message",
          label: isEn ? "Message text" : "Текст сообщения",
          hint: "<message>",
          snippet: { kind: "insert", text: "<message>" },
        },
        {
          id: "player",
          label: isEn ? "Player name" : "Имя игрока",
          hint: "<player>",
          snippet: { kind: "insert", text: "<player>" },
        },
        {
          id: "target",
          label: isEn ? "Command target" : "Цель команды",
          hint: "<target>",
          snippet: { kind: "insert", text: "<target>" },
        },
        {
          id: "world",
          label: isEn ? "World color" : "Цвет мира",
          hint: "<world>",
          snippet: { kind: "insert", text: "<world>" },
        },
        {
          id: "time",
          label: isEn ? "Time / Duration" : "Время / Длительность",
          hint: "<time>",
          snippet: { kind: "insert", text: "<time>" },
        },
        {
          id: "reason",
          label: isEn ? "Reason" : "Причина",
          hint: "<reason>",
          snippet: { kind: "insert", text: "<reason>" },
        },
      ],
    },
    {
      id: "fp-tags",
      label: isHytale
        ? isEn
          ? "FlectonePulse Tags (replacements, animations)"
          : "Теги FlectonePulse (замены, анимации)"
        : isEn
          ? "FlectonePulse Tags (heads, sprites, replacements)"
          : "Теги FlectonePulse (головы, спрайты, замены)",
      items: tagItems,
    },
  ]
}

const FLECTONE_PULSE_TAG_GROUPS_RU = getFlectonePulseTagGroups(false, false)
const FLECTONE_PULSE_TAG_GROUPS_EN = getFlectonePulseTagGroups(true, false)
const FLECTONE_PULSE_TAG_GROUPS_HYTALE_RU = getFlectonePulseTagGroups(false, true)
const FLECTONE_PULSE_TAG_GROUPS_HYTALE_EN = getFlectonePulseTagGroups(true, true)

const HYTALE_ALLOWED_INSERT_KEYS = new Set([
  "color",
  "gradient",
  "rainbow",
  "transition",
  "pride",
  "newline",
  "reset",
])

const HYTALE_INSERT_TAG_GROUPS: InsertMenuEntry[][] = INSERT_TAG_GROUPS.map(
  (group) =>
    group.flatMap<InsertMenuEntry>((entry) => {
      if (entry.labelKey === "click" && entry.type === "sub") {
        const openUrl = entry.items.find((i) => i.labelKey === "clickOpenUrl")
        return openUrl ? [{ type: "item", ...openUrl }] : []
      }
      return HYTALE_ALLOWED_INSERT_KEYS.has(entry.labelKey) ? [entry] : []
    })
).filter((group) => group.length > 0)

const COMPACT_MEDIA_QUERY = "(max-width: 767px), (pointer: coarse)"

function subscribeCompactMedia(callback: () => void) {
  const mql = window.matchMedia(COMPACT_MEDIA_QUERY)
  mql.addEventListener("change", callback)
  return () => mql.removeEventListener("change", callback)
}

function getCompactMediaSnapshot() {
  return window.matchMedia(COMPACT_MEDIA_QUERY).matches
}

function getCompactMediaServerSnapshot() {
  return false
}

const FORMAT_OPTIONS: Array<{
  tag: FormatTag
  labelKey: "bold" | "italic" | "underline" | "strikethrough" | "magic"
  shortcut?: string
}> = [
  { tag: "bold", labelKey: "bold", shortcut: "B" },
  { tag: "i", labelKey: "italic", shortcut: "I" },
  { tag: "u", labelKey: "underline", shortcut: "U" },
  { tag: "st", labelKey: "strikethrough" },
  { tag: "obf", labelKey: "magic", shortcut: "M" },
]

export function PulseMiniMessageInput({
  label,
  value,
  onChange,
  rows = 3,
  placeholder,
  singleLine = false,
  newlineMode = "br",
}: {
  label?: string
  value: string
  onChange: (next: string) => void
  rows?: number
  placeholder?: string
  singleLine?: boolean
  newlineMode?: "br" | "newline"
}) {
  const { isEn, t: tUi } = useEditorI18n()
  const { isHytale } = useEditorPlatform()
  const FLECTONE_PULSE_TAG_GROUPS = isHytale
    ? isEn
      ? FLECTONE_PULSE_TAG_GROUPS_HYTALE_EN
      : FLECTONE_PULSE_TAG_GROUPS_HYTALE_RU
    : isEn
      ? FLECTONE_PULSE_TAG_GROUPS_EN
      : FLECTONE_PULSE_TAG_GROUPS_RU
  const baseInsertGroups = isHytale ? HYTALE_INSERT_TAG_GROUPS : INSERT_TAG_GROUPS
  const insertTagGroups = singleLine
    ? baseInsertGroups
        .map((group) => group.filter((entry) => entry.labelKey !== "newline"))
        .filter((group) => group.length > 0)
    : baseInsertGroups
  const showLineNumbers = !singleLine && newlineMode === "newline"
  const sanitizeValue = (raw: string) =>
    singleLine
      ? raw.replace(/(?:<br\s*\/?>|<newline>|\r?\n)+/gi, " ")
      : newlineMode === "br"
        ? raw.replace(/\r?\n/g, "<br>")
        : raw
  const formatOptions = isHytale
    ? FORMAT_OPTIONS.filter((opt) => opt.tag !== "st" && opt.tag !== "obf")
    : FORMAT_OPTIONS
  const effectivePlaceholder =
    placeholder ??
    tUi("pulseMinimessageInput.enterMinimessageRightClickOr")
  const t = useTranslations("FlectoneTools.ColorTextGenerator.ContextMenu")
  const tGenerator = useTranslations("FlectoneTools.ColorTextGenerator")
  const { ref, copy, cut, paste } = useClipboard()
  const gutterRef = useRef<HTMLDivElement>(null)
  const mirrorRef = useRef<HTMLDivElement>(null)
  const [activeLine, setActiveLine] = useState(1)
  const [lineHeights, setLineHeights] = useState<number[]>([])
  const [gutterHeight, setGutterHeight] = useState<number | null>(null)
  const lines = showLineNumbers ? value.split("\n") : [value]
  const savedSelectionRef = useRef<{
    start: number
    end: number
    value: string
  } | null>(null)
  const restoreTextareaFocusRef = useRef(false)

  const syncLineLayout = useCallback(() => {
    const textarea = ref.current
    const mirror = mirrorRef.current
    if (!textarea || !mirror) return
    setGutterHeight(textarea.clientHeight)
    const measured: number[] = []
    for (const child of Array.from(mirror.children)) {
      measured.push((child as HTMLElement).offsetHeight)
    }
    setLineHeights((prev) => {
      if (
        prev.length === measured.length &&
        prev.every((h, idx) => h === measured[idx])
      ) {
        return prev
      }
      return measured
    })
  }, [ref])

  useLayoutEffect(() => {
    if (!showLineNumbers) return
    syncLineLayout()
  }, [showLineNumbers, value, syncLineLayout])

  useEffect(() => {
    if (!showLineNumbers) return
    const textarea = ref.current
    if (!textarea || typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(() => {
      syncLineLayout()
    })
    ro.observe(textarea)
    return () => ro.disconnect()
  }, [showLineNumbers, ref, syncLineLayout])

  const updateActiveLineFromEl = (el: HTMLTextAreaElement) => {
    if (!showLineNumbers) return
    const pos = el.selectionStart ?? 0
    const lineNum = el.value.slice(0, pos).split("\n").length
    setActiveLine(lineNum)
  }

  const isCompactMenu = useSyncExternalStore(
    subscribeCompactMedia,
    getCompactMediaSnapshot,
    getCompactMediaServerSnapshot
  )
  const [menuOpen, setMenuOpen] = useState(false)
  const [mobileSub, setMobileSub] = useState<
    | { kind: "fp"; group: PulseCustomGroup }
    | { kind: "mm"; entry: Extract<InsertMenuEntry, { type: "sub" }> }
    | null
  >(null)

  const captureSelection = () => {
    const el = ref.current
    if (!el) return
    updateActiveLineFromEl(el)
    savedSelectionRef.current = {
      start: el.selectionStart ?? el.value.length,
      end: el.selectionEnd ?? el.value.length,
      value: el.value,
    }
  }

  const getSelectionRange = (el: HTMLTextAreaElement) => {
    const saved = savedSelectionRef.current
    const useSaved =
      saved !== null &&
      saved.value === el.value &&
      document.activeElement !== el
    const rawStart = useSaved
      ? saved.start
      : (el.selectionStart ?? el.value.length)
    const rawEnd = useSaved ? saved.end : (el.selectionEnd ?? el.value.length)
    const start = Math.max(0, Math.min(rawStart, el.value.length))
    const end = Math.max(start, Math.min(rawEnd, el.value.length))
    return { start, end }
  }

  const applySnippet = (snippet: TagSnippet) => {
    const el = ref.current
    if (!el) {
      onChange(
        snippet.kind === "wrap"
          ? `${value}${snippet.open}${snippet.close}`
          : `${value}${snippet.text}`
      )
      return
    }

    const { start, end } = getSelectionRange(el)
    savedSelectionRef.current = null
    const selected = el.value.slice(start, end)

    let replacement: string
    let nextStart: number
    let nextEnd: number

    if (snippet.kind === "wrap") {
      replacement = `${snippet.open}${selected}${snippet.close}`
      nextStart = start + snippet.open.length
      nextEnd = end + snippet.open.length
    } else {
      replacement = snippet.text
      const selectOffset = snippet.select
        ? replacement.indexOf(snippet.select)
        : -1
      if (snippet.select && selectOffset !== -1) {
        nextStart = start + selectOffset
        nextEnd = nextStart + snippet.select.length
      } else {
        nextStart = start + replacement.length
        nextEnd = nextStart
      }
    }

    const expectedValue = sanitizeValue(
      el.value.slice(0, start) + replacement + el.value.slice(end)
    )

    onChange(expectedValue)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(nextStart, nextEnd)
    })
  }

  const applyFormat = (tag: FormatTag) => {
    applySnippet({ kind: "wrap", open: `<${tag}>`, close: `</${tag}>` })
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.nativeEvent.isComposing) {
      if (singleLine) {
        e.preventDefault()
        return
      }
      if (newlineMode === "br") {
        e.preventDefault()
        applySnippet({ kind: "insert", text: "<br>" })
        return
      }
    }
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return
    const key = e.key.toLowerCase()
    const tag = /^[a-z]$/.test(key)
      ? FORMAT_SHORTCUTS_BY_KEY[key]
      : FORMAT_SHORTCUTS_BY_CODE[e.code]
    if (!tag || (isHytale && (tag === "st" || tag === "obf"))) return
    e.preventDefault()
    applyFormat(tag)
  }

  const handleCopyAll = async () => {
    if (!value) return
    try {
      await copyTextToClipboard(value)
      toast.add({ type: "success", description: tGenerator("copied") })
    } catch {
      toast.add({
        type: "error",
        description: tUi("pulseMinimessageInput.failedToCopy"),
      })
    }
  }

  const handleMenuOpenChange = (next: boolean) => {
    setMenuOpen(next)
    if (!next) setMobileSub(null)
  }

  const selectFormatAndClose = (tag: FormatTag) => {
    restoreTextareaFocusRef.current = true
    setMenuOpen(false)
    setMobileSub(null)
    applyFormat(tag)
  }

  const selectSnippetAndClose = (snippet: TagSnippet) => {
    restoreTextareaFocusRef.current = true
    setMenuOpen(false)
    setMobileSub(null)
    applySnippet(snippet)
  }

  const resolveFinalFocus = () => {
    if (!restoreTextareaFocusRef.current) return true
    restoreTextareaFocusRef.current = false
    return ref.current
  }

  return (
    <Field>
      {label && <FieldLabel>{label}</FieldLabel>}

      <InputGroup>
        <div className="flex w-full min-w-0 items-stretch">
          {showLineNumbers && (
            <div
              ref={gutterRef}
              aria-hidden="true"
              style={
                gutterHeight !== null
                  ? { height: `${gutterHeight}px` }
                  : undefined
              }
              className={`w-9 shrink-0 overflow-hidden border-r border-border/50 bg-muted/25 py-2.5 text-right font-mono text-xs leading-6 text-muted-foreground/50 select-none ${
                rows >= 4 ? "h-40" : "h-32"
              }`}
            >
              {lines.map((_, idx) => (
                <div
                  key={idx}
                  style={
                    lineHeights[idx]
                      ? { height: `${lineHeights[idx]}px` }
                      : undefined
                  }
                  className={
                    activeLine === idx + 1
                      ? "pr-2 font-medium text-foreground"
                      : "pr-2"
                  }
                >
                  {idx + 1}
                </div>
              ))}
            </div>
          )}

          <div className="relative min-w-0 flex-1">
            {showLineNumbers && (
              <div
                ref={mirrorRef}
                aria-hidden="true"
                className="pointer-events-none invisible absolute inset-x-0 top-0 overflow-hidden px-3 py-2.5 text-sm leading-6 break-words whitespace-pre-wrap"
              >
                {lines.map((line, idx) => (
                  <div key={idx}>{line.length > 0 ? line : "\u200B"}</div>
                ))}
              </div>
            )}

            <ContextMenu>
              <ContextMenuTrigger
                className="w-full select-text"
                render={
                  <InputGroupTextarea
                    ref={ref}
                    rows={rows}
                    value={value}
                    onChange={(e) => {
                      savedSelectionRef.current = null
                      updateActiveLineFromEl(e.target)
                      onChange(sanitizeValue(e.target.value))
                    }}
                    onScroll={(e) => {
                      if (gutterRef.current) {
                        gutterRef.current.scrollTop = e.currentTarget.scrollTop
                      }
                    }}
                    onKeyDown={handleKeyDown}
                    onSelect={captureSelection}
                    onKeyUp={captureSelection}
                    onMouseUp={captureSelection}
                    onTouchEnd={captureSelection}
                    placeholder={effectivePlaceholder}
                    style={
                      {
                        fieldSizing: "fixed",
                      } as React.CSSProperties
                    }
                    className={
                      singleLine
                        ? "block h-11 min-h-11 max-h-11 w-full flex-none resize-none overflow-x-auto overflow-y-hidden px-3 py-2.5 text-sm leading-6 whitespace-nowrap select-text"
                        : `block w-full flex-none resize-y overflow-y-auto px-3 py-2.5 text-sm leading-6 select-text min-h-[104px] max-h-[480px] ${
                            rows >= 4 ? "h-40" : "h-32"
                          }`
                    }
                  />
                }
              />

          <ContextMenuContent className="max-h-80">
            <ContextMenuItem onClick={cut}>
              {t("cut")}
              <ContextMenuShortcut>
                <KbdGroup>
                  <Kbd>⌃</Kbd>
                  <Kbd>X</Kbd>
                </KbdGroup>
              </ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuItem onClick={copy}>
              {t("copy")}
              <ContextMenuShortcut>
                <KbdGroup>
                  <Kbd>⌃</Kbd>
                  <Kbd>C</Kbd>
                </KbdGroup>
              </ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuItem onClick={paste}>
              {t("paste")}
              <ContextMenuShortcut>
                <KbdGroup>
                  <Kbd>⌃</Kbd>
                  <Kbd>V</Kbd>
                </KbdGroup>
              </ContextMenuShortcut>
            </ContextMenuItem>

            <ContextMenuSeparator />

            <ContextMenuSub>
              <ContextMenuSubTrigger className="gap-1.5">
                <Sparkles className="size-3.5 text-primary" />
                FlectonePulse
              </ContextMenuSubTrigger>
              <ContextMenuSubContent className="max-h-80 min-w-60 shadow-lg">
                {FLECTONE_PULSE_TAG_GROUPS.map((group, gi) => (
                  <Fragment key={group.id}>
                    {gi > 0 && <ContextMenuSeparator />}
                    <ContextMenuSub>
                      <ContextMenuSubTrigger>{group.label}</ContextMenuSubTrigger>
                      <ContextMenuSubContent className="max-h-75 min-w-60 shadow-lg">
                        <ContextMenuGroup>
                          {group.items.map((item) => (
                            <ContextMenuItem
                              key={item.id}
                              onClick={() => applySnippet(item.snippet)}
                            >
                              {item.swatch && (
                                <span
                                  className="size-3 shrink-0 rounded-xs border border-foreground/20"
                                  style={{ backgroundColor: item.swatch }}
                                />
                              )}
                              <span className="truncate">{item.label}</span>
                              <ContextMenuShortcut className="font-mono tracking-normal">
                                {item.hint}
                              </ContextMenuShortcut>
                            </ContextMenuItem>
                          ))}
                        </ContextMenuGroup>
                      </ContextMenuSubContent>
                    </ContextMenuSub>
                  </Fragment>
                ))}
              </ContextMenuSubContent>
            </ContextMenuSub>

            <ContextMenuSub>
              <ContextMenuSubTrigger>{t("formatting")}</ContextMenuSubTrigger>
              <ContextMenuSubContent className="max-h-75">
                <ContextMenuGroup>
                  <ContextMenuItem
                    className="font-bold"
                    onClick={() => applyFormat("bold")}
                  >
                    <b className="text-foreground">{t("bold")}</b>
                    <ContextMenuShortcut className="font-normal">
                      <KbdGroup>
                        <Kbd>⌃</Kbd>
                        <Kbd>B</Kbd>
                      </KbdGroup>
                    </ContextMenuShortcut>
                  </ContextMenuItem>
                  <ContextMenuItem onClick={() => applyFormat("i")}>
                    <i>{t("italic")}</i>
                    <ContextMenuShortcut>
                      <KbdGroup>
                        <Kbd>⌃</Kbd>
                        <Kbd>I</Kbd>
                      </KbdGroup>
                    </ContextMenuShortcut>
                  </ContextMenuItem>
                  <ContextMenuItem onClick={() => applyFormat("u")}>
                    <b className="font-normal text-foreground underline">
                      {t("underline")}
                    </b>
                    <ContextMenuShortcut className="no-underline!">
                      <KbdGroup>
                        <Kbd>⌃</Kbd>
                        <Kbd>U</Kbd>
                      </KbdGroup>
                    </ContextMenuShortcut>
                  </ContextMenuItem>
                  {!isHytale && (
                    <>
                      <ContextMenuItem onClick={() => applyFormat("st")}>
                        <b className="font-normal text-foreground line-through">
                          {t("strikethrough")}
                        </b>
                      </ContextMenuItem>
                      <ContextMenuItem
                        className="group"
                        onClick={() => applyFormat("obf")}
                      >
                        <span className="group-hover:hidden group-data-highlighted:hidden">
                          {t("magic")}
                        </span>
                        <span className="hidden group-hover:flex group-data-highlighted:inline">
                          <MiniMessageText
                            text={`<obf>${t("magic")}</obf>`}
                            interactive={false}
                          />
                        </span>
                        <ContextMenuShortcut className="no-underline!">
                          <KbdGroup>
                            <Kbd>⌃</Kbd>
                            <Kbd>M</Kbd>
                          </KbdGroup>
                        </ContextMenuShortcut>
                      </ContextMenuItem>
                    </>
                  )}
                </ContextMenuGroup>
              </ContextMenuSubContent>
            </ContextMenuSub>

            <ContextMenuSub>
              <ContextMenuSubTrigger>{t("insert")}</ContextMenuSubTrigger>
              <ContextMenuSubContent className="max-h-75 min-w-56 shadow-lg">
                {insertTagGroups.map((group, groupIndex) => (
                  <Fragment key={groupIndex}>
                    {groupIndex > 0 && <ContextMenuSeparator />}
                    <ContextMenuGroup>
                      {group.map((entry) =>
                        entry.type === "sub" ? (
                          <ContextMenuSub key={entry.labelKey}>
                            <ContextMenuSubTrigger>
                              {t(`Insert.${entry.labelKey}`)}
                            </ContextMenuSubTrigger>
                            <ContextMenuSubContent className="max-h-75 min-w-56 shadow-lg">
                              <ContextMenuGroup>
                                {entry.items.map((item) => (
                                  <ContextMenuItem
                                    key={item.labelKey}
                                    onClick={() => applySnippet(item.snippet)}
                                  >
                                    {item.color && (
                                      <span
                                        className="size-3 shrink-0 rounded-xs border border-foreground/20"
                                        style={{ backgroundColor: item.color }}
                                      />
                                    )}
                                    {t(`Insert.${item.labelKey}`)}
                                    {item.hint && (
                                      <ContextMenuShortcut className="font-mono tracking-normal">
                                        {item.hint}
                                      </ContextMenuShortcut>
                                    )}
                                  </ContextMenuItem>
                                ))}
                              </ContextMenuGroup>
                            </ContextMenuSubContent>
                          </ContextMenuSub>
                        ) : (
                          <ContextMenuItem
                            key={entry.labelKey}
                            onClick={() => applySnippet(entry.snippet)}
                          >
                            {entry.color && (
                              <span
                                className="size-3 shrink-0 rounded-xs border border-foreground/20"
                                style={{ backgroundColor: entry.color }}
                              />
                            )}
                            {t(`Insert.${entry.labelKey}`)}
                            {entry.hint && (
                              <ContextMenuShortcut className="font-mono tracking-normal">
                                {entry.hint}
                              </ContextMenuShortcut>
                            )}
                          </ContextMenuItem>
                        )
                      )}
                    </ContextMenuGroup>
                  </Fragment>
                ))}
              </ContextMenuSubContent>
            </ContextMenuSub>
          </ContextMenuContent>
        </ContextMenu>
          </div>
        </div>

        <InputGroupAddon
          align="block-end"
          className="justify-between gap-1 px-2 pt-1 pb-2"
        >
          <div className="flex items-center gap-1">
            <DropdownMenu
              open={!isCompactMenu && menuOpen}
              onOpenChange={handleMenuOpenChange}
            >
              <DropdownMenuTrigger
                render={
                  <InputGroupButton
                    size="icon-xs"
                    className="size-7 sm:size-6"
                    aria-label={t("insert")}
                    onPointerDown={captureSelection}
                  />
                }
              >
                <Plus />
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="start"
                className="max-h-80 w-60"
                finalFocus={resolveFinalFocus}
              >
                <DropdownMenuGroup>
                  {FLECTONE_PULSE_TAG_GROUPS.map((group) => (
                    <DropdownMenuSub key={group.id}>
                      <DropdownMenuSubTrigger className="gap-1.5">
                        <Sparkles className="size-3.5 text-primary" />
                        <span className="truncate">{group.label}</span>
                      </DropdownMenuSubTrigger>
                      <DropdownMenuSubContent className="max-h-75 min-w-60">
                        <DropdownMenuGroup>
                          {group.items.map((item) => (
                            <DropdownMenuItem
                              key={item.id}
                              onClick={() => selectSnippetAndClose(item.snippet)}
                            >
                              {item.swatch && (
                                <span
                                  className="size-3 shrink-0 rounded-xs border border-foreground/20"
                                  style={{ backgroundColor: item.swatch }}
                                />
                              )}
                              <span className="truncate">{item.label}</span>
                              <DropdownMenuShortcut className="font-mono tracking-normal">
                                {item.hint}
                              </DropdownMenuShortcut>
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuGroup>
                      </DropdownMenuSubContent>
                    </DropdownMenuSub>
                  ))}
                </DropdownMenuGroup>

                <DropdownMenuSeparator />

                <DropdownMenuGroup>
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                      {t("formatting")}
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent className="max-h-75 min-w-48">
                      <DropdownMenuGroup>
                        <DropdownMenuItem
                          className="font-bold"
                          onClick={() => selectFormatAndClose("bold")}
                        >
                          <b className="text-foreground">{t("bold")}</b>
                          <DropdownMenuShortcut className="font-normal">
                            <KbdGroup>
                              <Kbd>⌃</Kbd>
                              <Kbd>B</Kbd>
                            </KbdGroup>
                          </DropdownMenuShortcut>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => selectFormatAndClose("i")}
                        >
                          <i>{t("italic")}</i>
                          <DropdownMenuShortcut>
                            <KbdGroup>
                              <Kbd>⌃</Kbd>
                              <Kbd>I</Kbd>
                            </KbdGroup>
                          </DropdownMenuShortcut>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => selectFormatAndClose("u")}
                        >
                          <b className="font-normal text-foreground underline">
                            {t("underline")}
                          </b>
                          <DropdownMenuShortcut className="no-underline!">
                            <KbdGroup>
                              <Kbd>⌃</Kbd>
                              <Kbd>U</Kbd>
                            </KbdGroup>
                          </DropdownMenuShortcut>
                        </DropdownMenuItem>
                        {!isHytale && (
                          <>
                            <DropdownMenuItem
                              onClick={() => selectFormatAndClose("st")}
                            >
                              <b className="font-normal text-foreground line-through">
                                {t("strikethrough")}
                              </b>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="group"
                              onClick={() => selectFormatAndClose("obf")}
                            >
                              <span className="group-hover:hidden group-data-highlighted:hidden">
                                {t("magic")}
                              </span>
                              <span className="hidden group-hover:flex group-data-highlighted:inline">
                                <MiniMessageText
                                  text={`<obf>${t("magic")}</obf>`}
                                  interactive={false}
                                />
                              </span>
                              <DropdownMenuShortcut className="no-underline!">
                                <KbdGroup>
                                  <Kbd>⌃</Kbd>
                                  <Kbd>M</Kbd>
                                </KbdGroup>
                              </DropdownMenuShortcut>
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuGroup>
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                </DropdownMenuGroup>

                <DropdownMenuSeparator />

                {insertTagGroups.map((group, groupIndex) => (
                  <Fragment key={groupIndex}>
                    {groupIndex > 0 && <DropdownMenuSeparator />}
                    <DropdownMenuGroup>
                      {group.map((entry) =>
                        entry.type === "sub" ? (
                          <DropdownMenuSub key={entry.labelKey}>
                            <DropdownMenuSubTrigger>
                              {t(`Insert.${entry.labelKey}`)}
                            </DropdownMenuSubTrigger>
                            <DropdownMenuSubContent className="max-h-75 min-w-56">
                              <DropdownMenuGroup>
                                {entry.items.map((item) => (
                                  <DropdownMenuItem
                                    key={item.labelKey}
                                    onClick={() =>
                                      selectSnippetAndClose(item.snippet)
                                    }
                                  >
                                    {item.color && (
                                      <span
                                        className="size-3 shrink-0 rounded-xs border border-foreground/20"
                                        style={{ backgroundColor: item.color }}
                                      />
                                    )}
                                    {t(`Insert.${item.labelKey}`)}
                                    {item.hint && (
                                      <DropdownMenuShortcut className="font-mono tracking-normal">
                                        {item.hint}
                                      </DropdownMenuShortcut>
                                    )}
                                  </DropdownMenuItem>
                                ))}
                              </DropdownMenuGroup>
                            </DropdownMenuSubContent>
                          </DropdownMenuSub>
                        ) : (
                          <DropdownMenuItem
                            key={entry.labelKey}
                            onClick={() => selectSnippetAndClose(entry.snippet)}
                          >
                            {entry.color && (
                              <span
                                className="size-3 shrink-0 rounded-xs border border-foreground/20"
                                style={{ backgroundColor: entry.color }}
                              />
                            )}
                            {t(`Insert.${entry.labelKey}`)}
                            {entry.hint && (
                              <DropdownMenuShortcut className="font-mono tracking-normal">
                                {entry.hint}
                              </DropdownMenuShortcut>
                            )}
                          </DropdownMenuItem>
                        )
                      )}
                    </DropdownMenuGroup>
                  </Fragment>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="flex items-center gap-1">
            <InputGroupButton
              onClick={handleCopyAll}
              disabled={!value}
              size="icon-xs"
              className="size-7 sm:size-6"
              aria-label={t("copy")}
            >
              <Copy />
            </InputGroupButton>
            <InputGroupButton
              onClick={() => onChange("")}
              disabled={!value}
              size="icon-xs"
              className="size-7 sm:size-6"
              aria-label={tUi("pulseMinimessageInput.clear")}
            >
              <Eraser />
            </InputGroupButton>
          </div>
        </InputGroupAddon>
      </InputGroup>

      <Sheet open={isCompactMenu && menuOpen} onOpenChange={handleMenuOpenChange}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          finalFocus={resolveFinalFocus}
          className="max-h-[80dvh] gap-0 rounded-t-2xl p-0"
        >
          <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-muted-foreground/30" />
          <div className="flex items-center justify-between gap-2 border-b px-3 py-2.5">
            {mobileSub ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="-ml-1.5 gap-1 px-2 text-sm font-medium"
                onClick={() => setMobileSub(null)}
              >
                <ChevronLeft className="size-4" />
                <span>{tGenerator("back")}</span>
              </Button>
            ) : (
              <SheetTitle className="px-1 text-base font-medium">
                {t("insert")}
              </SheetTitle>
            )}
            {mobileSub && (
              <SheetTitle className="truncate text-sm font-medium">
                {mobileSub.kind === "fp"
                  ? mobileSub.group.label
                  : t(`Insert.${mobileSub.entry.labelKey}`)}
              </SheetTitle>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={tGenerator("close")}
              onClick={() => handleMenuOpenChange(false)}
            >
              <X className="size-4" />
            </Button>
          </div>

          <div className="overflow-y-auto px-3 pt-3 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
            {mobileSub?.kind === "fp" ? (
              <div className="flex flex-col gap-1">
                {mobileSub.group.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectSnippetAndClose(item.snippet)}
                    className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors active:bg-accent"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      {item.swatch && (
                        <span
                          className="size-3.5 shrink-0 rounded-xs border border-foreground/20"
                          style={{ backgroundColor: item.swatch }}
                        />
                      )}
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="shrink-0 font-mono text-xs text-muted-foreground">
                      {item.hint}
                    </span>
                  </button>
                ))}
              </div>
            ) : mobileSub?.kind === "mm" ? (
              <div className="flex flex-col gap-1">
                {mobileSub.entry.items.map((item) => (
                  <button
                    key={item.labelKey}
                    type="button"
                    onClick={() => selectSnippetAndClose(item.snippet)}
                    className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors active:bg-accent"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      {item.color && (
                        <span
                          className="size-3.5 shrink-0 rounded-xs border border-foreground/20"
                          style={{ backgroundColor: item.color }}
                        />
                      )}
                      <span className="truncate">
                        {t(`Insert.${item.labelKey}`)}
                      </span>
                    </span>
                    {item.hint && (
                      <span className="shrink-0 font-mono text-xs text-muted-foreground">
                        {item.hint}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-2">
                  <span className="px-1 text-xs font-medium text-muted-foreground">
                    {t("formatting")}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {formatOptions.map((opt) => (
                      <button
                        key={opt.tag}
                        type="button"
                        onClick={() => selectFormatAndClose(opt.tag)}
                        className="flex min-h-9 items-center rounded-lg border border-border/60 bg-background/50 px-3 py-1.5 text-sm transition-colors active:bg-accent"
                      >
                        <span
                          className={
                            opt.tag === "bold"
                              ? "font-bold"
                              : opt.tag === "i"
                                ? "italic"
                                : opt.tag === "u"
                                  ? "underline"
                                  : opt.tag === "st"
                                    ? "line-through"
                                    : undefined
                          }
                        >
                          {t(opt.labelKey)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="h-px bg-border" />

                <div className="flex flex-col gap-1">
                  <span className="px-1 text-xs font-medium text-muted-foreground">
                    FlectonePulse
                  </span>
                  {FLECTONE_PULSE_TAG_GROUPS.map((group) => (
                    <button
                      key={group.id}
                      type="button"
                      onClick={() => setMobileSub({ kind: "fp", group })}
                      className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors active:bg-accent"
                    >
                      <span className="flex items-center gap-2">
                        <Sparkles className="size-4 text-primary" />
                        <span>{group.label}</span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                    </button>
                  ))}
                </div>

                <div className="h-px bg-border" />

                <div className="flex flex-col gap-1">
                  {insertTagGroups.map((group, gi) => (
                    <Fragment key={gi}>
                      {gi > 0 && <div className="my-1.5 h-px bg-border" />}
                      {group.map((entry) =>
                        entry.type === "sub" ? (
                          <button
                            key={entry.labelKey}
                            type="button"
                            onClick={() => setMobileSub({ kind: "mm", entry })}
                            className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors active:bg-accent"
                          >
                            <span>{t(`Insert.${entry.labelKey}`)}</span>
                            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                          </button>
                        ) : (
                          <button
                            key={entry.labelKey}
                            type="button"
                            onClick={() => selectSnippetAndClose(entry.snippet)}
                            className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors active:bg-accent"
                          >
                            <span>{t(`Insert.${entry.labelKey}`)}</span>
                            {entry.hint && (
                              <span className="shrink-0 font-mono text-xs text-muted-foreground">
                                {entry.hint}
                              </span>
                            )}
                          </button>
                        )
                      )}
                    </Fragment>
                  ))}
                </div>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </Field>
  )
}
