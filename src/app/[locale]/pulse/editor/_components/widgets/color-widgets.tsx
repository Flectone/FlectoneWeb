"use client"

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import {
  Bold,
  Italic,
  Underline,
} from "lucide-react"
import { HexAlphaColorPicker, HexColorPicker } from "react-colorful"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import { cn } from "@/lib/utils"
import {
  formatAnsiReadable,
  miniMessageToAnsi,
  parseAnsiStyle,
  styleToAnsi,
  styleToMiniMessage,
} from "../../_lib/ansi-minimessage"
import { useEditorI18n } from "../../_lib/editor-i18n"

const COLOR_PICKER_PRESETS = [
  "#000000",
  "#1E1E1E",
  "#3B82F6",
  "#6BB6FF",
  "#98FB98",
  "#FFB74D",
  "#FF7171",
  "#FFFFFF",
]

const COLOR_PICKER_ALPHA_PRESETS = [
  { hex: "#00000000", exact: true },
  { hex: "#00000040", exact: true },
  { hex: "#1E1E1E", exact: false },
  { hex: "#3B82F6", exact: false },
  { hex: "#6BB6FF", exact: false },
  { hex: "#98FB98", exact: false },
  { hex: "#FFB74D", exact: false },
  { hex: "#FF7171", exact: false },
] as const

const CHECKERBOARD_BG_STYLE = {
  backgroundImage:
    "linear-gradient(45deg, rgba(128,128,128,0.35) 25%, transparent 25%), linear-gradient(-45deg, rgba(128,128,128,0.35) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(128,128,128,0.35) 75%), linear-gradient(-45deg, transparent 75%, rgba(128,128,128,0.35) 75%)",
  backgroundSize: "8px 8px",
  backgroundPosition: "0 0, 0 4px, 4px -4px, -4px 0",
} as const

function normalizeHex6(raw: string, fallback = "#000000"): string {
  const clean = raw.trim().replace(/^#/, "")
  if (/^[0-9a-fA-F]{6}$/.test(clean)) return `#${clean.toUpperCase()}`
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    const expanded = clean
      .split("")
      .map((ch) => ch + ch)
      .join("")
    return `#${expanded.toUpperCase()}`
  }
  return fallback
}

export function normalizeHex8(raw: string, fallback = "#00000040"): string {
  const clean = raw.trim().replace(/^#/, "")
  if (/^[0-9a-fA-F]{8}$/.test(clean)) return `#${clean.toUpperCase()}`
  if (/^[0-9a-fA-F]{6}$/.test(clean)) return `#${clean.toUpperCase()}FF`
  if (/^[0-9a-fA-F]{4}$/.test(clean)) {
    const expanded = clean
      .split("")
      .map((ch) => ch + ch)
      .join("")
    return `#${expanded.toUpperCase()}`
  }
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    const expanded = clean
      .split("")
      .map((ch) => ch + ch)
      .join("")
    return `#${expanded.toUpperCase()}FF`
  }
  return fallback
}

