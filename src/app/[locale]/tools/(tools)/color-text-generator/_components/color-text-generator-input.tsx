import { Fragment, type KeyboardEvent, useRef } from "react"
import { useTranslations } from "next-intl"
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
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import MiniMessageText from "./mini-message-text"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group"
import { Field, FieldDescription } from "@/components/ui/field"
import { useClipboard } from "@/hooks/use-clipboard"
import { Copy, Eraser, Plus, Settings } from "lucide-react"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { toast } from "@/components/ui/toast"
import {
  INSERT_TAG_GROUPS,
  LEGACY_INSERT_TAG_GROUPS,
  type TagSnippet,
} from "./mini-message-tags"
import ColorTextGeneratorInsertMenu, {
  type FormatTag,
} from "./color-text-generator-insert-menu"
import type { TextFormat } from "./legacy-format"
import { SPRITE_VERSIONS, type SpriteVersion } from "@/lib/minecraft-sprites"

const LEGACY_FORMAT_CODES: Record<FormatTag, string> = {
  bold: "&l",
  i: "&o",
  u: "&n",
  st: "&m",
  obf: "&k",
}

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

interface ColorTextGeneratorInputProps {
  value: string
  onChange: (value: string) => void
  format: TextFormat
  onFormatChange: (format: TextFormat) => void
  spriteVersion: SpriteVersion
  onSpriteVersionChange: (version: SpriteVersion) => void
}

