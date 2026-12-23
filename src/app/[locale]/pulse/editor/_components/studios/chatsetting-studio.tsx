"use client"

import { useEffect, useRef, useState } from "react"
import { Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import {
  getAtPath,
  mapBundleLocalizations,
  sanitizeConfigKey,
  setAtPath,
} from "../../_lib/bundle-diff"
import type { JsonRecord, PulseConfigBundle } from "../../_lib/bundle-types"
import { isPlainObject as isObj } from "../../_lib/config-adapters"
import { useEditorI18n } from "../../_lib/editor-i18n"
import { useEditorPlatform } from "../../_lib/editor-platform"
import { resolveFlectoneMiniMessage } from "../../_lib/minimessage-helper"
import {
  MinecraftItemSprite,
  MiniMessageText,
  VanillaMinecraftTooltip,
} from "../minecraft-previews"
import { ModulePageHeader, ModuleWorkspace } from "../module-header"
import {
  EditorCheckbox,
  EditorSliderField,
  InspectorSection,
  LocaleSwitcher,
  MinecraftItemCombobox,
  MiniMessageField,
} from "../smart-widgets"

const MC_DIALOG_WARNING_SPRITE =
  "https://raw.githubusercontent.com/misode/mcmeta/1.21.11-assets/assets/minecraft/textures/gui/sprites/dialog/warning_button.png"

type ChatSettingSubmenuKey = "chat" | "see" | "out"

type ChatSettingActiveMenu = "main" | ChatSettingSubmenuKey

type ChatSettingSelection =
  | { kind: "title" }
  | { kind: "submenu"; key: ChatSettingSubmenuKey }
  | { kind: "checkbox"; key: string }
  | { kind: "empty"; slot: number }
  | { kind: "submenu_title"; menu: ChatSettingSubmenuKey }
  | { kind: "submenu_item"; menu: ChatSettingSubmenuKey; index: number }
  | { kind: "submenu_add"; menu: ChatSettingSubmenuKey }

interface McScrollEntry {
  el: HTMLSpanElement
  maxPosition: number
  lastPx: number
}

const mcScrollEntries = new Set<McScrollEntry>()
let mcScrollRafId = 0

function tickMcScroll() {
  if (mcScrollEntries.size === 0) {
    mcScrollRafId = 0
    return
  }

  const time = performance.now() / 1000
  for (const entry of mcScrollEntries) {
    const period = Math.max(entry.maxPosition * 0.5, 3.0)
    const alpha =
      Math.sin((Math.PI / 2) * Math.cos(((Math.PI * 2) * time) / period)) / 2 +
      0.5
    const px = Math.trunc(alpha * entry.maxPosition)
    if (px !== entry.lastPx) {
      entry.lastPx = px
      entry.el.style.transform = `translateX(-${px}px)`
    }
  }

  mcScrollRafId = requestAnimationFrame(tickMcScroll)
}

function registerMcScrollEntry(entry: McScrollEntry): () => void {
  mcScrollEntries.add(entry)
  if (!mcScrollRafId) {
    mcScrollRafId = requestAnimationFrame(tickMcScroll)
  }
  return () => {
    mcScrollEntries.delete(entry)
    entry.el.style.transform = ""
    if (mcScrollEntries.size === 0 && mcScrollRafId) {
      cancelAnimationFrame(mcScrollRafId)
      mcScrollRafId = 0
    }
  }
}

function MinecraftScrollingLabel({
  text,
  className,
}: {
  text: string
  className?: string
}) {
  const boxRef = useRef<HTMLSpanElement>(null)
  const innerRef = useRef<HTMLSpanElement>(null)
  const [overflow, setOverflow] = useState(0)

  useEffect(() => {
    const box = boxRef.current
    const inner = innerRef.current
    if (!box || !inner) return

    let cancelled = false
    const measure = () => {
      if (cancelled) return
      const diff = Math.ceil(
        inner.getBoundingClientRect().width - box.clientWidth
      )
      setOverflow(diff > 1 ? diff : 0)
    }

    const raf = requestAnimationFrame(measure)
    const ro = new ResizeObserver(measure)
    ro.observe(box)
    ro.observe(inner)
    const mo = new MutationObserver(measure)
    mo.observe(inner, { childList: true, subtree: true, characterData: true })
    document.fonts?.ready.then(measure)

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      ro.disconnect()
      mo.disconnect()
    }
  }, [text])

  useEffect(() => {
    const inner = innerRef.current
    if (!inner || overflow <= 0) return

    return registerMcScrollEntry({
      el: inner,
      maxPosition: overflow,
      lastPx: -1,
    })
  }, [overflow])

  return (
    <span
      ref={boxRef}
      className={cn(
        "block w-full overflow-hidden",
        overflow > 0 ? "text-left" : "text-center"
      )}
    >
      <span ref={innerRef} className="inline-block whitespace-nowrap">
        <MiniMessageText text={text} className={className} />
      </span>
    </span>
  )
}

