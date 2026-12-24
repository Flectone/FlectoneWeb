"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import {
  Gauge,
  List,
  MessageCircle,
  MessageSquare,
  PanelTop,
  Server,
} from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { cn } from "@/lib/utils"
import { getAtPath, isPlainObject } from "../../editor/_lib/bundle-diff"
import type {
  JsonRecord,
  PulseConfigBundle,
} from "../../editor/_lib/bundle-types"
import { localizeModule } from "../../editor/_lib/editor-i18n"
import { EditorPlatformProvider } from "../../editor/_lib/editor-platform"
import {
  setActiveEditorPlatform,
  setActiveSessionMedia,
} from "../../editor/_lib/minimessage-helper"
import { MODULE_MAP } from "../../editor/_lib/module-catalog"
import { EditorScopedStyles } from "../../editor/_components/editor-scoped-styles"
import {
  EditorEmbeddedProvider,
  EditorMediaProvider,
  EditorSaveActionProvider,
} from "../../editor/_components/module-header"
import { SmartModuleView } from "../../editor/_components/smart-module-view"
import { BundleBossBarStudio } from "../../editor/_components/studios/bossbar-studio"
import { BundleChatStudio } from "../../editor/_components/studios/chat-studio"
import { BundleSidebarStudio } from "../../editor/_components/studios/sidebar-studio"
import { BundleStatusStudio } from "../../editor/_components/studios/status-studio"
import { BundleTabStudio } from "../../editor/_components/studios/tab-studio"

type ShowcaseModule =
  | "msg_chat"
  | "msg_tab"
  | "msg_status"
  | "msg_sidebar"
  | "msg_bossbar"
  | "msg_bubble"

const NAV_ITEMS: Array<{
  id: ShowcaseModule
  icon: typeof MessageSquare
}> = [
  { id: "msg_chat", icon: MessageSquare },
  { id: "msg_tab", icon: PanelTop },
  { id: "msg_status", icon: Server },
  { id: "msg_sidebar", icon: List },
  { id: "msg_bossbar", icon: Gauge },
  { id: "msg_bubble", icon: MessageCircle },
]

