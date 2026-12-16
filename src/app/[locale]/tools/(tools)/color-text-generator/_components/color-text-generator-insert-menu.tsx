"use client"

import {
  Fragment,
  type RefObject,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import { useTranslations } from "next-intl"
import { ChevronLeft, ChevronRight, Plus, X } from "lucide-react"
import { Button } from "@/components/ui/button"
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
import { InputGroupButton } from "@/components/ui/input-group"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import MiniMessageText from "./mini-message-text"
import type {
  InsertMenuEntry,
  InsertTagLabelKey,
  TagSnippet,
} from "./mini-message-tags"

export type FormatTag = "bold" | "i" | "u" | "st" | "obf"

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

interface ColorTextGeneratorInsertMenuProps {
  insertTagGroups: InsertMenuEntry[][]
  textareaRef: RefObject<HTMLTextAreaElement | null>
  onCaptureSelection: () => void
  onApplyFormat: (tag: FormatTag) => void
  onApplySnippet: (snippet: TagSnippet) => void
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

export default function ColorTextGeneratorInsertMenu({
  insertTagGroups,
  textareaRef,
  onCaptureSelection,
  onApplyFormat,
  onApplySnippet,
}: ColorTextGeneratorInsertMenuProps) {
  const t = useTranslations("FlectoneTools.ColorTextGenerator.ContextMenu")
  const tGenerator = useTranslations("FlectoneTools.ColorTextGenerator")
  const isCompactMenu = useSyncExternalStore(
    subscribeCompactMedia,
    getCompactMediaSnapshot,
    getCompactMediaServerSnapshot
  )
  const [open, setOpen] = useState(false)
  const [activeSubKey, setActiveSubKey] = useState<InsertTagLabelKey | null>(
    null
  )
  const restoreTextareaFocusRef = useRef(false)

  const activeSub =
    activeSubKey !== null
      ? (insertTagGroups
          .flat()
          .find(
            (entry): entry is Extract<InsertMenuEntry, { type: "sub" }> =>
              entry.type === "sub" && entry.labelKey === activeSubKey
          ) ?? null)
      : null

  const handleOpenChange = (next: boolean) => {
    setOpen(next)
    if (!next) {
      setActiveSubKey(null)
    }
  }

  const handleSelectFormat = (tag: FormatTag) => {
    restoreTextareaFocusRef.current = true
    setOpen(false)
    setActiveSubKey(null)
    onApplyFormat(tag)
  }

  const handleSelectSnippet = (snippet: TagSnippet) => {
    restoreTextareaFocusRef.current = true
    setOpen(false)
    setActiveSubKey(null)
    onApplySnippet(snippet)
  }

  const resolveFinalFocus = () => {
    if (!restoreTextareaFocusRef.current) return true
    restoreTextareaFocusRef.current = false
    return textareaRef.current
  }

  const hasColorItems =
    activeSub !== null && activeSub.items.some((item) => Boolean(item.color))

  return (
    <>
      <DropdownMenu
        open={!isCompactMenu && open}
        onOpenChange={handleOpenChange}
      >
        <DropdownMenuTrigger
          render={
            <InputGroupButton
              size="icon-xs"
              className="size-8 sm:size-6"
              aria-label={t("insert")}
              title={t("insert")}
              onPointerDown={onCaptureSelection}
            />
          }
        >
          <Plus />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          className="max-h-75 w-56"
          finalFocus={resolveFinalFocus}
        >
          <DropdownMenuGroup>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>{t("formatting")}</DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="max-h-75 min-w-48">
                <DropdownMenuGroup>
                  <DropdownMenuItem
                    className="font-bold"
                    onClick={() => handleSelectFormat("bold")}
                  >
                    <b className="text-foreground">{t("bold")}</b>
                    <DropdownMenuShortcut className="font-normal">
                      <KbdGroup>
                        <Kbd>⌃</Kbd>
                        <Kbd>B</Kbd>
                      </KbdGroup>
                    </DropdownMenuShortcut>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleSelectFormat("i")}>
                    <i>{t("italic")}</i>
                    <DropdownMenuShortcut>
                      <KbdGroup>
                        <Kbd>⌃</Kbd>
                        <Kbd>I</Kbd>
                      </KbdGroup>
                    </DropdownMenuShortcut>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleSelectFormat("u")}>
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
                  <DropdownMenuItem onClick={() => handleSelectFormat("st")}>
                    <b className="font-normal text-foreground line-through">
                      {t("strikethrough")}
                    </b>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="group"
                    onClick={() => handleSelectFormat("obf")}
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
                              onClick={() => handleSelectSnippet(item.snippet)}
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
                      onClick={() => handleSelectSnippet(entry.snippet)}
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

      <Sheet open={isCompactMenu && open} onOpenChange={handleOpenChange}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          finalFocus={resolveFinalFocus}
          className="max-h-[80dvh] gap-0 rounded-t-2xl p-0"
        >
          <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-muted-foreground/30" />
          <div className="flex items-center justify-between gap-2 border-b px-3 py-2.5">
            {activeSub ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="-ml-1.5 gap-1 px-2 text-sm font-medium"
                onClick={() => setActiveSubKey(null)}
              >
                <ChevronLeft className="size-4" />
                <span>{tGenerator("back")}</span>
              </Button>
            ) : (
              <SheetTitle className="px-1 text-base font-medium">
                {t("insert")}
              </SheetTitle>
            )}
            {activeSub && (
              <SheetTitle className="truncate text-sm font-medium">
                {t(`Insert.${activeSub.labelKey}`)}
              </SheetTitle>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={tGenerator("close")}
              onClick={() => handleOpenChange(false)}
            >
              <X className="size-4" />
            </Button>
          </div>

          <div className="overflow-y-auto px-3 pt-3 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
            {activeSub ? (
              hasColorItems ? (
                <div className="grid grid-cols-2 gap-1.5">
                  {activeSub.items.map((item) => (
                    <button
                      key={item.labelKey}
                      type="button"
                      onClick={() => handleSelectSnippet(item.snippet)}
                      className={
                        item.color
                          ? "flex min-h-11 items-center gap-2.5 rounded-lg border border-border/60 bg-background/50 px-3 py-2 text-left text-sm transition-colors active:bg-accent"
                          : "col-span-2 flex min-h-11 items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/50 px-3 py-2 text-left text-sm transition-colors active:bg-accent"
                      }
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        {item.color && (
                          <span
                            className="size-4 shrink-0 rounded-[3px] border border-foreground/20"
                            style={{ backgroundColor: item.color }}
                          />
                        )}
                        <span className="truncate">
                          {t(`Insert.${item.labelKey}`)}
                        </span>
                      </span>
                      {!item.color && item.hint && (
                        <span className="shrink-0 font-mono text-xs text-muted-foreground">
                          {item.hint}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col gap-1">
                  {activeSub.items.map((item) => (
                    <button
                      key={item.labelKey}
                      type="button"
                      onClick={() => handleSelectSnippet(item.snippet)}
                      className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors active:bg-accent"
                    >
                      <span>{t(`Insert.${item.labelKey}`)}</span>
                      {item.hint && (
                        <span className="shrink-0 font-mono text-xs text-muted-foreground">
                          {item.hint}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )
            ) : (
              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-2">
                  <span className="px-1 text-xs font-medium text-muted-foreground">
                    {t("formatting")}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {FORMAT_OPTIONS.map((option) => (
                      <button
                        key={option.tag}
                        type="button"
                        onClick={() => handleSelectFormat(option.tag)}
                        className="flex min-h-9 items-center rounded-lg border border-border/60 bg-background/50 px-3 py-1.5 text-sm transition-colors active:bg-accent"
                      >
                        {option.tag === "bold" && (
                          <span className="font-bold">
                            {t(option.labelKey)}
                          </span>
                        )}
                        {option.tag === "i" && (
                          <span className="italic">{t(option.labelKey)}</span>
                        )}
                        {option.tag === "u" && (
                          <span className="underline">
                            {t(option.labelKey)}
                          </span>
                        )}
                        {option.tag === "st" && (
                          <span className="line-through">
                            {t(option.labelKey)}
                          </span>
                        )}
                        {option.tag === "obf" && (
                          <span>{t(option.labelKey)}</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="h-px bg-border" />

                <div className="flex flex-col gap-1">
                  {insertTagGroups.map((group, groupIndex) => (
                    <Fragment key={groupIndex}>
                      {groupIndex > 0 && (
                        <div className="my-1.5 h-px bg-border" />
                      )}
                      {group.map((entry) =>
                        entry.type === "sub" ? (
                          <button
                            key={entry.labelKey}
                            type="button"
                            onClick={() => setActiveSubKey(entry.labelKey)}
                            className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors active:bg-accent"
                          >
                            <span>{t(`Insert.${entry.labelKey}`)}</span>
                            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                          </button>
                        ) : (
                          <button
                            key={entry.labelKey}
                            type="button"
                            onClick={() => handleSelectSnippet(entry.snippet)}
                            className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors active:bg-accent"
                          >
                            <span className="flex items-center gap-2.5">
                              {entry.color && (
                                <span
                                  className="size-3.5 shrink-0 rounded-xs border border-foreground/20"
                                  style={{ backgroundColor: entry.color }}
                                />
                              )}
                              <span>{t(`Insert.${entry.labelKey}`)}</span>
                            </span>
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
    </>
  )
}