export function BundleChatSettingStudio({
  bundle,
  fcolors = {},
  onUpdateBundle,
}: {
  bundle: PulseConfigBundle
  fcolors?: Record<string, string>
  onUpdateBundle: (updater: (prev: PulseConfigBundle) => PulseConfigBundle) => void
}) {
  const { defaultConfigLang, t } = useEditorI18n()
  const { isHytale } = useEditorPlatform()
  const [lang, setLang] = useState<string>(defaultConfigLang)
  const csEnabled = Boolean(getAtPath(bundle.command, "chatsetting.enable") ?? true)
  const modernEnable = Boolean(
    getAtPath(bundle.command, "chatsetting.modern.enable") ?? true
  )
  const modernColumns = Math.max(
    1,
    Math.min(8, Number(getAtPath(bundle.command, "chatsetting.modern.columns") ?? 5))
  )
  const modernButtonWidth = Math.max(
    60,
    Math.min(
      600,
      Number(
        getAtPath(bundle.command, "chatsetting.modern.button_width") ??
          (isHytale ? 300 : 100)
      )
    )
  )
  const modernPanelWidth = Math.max(
    400,
    Math.min(
      2400,
      Number(getAtPath(bundle.command, "chatsetting.modern.panel_width") ?? 1700)
    )
  )
  const modernPanelHeight = Math.max(
    200,
    Math.min(
      1200,
      Number(getAtPath(bundle.command, "chatsetting.modern.panel_height") ?? 430)
    )
  )
  const modernButtonHeight = Math.max(
    24,
    Math.min(
      120,
      Number(getAtPath(bundle.command, "chatsetting.modern.button_height") ?? 40)
    )
  )
  const modernButtonPadding = Math.max(
    0,
    Math.min(
      40,
      Number(getAtPath(bundle.command, "chatsetting.modern.button_padding") ?? 10)
    )
  )

  const [viewMode, setViewMode] = useState<"dialog" | "chest">(
    modernEnable ? "dialog" : "chest"
  )
  const effectiveViewMode: "dialog" | "chest" = isHytale ? "dialog" : viewMode
  const [activeMenu, setActiveMenu] = useState<ChatSettingActiveMenu>("main")
  const [previewDisabledKeys, setPreviewDisabledKeys] = useState<Record<string, boolean>>({})

  const enabledMat = String(
    getAtPath(bundle.command, "chatsetting.checkbox.enabled_material") ?? "LIME_DYE"
  )
  const disabledMat = String(
    getAtPath(bundle.command, "chatsetting.checkbox.disabled_material") ?? "RED_DYE"
  )
  const menuMat = String(
    getAtPath(bundle.command, "chatsetting.menu.material") ?? "LIGHT_BLUE_DYE"
  )

  const typesRaw = getAtPath(bundle.command, "chatsetting.checkbox.types")
  const slotMap: Record<string, number> = isObj(typesRaw)
    ? Object.fromEntries(
        Object.entries(typesRaw).map(([k, v]) => [k, Number(v)])
      )
    : {}

  const chatSlot = Number(getAtPath(bundle.command, "chatsetting.menu.chat.slot") ?? 0)
  const seeSlot = Number(getAtPath(bundle.command, "chatsetting.menu.see.slot") ?? 1)
  const outSlot = Number(getAtPath(bundle.command, "chatsetting.menu.out.slot") ?? 2)

  const submenuDefs: Array<{
    key: ChatSettingSubmenuKey
    slot: number
    fallbackLabel: string
  }> = [
    { key: "chat", slot: chatSlot, fallbackLabel: t("chatsettingStudio.chatType") },
    { key: "see", slot: seeSlot, fallbackLabel: t("chatsettingStudio.colorsSee") },
    { key: "out", slot: outSlot, fallbackLabel: t("chatsettingStudio.colorsOut") },
  ]

  const menuBySlot = new Map<number, (typeof submenuDefs)[number]>()
  for (const sm of submenuDefs) {
    if (sm.slot >= 0) menuBySlot.set(sm.slot, sm)
  }

  const csLocRaw = getAtPath(bundle.localizations[lang], "command.chatsetting")
  const csLoc: JsonRecord = isObj(csLocRaw) ? csLocRaw : {}
  const cbLoc: JsonRecord = isObj(csLoc.checkbox) ? (csLoc.checkbox as JsonRecord) : {}
  const cbTypesLoc: JsonRecord = isObj(cbLoc.types) ? (cbLoc.types as JsonRecord) : {}
  const menuLoc: JsonRecord = isObj(csLoc.menu) ? (csLoc.menu as JsonRecord) : {}

  const inventoryTitle = String(
    csLoc.inventory ?? t("chatsettingStudio.chatSettings")
  )
  const enabledColor = String(cbLoc.enabled_color ?? "<color:#98FB98>")
  const disabledColor = String(cbLoc.disabled_color ?? "<color:#ff7171>")
  const enabledHover = String(
    cbLoc.enabled_hover ?? t("chatsettingStudio.displayEnabled")
  )
  const disabledHover = String(
    cbLoc.disabled_hover ?? t("chatsettingStudio.displayDisabled")
  )

  const firstCheckboxKey = Object.keys(slotMap)[0]
  const [selection, setSelection] = useState<ChatSettingSelection>(
    firstCheckboxKey
      ? { kind: "checkbox", key: firstCheckboxKey }
      : { kind: "submenu", key: "chat" }
  )
  const [newSlotKey, setNewSlotKey] = useState("")
  const [newSlotLabel, setNewSlotLabel] = useState("")
  const [newSubName, setNewSubName] = useState("")
  const [newSubLabel, setNewSubLabel] = useState("")

  const getSubmenuTypesCfg = (menuKey: ChatSettingSubmenuKey): JsonRecord[] => {
    const raw = getAtPath(bundle.command, `chatsetting.menu.${menuKey}.types`)
    return Array.isArray(raw) ? raw.filter(isObj) : []
  }

  const getSubmenuLocObj = (menuKey: ChatSettingSubmenuKey): JsonRecord => {
    const raw = menuLoc[menuKey]
    return isObj(raw) ? (raw as JsonRecord) : {}
  }

  const getSubmenuTitle = (menuKey: ChatSettingSubmenuKey): string => {
    const sub = getSubmenuLocObj(menuKey)
    if (typeof sub.inventory === "string" && sub.inventory.trim()) return sub.inventory
    return submenuDefs.find((s) => s.key === menuKey)?.fallbackLabel ?? menuKey
  }

  const openSubmenu = (menuKey: ChatSettingSubmenuKey) => {
    setActiveMenu(menuKey)
    const items = getSubmenuTypesCfg(menuKey)
    if (items.length > 0) {
      setSelection({ kind: "submenu_item", menu: menuKey, index: 0 })
    } else {
      setSelection({ kind: "submenu_add", menu: menuKey })
    }
  }

  const backToMainMenu = () => {
    const prevMenu = activeMenu
    setActiveMenu("main")
    if (prevMenu !== "main") {
      setSelection({ kind: "submenu", key: prevMenu })
    }
  }

  const activeSelection: ChatSettingSelection = (() => {
    if (activeMenu === "main") {
      if (selection.kind === "checkbox" && !(selection.key in slotMap)) {
        const first = Object.keys(slotMap)[0]
        return first ? { kind: "checkbox", key: first } : { kind: "submenu", key: "chat" }
      }
      if (
        selection.kind === "submenu_item" ||
        selection.kind === "submenu_title" ||
        selection.kind === "submenu_add"
      ) {
        return { kind: "submenu", key: selection.menu }
      }
      return selection
    }
    const items = getSubmenuTypesCfg(activeMenu)
    if (selection.kind === "submenu_item" && selection.menu === activeMenu) {
      if (items.length === 0) return { kind: "submenu_add", menu: activeMenu }
      const safeIdx = Math.min(selection.index, items.length - 1)
      return { kind: "submenu_item", menu: activeMenu, index: safeIdx }
    }
    if (
      (selection.kind === "submenu_title" || selection.kind === "submenu_add") &&
      selection.menu === activeMenu
    ) {
      return selection
    }
    return items.length > 0
      ? { kind: "submenu_item", menu: activeMenu, index: 0 }
      : { kind: "submenu_add", menu: activeMenu }
  })()

  const selectedSlot =
    activeSelection.kind === "checkbox"
      ? (slotMap[activeSelection.key] ?? -1)
      : activeSelection.kind === "submenu"
        ? (submenuDefs.find((s) => s.key === activeSelection.key)?.slot ?? -1)
        : activeSelection.kind === "empty"
          ? activeSelection.slot
          : -1

  const findNextFreeSlot = (): number => {
    const used = new Set<number>([
      ...Object.values(slotMap),
      chatSlot,
      seeSlot,
      outSlot,
    ])
    for (let i = 9; i < 54; i++) {
      if (!used.has(i)) return i
    }
    for (let i = 0; i < 54; i++) {
      if (!used.has(i)) return i
    }
    return 53
  }

  type DialogItem =
    | { kind: "submenu"; key: ChatSettingSubmenuKey; slot: number; titleRaw: string; loreRaw: string }
    | { kind: "checkbox"; key: string; slot: number; titleRaw: string; loreRaw: string; isPreviewEnabled: boolean }

  const getSubmenuItemRaw = (key: ChatSettingSubmenuKey): string => {
    const sub = getSubmenuLocObj(key)
    return String(sub.item ?? "")
  }

  const splitTitleLore = (raw: string): { titleRaw: string; loreRaw: string } => {
    const parts = raw.split(/<br>/i)
    return {
      titleRaw: parts[0] ?? "",
      loreRaw: parts.slice(1).join("<br>"),
    }
  }

  const chatDefaultLabel = (() => {
    const chatSub = getSubmenuLocObj("chat")
    const types = isObj(chatSub.types) ? (chatSub.types as JsonRecord) : null
    const defVal = typeof types?.default === "string" ? types.default : ""
    if (defVal) return defVal
    return lang.startsWith("en") ? "Default" : "Стандартный"
  })()

  const dialogButtons: DialogItem[] = []
  for (const sm of submenuDefs) {
    if (sm.slot === -1) continue
    const rawItem = getSubmenuItemRaw(sm.key).replaceAll(
      "<chat>",
      chatDefaultLabel
    )
    const { titleRaw, loreRaw } = splitTitleLore(rawItem || sm.fallbackLabel)
    dialogButtons.push({
      kind: "submenu",
      key: sm.key,
      slot: sm.slot,
      titleRaw,
      loreRaw,
    })
  }
  for (const [cbKey, slot] of Object.entries(slotMap)) {
    if (slot === -1) continue
    const isPreviewEnabled = !previewDisabledKeys[cbKey]
    const statusColor = isPreviewEnabled ? enabledColor : disabledColor
    const rawLabel = String(cbTypesLoc[cbKey] ?? `<status_color>${cbKey}`).replaceAll(
      "<status_color>",
      statusColor
    )
    const rawLore = (isPreviewEnabled ? enabledHover : disabledHover).replaceAll(
      "<status_color>",
      statusColor
    )
    dialogButtons.push({
      kind: "checkbox",
      key: cbKey,
      slot,
      titleRaw: rawLabel,
      loreRaw: rawLore,
      isPreviewEnabled,
    })
  }
  dialogButtons.sort((a, b) => a.slot - b.slot)

  const hiddenCheckboxes = Object.entries(slotMap).filter(([, s]) => s === -1)

  const resolveMm = (raw: string, customFColors?: Record<string, string>) =>
    resolveFlectoneMiniMessage(raw, customFColors ?? fcolors, { bundle, lang })

  const selectedDialogItem =
    activeSelection.kind === "checkbox"
      ? dialogButtons.find(
          (b) => b.kind === "checkbox" && b.key === activeSelection.key
        )
      : activeSelection.kind === "submenu"
        ? dialogButtons.find(
            (b) => b.kind === "submenu" && b.key === activeSelection.key
          )
        : undefined

  const scaledBtnPx = Math.round(modernButtonWidth * 1.4)
  const hytaleBtnHeightPx = Math.max(
    30,
    Math.min(54, Math.round(modernButtonHeight * 0.9))
  )
  const hytaleGapPx = Math.max(4, Math.min(18, Math.round(modernButtonPadding * 0.8)))

  const chunkRows = <T,>(list: T[], cols: number): T[][] => {
    const out: T[][] = []
    for (let i = 0; i < list.length; i += cols) {
      out.push(list.slice(i, i + cols))
    }
    return out
  }

  const dialogRows = chunkRows(dialogButtons, modernColumns)

  const activeSubmenuItems: Array<{
    index: number
    name: string
    material: string
    colors: JsonRecord | null
    rawText: string
    titleRaw: string
    loreRaw: string
    mergedFColors: Record<string, string>
  }> =
    activeMenu !== "main"
      ? (() => {
          const cfgItems = getSubmenuTypesCfg(activeMenu)
          const subLoc = getSubmenuLocObj(activeMenu)
          const subTypesLoc: JsonRecord = isObj(subLoc.types)
            ? (subLoc.types as JsonRecord)
            : {}
          return cfgItems.map((entry, index) => {
            const name = String(entry.name ?? `item_${index}`)
            const material = String(entry.material ?? "PAPER")
            const colors = isObj(entry.colors) ? (entry.colors as JsonRecord) : null
            const rawText = String(subTypesLoc[name] ?? `<fcolor:2>${name}`)
            const { titleRaw, loreRaw } = splitTitleLore(rawText)
            const mergedFColors: Record<string, string> = { ...fcolors }
            if (colors) {
              for (const [k, rawV] of Object.entries(colors)) {
                const v = String(rawV ?? "")
                if (v && v !== "null") mergedFColors[k] = v
              }
            }
            return {
              index,
              name,
              material,
              colors,
              rawText,
              titleRaw,
              loreRaw,
              mergedFColors,
            }
          })
        })()
      : []

  const activeSubmenuRows = chunkRows(activeSubmenuItems, modernColumns)
  const selectedSubItem =
    activeSelection.kind === "submenu_item"
      ? activeSubmenuItems[activeSelection.index]
      : undefined

  const updateChatSettingLoc = (path: string, value: string | undefined) => {
    onUpdateBundle((prev) => ({
      ...prev,
      localizations: {
        ...prev.localizations,
        [lang]: setAtPath(prev.localizations[lang], `command.chatsetting.${path}`, value),
      },
    }))
  }

  const updateChatSettingCfg = (path: string, value: unknown) => {
    onUpdateBundle((prev) => ({
      ...prev,
      command: setAtPath(prev.command, `chatsetting.${path}`, value),
    }))
  }

  const updateSubmenuItemCfg = (
    menuKey: ChatSettingSubmenuKey,
    index: number,
    updater: (cur: JsonRecord) => JsonRecord
  ) => {
    const list = getSubmenuTypesCfg(menuKey)
    if (index < 0 || index >= list.length) return
    const next = list.map((item, idx) => (idx === index ? updater(item) : item))
    updateChatSettingCfg(`menu.${menuKey}.types`, next)
  }

  const deleteSubmenuItem = (menuKey: ChatSettingSubmenuKey, index: number) => {
    const list = getSubmenuTypesCfg(menuKey)
    const target = list[index]
    if (!target) return
    const targetName = String(target.name ?? "")
    const nextList = list.filter((_, idx) => idx !== index)
    onUpdateBundle((prev) => ({
      ...prev,
      command: setAtPath(prev.command, `chatsetting.menu.${menuKey}.types`, nextList),
      localizations: targetName
        ? mapBundleLocalizations(prev.localizations, (_k, v) =>
            setAtPath(v, `command.chatsetting.menu.${menuKey}.types.${targetName}`, undefined)
          )
        : prev.localizations,
    }))
  }

  const renderMcWarningIcon = () => (
    <span
      aria-hidden="true"
      className="inline-block size-6 shrink-0 select-none"
      style={{
        backgroundImage: `url("${MC_DIALOG_WARNING_SPRITE}")`,
        backgroundSize: "100% 100%",
        imageRendering: "pixelated",
      }}
    />
  )

  return (
    <ModuleWorkspace
      header={
        <ModulePageHeader
          title="/chatsetting"
          docsHref="/pulse/docs/command/chatsetting"
          description={
            isHytale
              ? t("chatsettingStudio.configureTheInteractiveChatsettingHytale")
              : t("chatsettingStudio.configureChatsettingModernDialogApi")
          }
          enabled={csEnabled}
          onToggleEnabled={(next) => updateChatSettingCfg("enable", next)}
        />
      }
      previewTabs={
        isHytale
          ? undefined
          : [
              { id: "dialog", label: t("chatsettingStudio.dialog1216") },
              { id: "chest", label: t("chatsettingStudio.chestClassic") },
            ]
      }
      previewTitle={isHytale ? t("chatsettingStudio.hytaleUi") : undefined}
      activePreviewTab={isHytale ? undefined : viewMode}
      onSelectPreviewTab={
        isHytale ? undefined : (id) => setViewMode(id as "dialog" | "chest")
      }
      previewAction={
        <LocaleSwitcher
          value={lang}
          onChange={setLang}
          availableLocales={Object.keys(bundle.localizations)}
        />
      }
      preview={
        <div className="space-y-3">
          {effectiveViewMode === "dialog" ? (
            isHytale ? (
              <div className="relative overflow-hidden rounded-xl border border-[#c8a96e]/35 bg-[#121926] shadow-xl select-none">
                <div className="flex items-center justify-between border-b border-[#c8a96e]/20 bg-[#0d141f]/90 px-4 py-3">
                  <button
                    type="button"
                    onClick={() =>
                      setSelection(
                        activeMenu === "main"
                          ? { kind: "title" }
                          : { kind: "submenu_title", menu: activeMenu }
                      )
                    }
                    className={cn(
                      "cursor-pointer rounded-md px-2 py-0.5 transition-colors hover:bg-white/10",
                      (activeSelection.kind === "title" ||
                        activeSelection.kind === "submenu_title") &&
                        "ring-1 ring-[#e2c488]"
                    )}
                  >
                    <MiniMessageText
                      text={resolveMm(
                        activeMenu === "main"
                          ? inventoryTitle
                          : getSubmenuTitle(activeMenu)
                      )}
                      className="text-base font-semibold text-white"
                    />
                  </button>
                  <span className="font-mono text-[11px] text-[#9eb0c8]">
                    {modernPanelWidth}×{modernPanelHeight}
                  </span>
                </div>

                <div className="fp-scroll max-h-[380px] w-full overflow-x-auto overflow-y-auto bg-[#0f1622] px-3 py-4">
                  {activeMenu === "main" ? (
                    <div
                      className="mx-auto flex w-full flex-col"
                      style={{ gap: `${hytaleGapPx}px` }}
                    >
                      {dialogRows.map((row, rowIdx) => (
                        <div
                          key={rowIdx}
                          className="grid w-full"
                          style={{
                            gridTemplateColumns: `repeat(${modernColumns}, minmax(0, 1fr))`,
                            gap: `${hytaleGapPx}px`,
                          }}
                        >
                          {row.map((btn) => {
                            const isActive =
                              (activeSelection.kind === "checkbox" &&
                                btn.kind === "checkbox" &&
                                activeSelection.key === btn.key) ||
                              (activeSelection.kind === "submenu" &&
                                btn.kind === "submenu" &&
                                activeSelection.key === btn.key)
                            return (
                              <button
                                key={`${btn.kind}:${btn.key}`}
                                type="button"
                                data-active={isActive ? "true" : "false"}
                                onClick={() =>
                                  setSelection(
                                    btn.kind === "checkbox"
                                      ? { kind: "checkbox", key: btn.key }
                                      : { kind: "submenu", key: btn.key }
                                  )
                                }
                                onDoubleClick={() => {
                                  if (btn.kind === "submenu") openSubmenu(btn.key)
                                }}
                                className={cn(
                                  "flex min-w-0 cursor-pointer items-center justify-center overflow-hidden rounded-md border px-2 text-center transition-colors",
                                  isActive
                                    ? "border-[#e2c488] bg-[#24344c]"
                                    : "border-white/12 bg-[#1a2434] hover:border-[#c8a96e]/50 hover:bg-[#202d42]"
                                )}
                                style={{
                                  height: `${hytaleBtnHeightPx}px`,
                                }}
                              >
                                <MiniMessageText
                                  text={resolveMm(btn.titleRaw)}
                                  className="block max-w-full truncate text-[12px] leading-none text-white"
                                />
                              </button>
                            )
                          })}
                        </div>
                      ))}
                      <div className="flex items-center justify-center pt-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setSelection({ kind: "empty", slot: findNextFreeSlot() })
                          }
                          className={cn(
                            "flex h-9 cursor-pointer items-center justify-center rounded-md border px-4 text-xs font-medium text-[#e2c488] transition-colors",
                            activeSelection.kind === "empty"
                              ? "border-[#e2c488] bg-[#24344c]"
                              : "border-[#c8a96e]/35 bg-[#172130] hover:border-[#e2c488]/60 hover:bg-[#202d42]"
                          )}
                        >
                          + {t("chatsettingStudio.button")}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      className="mx-auto flex w-full flex-col"
                      style={{ gap: `${hytaleGapPx}px` }}
                    >
                      {activeSubmenuRows.map((row, rowIdx) => (
                        <div
                          key={rowIdx}
                          className="grid w-full"
                          style={{
                            gridTemplateColumns: `repeat(${modernColumns}, minmax(0, 1fr))`,
                            gap: `${hytaleGapPx}px`,
                          }}
                        >
                          {row.map((item) => {
                            const isActive =
                              activeSelection.kind === "submenu_item" &&
                              activeSelection.index === item.index
                            return (
                              <button
                                key={`${item.name}:${item.index}`}
                                type="button"
                                onClick={() =>
                                  setSelection({
                                    kind: "submenu_item",
                                    menu: activeMenu,
                                    index: item.index,
                                  })
                                }
                                className={cn(
                                  "flex min-w-0 cursor-pointer items-center justify-center overflow-hidden rounded-md border px-2 text-center transition-colors",
                                  isActive
                                    ? "border-[#e2c488] bg-[#24344c]"
                                    : "border-white/12 bg-[#1a2434] hover:border-[#c8a96e]/50 hover:bg-[#202d42]"
                                )}
                                style={{
                                  height: `${hytaleBtnHeightPx}px`,
                                }}
                              >
                                <MiniMessageText
                                  text={resolveMm(item.titleRaw, item.mergedFColors)}
                                  className="block max-w-full truncate text-[12px] leading-none text-white"
                                />
                              </button>
                            )
                          })}
                        </div>
                      ))}
                      <div className="flex items-center justify-center gap-2 pt-1.5">
                        <button
                          type="button"
                          onClick={backToMainMenu}
                          className="flex h-9 cursor-pointer items-center justify-center rounded-md border border-white/15 bg-[#172130] px-4 text-xs font-medium text-white transition-colors hover:bg-[#202d42]"
                        >
                          ← {t("chatsettingStudio.back")}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSelection({ kind: "submenu_add", menu: activeMenu })
                          }
                          className={cn(
                            "flex h-9 cursor-pointer items-center justify-center rounded-md border px-4 text-xs font-medium text-[#e2c488] transition-colors",
                            activeSelection.kind === "submenu_add"
                              ? "border-[#e2c488] bg-[#24344c]"
                              : "border-[#c8a96e]/35 bg-[#172130] hover:border-[#e2c488]/60 hover:bg-[#202d42]"
                          )}
                        >
                          + {activeMenu === "chat" ? t("common.chat") : t("chatsettingStudio.color")}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
            <div className="relative overflow-hidden rounded-xl border border-border/80 bg-[#111111] select-none">
              <div className="flex items-center justify-center gap-2.5 px-4 py-3.5">
                <button
                  type="button"
                  onClick={() =>
                    setSelection(
                      activeMenu === "main"
                        ? { kind: "title" }
                        : { kind: "submenu_title", menu: activeMenu }
                    )
                  }
                  className={cn(
                    "cursor-pointer rounded-xs px-2 py-0.5 transition-colors hover:bg-white/10",
                    (activeSelection.kind === "title" ||
                      activeSelection.kind === "submenu_title") &&
                      "ring-1 ring-white/90"
                  )}
                >
                  <MiniMessageText
                    text={resolveMm(
                      activeMenu === "main"
                        ? inventoryTitle
                        : getSubmenuTitle(activeMenu)
                    )}
                    className="font-[Minecraft] text-[17px] text-white [text-shadow:2px_2px_0px_rgba(0,0,0,0.9)]"
                  />
                </button>
                {renderMcWarningIcon()}
              </div>

              <div className="fp-scroll max-h-[340px] w-full overflow-x-hidden overflow-y-auto border-t border-white/10 bg-[#0A0A0A]/85 px-2 py-3.5">
                {activeMenu === "main" ? (
                  <div
                    className="mx-auto flex w-full flex-col gap-1.5"
                    style={{
                      maxWidth: `${
                        modernColumns * Math.max(88, Math.min(scaledBtnPx, 160)) +
                        Math.max(0, modernColumns - 1) * 6
                      }px`,
                    }}
                  >
                    {dialogRows.map((row, rowIdx) => (
                      <div
                        key={rowIdx}
                        className="flex w-full items-center justify-center gap-1.5"
                      >
                        {row.map((btn) => {
                          const isActive =
                            (activeSelection.kind === "checkbox" &&
                              btn.kind === "checkbox" &&
                              activeSelection.key === btn.key) ||
                            (activeSelection.kind === "submenu" &&
                              btn.kind === "submenu" &&
                              activeSelection.key === btn.key)
                          return (
                            <button
                              key={`${btn.kind}:${btn.key}`}
                              type="button"
                              data-active={isActive ? "true" : "false"}
                              onClick={() =>
                                setSelection(
                                  btn.kind === "checkbox"
                                    ? { kind: "checkbox", key: btn.key }
                                    : { kind: "submenu", key: btn.key }
                                )
                              }
                              onDoubleClick={() => {
                                if (btn.kind === "submenu") openSubmenu(btn.key)
                              }}
                              className="fp-mc-btn flex h-[36px] min-w-0 cursor-pointer items-center justify-center overflow-hidden px-[2px] text-center"
                              style={{
                                width: `calc((100% - ${(modernColumns - 1) * 6}px) / ${modernColumns})`,
                                maxWidth: `${Math.max(88, Math.min(scaledBtnPx, 160))}px`,
                              }}
                            >
                              <MinecraftScrollingLabel
                                text={resolveMm(btn.titleRaw)}
                                className="font-[Minecraft] text-[12px] leading-none text-white [text-shadow:1.5px_1.5px_0px_rgba(0,0,0,0.9)]"
                              />
                            </button>
                          )
                        })}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    className="mx-auto flex w-full flex-col gap-1.5"
                    style={{
                      maxWidth: `${
                        modernColumns * Math.max(88, Math.min(scaledBtnPx, 160)) +
                        Math.max(0, modernColumns - 1) * 6
                      }px`,
                    }}
                  >
                    {activeSubmenuRows.map((row, rowIdx) => (
                      <div
                        key={rowIdx}
                        className="flex w-full items-center justify-center gap-1.5"
                      >
                        {row.map((item) => {
                          const isActive =
                            activeSelection.kind === "submenu_item" &&
                            activeSelection.index === item.index
                          return (
                            <button
                              key={`${item.name}:${item.index}`}
                              type="button"
                              data-active={isActive ? "true" : "false"}
                              onClick={() =>
                                setSelection({
                                  kind: "submenu_item",
                                  menu: activeMenu,
                                  index: item.index,
                                })
                              }
                              className="fp-mc-btn flex h-[36px] min-w-0 cursor-pointer items-center justify-center overflow-hidden px-[2px] text-center"
                              style={{
                                width: `calc((100% - ${(modernColumns - 1) * 6}px) / ${modernColumns})`,
                                maxWidth: `${Math.max(88, Math.min(scaledBtnPx, 160))}px`,
                              }}
                            >
                              <MinecraftScrollingLabel
                                text={resolveMm(item.titleRaw, item.mergedFColors)}
                                className="font-[Minecraft] text-[12px] leading-none text-white [text-shadow:1.5px_1.5px_0px_rgba(0,0,0,0.9)]"
                              />
                            </button>
                          )
                        })}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-center gap-1.5 border-t border-white/10 bg-[#0A0A0A]/92 px-2 py-2.5">
                {activeMenu === "main" ? (
                  <button
                    type="button"
                    data-active={activeSelection.kind === "empty" ? "true" : "false"}
                    onClick={() =>
                      setSelection({ kind: "empty", slot: findNextFreeSlot() })
                    }
                    className="fp-mc-btn flex h-[36px] cursor-pointer items-center justify-center px-4 font-[Minecraft] text-[12px] leading-none text-white [text-shadow:1.5px_1.5px_0px_rgba(0,0,0,0.9)]"
                  >
                    + {t("chatsettingStudio.button")}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={backToMainMenu}
                      className="fp-mc-btn flex h-[36px] cursor-pointer items-center justify-center px-4 font-[Minecraft] text-[12px] leading-none text-white [text-shadow:1.5px_1.5px_0px_rgba(0,0,0,0.9)]"
                    >
                      ← {t("chatsettingStudio.back")}
                    </button>
                    <button
                      type="button"
                      data-active={
                        activeSelection.kind === "submenu_add" ? "true" : "false"
                      }
                      onClick={() =>
                        setSelection({ kind: "submenu_add", menu: activeMenu })
                      }
                      className="fp-mc-btn flex h-[36px] cursor-pointer items-center justify-center px-4 font-[Minecraft] text-[12px] leading-none text-white [text-shadow:1.5px_1.5px_0px_rgba(0,0,0,0.9)]"
                    >
                      + {activeMenu === "chat" ? t("common.chat") : t("chatsettingStudio.color")}
                    </button>
                  </>
                )}
              </div>
            </div>
            )
          ) : (
            <div className="flex flex-col items-center gap-3 py-1">
              <div className="w-full max-w-[420px] rounded-xs border-2 border-t-white border-r-[#555555] border-b-[#555555] border-l-white bg-[#C6C6C6] p-2.5 shadow-md select-none sm:p-3">
                <div className="mb-1.5 flex items-center justify-between gap-2 sm:mb-2">
                  <button
                    type="button"
                    onClick={() =>
                      setSelection(
                        activeMenu === "main"
                          ? { kind: "title" }
                          : { kind: "submenu_title", menu: activeMenu }
                      )
                    }
                    className="cursor-pointer text-left font-[Minecraft] text-sm text-[#404040] hover:underline"
                  >
                    {(activeMenu === "main"
                      ? inventoryTitle
                      : getSubmenuTitle(activeMenu)
                    ).replace(/<[^>]+>/g, "")}
                  </button>
                  {activeMenu !== "main" && (
                    <button
                      type="button"
                      onClick={backToMainMenu}
                      className="fp-mc-btn flex h-7 cursor-pointer items-center px-2.5 font-[Minecraft] text-[11px] text-white"
                    >
                      ← {t("chatsettingStudio.back")}
                    </button>
                  )}
                </div>

                {activeMenu === "main" ? (
                  <div className="grid grid-cols-9 gap-0">
                    {Array.from({ length: 54 }).map((_, idx) => {
                      const found = Object.entries(slotMap).find(([, s]) => s === idx)
                      const submenuHere = menuBySlot.get(idx)
                      const active = selectedSlot === idx
                      const slotLabel = submenuHere
                        ? `${submenuHere.fallbackLabel} (#${idx})`
                        : found
                          ? `${found[0]} (#${idx})`
                          : t("chatsettingStudio.slot2", { idx })
                      const isDisabledPreview = found
                        ? Boolean(previewDisabledKeys[found[0]])
                        : false
                      return (
                        <button
                          key={idx}
                          type="button"
                          aria-label={slotLabel}
                          aria-pressed={active}
                          onClick={() => {
                            if (submenuHere) {
                              setSelection({ kind: "submenu", key: submenuHere.key })
                            } else if (found) {
                              setSelection({ kind: "checkbox", key: found[0] })
                            } else {
                              setSelection({ kind: "empty", slot: idx })
                            }
                          }}
                          onDoubleClick={() => {
                            if (submenuHere) openSubmenu(submenuHere.key)
                          }}
                          className={cn(
                            "relative flex aspect-square w-full cursor-pointer items-center justify-center border-2 border-t-[#373737] border-r-white border-b-white border-l-[#373737] bg-[#8B8B8B] transition-colors hover:bg-[#9E9E9E]",
                            active && "z-10 ring-2 ring-[#55A5FF] ring-inset"
                          )}
                        >
                          {submenuHere ? (
                            <MinecraftItemSprite
                              material={menuMat}
                              size={26}
                              className="size-[72%]"
                            />
                          ) : found ? (
                            <MinecraftItemSprite
                              material={isDisabledPreview ? disabledMat : enabledMat}
                              size={26}
                              className="size-[72%]"
                            />
                          ) : null}
                        </button>
                      )
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-9 gap-0">
                    {Array.from({
                      length: Math.max(
                        27,
                        Math.ceil((activeSubmenuItems.length + 1) / 9) * 9
                      ),
                    }).map((_, idx) => {
                      const item = activeSubmenuItems[idx]
                      const active =
                        activeSelection.kind === "submenu_item" &&
                        activeSelection.index === idx
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            if (item) {
                              setSelection({
                                kind: "submenu_item",
                                menu: activeMenu,
                                index: idx,
                              })
                            } else {
                              setSelection({ kind: "submenu_add", menu: activeMenu })
                            }
                          }}
                          className={cn(
                            "relative flex aspect-square w-full cursor-pointer items-center justify-center border-2 border-t-[#373737] border-r-white border-b-white border-l-[#373737] bg-[#8B8B8B] transition-colors hover:bg-[#9E9E9E]",
                            active && "z-10 ring-2 ring-[#55A5FF] ring-inset"
                          )}
                        >
                          {item && (
                            <MinecraftItemSprite
                              material={item.material}
                              size={26}
                              className="size-[72%]"
                            />
                          )}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {(selectedDialogItem || selectedSubItem || activeSelection.kind === "empty") && (
            <div className="flex w-full justify-center">
              {isHytale ? (
                <div className="flex w-fit max-w-full flex-col gap-0.5 rounded-lg border border-[#c8a96e]/35 bg-[#121926] px-3 py-2 text-left shadow-lg select-none">
                  {selectedSubItem ? (
                    <>
                      <MiniMessageText
                        text={resolveMm(
                          selectedSubItem.titleRaw,
                          selectedSubItem.mergedFColors
                        )}
                        className="block text-sm font-medium text-white"
                      />
                      {selectedSubItem.loreRaw && (
                        <MiniMessageText
                          text={resolveMm(
                            selectedSubItem.loreRaw,
                            selectedSubItem.mergedFColors
                          )}
                          className="mt-0.5 block text-xs leading-snug whitespace-pre-wrap text-[#9eb0c8]"
                        />
                      )}
                    </>
                  ) : selectedDialogItem ? (
                    <>
                      <MiniMessageText
                        text={resolveMm(selectedDialogItem.titleRaw)}
                        className="block text-sm font-medium text-white"
                      />
                      {selectedDialogItem.loreRaw && (
                        <MiniMessageText
                          text={resolveMm(selectedDialogItem.loreRaw)}
                          className="mt-0.5 block text-xs leading-snug whitespace-pre-wrap text-[#9eb0c8]"
                        />
                      )}
                    </>
                  ) : (
                    <span className="text-xs text-[#9eb0c8]">
                      {activeSelection.kind === "empty"
                        ? t("chatsettingStudio.slotIsEmpty", { slot: activeSelection.slot })
                        : ""}
                    </span>
                  )}
                </div>
              ) : (
                <VanillaMinecraftTooltip>
                  {selectedSubItem ? (
                    <>
                      <MiniMessageText
                        text={resolveMm(
                          selectedSubItem.titleRaw,
                          selectedSubItem.mergedFColors
                        )}
                        className="block font-[Minecraft] text-sm text-white [text-shadow:1.5px_1.5px_0px_rgba(0,0,0,0.8)]"
                      />
                      {selectedSubItem.loreRaw && (
                        <MiniMessageText
                          text={resolveMm(
                            selectedSubItem.loreRaw,
                            selectedSubItem.mergedFColors
                          )}
                          className="mt-0.5 block font-[Minecraft] text-xs leading-snug whitespace-pre-wrap text-[#AAAAAA] [text-shadow:1.5px_1.5px_0px_rgba(0,0,0,0.8)]"
                        />
                      )}
                    </>
                  ) : selectedDialogItem ? (
                    <>
                      <MiniMessageText
                        text={resolveMm(selectedDialogItem.titleRaw)}
                        className="block font-[Minecraft] text-sm text-white [text-shadow:1.5px_1.5px_0px_rgba(0,0,0,0.8)]"
                      />
                      {selectedDialogItem.loreRaw && (
                        <MiniMessageText
                          text={resolveMm(selectedDialogItem.loreRaw)}
                          className="mt-0.5 block font-[Minecraft] text-xs leading-snug whitespace-pre-wrap text-[#AAAAAA] [text-shadow:1.5px_1.5px_0px_rgba(0,0,0,0.8)]"
                        />
                      )}
                    </>
                  ) : (
                    <span className="text-xs text-[#AAAAAA]">
                      {activeSelection.kind === "empty"
                        ? t("chatsettingStudio.slotIsEmpty", { slot: activeSelection.slot })
                        : ""}
                    </span>
                  )}
                </VanillaMinecraftTooltip>
              )}
            </div>
          )}

          {activeMenu === "main" && hiddenCheckboxes.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-border/60 bg-card/30 px-3 py-2 text-xs text-muted-foreground">
              <span>{t("chatsettingStudio.hiddenSlot1")}</span>
              {hiddenCheckboxes.map(([k]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSelection({ kind: "checkbox", key: k })}
                  className="rounded border border-border/70 bg-background/60 px-2 py-0.5 font-mono text-[11px] text-foreground hover:border-primary/60"
                >
                  {k}
                </button>
              ))}
            </div>
          )}
        </div>
      }
      previewFooter={
        activeSelection.kind === "checkbox" ? (
          <MiniMessageField
            label={t("chatsettingStudio.buttonLabel", { key: activeSelection.key })}
            rows={2}
            value={String(cbTypesLoc[activeSelection.key] ?? "")}
            onChange={(next) =>
              updateChatSettingLoc(`checkbox.types.${activeSelection.key}`, next)
            }
          />
        ) : activeSelection.kind === "submenu" ? (
          <MiniMessageField
            label={t("chatsettingStudio.submenuLabelAndTooltip", { key: activeSelection.key })}
            rows={3}
            value={getSubmenuItemRaw(activeSelection.key)}
            onChange={(next) =>
              updateChatSettingLoc(`menu.${activeSelection.key}.item`, next)
            }
          />
        ) : activeSelection.kind === "title" ? (
          <MiniMessageField
            label={t("chatsettingStudio.menuDialogTitle")}
            rows={2}
            value={inventoryTitle}
            onChange={(next) => updateChatSettingLoc("inventory", next)}
          />
        ) : activeSelection.kind === "submenu_title" ? (
          <MiniMessageField
            label={t("chatsettingStudio.submenuTitle", { menu: activeSelection.menu })}
            rows={2}
            value={getSubmenuTitle(activeSelection.menu)}
            onChange={(next) =>
              updateChatSettingLoc(`menu.${activeSelection.menu}.inventory`, next)
            }
          />
        ) : activeSelection.kind === "submenu_item" && selectedSubItem ? (
          <MiniMessageField
            label={t("chatsettingStudio.optionLabelAndTooltip", { name: selectedSubItem.name })}
            rows={3}
            value={selectedSubItem.rawText}
            onChange={(next) =>
              updateChatSettingLoc(
                `menu.${activeSelection.menu}.types.${selectedSubItem.name}`,
                next
              )
            }
          />
        ) : undefined
      }
      inspector={
        <>
          {isHytale ? (
            <InspectorSection title={t("chatsettingStudio.hytaleUiGrid")}>
              <EditorSliderField
                label={t("chatsettingStudio.columns")}
                displayValue={String(modernColumns)}
                value={modernColumns}
                min={1}
                max={8}
                step={1}
                onValueChange={(v) => updateChatSettingCfg("modern.columns", v)}
              />
              <div className="grid grid-cols-2 gap-2.5">
                <Field>
                  <FieldLabel>{t("chatsettingStudio.panelWidth")}</FieldLabel>
                  <Input
                    type="number"
                    min={400}
                    max={2400}
                    value={modernPanelWidth}
                    onChange={(e) =>
                      updateChatSettingCfg(
                        "modern.panel_width",
                        Number(e.target.value) || 1700
                      )
                    }
                    className="font-mono text-xs"
                  />
                </Field>
                <Field>
                  <FieldLabel>{t("chatsettingStudio.panelHeight")}</FieldLabel>
                  <Input
                    type="number"
                    min={200}
                    max={1200}
                    value={modernPanelHeight}
                    onChange={(e) =>
                      updateChatSettingCfg(
                        "modern.panel_height",
                        Number(e.target.value) || 430
                      )
                    }
                    className="font-mono text-xs"
                  />
                </Field>
                <Field>
                  <FieldLabel>{t("chatsettingStudio.buttonWidth")}</FieldLabel>
                  <Input
                    type="number"
                    min={60}
                    max={600}
                    value={modernButtonWidth}
                    onChange={(e) =>
                      updateChatSettingCfg(
                        "modern.button_width",
                        Number(e.target.value) || 300
                      )
                    }
                    className="font-mono text-xs"
                  />
                </Field>
                <Field>
                  <FieldLabel>{t("chatsettingStudio.buttonHeight")}</FieldLabel>
                  <Input
                    type="number"
                    min={24}
                    max={120}
                    value={modernButtonHeight}
                    onChange={(e) =>
                      updateChatSettingCfg(
                        "modern.button_height",
                        Number(e.target.value) || 40
                      )
                    }
                    className="font-mono text-xs"
                  />
                </Field>
              </div>
              <EditorSliderField
                label={t("chatsettingStudio.buttonPadding")}
                displayValue={`${modernButtonPadding} px`}
                value={modernButtonPadding}
                min={0}
                max={40}
                step={2}
                onValueChange={(v) =>
                  updateChatSettingCfg("modern.button_padding", v)
                }
              />
            </InspectorSection>
          ) : (
            <InspectorSection
              title={t("chatsettingStudio.dialog1216")}
              checked={modernEnable}
              onCheckedChange={(next) => {
                updateChatSettingCfg("modern.enable", next)
                setViewMode(next ? "dialog" : "chest")
              }}
            >
              {effectiveViewMode === "dialog" && (
                <>
                  <EditorSliderField
                    label={t("chatsettingStudio.columns")}
                    displayValue={String(modernColumns)}
                    value={modernColumns}
                    min={1}
                    max={8}
                    step={1}
                    onValueChange={(v) => updateChatSettingCfg("modern.columns", v)}
                  />
                  <EditorSliderField
                    label={t("chatsettingStudio.buttonWidth")}
                    displayValue={`${modernButtonWidth} px`}
                    value={Math.min(240, modernButtonWidth)}
                    min={60}
                    max={240}
                    step={5}
                    onValueChange={(v) =>
                      updateChatSettingCfg("modern.button_width", v)
                    }
                  />
                </>
              )}
            </InspectorSection>
          )}

          <InspectorSection
            title={
              activeSelection.kind === "checkbox"
                ? activeSelection.key
                : activeSelection.kind === "submenu"
                  ? (submenuDefs.find((s) => s.key === activeSelection.key)
                      ?.fallbackLabel ?? activeSelection.key)
                  : activeSelection.kind === "submenu_item" && selectedSubItem
                    ? selectedSubItem.name
                    : activeSelection.kind === "submenu_add"
                      ? t("chatsettingStudio.newOption")
                      : activeSelection.kind === "empty"
                        ? t("chatsettingStudio.slot", { slot: activeSelection.slot })
                        : t("common.title")
            }
          >
            {activeSelection.kind === "checkbox" ? (
              <>
                <Field>
                  <FieldLabel>
                    {t("chatsettingStudio.slotOrder1Hides")}
                  </FieldLabel>
                  <Input
                    type="number"
                    min={-1}
                    max={53}
                    value={slotMap[activeSelection.key] ?? 0}
                    onChange={(e) => {
                      const raw = e.target.value
                      if (raw === "" || raw === "-") return
                      const parsed = Number(raw)
                      if (Number.isNaN(parsed)) return
                      const nextSlot = Math.max(-1, Math.min(53, parsed))
                      updateChatSettingCfg(
                        `checkbox.types.${activeSelection.key}`,
                        nextSlot
                      )
                    }}
                    className="max-w-28 font-mono"
                  />
                </Field>
                <EditorCheckbox
                  label={t("chatsettingStudio.previewDisabledState")}
                  checked={Boolean(previewDisabledKeys[activeSelection.key])}
                  onCheckedChange={(checked) =>
                    setPreviewDisabledKeys((prev) => ({
                      ...prev,
                      [activeSelection.key]: checked,
                    }))
                  }
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="w-full text-destructive hover:text-destructive"
                  onClick={() => {
                    const keyToRemove = activeSelection.key
                    onUpdateBundle((prev) => ({
                      ...prev,
                      command: setAtPath(
                        prev.command,
                        `chatsetting.checkbox.types.${keyToRemove}`,
                        undefined
                      ),
                      localizations: mapBundleLocalizations(
                        prev.localizations,
                        (_k, v) =>
                          setAtPath(
                            v,
                            `command.chatsetting.checkbox.types.${keyToRemove}`,
                            undefined
                          )
                      ),
                    }))
                  }}
                >
                  <Trash2 className="size-3.5" />
                  {t("chatsettingStudio.removeFromMenu")}
                </Button>
              </>
            ) : activeSelection.kind === "submenu" ? (
              <Field>
                <FieldLabel>
                  {t("chatsettingStudio.slotOrder1Hides")}
                </FieldLabel>
                <Input
                  type="number"
                  min={-1}
                  max={53}
                  value={
                    submenuDefs.find((s) => s.key === activeSelection.key)
                      ?.slot ?? 0
                  }
                  onChange={(e) => {
                    const raw = e.target.value
                    if (raw === "" || raw === "-") return
                    const parsed = Number(raw)
                    if (Number.isNaN(parsed)) return
                    const nextSlot = Math.max(-1, Math.min(53, parsed))
                    updateChatSettingCfg(
                      `menu.${activeSelection.key}.slot`,
                      nextSlot
                    )
                  }}
                  className="max-w-28 font-mono"
                />
              </Field>
            ) : activeSelection.kind === "submenu_item" && selectedSubItem ? (
              <>
                {activeSelection.menu !== "chat" && (
                  <div className="space-y-2.5">
                    {Array.from(
                      new Set([
                        ...Object.keys(selectedSubItem.colors ?? {}),
                        ...(Object.keys(selectedSubItem.colors ?? {}).length === 0
                          ? ["1", "2", "3", "4"]
                          : []),
                      ])
                    )
                      .sort((a, b) => Number(a) - Number(b))
                      .map((slotNum) => {
                      const rawCol = String(
                        selectedSubItem.colors?.[slotNum] ?? ""
                      )
                      return (
                        <Field key={slotNum}>
                          <FieldLabel className="flex items-center justify-between">
                            <span>{`<fcolor:${slotNum}>`}</span>
                            <span className="font-mono text-[11px] font-normal text-muted-foreground">
                              {rawCol === "null"
                                ? t("chatsettingStudio.unchanged")
                                : rawCol === ""
                                  ? t("chatsettingStudio.reset")
                                  : ""}
                            </span>
                          </FieldLabel>
                          <Input
                            value={rawCol}
                            onChange={(e) =>
                              updateSubmenuItemCfg(
                                activeSelection.menu,
                                activeSelection.index,
                                (cur) => ({
                                  ...cur,
                                  colors: {
                                    ...(isObj(cur.colors)
                                      ? (cur.colors as JsonRecord)
                                      : { 1: "", 2: "", 3: "", 4: "" }),
                                    [slotNum]: e.target.value,
                                  },
                                })
                              )
                            }
                            placeholder="<gradient:#6BB6FF:#4DA6FF> / null"
                            className="font-mono text-xs"
                          />
                        </Field>
                      )
                    })}
                  </div>
                )}
                {effectiveViewMode === "chest" && (
                  <Field>
                    <FieldLabel>{t("chatsettingStudio.chestIcon")}</FieldLabel>
                    <MinecraftItemCombobox
                      value={selectedSubItem.material}
                      onChange={(nextMat) =>
                        updateSubmenuItemCfg(
                          activeSelection.menu,
                          activeSelection.index,
                          (cur) => ({ ...cur, material: nextMat })
                        )
                      }
                    />
                  </Field>
                )}
                {selectedSubItem.name !== "default" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="w-full text-destructive hover:text-destructive"
                    onClick={() =>
                      deleteSubmenuItem(
                        activeSelection.menu,
                        activeSelection.index
                      )
                    }
                  >
                    <Trash2 className="size-3.5" />
                    {t("chatsettingStudio.deleteOption")}
                  </Button>
                )}
              </>
            ) : activeSelection.kind === "submenu_add" ? (
              <form
                className="space-y-2.5"
                onSubmit={(e) => {
                  e.preventDefault()
                  const menuKey = activeSelection.menu
                  const cleanName = sanitizeConfigKey(newSubName, {
                    allowHyphen: true,
                  })
                  if (!cleanName) return
                  const existing = getSubmenuTypesCfg(menuKey)
                  if (existing.some((x) => String(x.name) === cleanName)) return
                  const newEntry: JsonRecord =
                    menuKey === "chat"
                      ? { name: cleanName, material: "PAPER" }
                      : {
                          name: cleanName,
                          material: "LIGHT_BLUE_DYE",
                          colors:
                            menuKey === "see"
                              ? {
                                  1: "<gradient:#6BB6FF:#4DA6FF>",
                                  2: "<gradient:#A6D8FF:#6BB6FF>",
                                  3: "null",
                                  4: "null",
                                }
                              : {
                                  1: "null",
                                  2: "null",
                                  3: "<gradient:#6BB6FF:#4DA6FF>",
                                  4: "<gradient:#A6D8FF:#6BB6FF>",
                                },
                        }
                  const labelText =
                    newSubLabel.trim() ||
                    (menuKey === "chat"
                      ? `<fcolor:2>${cleanName}`
                      : `<gradient:#6BB6FF:#4DA6FF>${cleanName}<br><fcolor:1>(local) <fcolor:2><nickname><fcolor:3>: привет мир! <br><fcolor:1>(global) <fcolor:2><nickname><fcolor:4>: привет мир!`)
                  onUpdateBundle((prev) => ({
                    ...prev,
                    command: setAtPath(
                      prev.command,
                      `chatsetting.menu.${menuKey}.types`,
                      [...existing, newEntry]
                    ),
                    localizations: mapBundleLocalizations(
                      prev.localizations,
                      (_k, v) =>
                        setAtPath(
                          v,
                          `command.chatsetting.menu.${menuKey}.types.${cleanName}`,
                          labelText
                        )
                    ),
                  }))
                  setSelection({
                    kind: "submenu_item",
                    menu: menuKey,
                    index: existing.length,
                  })
                  setNewSubName("")
                  setNewSubLabel("")
                }}
              >
                <p className="text-xs text-muted-foreground">
                  {activeSelection.menu === "chat"
                    ? t("chatsettingStudio.addsANewChatEntry")
                    : t("chatsettingStudio.addsANewColorTheme")}
                </p>
                <Input
                  value={newSubName}
                  onChange={(e) => setNewSubName(e.target.value)}
                  placeholder={
                    activeSelection.menu === "chat" ? "trade" : "ocean"
                  }
                  className="font-mono text-xs"
                />
                <Input
                  value={newSubLabel}
                  onChange={(e) => setNewSubLabel(e.target.value)}
                  placeholder={t("chatsettingStudio.optionLabel")}
                  className="text-xs"
                />
                <Button
                  type="submit"
                  size="sm"
                  variant="outline"
                  disabled={!newSubName.trim()}
                  className="w-full"
                >
                  <Plus className="size-3.5" />
                  {t("common.add")}
                </Button>
              </form>
            ) : activeSelection.kind === "title" ||
              activeSelection.kind === "submenu_title" ? (
              <p className="text-xs text-muted-foreground">
                {t("chatsettingStudio.editTheDialogAndChest")}
              </p>
            ) : activeSelection.kind === "empty" ? (
              <form
                className="space-y-2.5"
                onSubmit={(e) => {
                  e.preventDefault()
                  const cleanKey = sanitizeConfigKey(newSlotKey, {
                    uppercase: true,
                  })
                  if (!cleanKey) return
                  const targetSlot = activeSelection.slot
                  const label =
                    newSlotLabel.trim() || `<status_color>${cleanKey}`
                  onUpdateBundle((prev) => ({
                    ...prev,
                    command: setAtPath(
                      prev.command,
                      `chatsetting.checkbox.types.${cleanKey}`,
                      targetSlot
                    ),
                    localizations: mapBundleLocalizations(
                      prev.localizations,
                      (_k, v) =>
                        setAtPath(
                          v,
                          `command.chatsetting.checkbox.types.${cleanKey}`,
                          label
                        )
                    ),
                  }))
                  setSelection({ kind: "checkbox", key: cleanKey })
                  setNewSlotKey("")
                  setNewSlotLabel("")
                }}
              >
                <p className="text-xs text-muted-foreground">
                  {t("chatsettingStudio.addAModuleOrVanilla")}
                </p>
                <Input
                  value={newSlotKey}
                  onChange={(e) => setNewSlotKey(e.target.value)}
                  placeholder="COMMAND_WHITELIST / DEATH"
                  className="font-mono text-xs"
                />
                <Input
                  value={newSlotLabel}
                  onChange={(e) => setNewSlotLabel(e.target.value)}
                  placeholder={t("chatsettingStudio.buttonLabelEGWhitelist")}
                  className="text-xs"
                />
                <Button
                  type="submit"
                  size="sm"
                  variant="outline"
                  disabled={!newSlotKey.trim()}
                  className="w-full"
                >
                  <Plus className="size-3.5" />
                  {t("chatsettingStudio.addToSlot", { slot: activeSelection.slot })}
                </Button>
              </form>
            ) : null}
          </InspectorSection>

          {activeMenu === "main" && (
            <>
              <InspectorSection title={t("chatsettingStudio.buttonStatuses")}>
                <Field>
                  <FieldLabel>{t("chatsettingStudio.enabledColor")}</FieldLabel>
                  <Input
                    value={enabledColor}
                    onChange={(e) =>
                      updateChatSettingLoc("checkbox.enabled_color", e.target.value)
                    }
                    className="font-mono text-xs"
                  />
                </Field>
                <Field>
                  <FieldLabel>{t("chatsettingStudio.disabledColor")}</FieldLabel>
                  <Input
                    value={disabledColor}
                    onChange={(e) =>
                      updateChatSettingLoc("checkbox.disabled_color", e.target.value)
                    }
                    className="font-mono text-xs"
                  />
                </Field>
                <Field>
                  <FieldLabel>{t("chatsettingStudio.tooltipEnabled")}</FieldLabel>
                  <Input
                    value={enabledHover}
                    onChange={(e) =>
                      updateChatSettingLoc("checkbox.enabled_hover", e.target.value)
                    }
                    className="font-mono text-xs"
                  />
                </Field>
                <Field>
                  <FieldLabel>{t("chatsettingStudio.tooltipDisabled")}</FieldLabel>
                  <Input
                    value={disabledHover}
                    onChange={(e) =>
                      updateChatSettingLoc("checkbox.disabled_hover", e.target.value)
                    }
                    className="font-mono text-xs"
                  />
                </Field>
              </InspectorSection>

              {effectiveViewMode === "chest" && (
                <InspectorSection title={t("chatsettingStudio.chestIcons")}>
                  <Field>
                    <FieldLabel>{t("chatsettingStudio.enabledToggle")}</FieldLabel>
                    <MinecraftItemCombobox
                      value={enabledMat}
                      onChange={(nextMat) =>
                        updateChatSettingCfg("checkbox.enabled_material", nextMat)
                      }
                    />
                  </Field>
                  <Field>
                    <FieldLabel>{t("chatsettingStudio.disabledToggle")}</FieldLabel>
                    <MinecraftItemCombobox
                      value={disabledMat}
                      onChange={(nextMat) =>
                        updateChatSettingCfg("checkbox.disabled_material", nextMat)
                      }
                    />
                  </Field>
                  <Field>
                    <FieldLabel>{t("chatsettingStudio.submenuIcon")}</FieldLabel>
                    <MinecraftItemCombobox
                      value={menuMat}
                      onChange={(nextMat) =>
                        updateChatSettingCfg("menu.material", nextMat)
                      }
                    />
                  </Field>
                </InspectorSection>
              )}
            </>
          )}
        </>
      }
    >
      {null}
    </ModuleWorkspace>
  )
}