export default function ColorTextGeneratorInput({
  value,
  onChange,
  format,
  onFormatChange,
  spriteVersion,
  onSpriteVersionChange,
}: ColorTextGeneratorInputProps) {
  const t = useTranslations("FlectoneTools.ColorTextGenerator.ContextMenu")
  const tFormat = useTranslations("FlectoneTools.ColorTextGenerator.Format")
  const tGenerator = useTranslations("FlectoneTools.ColorTextGenerator")
  const { ref, copy, cut, paste } = useClipboard()
  const savedSelectionRef = useRef<{
    start: number
    end: number
    value: string
  } | null>(null)

  const captureSelection = () => {
    const el = ref.current
    if (!el) return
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

  const handleCopyAll = async () => {
    if (!value) return

    try {
      await navigator.clipboard.writeText(value)
      toast.add({
        type: "success",
        description: tGenerator("copied"),
      })
    } catch (err) {
      console.error(err)
    }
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
    let nextSelectionStart: number
    let nextSelectionEnd: number

    if (snippet.kind === "wrap") {
      replacement = `${snippet.open}${selected}${snippet.close}`
      nextSelectionStart = start + snippet.open.length
      nextSelectionEnd = end + snippet.open.length
    } else {
      replacement = snippet.text
      const selectOffset = snippet.select
        ? replacement.indexOf(snippet.select)
        : -1

      if (snippet.select && selectOffset !== -1) {
        nextSelectionStart = start + selectOffset
        nextSelectionEnd = nextSelectionStart + snippet.select.length
      } else {
        nextSelectionStart = start + replacement.length
        nextSelectionEnd = nextSelectionStart
      }
    }

    const expectedValue =
      el.value.slice(0, start) + replacement + el.value.slice(end)

    el.focus()
    el.setSelectionRange(start, end)

    const inserted =
      document.activeElement === el &&
      typeof document.execCommand === "function" &&
      document.execCommand("insertText", false, replacement) &&
      el.value === expectedValue

    if (inserted) {
      el.setSelectionRange(nextSelectionStart, nextSelectionEnd)
      requestAnimationFrame(() => {
        el.focus()
        el.setSelectionRange(nextSelectionStart, nextSelectionEnd)
      })
      return
    }

    onChange(expectedValue)

    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(nextSelectionStart, nextSelectionEnd)
    })
  }

  const applyFormat = (tag: FormatTag) => {
    if (format === "legacy") {
      const code = LEGACY_FORMAT_CODES[tag]
      const el = ref.current
      const range = el ? getSelectionRange(el) : null
      const hasSelection = range !== null && range.end > range.start

      if (hasSelection) {
        applySnippet({
          kind: "wrap",
          open: code,
          close: "&r",
        })
      } else {
        applySnippet({
          kind: "insert",
          text: code,
        })
      }
      return
    }

    applySnippet({
      kind: "wrap",
      open: `<${tag}>`,
      close: `</${tag}>`,
    })
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return

    const key = e.key.toLowerCase()
    const tag = /^[a-z]$/.test(key)
      ? FORMAT_SHORTCUTS_BY_KEY[key]
      : FORMAT_SHORTCUTS_BY_CODE[e.code]

    if (!tag) return

    e.preventDefault()
    applyFormat(tag)
  }

  const insertTagGroups =
    format === "legacy" ? LEGACY_INSERT_TAG_GROUPS : INSERT_TAG_GROUPS

  return (
    <Field>
      <InputGroup>
        <ContextMenu>
          <ContextMenuTrigger
            className="w-full select-text"
            render={
              <InputGroupTextarea
                ref={ref}
                value={value}
                onChange={(e) => {
                  savedSelectionRef.current = null
                  onChange(e.target.value)
                }}
                onKeyDown={handleKeyDown}
                onSelect={captureSelection}
                onKeyUp={captureSelection}
                onMouseUp={captureSelection}
                onTouchEnd={captureSelection}
                placeholder={tGenerator("placeholder")}
                className="flex max-h-75 min-h-30 w-full resize-none overflow-auto select-text"
              />
            }
          />
          <ContextMenuContent className="max-h-75">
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
              <ContextMenuSubTrigger>{t("formatting")}</ContextMenuSubTrigger>
              <ContextMenuSubContent className="max-h-75">
                <ContextMenuGroup>
                  <ContextMenuItem
                    className={"font-bold"}
                    onClick={() => applyFormat("bold")}
                  >
                    <b className={"text-foreground"}>{t("bold")}</b>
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
                    <b className={"font-normal text-foreground underline"}>
                      {t("underline")}
                    </b>
                    <ContextMenuShortcut className="no-underline!">
                      <KbdGroup>
                        <Kbd>⌃</Kbd>
                        <Kbd>U</Kbd>
                      </KbdGroup>
                    </ContextMenuShortcut>
                  </ContextMenuItem>
                  <ContextMenuItem onClick={() => applyFormat("st")}>
                    <b className={"font-normal text-foreground line-through"}>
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
                                      <ContextMenuShortcut className="tracking-normal">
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
                              <ContextMenuShortcut className="tracking-normal">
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
        <InputGroupAddon
          align="block-end"
          className="justify-between gap-1 px-2 pt-1 pb-2"
        >
          <ColorTextGeneratorInsertMenu
            insertTagGroups={insertTagGroups}
            textareaRef={ref}
            onCaptureSelection={captureSelection}
            onApplyFormat={applyFormat}
            onApplySnippet={applySnippet}
          />
          <div className="flex items-center gap-1">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <InputGroupButton
                    size="icon-xs"
                    className="size-8 sm:size-6"
                    aria-label={tGenerator("settings")}
                    title={tGenerator("settings")}
                  />
                }
              >
                <Settings />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="max-h-75 w-56">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>
                    {tGenerator("settings")}
                  </DropdownMenuLabel>
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                      <span>{tFormat("label")}</span>
                      <span className="font-mono text-xs text-muted-foreground">
                        {format === "minimessage" ? "MiniMessage" : "Legacy"}
                      </span>
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent className="max-h-75 w-44">
                      <DropdownMenuRadioGroup
                        value={format}
                        onValueChange={(next) =>
                          onFormatChange(next as TextFormat)
                        }
                      >
                        <DropdownMenuRadioItem
                          value="minimessage"
                          className="cursor-pointer"
                        >
                          {tFormat("minimessage")}
                        </DropdownMenuRadioItem>
                        <DropdownMenuRadioItem
                          value="legacy"
                          className="cursor-pointer"
                        >
                          {tFormat("legacy")}
                        </DropdownMenuRadioItem>
                      </DropdownMenuRadioGroup>
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                      <span>{tFormat("spriteVersion")}</span>
                      <span className="font-mono text-xs text-muted-foreground">
                        {spriteVersion}
                      </span>
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent className="max-h-75 w-36">
                      <DropdownMenuRadioGroup
                        value={spriteVersion}
                        onValueChange={(next) =>
                          onSpriteVersionChange(next as SpriteVersion)
                        }
                      >
                        {SPRITE_VERSIONS.map((version) => (
                          <DropdownMenuRadioItem
                            key={version}
                            value={version}
                            className="cursor-pointer font-mono text-xs"
                          >
                            {version}
                          </DropdownMenuRadioItem>
                        ))}
                      </DropdownMenuRadioGroup>
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <InputGroupButton
              onClick={handleCopyAll}
              disabled={!value}
              size="icon-xs"
              className="size-8 sm:size-6"
              aria-label={t("copy")}
              title={t("copy")}
            >
              <Copy />
            </InputGroupButton>
            <InputGroupButton
              onClick={() => onChange("")}
              size="icon-xs"
              className="size-8 sm:size-6"
            >
              <Eraser />
            </InputGroupButton>
          </div>
        </InputGroupAddon>
      </InputGroup>
      <FieldDescription className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="hidden items-center gap-1.5 sm:inline-flex">
          <Kbd>{tGenerator("contextMenuKey")}</Kbd>
          <span>{tGenerator("contextMenuHint")}</span>
        </span>
        <span className="inline-flex items-center gap-1.5 sm:hidden">
          <Kbd>
            <Plus className="size-3" />
          </Kbd>
          <span>{tGenerator("mobileMenuHint")}</span>
        </span>
      </FieldDescription>
    </Field>
  )
}
