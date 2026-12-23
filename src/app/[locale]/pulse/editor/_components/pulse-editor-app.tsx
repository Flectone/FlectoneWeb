"use client"

import {
  type ComponentType,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react"
import Image from "next/image"
import { useTopLoader } from "nextjs-toploader"
import {
  AlertTriangle,
  Braces,
  ChevronDown,
  ChevronRight,
  FileDiff,
  Folder,
  FolderOpen,
  Languages,
  Leaf,
  MoreHorizontal,
  PanelLeft,
  Pickaxe,
  Redo2,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Undo2,
  X,
} from "lucide-react"
import { Link, useRouter } from "@/i18n/navigation"
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from "fumadocs-ui/components/ui/popover"
import ThemeToggle from "@/components/shared/theme-toggle"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { toast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"
import {
  computeBundleInspectorIssues,
  computeBundlePatch,
  computeModifiedModuleCounts,
  formatPointerPath,
  getAtPath,
  isPlainObject,
  KNOWN_HYTALE_PLUGINS,
  revertBundleFile,
  revertBundleOperation,
  setAtPath,
} from "../_lib/bundle-diff"
import type {
  ModuleDefinition,
  PulseConfigBundle,
  SidebarGroupId,
  StudioProps,
} from "../_lib/bundle-types"
import type { SERVER_SCENARIOS } from "../_lib/default-state"
import {
  applyInspectorFixToBundle,
  applyScenarioToBundle,
} from "../_lib/editor-actions"
import {
  localizeModule,
  localizeSidebarGroupTitle,
  useEditorI18n,
} from "../_lib/editor-i18n"
import {
  type EditorPlatform,
  EditorPlatformProvider,
  isModuleSupportedOnPlatform,
} from "../_lib/editor-platform"
import {
  EditorSessionError,
  type EditorSessionMeta,
  fetchEditorSession,
  heartbeatEditorSession,
  loadStoredEditorSession,
  updateStoredSessionAfterApply,
} from "../_lib/editor-session"
import {
  ALL_MODULES,
  MODULE_MAP,
  SIDEBAR_GROUPS,
} from "../_lib/module-catalog"
import {
  extractCustomPlaceholdersFromBundle,
  setActiveEditorPlatform,
  setActiveExternalPlaceholderFallback,
  setActiveExternalPlaceholders,
  setActiveSessionMedia,
} from "../_lib/minimessage-helper"
import type { InspectorFixKey } from "../_lib/types"
import { ApplyDialog } from "./apply-dialog"
import { IntegrationStudio } from "./integration-studio"
import {
  EditorMediaProvider,
  EditorSaveActionProvider,
  ModuleWorkspace,
} from "./module-header"
import { DiffView, InspectorView } from "./other-studios"
import { PaletteStudio } from "./palette-studio"
import { SmartModuleView } from "./smart-module-view"
import { BundleAutoStudio } from "./studios/auto-studio"
import { BundleBossBarStudio } from "./studios/bossbar-studio"
import { BundleChatStudio } from "./studios/chat-studio"
import { BundleChatSettingStudio } from "./studios/chatsetting-studio"
import { FormatAnimationStudio } from "./studios/format-animation-studio"
import { BundleObjectStudio } from "./studios/object-studio"
import { FormatConditionStudio } from "./studios/format-condition-studio"
import { FormatPaddingStudio } from "./studios/format-padding-studio"
import { FormatQuestionAnswerStudio } from "./studios/format-qa-studio"
import { FormatReplacementStudio } from "./studios/format-replacement-studio"
import { BundleScenariosStudio } from "./studios/scenarios-studio"
import { BundlePlaceholdersStudio } from "./studios/placeholders-studio"
import {
  BundleObjectiveStudio,
  BundleScoreboardStudio,
} from "./studios/scoreboard-studio"
import { BundleSidebarStudio } from "./studios/sidebar-studio"
import {
  BundleServerLinkStudio,
  BundleStatusStudio,
} from "./studios/status-studio"
import { BundleTabStudio } from "./studios/tab-studio"

const DEFAULT_SELECTED_PLUGINS = ["TAB", "LiteBans"]
const DEFAULT_HYTALE_PLUGINS = [...KNOWN_HYTALE_PLUGINS]

const MAX_HISTORY = 80

const LOCALE_OPTIONS = [
  { code: "ru", name: "Русский" },
  { code: "en", name: "English" },
] as const

const STANDARD_STUDIOS: Partial<
  Record<NonNullable<ModuleDefinition["customStudio"]>, ComponentType<StudioProps>>
> = {
  chats: BundleChatStudio,
  auto: BundleAutoStudio,
  bossbar: BundleBossBarStudio,
  tab: BundleTabStudio,
  sidebar: BundleSidebarStudio,
  scoreboard: BundleScoreboardStudio,
  objective: BundleObjectiveStudio,
  status: BundleStatusStudio,
  serverlink: BundleServerLinkStudio,
  object: BundleObjectStudio,
  animation: FormatAnimationStudio,
  condition: FormatConditionStudio,
  replacement: FormatReplacementStudio,
  question_answer: FormatQuestionAnswerStudio,
  padding: FormatPaddingStudio,
  chatsetting: BundleChatSettingStudio,
}

function extractFColors(bundle: PulseConfigBundle): Record<string, string> {
  const raw = getAtPath(bundle.message, "format.fcolor.default_colors")
  if (isPlainObject(raw)) {
    const out: Record<string, string> = {}
    for (const [k, v] of Object.entries(raw)) {
      if (typeof v === "string") out[k] = v
    }
    if (Object.keys(out).length > 0) return out
  }
  return {
    "1": "#98FB98",
    "2": "#00FF7F",
    "3": "#D3D3D3",
    "4": "#FFFFFF",
  }
}

function getModuleEnabledState(
  def: ModuleDefinition,
  bundle: PulseConfigBundle
): boolean | null {
  if (!def.configFile || !def.configPath) return null
  const node = getAtPath(bundle[def.configFile], def.configPath)
  if (isPlainObject(node) && typeof node.enable === "boolean") {
    return node.enable
  }
  return null
}

export default function PulseEditorApp({
  initialBundle,
  hytaleBundle,
  initialPlatform = "minecraft",
}: {
  initialBundle: PulseConfigBundle
  hytaleBundle: PulseConfigBundle
  initialPlatform?: EditorPlatform
}) {
  const { locale, isEn, t } = useEditorI18n()
  const router = useRouter()
  const topLoader = useTopLoader()
  const topLoaderRef = useRef(topLoader)
  useEffect(() => {
    topLoaderRef.current = topLoader
  })
  const [isSwitchingModule, startModuleTransition] = useTransition()
  const pendingSwitchRef = useRef(false)
  const bypassUnloadGuardRef = useRef(false)
  const [pendingLeaveAction, setPendingLeaveAction] = useState<
    | { kind: "docs" }
    | { kind: "locale"; locale: "ru" | "en" }
    | null
  >(null)
  const startingBundle =
    initialPlatform === "hytale" ? hytaleBundle : initialBundle
  const [platform, setPlatform] = useState<EditorPlatform>(() => {
    setActiveEditorPlatform(initialPlatform)
    return initialPlatform
  })
  const [baseBundle, setBaseBundle] = useState<PulseConfigBundle>(startingBundle)
  const [sessionMeta, setSessionMeta] = useState<EditorSessionMeta | null>(null)
  const [uploadedImages, setUploadedImages] = useState<Record<string, string>>(
    {}
  )
  const [mediaRevision, setMediaRevision] = useState(0)
  const [loadingSession, setLoadingSession] = useState(false)
  const capturedSessionIdRef = useRef<string | null>(null)
  const [historyState, setHistoryState] = useState<{
    entries: PulseConfigBundle[]
    index: number
  }>({
    entries: [startingBundle],
    index: 0,
  })

  const bundle = historyState.entries[historyState.index] ?? baseBundle
  const [activeModuleId, setActiveModuleId] = useState<string>("msg:chat")
  const [placeholderPrefs, setPlaceholderPrefs] = useState<{
    values: Record<string, string>
    fallback: string | null
    customKeys: string[]
  }>({ values: {}, fallback: null, customKeys: [] })

  const persistPlaceholderPrefs = useCallback(
    (next: {
      values: Record<string, string>
      fallback: string | null
      customKeys: string[]
    }) => {
      setActiveExternalPlaceholders(next.values)
      setActiveExternalPlaceholderFallback(next.fallback)
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(
            "fp_editor_placeholders_v2",
            JSON.stringify(next)
          )
        } catch {}
      }
    },
    []
  )

  useEffect(() => {
    if (typeof window === "undefined") return
    try {
      const raw = window.localStorage.getItem("fp_editor_placeholders_v2")
      if (!raw) return
      const parsed = JSON.parse(raw) as Partial<{
        values: Record<string, string>
        fallback: string | null
        customKeys: string[]
      }>
      const loaded = {
        values: isPlainObject(parsed.values)
          ? Object.fromEntries(
              Object.entries(parsed.values).filter(
                (entry): entry is [string, string] =>
                  typeof entry[1] === "string"
              )
            )
          : {},
        fallback: typeof parsed.fallback === "string" ? parsed.fallback : null,
        customKeys: Array.isArray(parsed.customKeys)
          ? parsed.customKeys.filter((k): k is string => typeof k === "string")
          : [],
      }
      setActiveExternalPlaceholders(loaded.values)
      setActiveExternalPlaceholderFallback(loaded.fallback)
      Promise.resolve().then(() => setPlaceholderPrefs(loaded))
    } catch {}
  }, [])

  const updatePlaceholderValue = useCallback(
    (key: string, val: string) => {
      setPlaceholderPrefs((prev) => {
        const nextValues = { ...prev.values }
        if (prev.fallback === null && val === key) {
          delete nextValues[key]
        } else {
          nextValues[key] = val
        }
        const next = { ...prev, values: nextValues }
        persistPlaceholderPrefs(next)
        return next
      })
    },
    [persistPlaceholderPrefs]
  )

  const clearAllPlaceholders = useCallback(() => {
    setPlaceholderPrefs((prev) => {
      const next = { ...prev, values: {}, fallback: "" }
      persistPlaceholderPrefs(next)
      return next
    })
  }, [persistPlaceholderPrefs])

  const addCustomPlaceholder = useCallback(
    (key: string, val: string) => {
      setPlaceholderPrefs((prev) => {
        const nextCustom = prev.customKeys.includes(key)
          ? prev.customKeys
          : [...prev.customKeys, key]
        const nextValues = { ...prev.values, [key]: val }
        const next = { ...prev, customKeys: nextCustom, values: nextValues }
        persistPlaceholderPrefs(next)
        return next
      })
    },
    [persistPlaceholderPrefs]
  )

  const removeCustomPlaceholder = useCallback(
    (key: string) => {
      setPlaceholderPrefs((prev) => {
        const nextCustom = prev.customKeys.filter((k) => k !== key)
        const nextValues = { ...prev.values }
        delete nextValues[key]
        const next = { ...prev, customKeys: nextCustom, values: nextValues }
        persistPlaceholderPrefs(next)
        return next
      })
    },
    [persistPlaceholderPrefs]
  )

  const resetPlaceholderValues = useCallback(() => {
    const empty = { values: {}, fallback: null, customKeys: [] }
    persistPlaceholderPrefs(empty)
    setPlaceholderPrefs(empty)
  }, [persistPlaceholderPrefs])
  const [selectedPlugins, setSelectedPlugins] = useState<string[]>(
    initialPlatform === "hytale"
      ? DEFAULT_HYTALE_PLUGINS
      : DEFAULT_SELECTED_PLUGINS
  )

  useEffect(() => {
    setActiveEditorPlatform(platform)
  }, [platform])

  const supportedModules = useMemo(
    () => ALL_MODULES.filter((m) => isModuleSupportedOnPlatform(m, platform)),
    [platform]
  )

  const applyDemoPlatform = useCallback(
    (target: EditorPlatform) => {
      const targetBundle = target === "hytale" ? hytaleBundle : initialBundle
      setActiveSessionMedia({}, {}, {})
      setUploadedImages({})
      setMediaRevision((r) => r + 1)
      setActiveEditorPlatform(target)
      setPlatform(target)
      setBaseBundle(targetBundle)
      setHistoryState({ entries: [targetBundle], index: 0 })
      setSelectedPlugins(
        target === "hytale" ? DEFAULT_HYTALE_PLUGINS : DEFAULT_SELECTED_PLUGINS
      )
      setActiveModuleId((current) => {
        const def = MODULE_MAP.get(current)
        return def && isModuleSupportedOnPlatform(def, target)
          ? current
          : "msg:chat"
      })
      if (typeof window !== "undefined") {
        const nextUrl = new URL(window.location.href)
        if (target === "hytale") {
          nextUrl.searchParams.set("platform", "hytale")
        } else {
          nextUrl.searchParams.delete("platform")
        }
        window.history.replaceState(
          {},
          "",
          nextUrl.pathname + nextUrl.search + nextUrl.hash
        )
      }
    },
    [hytaleBundle, initialBundle]
  )

  useEffect(() => {
    if (typeof window === "undefined") return
    const currentUrl = new URL(window.location.href)
    const urlSessionId = currentUrl.searchParams.get("session")?.trim() || null
    const urlPlatformParam = currentUrl.searchParams
      .get("platform")
      ?.trim()
      .toLowerCase()

    if (urlSessionId) {
      capturedSessionIdRef.current = urlSessionId
      currentUrl.searchParams.delete("session")
      const cleanPath =
        currentUrl.pathname +
        (currentUrl.search ? currentUrl.search : "") +
        currentUrl.hash
      window.history.replaceState({}, "", cleanPath)
    }

    const sessionId = capturedSessionIdRef.current

    const applyLoadedSession = (loaded: {
      meta: EditorSessionMeta
      bundle: PulseConfigBundle
    }) => {
      const detectedPlatform: EditorPlatform =
        loaded.meta.platform?.toLowerCase() === "hytale" ? "hytale" : "minecraft"
      setActiveSessionMedia(
        loaded.meta.images ?? {},
        loaded.meta.textures ?? {},
        {}
      )
      setUploadedImages({})
      setMediaRevision((r) => r + 1)
      setActiveEditorPlatform(detectedPlatform)
      setPlatform(detectedPlatform)
      setBaseBundle(loaded.bundle)
      setHistoryState({ entries: [loaded.bundle], index: 0 })
      setSessionMeta(loaded.meta)
      setActiveModuleId((current) => {
        const def = MODULE_MAP.get(current)
        return def && isModuleSupportedOnPlatform(def, detectedPlatform)
          ? current
          : "msg:chat"
      })
      if (detectedPlatform === "hytale") {
        const mappedHytale = loaded.meta.plugins
          .map((p) => {
            if (p.toLowerCase().includes("placeholderapi")) {
              return "PlaceholderAPI"
            }
            if (p.toLowerCase().includes("luckperms")) return "LuckPerms"
            return p
          })
          .filter((p) => p === "LuckPerms" || p === "PlaceholderAPI")
        setSelectedPlugins(
          mappedHytale.length > 0
            ? Array.from(new Set(mappedHytale))
            : DEFAULT_HYTALE_PLUGINS
        )
      } else if (loaded.meta.plugins.length > 0) {
        const mapped = loaded.meta.plugins.map((p) => {
          if (p === "Essentials") return "EssentialsX"
          if (p === "PremiumVanish") return "SuperVanish"
          return p
        })
        setSelectedPlugins(Array.from(new Set(mapped)))
      }
    }

    let cancelled = false

    if (!sessionId) {
      const stored = loadStoredEditorSession(initialBundle, hytaleBundle)
      if (stored) {
        Promise.resolve().then(() => {
          if (!cancelled) applyLoadedSession(stored)
        })
      } else if (urlPlatformParam === "hytale" && initialPlatform !== "hytale") {
        Promise.resolve().then(() => {
          if (!cancelled) applyDemoPlatform("hytale")
        })
      }
      return () => {
        cancelled = true
      }
    }

    const claimPromise = fetchEditorSession(
      sessionId,
      initialBundle,
      hytaleBundle
    )
    Promise.resolve().then(() => {
      if (!cancelled) setLoadingSession(true)
    })

    claimPromise
      .then((loaded) => {
        if (cancelled) return
        capturedSessionIdRef.current = null
        applyLoadedSession(loaded)
      })
      .catch((err) => {
        if (cancelled) return
        capturedSessionIdRef.current = null
        const isNotFound =
          err instanceof EditorSessionError && err.code === "SESSION_NOT_FOUND"
        toast.add({
          type: "error",
          description: isNotFound
            ? t("pulseEditorApp.sessionExpiredOrNotFound")
            : t("pulseEditorApp.failedToLoadServerSession"),
        })
      })
      .finally(() => {
        if (!cancelled) setLoadingSession(false)
      })

    return () => {
      cancelled = true
    }
  }, [initialBundle, hytaleBundle, initialPlatform, applyDemoPlatform, t])

  const activeSessionId = sessionMeta?.sessionId ?? null
  const activePatchSecret = sessionMeta?.patchSecret ?? null
  useEffect(() => {
    if (!activeSessionId || !activePatchSecret) return

    const HEARTBEAT_INTERVAL_MS = 5 * 60 * 1000
    let hasActivity = false
    let lastPingAt = Date.now()
    let inFlight = false
    let disposed = false

    const sendHeartbeat = () => {
      if (disposed || inFlight) return
      const now = Date.now()
      if (!hasActivity || now - lastPingAt < HEARTBEAT_INTERVAL_MS) return
      hasActivity = false
      inFlight = true
      heartbeatEditorSession(activeSessionId, activePatchSecret)
        .then((res) => {
          if (disposed) return
          lastPingAt = Date.now()
          if (res.expiresAt) {
            setSessionMeta((prev) =>
              prev && prev.sessionId === activeSessionId
                ? { ...prev, expiresAt: res.expiresAt }
                : prev
            )
          }
        })
        .catch(() => {})
        .finally(() => {
          inFlight = false
        })
    }

    const markActive = () => {
      hasActivity = true
      sendHeartbeat()
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        markActive()
      }
    }

    window.addEventListener("pointerdown", markActive, { passive: true })
    window.addEventListener("keydown", markActive, { passive: true })
    window.addEventListener("input", markActive, { passive: true })
    document.addEventListener("visibilitychange", onVisibilityChange)
    const timer = window.setInterval(sendHeartbeat, 60 * 1000)

    return () => {
      disposed = true
      window.clearInterval(timer)
      window.removeEventListener("pointerdown", markActive)
      window.removeEventListener("keydown", markActive)
      window.removeEventListener("input", markActive)
      document.removeEventListener("visibilitychange", onVisibilityChange)
    }
  }, [activeSessionId, activePatchSecret])
  const [sidebarSearch, setSidebarSearch] = useState("")
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [applyOpen, setApplyOpen] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const [openGroups, setOpenGroups] = useState<Record<SidebarGroupId, boolean>>(
    () =>
      Object.fromEntries(
        SIDEBAR_GROUPS.map((g) => [g.id, Boolean(g.defaultOpen)])
      ) as Record<SidebarGroupId, boolean>
  )

  const lastCommitRef = useRef<{ time: number; target: EventTarget | null }>({
    time: 0,
    target: null,
  })

  const commit = useCallback(
    (updater: (prev: PulseConfigBundle) => PulseConfigBundle) => {
      const now = Date.now()
      const activeEl =
        typeof document !== "undefined" ? document.activeElement : null
      const isContinuousControl =
        activeEl instanceof HTMLInputElement ||
        activeEl instanceof HTMLTextAreaElement ||
        (activeEl instanceof HTMLElement &&
          activeEl.getAttribute("role") === "slider")
      const shouldCoalesce =
        isContinuousControl &&
        activeEl !== null &&
        lastCommitRef.current.target === activeEl &&
        now - lastCommitRef.current.time < 500
      lastCommitRef.current = { time: now, target: activeEl }

      setHistoryState((prev) => {
        const current = prev.entries[prev.index] ?? baseBundle
        const next = updater(current)
        if (next === current) return prev
        const sliced = prev.entries.slice(0, prev.index + 1)
        if (shouldCoalesce && sliced.length > 1) {
          const replaced = [...sliced.slice(0, -1), next]
          return { entries: replaced, index: replaced.length - 1 }
        }
        const appended = [...sliced, next]
        const trimmed =
          appended.length > MAX_HISTORY
            ? appended.slice(appended.length - MAX_HISTORY)
            : appended
        return { entries: trimmed, index: trimmed.length - 1 }
      })
    },
    [baseBundle]
  )

  const canUndo = historyState.index > 0
  const canRedo = historyState.index < historyState.entries.length - 1

  const undo = useCallback(() => {
    lastCommitRef.current = { time: 0, target: null }
    setHistoryState((prev) =>
      prev.index > 0 ? { ...prev, index: prev.index - 1 } : prev
    )
  }, [])

  const redo = useCallback(() => {
    lastCommitRef.current = { time: 0, target: null }
    setHistoryState((prev) =>
      prev.index < prev.entries.length - 1
        ? { ...prev, index: prev.index + 1 }
        : prev
    )
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey
      if (!mod || e.altKey) return

      const lowerKey = e.key.toLowerCase()
      if (e.code === "KeyK" || lowerKey === "k" || lowerKey === "л") {
        e.preventDefault()
        e.stopImmediatePropagation()
        setSidebarOpen(true)
        requestAnimationFrame(() => searchInputRef.current?.focus())
        return
      }
      if (e.code === "Backslash" || e.key === "\\") {
        e.preventDefault()
        setSidebarOpen((v) => !v)
        return
      }

      const isUndoKey = e.code === "KeyZ" || lowerKey === "z" || lowerKey === "я"
      const isRedoKey = e.code === "KeyY" || lowerKey === "y" || lowerKey === "н"
      if (!isUndoKey && !isRedoKey) return

      const target = e.target as HTMLElement | null
      const inLocalOnlyInput = Boolean(
        target &&
          (target === searchInputRef.current ||
            target.closest('[role="dialog"]') ||
            target.dataset.localInput === "true")
      )
      if (inLocalOnlyInput) return

      e.preventDefault()
      e.stopImmediatePropagation()
      if (isRedoKey || e.shiftKey) {
        redo()
      } else {
        undo()
      }
    }
    window.addEventListener("keydown", onKeyDown, true)
    return () => window.removeEventListener("keydown", onKeyDown, true)
  }, [undo, redo])

  const fcolors = useMemo(() => extractFColors(bundle), [bundle])
  const deferredBundle = useDeferredValue(bundle)
  const operations = useMemo(
    () => computeBundlePatch(baseBundle, deferredBundle, locale),
    [baseBundle, deferredBundle, locale]
  )
  const modifiedModuleCounts = useMemo(
    () => computeModifiedModuleCounts(operations, supportedModules),
    [operations, supportedModules]
  )
  const uploadedImageCount = Object.keys(uploadedImages).length
  const totalPendingCount = operations.length + uploadedImageCount
  const hasUnsavedChanges = totalPendingCount > 0

  const uploadImage = useCallback(
    (fileName: string, dataUri: string) => {
      setUploadedImages((prev) => {
        const next = { ...prev, [fileName]: dataUri }
        setActiveSessionMedia(
          sessionMeta?.images ?? {},
          sessionMeta?.textures ?? {},
          next
        )
        return next
      })
      setMediaRevision((r) => r + 1)
    },
    [sessionMeta]
  )

  const editorMediaValue = useMemo(
    () => ({ uploadedImages, mediaRevision, uploadImage }),
    [uploadedImages, mediaRevision, uploadImage]
  )

  useEffect(() => {
    if (!hasUnsavedChanges) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (bypassUnloadGuardRef.current) return
      e.preventDefault()
      e.returnValue = ""
    }
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => window.removeEventListener("beforeunload", onBeforeUnload)
  }, [hasUnsavedChanges])

  const switchLocale = useCallback(
    (target: "ru" | "en") => {
      if (target === locale) return
      if (hasUnsavedChanges) {
        setPendingLeaveAction({ kind: "locale", locale: target })
        return
      }
      const url = new URL(`/${target}/pulse/editor`, window.location.origin)
      if (window.location.search) {
        url.search = window.location.search
      }
      topLoaderRef.current.start()
      window.location.assign(url.href)
    },
    [locale, hasUnsavedChanges]
  )

  const handleLeaveToDocsClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (
        !hasUnsavedChanges ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey ||
        e.button !== 0
      ) {
        return
      }
      e.preventDefault()
      setPendingLeaveAction({ kind: "docs" })
    },
    [hasUnsavedChanges]
  )

  const confirmLeaveWithoutSaving = useCallback(() => {
    const pending = pendingLeaveAction
    if (!pending) return
    setPendingLeaveAction(null)
    bypassUnloadGuardRef.current = true
    if (pending.kind === "locale") {
      const url = new URL(
        `/${pending.locale}/pulse/editor`,
        window.location.origin
      )
      if (window.location.search) {
        url.search = window.location.search
      }
      topLoaderRef.current.start()
      window.location.assign(url.href)
    } else {
      topLoaderRef.current.start()
      router.push("/pulse")
    }
  }, [pendingLeaveAction, router])
  const issues = useMemo(
    () => computeBundleInspectorIssues(bundle, selectedPlugins, locale, platform),
    [bundle, selectedPlugins, locale, platform]
  )

  const toggleServerPlugin = useCallback((plugin: string) => {
    setSelectedPlugins((prev) =>
      prev.includes(plugin)
        ? prev.filter((p) => p !== plugin)
        : [...prev, plugin]
    )
  }, [])

  const pluginVersion = String(
    getAtPath(bundle.config, "version") ??
      sessionMeta?.projectVersion ??
      "1.16.0"
  )
  const platformBaseName = platform === "hytale" ? "Hytale" : "Minecraft"
  const serverCoreLabel =
    sessionMeta?.serverCore &&
    sessionMeta.serverCore.toLowerCase() !== platformBaseName.toLowerCase()
      ? sessionMeta.serverCore
      : null

  const handleApplyFix = (fixKey: InspectorFixKey) => {
    const result = applyInspectorFixToBundle(bundle, fixKey)
    if (!result) return
    commit((prev) => applyInspectorFixToBundle(prev, fixKey)?.next ?? prev)
    toast.add({
      type: "success",
      description: t(`fixToasts.${result.toastKey}`),
    })
  }

  const handleApplyScenario = (
    scenarioId: (typeof SERVER_SCENARIOS)[number]["id"]
  ) => {
    commit((prev) => applyScenarioToBundle(prev, scenarioId, platform))
    toast.add({
      type: "success",
      description: t("pulseEditorApp.presetAppliedReviewEditsIn"),
    })
  }

  const handleOpenApply = useCallback(() => {
    if (totalPendingCount === 0) {
      toast.add({
        type: "info",
        description: t("pulseEditorApp.makeAChangeOrApply"),
      })
      return
    }
    setApplyOpen(true)
  }, [totalPendingCount, t])

  const handleResetAll = useCallback(() => {
    setHistoryState({ entries: [baseBundle], index: 0 })
    setUploadedImages({})
    setActiveSessionMedia(
      sessionMeta?.images ?? {},
      sessionMeta?.textures ?? {},
      {}
    )
    setMediaRevision((r) => r + 1)
    toast.add({
      type: "info",
      description: t("pulseEditorApp.allEditsResetToInitial"),
    })
  }, [baseBundle, sessionMeta, t])

  const rightRailSaveAction = useMemo(
    () => (
      <Button
        size="sm"
        variant={totalPendingCount > 0 ? "default" : "outline"}
        className={cn(
          "w-full",
          totalPendingCount === 0 &&
            "text-muted-foreground hover:text-foreground"
        )}
        onClick={handleOpenApply}
      >
        <Save className="size-4" />
        <span>{t("pulseEditorApp.save")}</span>
      </Button>
    ),
    [totalPendingCount, handleOpenApply, t]
  )

  const q = sidebarSearch.trim().toLowerCase()
  const groupedModules = useMemo(() => {
    return SIDEBAR_GROUPS.map((group) => {
      const items: ModuleDefinition[] = []
      for (const raw of supportedModules) {
        if (raw.group !== group.id) continue
        const m = localizeModule(raw, locale)
        if (q) {
          const hay =
            `${m.title} ${m.description} ${raw.title} ${raw.description} ${m.id} ${(m.keywords ?? []).join(" ")}`.toLowerCase()
          if (!hay.includes(q)) continue
        }
        items.push(m)
      }
      return {
        ...group,
        title: localizeSidebarGroupTitle(group.id, group.title, locale),
        items,
      }
    }).filter((g) => g.items.length > 0)
  }, [q, locale, supportedModules])

  const activeRawDef = MODULE_MAP.get(activeModuleId)
  const activeDef = localizeModule(
    activeRawDef && isModuleSupportedOnPlatform(activeRawDef, platform)
      ? activeRawDef
      : (MODULE_MAP.get("msg:chat") ?? supportedModules[0] ?? ALL_MODULES[1]),
    locale
  )

  const detectedPlaceholders = useMemo(
    () => extractCustomPlaceholdersFromBundle(bundle),
    [bundle]
  )

  const toggleGroup = (id: SidebarGroupId) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const fcolorEnabled = Boolean(
    getAtPath(bundle.message, "format.fcolor.enable") ?? true
  )

  useEffect(() => {
    if (isSwitchingModule || !pendingSwitchRef.current) return
    const raf = requestAnimationFrame(() => {
      pendingSwitchRef.current = false
      topLoaderRef.current.done()
    })
    return () => cancelAnimationFrame(raf)
  }, [isSwitchingModule, activeModuleId])

  useEffect(() => {
    return () => {
      topLoaderRef.current.done()
    }
  }, [])

  const selectModule = (id: string) => {
    setMobileMenuOpen(false)
    if (id === activeModuleId) return
    pendingSwitchRef.current = true
    topLoaderRef.current.start()
    startModuleTransition(() => {
      setActiveModuleId(id)
    })
    if (typeof window !== "undefined" && window.scrollY > 0) {
      window.scrollTo(0, 0)
    }
  }

  const renderSidebarSearch = (attachRef: boolean) => (
    <div
      onClick={() => {
        if (attachRef) searchInputRef.current?.focus()
      }}
      className="inline-flex w-full cursor-text items-center gap-2 rounded-lg border bg-fd-secondary/50 p-1.5 ps-2 text-sm text-fd-muted-foreground transition-colors hover:bg-fd-accent hover:text-fd-accent-foreground focus-within:border-fd-primary/60 focus-within:bg-fd-secondary/80 focus-within:text-fd-foreground"
    >
      <Search className="size-4 shrink-0" />
      <input
        ref={attachRef ? searchInputRef : undefined}
        type="text"
        value={sidebarSearch}
        onChange={(e) => setSidebarSearch(e.target.value)}
        placeholder={t("common.search")}
        className="min-w-0 flex-1 bg-transparent text-sm text-fd-foreground outline-none placeholder:text-fd-muted-foreground"
      />
      {sidebarSearch ? (
        <button
          type="button"
          aria-label={t("pulseEditorApp.clearSearch")}
          onClick={(e) => {
            e.stopPropagation()
            setSidebarSearch("")
            if (attachRef) searchInputRef.current?.focus()
          }}
          className="ms-auto inline-flex size-5 shrink-0 items-center justify-center rounded text-fd-muted-foreground transition-colors hover:text-fd-foreground"
        >
          <X className="size-3.5" />
        </button>
      ) : (
        <div className="ms-auto hidden shrink-0 items-center gap-0.5 lg:inline-flex">
          <kbd className="rounded-md border bg-fd-background px-1.5 text-xs">
            Ctrl
          </kbd>
          <kbd className="rounded-md border bg-fd-background px-1.5 text-xs">
            K
          </kbd>
        </div>
      )}
    </div>
  )

  const renderSidebarBody = () => (
    <nav
      aria-label={t("pulseEditorApp.editorModules")}
      className="space-y-1"
    >
        {groupedModules.length === 0 ? (
          <div className="py-8 text-center text-sm text-muted-foreground">
            {t("common.nothingFound")}
          </div>
        ) : (
          groupedModules.map((group) => {
            const isOpen = q ? true : Boolean(openGroups[group.id])
            const isFlatGroup = group.id === "start" || group.id === "check"

            if (isFlatGroup) {
              return (
                <div key={group.id} className="space-y-0.5 py-1">
                  {group.items.map((item) => {
                    const active = activeModuleId === item.id
                    let rightBadge: number | undefined
                    let warn = false
                    if (item.id === "inspector" && issues.length > 0) {
                      rightBadge = issues.length
                      warn = true
                    } else if (item.id === "diff" && operations.length > 0) {
                      rightBadge = operations.length
                    }
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-current={active ? "page" : undefined}
                        onClick={() => selectModule(item.id)}
                        className={cn(
                          "flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm transition",
                          active
                            ? "bg-primary/12 font-medium text-primary"
                            : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          {item.id === "scenarios" && (
                            <Sparkles className="size-4 shrink-0 text-primary" />
                          )}
                          {item.id === "placeholders" && (
                            <Braces className="size-4 shrink-0 text-primary" />
                          )}
                          {item.id === "inspector" && (
                            <AlertTriangle
                              className={cn(
                                "size-4 shrink-0",
                                warn && "text-warning"
                              )}
                            />
                          )}
                          {item.id === "diff" && (
                            <FileDiff className="size-4 shrink-0" />
                          )}
                          <span className="truncate">{item.title}</span>
                        </span>
                        {rightBadge !== undefined && (
                          <span
                            className={cn(
                              "ms-auto inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full border px-1.5 text-[11px] leading-none font-medium tabular-nums",
                              warn
                                ? "border-warning/30 bg-warning/15 text-warning"
                                : "border-primary/30 bg-primary/15 text-primary"
                            )}
                          >
                            {rightBadge}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              )
            }

            const groupModifiedCount = group.items.reduce(
              (acc, item) => acc + (modifiedModuleCounts.get(item.id) ?? 0),
              0
            )

            return (
              <div key={group.id} className="py-0.5">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleGroup(group.id)}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm font-medium text-foreground/90 transition hover:bg-accent/60"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    {isOpen ? (
                      <FolderOpen className="size-4 shrink-0 text-primary" />
                    ) : (
                      <Folder className="size-4 shrink-0 text-muted-foreground" />
                    )}
                    <span className="truncate">{group.title}</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    {groupModifiedCount > 0 && (
                      <span
                        aria-label={t("pulseEditorApp.hasUnsavedChanges")}
                        className="size-1.5 shrink-0 rounded-full bg-warning"
                      />
                    )}
                    <span className="text-xs opacity-65">
                      {group.items.length}
                    </span>
                    {isOpen ? (
                      <ChevronDown className="size-3.5" />
                    ) : (
                      <ChevronRight className="size-3.5" />
                    )}
                  </span>
                </button>

                {isOpen && (
                  <div className="mt-0.5 ml-4 space-y-0.5 border-l border-border/80 pl-2.5">
                    {group.items.map((item) => {
                      const active = activeModuleId === item.id
                      const enabledState = getModuleEnabledState(item, bundle)
                      const modCount = modifiedModuleCounts.get(item.id) ?? 0

                      return (
                        <button
                          key={item.id}
                          type="button"
                          aria-current={active ? "page" : undefined}
                          onClick={() => selectModule(item.id)}
                          className={cn(
                            "flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm transition",
                            active
                              ? "bg-primary/12 font-medium text-primary"
                              : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                          )}
                        >
                          {(enabledState !== null || modCount > 0) && (
                            <span
                              aria-label={
                                modCount > 0
                                  ? t("pulseEditorApp.hasUnsavedChanges")
                                  : undefined
                              }
                              className={cn(
                                "size-2 shrink-0 rounded-full",
                                modCount > 0
                                  ? "bg-warning"
                                  : enabledState
                                    ? "bg-primary"
                                    : "bg-muted-foreground/35"
                              )}
                            />
                          )}
                          <span className="truncate">{item.title}</span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })
        )}
      </nav>
  )

  const renderLocalePopover = (variant: "compact" | "sidebar") => (
    <Popover>
      <PopoverTrigger
        aria-label={t("pulseEditorApp.chooseALanguage")}
        className={
          variant === "sidebar"
            ? "inline-flex w-full cursor-pointer items-center justify-start gap-1.5 rounded-md border bg-fd-secondary/50 p-1.5 text-start text-sm font-medium text-fd-muted-foreground transition-colors duration-100 hover:bg-fd-accent hover:text-fd-accent-foreground data-[state=open]:bg-fd-accent"
            : "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md p-1.5 text-sm font-medium text-fd-muted-foreground transition-colors hover:bg-fd-accent hover:text-fd-accent-foreground data-[state=open]:bg-fd-accent"
        }
      >
        <Languages className={variant === "sidebar" ? "size-4.5" : "size-4"} />
        <span
          lang={locale}
          className={variant === "compact" ? "hidden text-xs sm:inline" : undefined}
        >
          {isEn ? "English" : "Русский"}
        </span>
        {variant === "sidebar" && <ChevronDown className="ms-auto size-3.5" />}
      </PopoverTrigger>
      <PopoverContent className="flex flex-col gap-0.5 p-1">
        <p className="p-2 text-xs font-medium text-fd-muted-foreground">
          {t("pulseEditorApp.chooseALanguage")}
        </p>
        {LOCALE_OPTIONS.map((item) => {
          const active = locale === item.code
          return (
            <PopoverClose
              key={item.code}
              lang={item.code}
              onClick={() => switchLocale(item.code)}
              className={cn(
                "rounded-lg px-2 py-1.5 text-start text-sm transition-colors",
                active
                  ? "bg-fd-primary/10 text-fd-primary"
                  : "text-fd-muted-foreground hover:bg-fd-accent hover:text-fd-accent-foreground"
              )}
            >
              {item.name}
            </PopoverClose>
          )
        })}
      </PopoverContent>
    </Popover>
  )

  const renderPlatformCard = () => {
    const serverSubtitle = serverCoreLabel
      ? sessionMeta?.serverVersion
        ? `${serverCoreLabel} ${sessionMeta.serverVersion}`
        : serverCoreLabel
      : null

    return (
      <div className="flex items-center gap-2.5 rounded-lg border bg-fd-secondary/50 px-2.5 py-2">
        <div className="size-4.5 shrink-0 text-fd-primary [&_svg]:size-full">
          {platform === "hytale" ? <Leaf /> : <Pickaxe />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm leading-tight font-medium text-fd-foreground">
            {platformBaseName}
          </p>
          {serverSubtitle && (
            <p className="mt-0.5 truncate text-xs leading-tight text-fd-muted-foreground">
              {serverSubtitle}
            </p>
          )}
        </div>
        {loadingSession ? (
          <span className="shrink-0 text-xs text-fd-muted-foreground">
            {t("pulseEditorApp.loading")}
          </span>
        ) : (
          sessionMeta?.authMode === "TRIAL" &&
          sessionMeta.trialRemaining !== null &&
          sessionMeta.trialLimit !== null && (
            <span className="shrink-0 rounded-md bg-fd-primary/12 px-1.5 py-0.5 text-xs font-medium tabular-nums text-fd-primary">
              {t("pulseEditorApp.trial", { trialRemaining: sessionMeta.trialRemaining, trialLimit: sessionMeta.trialLimit })}
            </span>
          )
        )}
      </div>
    )
  }

  const StandardStudio = activeDef.customStudio
    ? STANDARD_STUDIOS[activeDef.customStudio]
    : undefined

  return (
    <EditorPlatformProvider platform={platform}>
    <div
      data-platform={platform}
      className="min-h-screen w-full overflow-x-clip bg-background"
    >
      <header className="sticky top-0 z-40 flex h-14 w-full items-center justify-between gap-1.5 border-b border-border/70 bg-background/95 px-2.5 backdrop-blur-sm sm:gap-2 sm:px-3 lg:hidden">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <Button
            size="icon-sm"
            variant="ghost"
            className="shrink-0"
            aria-label={t("pulseEditorApp.openModulesList")}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(true)}
          >
            <PanelLeft className="size-4" />
          </Button>
          <Link
            href="/pulse"
            onClick={handleLeaveToDocsClick}
            className="flex min-w-0 items-center gap-1.5 sm:gap-2"
          >
            <Image
              alt="FlectoneLogo"
              src="/assets/flectone_logo.png"
              width={22}
              height={22}
              className="size-5.5 shrink-0 sm:size-6"
            />
            <span className="truncate text-sm font-bold tracking-tight">
              FlectonePulse
            </span>
          </Link>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <Button
            size="sm"
            variant={totalPendingCount > 0 ? "default" : "outline"}
            className={cn(
              "h-8 px-2.5 text-xs sm:h-9 sm:px-3 sm:text-sm",
              totalPendingCount === 0 &&
                "text-muted-foreground hover:text-foreground"
            )}
            onClick={handleOpenApply}
          >
            <Save className="size-3.5 sm:size-4" />
            <span>{t("pulseEditorApp.save")}</span>
          </Button>

          {renderLocalePopover("compact")}

          <ThemeToggle />

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  size="icon-sm"
                  variant="outline"
                  aria-label={t("pulseEditorApp.moreActions")}
                />
              }
            >
              <MoreHorizontal className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem disabled={!canUndo} onClick={undo}>
                <Undo2 className="size-4" />
                {t("pulseEditorApp.undo")}
              </DropdownMenuItem>
              <DropdownMenuItem disabled={!canRedo} onClick={redo}>
                <Redo2 className="size-4" />
                {t("pulseEditorApp.redo")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={totalPendingCount === 0}
                onClick={handleResetAll}
              >
                <RotateCcw className="size-4" />
                {t("pulseEditorApp.resetAll")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent
          side="left"
          className="w-[86vw] max-w-[300px] gap-0 bg-sidebar p-0"
        >
          <div className="flex flex-col gap-3 border-b px-4 py-3">
            <div>
              <SheetTitle className="text-sm leading-tight font-semibold">
                FlectonePulse Editor
              </SheetTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">
                v{pluginVersion}
              </p>
            </div>
            {renderPlatformCard()}
            {renderSidebarSearch(false)}
          </div>
          <div className="flex-1 overflow-y-auto px-3 py-3">
            {renderSidebarBody()}
          </div>
        </SheetContent>
      </Sheet>

      {!sidebarOpen && (
        <div className="fixed top-4 left-4 z-40 hidden items-center gap-1.5 lg:flex">
          <Button
            size="icon"
            variant="outline"
            aria-label={t("pulseEditorApp.openModulesSidebar")}
            onClick={() => setSidebarOpen(true)}
          >
            <PanelLeft className="size-4" />
          </Button>
        </div>
      )}

      <div
        className={cn(
          "mx-auto grid min-h-screen w-full max-w-[1552px] grid-cols-1",
          sidebarOpen && "lg:grid-cols-[268px_minmax(0,1fr)]"
        )}
      >
        {sidebarOpen && (
          <aside className="hidden bg-background lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
            <div className="flex flex-col gap-3 p-4 pb-2">
              <div className="flex items-start justify-between gap-2">
                <Link
                  href="/pulse"
                  onClick={handleLeaveToDocsClick}
                  className="flex min-w-0 items-center gap-2"
                >
                  <Image
                    alt="FlectoneLogo"
                    src="/assets/flectone_logo.png"
                    width={24}
                    height={24}
                    className="size-6 shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="block truncate text-[0.9375rem] leading-tight font-bold tracking-tight">
                      FlectonePulse Editor
                    </span>
                    <span className="mt-0.5 block truncate text-xs font-normal text-muted-foreground">
                      v{pluginVersion}
                    </span>
                  </div>
                </Link>
                <Button
                  size="icon-xs"
                  variant="ghost"
                  className="mt-0.5 shrink-0 text-fd-muted-foreground hover:text-fd-foreground"
                  aria-label={t("pulseEditorApp.collapseModulesSidebar")}
                  onClick={() => setSidebarOpen(false)}
                >
                  <PanelLeft className="size-4" />
                </Button>
              </div>
              {renderPlatformCard()}
              {renderSidebarSearch(true)}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {renderSidebarBody()}
            </div>

            <div className="flex flex-col gap-2 p-4 pt-2">
              {renderLocalePopover("sidebar")}

              <div className="flex items-center justify-between gap-1 rounded-lg border bg-fd-secondary/50 p-0.5 text-fd-muted-foreground">
                <ButtonGroup>
                  <Button
                    size="icon-xs"
                    variant="ghost"
                    disabled={!canUndo}
                    onClick={undo}
                    aria-label={t("pulseEditorApp.undo")}
                  >
                    <Undo2 className="size-3.5" />
                  </Button>
                  <Button
                    size="icon-xs"
                    variant="ghost"
                    disabled={!canRedo}
                    onClick={redo}
                    aria-label={t("pulseEditorApp.redo")}
                  >
                    <Redo2 className="size-3.5" />
                  </Button>
                  <Button
                    size="icon-xs"
                    variant="ghost"
                    disabled={totalPendingCount === 0}
                    onClick={handleResetAll}
                    aria-label={t("pulseEditorApp.resetAllChanges")}
                  >
                    <RotateCcw className="size-3.5" />
                  </Button>
                </ButtonGroup>

                <ThemeToggle />
              </div>
            </div>
          </aside>
        )}

        <main className="min-w-0 flex-1">
          <EditorMediaProvider value={editorMediaValue}>
          <EditorSaveActionProvider action={rightRailSaveAction}>
            {StandardStudio && (
              <StandardStudio
                bundle={bundle}
                fcolors={fcolors}
                onUpdateBundle={commit}
              />
            )}

            {activeDef.customStudio === "scenarios" && (
              <ModuleWorkspace>
                <BundleScenariosStudio onApplyScenario={handleApplyScenario} />
              </ModuleWorkspace>
            )}

            {activeDef.customStudio === "placeholders" && (
              <ModuleWorkspace>
                <BundlePlaceholdersStudio
                  detectedPlaceholders={detectedPlaceholders}
                  customPlaceholders={placeholderPrefs.customKeys}
                  values={placeholderPrefs.values}
                  fallbackValue={placeholderPrefs.fallback}
                  onChangeValue={updatePlaceholderValue}
                  onClearAll={clearAllPlaceholders}
                  onAddCustom={addCustomPlaceholder}
                  onRemoveCustom={removeCustomPlaceholder}
                  onResetAll={resetPlaceholderValues}
                />
              </ModuleWorkspace>
            )}

            {activeDef.customStudio === "fcolor" && (
              <PaletteStudio
                fcolors={fcolors}
                enabled={fcolorEnabled}
                bundle={bundle}
                onUpdateBundle={commit}
                onToggleEnable={(next) =>
                  commit((prev) => ({
                    ...prev,
                    message: setAtPath(prev.message, "format.fcolor.enable", next),
                  }))
                }
                onChangeFColor={(slot, val) =>
                  commit((prev) => ({
                    ...prev,
                    message: setAtPath(
                      prev.message,
                      `format.fcolor.default_colors.${slot}`,
                      val
                    ),
                  }))
                }
                onChangeFColors={(updates) =>
                  commit((prev) => {
                    let msg = prev.message
                    for (const [slot, val] of Object.entries(updates)) {
                      msg = setAtPath(
                        msg,
                        `format.fcolor.default_colors.${slot}`,
                        val
                      )
                    }
                    return { ...prev, message: msg }
                  })
                }
                onAddSlot={(slot, val) => {
                  commit((prev) => ({
                    ...prev,
                    message: setAtPath(
                      prev.message,
                      `format.fcolor.default_colors.${slot}`,
                      val
                    ),
                  }))
                  toast.add({
                    type: "success",
                    description: t("pulseEditorApp.addedSlot", { slot }),
                  })
                }}
                onDeleteSlot={(slot) => {
                  commit((prev) => ({
                    ...prev,
                    message: setAtPath(
                      prev.message,
                      `format.fcolor.default_colors.${slot}`,
                      undefined
                    ),
                  }))
                  toast.add({
                    type: "success",
                    description: t("pulseEditorApp.removedSlot", { slot }),
                  })
                }}
              />
            )}

            {(activeDef.customStudio === "discord" ||
              activeDef.customStudio === "telegram" ||
              activeDef.customStudio === "twitch") && (
              <IntegrationStudio
                key={activeDef.customStudio}
                platform={activeDef.customStudio}
                bundle={bundle}
                fcolors={fcolors}
                onUpdateBundle={commit}
              />
            )}

            {activeDef.customStudio === "inspector" && (
              <ModuleWorkspace>
                <InspectorView
                  issues={issues}
                  selectedPlugins={selectedPlugins}
                  onTogglePlugin={toggleServerPlugin}
                  onApplyFix={handleApplyFix}
                  onNavigateModule={selectModule}
                />
              </ModuleWorkspace>
            )}

            {activeDef.customStudio === "diff" && (
              <ModuleWorkspace>
                <DiffView
                  operations={operations}
                  onRevertOperation={(op) => {
                    commit((prev) =>
                      revertBundleOperation(prev, baseBundle, op)
                    )
                    const label = formatPointerPath(op.path)
                    toast.add({
                      type: "info",
                      description: t("pulseEditorApp.reverted", { label }),
                    })
                  }}
                  onRevertFile={(file) => {
                    commit((prev) =>
                      revertBundleFile(prev, baseBundle, file)
                    )
                    toast.add({
                      type: "info",
                      description: t("pulseEditorApp.revertedFile", { file }),
                    })
                  }}
                />
              </ModuleWorkspace>
            )}

            {!activeDef.customStudio && (
              <SmartModuleView
                key={activeDef.id}
                def={activeDef}
                bundle={bundle}
                fcolors={fcolors}
                onUpdateBundle={commit}
              />
            )}
          </EditorSaveActionProvider>
          </EditorMediaProvider>
        </main>
      </div>

      <ApplyDialog
        open={applyOpen}
        onOpenChange={setApplyOpen}
        operations={operations}
        uploadedImages={uploadedImages}
        sessionMeta={sessionMeta}
        onApplied={(status) => {
          const mergedImages = {
            ...(sessionMeta?.images ?? {}),
            ...uploadedImages,
          }
          setBaseBundle(bundle)
          setHistoryState({ entries: [bundle], index: 0 })
          setUploadedImages({})
          setActiveSessionMedia(
            mergedImages,
            sessionMeta?.textures ?? {},
            {}
          )
          setMediaRevision((r) => r + 1)
          setSessionMeta((prev) =>
            prev
              ? {
                  ...prev,
                  images: mergedImages,
                  trialRemaining: status.trialRemaining,
                  trialLimit: status.trialLimit,
                }
              : prev
          )
          updateStoredSessionAfterApply(
            bundle,
            status.trialRemaining,
            status.trialLimit,
            mergedImages
          )
          toast.add({
            type: "success",
            description: t("applyDialog.successfullyApplied"),
          })
        }}
      />

      <Dialog
        open={pendingLeaveAction !== null}
        onOpenChange={(open) => {
          if (!open) setPendingLeaveAction(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="size-4 text-amber-500" />
              {t("pulseEditorApp.unsavedChanges")}
            </DialogTitle>
            <DialogDescription>
              {pendingLeaveAction?.kind === "locale"
                ? t("pulseEditorApp.youHaveUnsavedChangesSwitching", { operationsCount: operations.length })
                : t("pulseEditorApp.youHaveUnsavedChangesLeaving", { operationsCount: operations.length })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:justify-between">
            <Button
              variant="destructive"
              size="sm"
              onClick={confirmLeaveWithoutSaving}
            >
              {t("pulseEditorApp.leaveWithoutSaving")}
            </Button>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPendingLeaveAction(null)}
              >
                {t("pulseEditorApp.stay")}
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  setPendingLeaveAction(null)
                  setApplyOpen(true)
                }}
              >
                <Save className="size-4" />
                {t("pulseEditorApp.save")}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </EditorPlatformProvider>
  )
}