export function EditorColorPicker({
  value,
  onChange,
  ariaLabel,
  displayText,
  alpha = false,
  compact = false,
  className,
}: {
  value: string
  onChange: (hex: string) => void
  ariaLabel?: string
  displayText?: string
  alpha?: boolean
  compact?: boolean
  className?: string
}) {
  const { t } = useEditorI18n()
  const effectiveAriaLabel = ariaLabel ?? t("colorWidgets.pickColor")
  const normalize = (raw: string, fb: string) =>
    alpha ? normalizeHex8(raw, fb) : normalizeHex6(raw, fb)
  const safeExternal = normalize(value, alpha ? "#00000040" : "#000000")
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(safeExternal)
  const [hexInput, setHexInput] = useState(safeExternal)
  const throttleTimerRef = useRef<number | null>(null)
  const pendingHexRef = useRef<string | null>(null)

  const activeHex = open ? draft : safeExternal
  const activeAlphaPct = alpha
    ? Math.round((parseInt(activeHex.slice(7, 9), 16) / 255) * 100)
    : 100

  useEffect(() => {
    return () => {
      if (throttleTimerRef.current !== null) {
        window.clearTimeout(throttleTimerRef.current)
      }
    }
  }, [])

  const flushCommit = (hex: string) => {
    if (throttleTimerRef.current !== null) {
      window.clearTimeout(throttleTimerRef.current)
      throttleTimerRef.current = null
    }
    pendingHexRef.current = null
    const upper = normalize(hex, safeExternal)
    onChange(upper)
  }

  const scheduleCommit = (hex: string) => {
    const upper = normalize(hex, safeExternal)
    setDraft(upper)
    setHexInput(upper)
    pendingHexRef.current = upper
    if (throttleTimerRef.current === null) {
      throttleTimerRef.current = window.setTimeout(() => {
        throttleTimerRef.current = null
        if (pendingHexRef.current) {
          const toCommit = pendingHexRef.current
          pendingHexRef.current = null
          onChange(toCommit)
        }
      }, 45)
    }
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setDraft(safeExternal)
      setHexInput(safeExternal)
    } else if (pendingHexRef.current) {
      flushCommit(pendingHexRef.current)
    }
    setOpen(nextOpen)
  }

  const handleHexTextChange = (raw: string) => {
    const cleaned = raw.startsWith("#") ? raw : `#${raw}`
    setHexInput(cleaned.toUpperCase())
    const validPattern = alpha
      ? /^#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})$/
      : /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/
    if (validPattern.test(cleaned)) {
      const normalized = normalize(cleaned, safeExternal)
      setDraft(normalized)
      flushCommit(normalized)
    }
  }

  return (
    <DropdownMenu open={open} onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger
        render={
          compact ? (
            <button
              type="button"
              aria-label={effectiveAriaLabel}
              className={cn(
                "relative flex size-5 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xs ring-1 ring-foreground/20 transition hover:ring-primary/60",
                className
              )}
              style={alpha ? CHECKERBOARD_BG_STYLE : { backgroundColor: activeHex }}
            >
              {alpha && (
                <span
                  className="absolute inset-0"
                  style={{ backgroundColor: activeHex }}
                />
              )}
            </button>
          ) : (
            <Button
              type="button"
              variant="outline"
              aria-label={effectiveAriaLabel}
              className={cn(
                "h-9 w-full justify-start gap-2.5 px-2.5 font-normal",
                className
              )}
            >
              <span
                className="relative size-4.5 shrink-0 overflow-hidden rounded-xs ring-1 ring-foreground/20"
                style={alpha ? CHECKERBOARD_BG_STYLE : { backgroundColor: activeHex }}
              >
                {alpha && (
                  <span
                    className="absolute inset-0"
                    style={{ backgroundColor: activeHex }}
                  />
                )}
              </span>
              <span className="truncate font-mono text-sm text-foreground">
                {displayText ?? activeHex}
              </span>
              {alpha && (
                <span className="ms-auto shrink-0 font-mono text-xs text-muted-foreground">
                  {activeAlphaPct}%
                </span>
              )}
            </Button>
          )
        }
      />
      <DropdownMenuContent
        align="start"
        className="w-fit min-w-0 space-y-3 p-3"
        onPointerUp={() => {
          if (pendingHexRef.current) {
            flushCommit(pendingHexRef.current)
          }
        }}
      >
        <div className="fp-color-picker">
          {alpha ? (
            <HexAlphaColorPicker
              color={activeHex}
              onChange={scheduleCommit}
              style={{ width: "216px", height: "198px" }}
            />
          ) : (
            <HexColorPicker
              color={activeHex}
              onChange={scheduleCommit}
              style={{ width: "216px", height: "172px" }}
            />
          )}
        </div>

        <div className="grid grid-cols-8 gap-1.5">
          {alpha
            ? COLOR_PICKER_ALPHA_PRESETS.map((item) => {
                const curAlpha = activeHex.slice(7, 9)
                const resolvedPreset = item.exact
                  ? item.hex
                  : `${item.hex}${curAlpha === "00" ? "40" : curAlpha}`
                const isSelected = activeHex === resolvedPreset
                const isFullyTransparent = item.hex === "#00000000"
                return (
                  <button
                    key={item.hex}
                    type="button"
                    aria-label={
                      isFullyTransparent
                        ? t("colorWidgets.transparentBackground")
                        : t("colorWidgets.color2", { resolvedPreset })
                    }
                    onClick={() => {
                      setDraft(resolvedPreset)
                      setHexInput(resolvedPreset)
                      flushCommit(resolvedPreset)
                    }}
                    className={cn(
                      "relative size-5 cursor-pointer overflow-hidden rounded-xs ring-1 ring-foreground/20 transition hover:scale-110",
                      isSelected &&
                        "ring-2 ring-primary ring-offset-1 ring-offset-popover"
                    )}
                    style={CHECKERBOARD_BG_STYLE}
                  >
                    <span
                      className="absolute inset-0"
                      style={{ backgroundColor: item.exact ? item.hex : item.hex }}
                    />
                    {isFullyTransparent && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-[-2px] top-1/2 h-[1.5px] -translate-y-1/2 -rotate-45 bg-destructive/80"
                      />
                    )}
                  </button>
                )
              })
            : COLOR_PICKER_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  aria-label={t("colorWidgets.color", { preset })}
                  onClick={() => {
                    setDraft(preset)
                    setHexInput(preset)
                    flushCommit(preset)
                  }}
                  className={cn(
                    "size-5 cursor-pointer rounded-xs ring-1 ring-foreground/20 transition hover:scale-110",
                    activeHex === preset &&
                      "ring-2 ring-primary ring-offset-1 ring-offset-popover"
                  )}
                  style={{ backgroundColor: preset }}
                />
              ))}
        </div>

        <InputGroup className="h-8 w-[216px]">
          <InputGroupAddon>
            <InputGroupText className="font-mono text-xs">HEX</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput
            value={hexInput}
            onChange={(e) => handleHexTextChange(e.target.value)}
            maxLength={alpha ? 9 : 7}
            placeholder={alpha ? "#00000040" : "#000000"}
            className="font-mono text-xs uppercase"
          />
          {alpha && (
            <InputGroupAddon align="inline-end">
              <InputGroupText className="font-mono text-xs text-muted-foreground">
                {activeAlphaPct}%
              </InputGroupText>
            </InputGroupAddon>
          )}
        </InputGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function AnsiMiniMessageColorField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (nextAnsi: string) => void
}) {
  const { t } = useEditorI18n()
  const parsed = useMemo(() => parseAnsiStyle(value), [value])
  const canonicalMm = useMemo(() => styleToMiniMessage(parsed), [parsed])
  const [draftState, setDraftState] = useState<{
    source: string
    text: string
  }>({ source: value, text: canonicalMm })

  const mmText = draftState.source === value ? draftState.text : canonicalMm

  const commitStyle = (next: typeof parsed) => {
    const nextAnsi = styleToAnsi(next)
    setDraftState({ source: nextAnsi, text: styleToMiniMessage(next) })
    onChange(nextAnsi)
  }

  const handleMmChange = (raw: string) => {
    const converted = miniMessageToAnsi(raw)
    if (converted) {
      setDraftState({ source: converted.ansi, text: raw })
      onChange(converted.ansi)
    } else {
      setDraftState({ source: value, text: raw })
    }
  }

  return (
    <Field>
      <div className="flex items-center justify-between gap-2">
        <FieldLabel>{label}</FieldLabel>
        <span
          className="truncate font-mono text-xs text-muted-foreground"
        >
          {formatAnsiReadable(value) || "—"}
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <div className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-md border border-input bg-transparent px-2.5 shadow-xs transition-[color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 dark:bg-input/30">
          <EditorColorPicker
            compact
            ariaLabel={label}
            value={parsed.hex ?? "#FFFFFF"}
            onChange={(nextHex) => commitStyle({ ...parsed, hex: nextHex })}
          />
          <input
            type="text"
            value={mmText}
            onChange={(e) => handleMmChange(e.target.value)}
            placeholder="<#4DA6FF>"
            aria-label={t("colorWidgets.minimessageColorFor", { label })}
            className="min-w-0 flex-1 bg-transparent font-mono text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
        </div>
        <div className="flex shrink-0 items-center gap-0.5 rounded-md border border-border/70 bg-muted/30 p-0.5">
          <Button
            type="button"
            size="icon-xs"
            variant={parsed.bold ? "secondary" : "ghost"}
            aria-pressed={parsed.bold}
            aria-label={t("colorWidgets.bold")}
            onClick={() => commitStyle({ ...parsed, bold: !parsed.bold })}
          >
            <Bold className="size-3.5" />
          </Button>
          <Button
            type="button"
            size="icon-xs"
            variant={parsed.italic ? "secondary" : "ghost"}
            aria-pressed={parsed.italic}
            aria-label={t("colorWidgets.italic")}
            onClick={() => commitStyle({ ...parsed, italic: !parsed.italic })}
          >
            <Italic className="size-3.5" />
          </Button>
          <Button
            type="button"
            size="icon-xs"
            variant={parsed.underlined ? "secondary" : "ghost"}
            aria-pressed={parsed.underlined}
            aria-label={t("colorWidgets.underline")}
            onClick={() =>
              commitStyle({ ...parsed, underlined: !parsed.underlined })
            }
          >
            <Underline className="size-3.5" />
          </Button>
        </div>
      </div>
    </Field>
  )
}
