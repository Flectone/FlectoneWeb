"use client"

import { createContext, type ReactNode, useContext, useMemo } from "react"
import type { ModuleDefinition } from "./bundle-types"

export type EditorPlatform = "minecraft" | "hytale"

const HYTALE_UNSUPPORTED_MODULE_IDS = new Set([
  "msg:anvil",
  "msg:book",
  "msg:bossbar",
  "msg:brand",
  "msg:objective",
  "msg:rightclick",
  "msg:serverlink",
  "msg:sign",
  "msg:status",
  "msg:tab",
  "fmt:object",
  "fmt:delete",
  "fmt:uniform",
  "cmd:deletemessage",
  "cmd:minesweeper",
  "cmd:poll",
  "cmd:rockpaperscissors",
  "cmd:sprite",
  "cmd:tictactoe",
  "cmd:whois",
])

const HYTALE_SUPPORTED_INTEGRATION_IDS = new Set([
  "int:discord",
  "int:telegram",
  "int:twitch",
  "int:deepl",
  "int:yandex",
  "int:luckperms",
  "int:placeholderapi",
  "int:icu",
])

export function isModuleSupportedOnPlatform(
  def: ModuleDefinition,
  platform: EditorPlatform
): boolean {
  if (platform !== "hytale") return true
  if (HYTALE_UNSUPPORTED_MODULE_IDS.has(def.id)) return false
  if (
    def.group === "integrations" &&
    !HYTALE_SUPPORTED_INTEGRATION_IDS.has(def.id)
  ) {
    return false
  }
  return true
}

export function resolvePlatformDocsHref(
  href: string,
  platform: EditorPlatform
): string {
  if (
    platform === "hytale" &&
    href.startsWith("/pulse/docs/") &&
    !href.startsWith("/pulse/docs/hytale/")
  ) {
    return href.replace("/pulse/docs/", "/pulse/docs/hytale/")
  }
  return href
}

interface EditorPlatformContextValue {
  platform: EditorPlatform
  isHytale: boolean
}

const EditorPlatformContext = createContext<EditorPlatformContextValue>({
  platform: "minecraft",
  isHytale: false,
})

export function EditorPlatformProvider({
  platform,
  children,
}: {
  platform: EditorPlatform
  children: ReactNode
}) {
  const value = useMemo(
    () => ({ platform, isHytale: platform === "hytale" }),
    [platform]
  )

  return (
    <EditorPlatformContext.Provider value={value}>
      {children}
    </EditorPlatformContext.Provider>
  )
}

export function useEditorPlatform(): EditorPlatformContextValue {
  return useContext(EditorPlatformContext)
}