export default function EditorPreview({
  bundle: initialBundle,
}: {
  bundle: PulseConfigBundle
}) {
  const t = useTranslations("FlectonePulse.Main.Editor")
  const tModules = useTranslations("PulseEditor.modules")
  const locale = useLocale()
  const uiLocale = locale === "en" ? "en" : "ru"

  const [bundle, setBundle] = useState<PulseConfigBundle>(() => {
    setActiveEditorPlatform("minecraft")
    setActiveSessionMedia({}, {}, {})
    return initialBundle
  })
  const [activeModule, setActiveModule] = useState<ShowcaseModule>("msg_chat")
  const [uploadedImages, setUploadedImages] = useState<Record<string, string>>(
    {}
  )
  const [mediaRevision, setMediaRevision] = useState(0)

  const handleUpdateBundle = useCallback(
    (updater: (prev: PulseConfigBundle) => PulseConfigBundle) => {
      setBundle(updater)
    },
    []
  )

  useEffect(() => {
    setActiveEditorPlatform("minecraft")
    setActiveSessionMedia({}, {}, uploadedImages)
  }, [uploadedImages])

  const uploadImage = useCallback((fileName: string, dataUri: string) => {
    setUploadedImages((prev) => {
      const next = { ...prev, [fileName]: dataUri }
      setActiveSessionMedia({}, {}, next)
      return next
    })
    setMediaRevision((prev) => prev + 1)
  }, [])

  const mediaValue = useMemo(
    () => ({ uploadedImages, mediaRevision, uploadImage }),
    [uploadedImages, mediaRevision, uploadImage]
  )

  const fcolors = useMemo<Record<string, string>>(() => {
    const raw = getAtPath(bundle.message, "format.fcolor.default_colors")
    if (isPlainObject(raw)) {
      return Object.fromEntries(
        Object.entries(raw as JsonRecord).map(([k, v]) => [k, String(v)])
      )
    }
    return { "1": "#A6D8FF", "2": "#5494FF", "3": "#D4E9FF", "4": "#FFFFFF" }
  }, [bundle.message])

  const bubbleDef = useMemo(() => {
    const raw = MODULE_MAP.get("msg:bubble")
    return raw ? localizeModule(raw, uiLocale) : undefined
  }, [uiLocale])

  return (
    <EditorPlatformProvider platform="minecraft">
      <EditorMediaProvider value={mediaValue}>
        <EditorSaveActionProvider action={null}>
          <EditorEmbeddedProvider embedded>
            <div className="flex w-full flex-col items-center gap-6">
              <div className="max-w-2xl space-y-2 text-center">
                <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                  {t("cardTitle")}
                </h2>
                <p className="text-sm text-balance text-muted-foreground sm:text-base">
                  {t("cardDescription")}
                </p>
              </div>

              <div className="grid w-full grid-cols-1 overflow-hidden rounded-2xl border bg-card lg:grid-cols-12">
                <div className="flex flex-col justify-between border-b p-3 lg:col-span-4 lg:border-r lg:border-b-0">
                  <div className="flex flex-col gap-1">
                    {NAV_ITEMS.map(({ id, icon: Icon }) => {
                      const isActive = activeModule === id
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setActiveModule(id)}
                          className={cn(
                            "flex w-full cursor-pointer items-start gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors",
                            isActive
                              ? "bg-secondary text-foreground"
                              : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                          )}
                        >
                          <Icon
                            className={cn(
                              "mt-0.5 size-4 shrink-0",
                              isActive
                                ? "text-primary"
                                : "text-muted-foreground"
                            )}
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold">
                              {tModules(`${id}.title`)}
                            </div>
                            <div className="mt-0.5 line-clamp-2 text-xs leading-snug text-muted-foreground">
                              {tModules(`${id}.description`)}
                            </div>
                          </div>
                        </button>
                      )
                    })}
                  </div>

                  <div className="mt-4 border-t pt-3">
                    <Link href="/pulse/editor" className="block w-full">
                      <Button className="w-full">{t("openButton")}</Button>
                    </Link>
                  </div>
                </div>

                <div className="fp-editor-root fp-scroll min-w-0 lg:col-span-8 lg:h-[744px] lg:overflow-y-auto">
                  <EditorScopedStyles />
                  {activeModule === "msg_chat" && (
                    <BundleChatStudio
                      bundle={bundle}
                      fcolors={fcolors}
                      onUpdateBundle={handleUpdateBundle}
                    />
                  )}
                  {activeModule === "msg_tab" && (
                    <BundleTabStudio
                      bundle={bundle}
                      fcolors={fcolors}
                      onUpdateBundle={handleUpdateBundle}
                    />
                  )}
                  {activeModule === "msg_status" && (
                    <BundleStatusStudio
                      bundle={bundle}
                      fcolors={fcolors}
                      onUpdateBundle={handleUpdateBundle}
                    />
                  )}
                  {activeModule === "msg_sidebar" && (
                    <BundleSidebarStudio
                      bundle={bundle}
                      fcolors={fcolors}
                      onUpdateBundle={handleUpdateBundle}
                    />
                  )}
                  {activeModule === "msg_bossbar" && (
                    <BundleBossBarStudio
                      bundle={bundle}
                      fcolors={fcolors}
                      onUpdateBundle={handleUpdateBundle}
                    />
                  )}
                  {activeModule === "msg_bubble" && bubbleDef && (
                    <SmartModuleView
                      def={bubbleDef}
                      bundle={bundle}
                      fcolors={fcolors}
                      onUpdateBundle={handleUpdateBundle}
                    />
                  )}
                </div>
              </div>
            </div>
          </EditorEmbeddedProvider>
        </EditorSaveActionProvider>
      </EditorMediaProvider>
    </EditorPlatformProvider>
  )
}
