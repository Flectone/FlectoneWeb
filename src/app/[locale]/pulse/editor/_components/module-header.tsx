"use client"

import { createContext, type ReactNode, useContext, useId } from "react"
import { ExternalLink, Plus, X } from "lucide-react"
import { Link } from "@/i18n/navigation"
import { cn } from "@/lib/utils"
import { useEditorI18n } from "../_lib/editor-i18n"
import {
  resolvePlatformDocsHref,
  useEditorPlatform,
} from "../_lib/editor-platform"
import { EditorSwitch } from "./smart-widgets"

interface StudioStageTab {
  id: string
  label: string
}

const EditorSaveActionContext = createContext<ReactNode>(null)
const EditorEmbeddedContext = createContext(false)

export function EditorEmbeddedProvider({
  embedded = true,
  children,
}: {
  embedded?: boolean
  children: ReactNode
}) {
  return (
    <EditorEmbeddedContext.Provider value={embedded}>
      {children}
    </EditorEmbeddedContext.Provider>
  )
}

export interface EditorMediaContextValue {
  uploadedImages: Record<string, string>
  mediaRevision: number
  uploadImage: (fileName: string, dataUri: string) => void
}

const EditorMediaContext = createContext<EditorMediaContextValue>({
  uploadedImages: {},
  mediaRevision: 0,
  uploadImage: () => {},
})

export function EditorMediaProvider({
  value,
  children,
}: {
  value: EditorMediaContextValue
  children: ReactNode
}) {
  return (
    <EditorMediaContext.Provider value={value}>
      {children}
    </EditorMediaContext.Provider>
  )
}

export function useEditorMedia(): EditorMediaContextValue {
  return useContext(EditorMediaContext)
}

export interface PngUploadConstraints {
  exactWidth?: number
  exactHeight?: number
  maxWidth?: number
  maxHeight?: number
  multipleOf?: number
}

export type PngReadResult =
  | { ok: true; fileName: string; dataUri: string; width: number; height: number }
  | {
      ok: false
      error: "not_png" | "exact_size" | "too_large" | "multiple_of"
      width?: number
      height?: number
    }

export function readPngFileAsDataUri(
  file: File,
  constraints?: PngUploadConstraints
): Promise<PngReadResult> {
  return new Promise((resolve) => {
    const rawName = file.name.trim()
    const baseWithoutExt = rawName.replace(/\.[^.]+$/, "")
    const safeBase =
      baseWithoutExt
        .replace(/[^a-zA-Z0-9._-]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 60) || "image"
    const fileName = `${safeBase}.png`

    const reader = new FileReader()
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : ""
      if (!result.startsWith("data:image/png;base64,")) {
        resolve({ ok: false, error: "not_png" })
        return
      }

      const img = new Image()
      img.onload = () => {
        const w = img.naturalWidth
        const h = img.naturalHeight
        if (
          constraints?.exactWidth &&
          constraints?.exactHeight &&
          (w !== constraints.exactWidth || h !== constraints.exactHeight)
        ) {
          resolve({ ok: false, error: "exact_size", width: w, height: h })
          return
        }
        if (
          (constraints?.maxWidth && w > constraints.maxWidth) ||
          (constraints?.maxHeight && h > constraints.maxHeight)
        ) {
          resolve({ ok: false, error: "too_large", width: w, height: h })
          return
        }
        if (
          constraints?.multipleOf &&
          (w === 0 ||
            h === 0 ||
            w % constraints.multipleOf !== 0 ||
            h % constraints.multipleOf !== 0)
        ) {
          resolve({ ok: false, error: "multiple_of", width: w, height: h })
          return
        }

        resolve({ ok: true, fileName, dataUri: result, width: w, height: h })
      }
      img.onerror = () => resolve({ ok: false, error: "not_png" })
      img.src = result
    }
    reader.onerror = () => resolve({ ok: false, error: "not_png" })
    reader.readAsDataURL(file)
  })
}

export function EditorSaveActionProvider({
  action,
  children,
}: {
  action: ReactNode
  children: ReactNode
}) {
  return (
    <EditorSaveActionContext.Provider value={action}>
      {children}
    </EditorSaveActionContext.Provider>
  )
}

function useEditorSaveAction() {
  return useContext(EditorSaveActionContext)
}

export function ModulePageHeader({
  title,
  description,
  docsHref,
  enabled,
  onToggleEnabled,
}: {
  title: string
  description: string
  docsHref?: string
  enabled?: boolean
  onToggleEnabled?: (next: boolean) => void
}) {
  const toggleId = useId()
  const { t } = useEditorI18n()
  const { platform } = useEditorPlatform()
  const resolvedDocsHref = docsHref
    ? resolvePlatformDocsHref(docsHref, platform)
    : undefined
  const hasToggle = typeof enabled === "boolean" && Boolean(onToggleEnabled)

  return (
    <div className="flex flex-col gap-2.5 border-b border-border/60 pb-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center gap-3">
          {hasToggle && (
            <EditorSwitch
              id={toggleId}
              checked={enabled}
              onCheckedChange={(c) => onToggleEnabled?.(c)}
              ariaLabel={
                enabled
                  ? t("moduleHeader.disableModule", { title })
                  : t("moduleHeader.enableModule", { title })
              }
            />
          )}

          {resolvedDocsHref ? (
            <Link
              href={resolvedDocsHref}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "group inline-flex items-center gap-2 text-2xl font-semibold tracking-tight transition-colors hover:text-primary sm:text-[1.75rem]",
                hasToggle && !enabled && "text-muted-foreground"
              )}
            >
              <span>{title}</span>
              <ExternalLink className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
            </Link>
          ) : (
            <h1
              className={cn(
                "text-2xl font-semibold tracking-tight sm:text-[1.75rem]",
                hasToggle && !enabled && "text-muted-foreground"
              )}
            >
              {title}
            </h1>
          )}
        </div>
        <p className="max-w-2xl text-[0.95rem] leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
    </div>
  )
}

export function ModuleWorkspace({
  header,
  previewTitle,
  previewTabs,
  activePreviewTab,
  onSelectPreviewTab,
  onAddPreviewTab,
  addPreviewTabLabel,
  onDeletePreviewTab,
  deletePreviewTabLabel,
  previewAction,
  preview,
  previewFooter,
  inspector,
  children,
  className,
}: {
  header?: ReactNode
  previewTitle?: string
  previewTabs?: StudioStageTab[]
  activePreviewTab?: string
  onSelectPreviewTab?: (id: string) => void
  onAddPreviewTab?: () => void
  addPreviewTabLabel?: string
  onDeletePreviewTab?: (id: string) => void
  deletePreviewTabLabel?: string | ((tab: StudioStageTab) => string)
  previewAction?: ReactNode
  preview?: ReactNode
  previewFooter?: ReactNode
  inspector?: ReactNode
  children?: ReactNode
  className?: string
}) {
  const { t } = useEditorI18n()
  const saveAction = useEditorSaveAction()
  const isEmbedded = useContext(EditorEmbeddedContext)
  const effectiveAddTabLabel = addPreviewTabLabel ?? t("common.add")
  const getDeleteTabLabel = (tab: StudioStageTab) =>
    typeof deletePreviewTabLabel === "function"
      ? deletePreviewTabLabel(tab)
      : (deletePreviewTabLabel ?? t("moduleHeader.delete", { label: tab.label }))
  const hasInspector = Boolean(inspector)
  const hasTabs = Boolean(previewTabs && previewTabs.length > 0 && onSelectPreviewTab)

  const stageBlock = preview ? (
    <section
      className={cn(
        "min-w-0",
        isEmbedded
          ? "flex flex-1 flex-col"
          : "overflow-hidden rounded-lg border border-border/70 bg-card/50"
      )}
    >
      {(hasTabs || previewTitle || previewAction) && (
        <div
          className={cn(
            "flex border-b border-border/60 px-4",
            hasTabs
              ? "flex-col sm:flex-row sm:items-start sm:justify-between sm:gap-x-4"
              : "flex-wrap items-center justify-between gap-x-4 gap-y-1"
          )}
        >
          {hasTabs ? (
            <div className="flex w-full min-w-0 flex-wrap items-center gap-x-4 gap-y-0 sm:w-auto sm:flex-1">
              <div
                role="tablist"
                className="contents"
              >
                {previewTabs!.map((tab) => {
                  const active = tab.id === activePreviewTab
                  return (
                    <div
                      key={tab.id}
                      className={cn(
                        "relative inline-flex shrink-0 items-center",
                        active &&
                          "after:absolute after:right-0 after:bottom-0 after:left-0 after:h-[2px] after:bg-primary"
                      )}
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => onSelectPreviewTab!(tab.id)}
                        className={cn(
                          "cursor-pointer py-2 text-sm font-medium whitespace-nowrap transition-colors outline-none",
                          active
                            ? "text-foreground"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {tab.label}
                      </button>
                      {onDeletePreviewTab && (
                        <button
                          type="button"
                          onClick={() => onDeletePreviewTab(tab.id)}
                          aria-label={getDeleteTabLabel(tab)}
                          className={cn(
                            "ml-1 inline-flex size-4.5 shrink-0 cursor-pointer items-center justify-center rounded-sm transition-colors hover:bg-destructive/15 hover:text-destructive",
                            active
                              ? "text-muted-foreground/80"
                              : "text-muted-foreground/55"
                          )}
                        >
                          <X className="size-3" />
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
              {onAddPreviewTab && (
                <button
                  type="button"
                  onClick={onAddPreviewTab}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 py-2 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground"
                >
                  <Plus className="size-3.5" />
                  <span>{effectiveAddTabLabel}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="min-w-0 py-2.5">
              {previewTitle && (
                <div className="truncate text-sm font-medium text-foreground">
                  {previewTitle}
                </div>
              )}
            </div>
          )}
          {previewAction && (
            <div
              className={cn(
                "flex shrink-0 items-center gap-2 py-2",
                hasTabs &&
                  "w-full justify-end border-t border-border/40 py-1.5 sm:w-auto sm:border-t-0 sm:py-2"
              )}
            >
              {previewAction}
            </div>
          )}
        </div>
      )}
      <div className="p-3.5 sm:p-4">
        {preview}
      </div>
      {previewFooter && (
        <div
          className={cn(
            "border-t border-border/60 bg-background/35 p-3.5 sm:p-4",
            isEmbedded && "flex-1"
          )}
        >
          {previewFooter}
        </div>
      )}
    </section>
  ) : null

  if (isEmbedded) {
    return (
      <div className={cn("flex min-h-full w-full min-w-0 flex-col", className)}>
        {stageBlock}
        {children}
      </div>
    )
  }

  if (!hasInspector && !saveAction) {
    return (
      <div className="min-w-0 lg:px-4">
        <div
          className={cn(
            "mx-auto min-h-screen w-full max-w-[900px] bg-article px-5 py-6 sm:px-6 lg:mt-6 lg:mb-5 lg:min-h-[calc(100dvh-2.75rem)] lg:rounded-xl lg:border lg:px-6 lg:py-8",
            className
          )}
        >
          <div className="w-full space-y-6">
            {header}
            {stageBlock}
            {children}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className={cn(
        "grid min-h-screen grid-cols-1 xl:grid-cols-[minmax(0,1fr)_300px]",
        className
      )}
    >
      <div className="min-w-0 lg:px-4">
        <div className="mx-auto w-full max-w-[900px] bg-article px-5 py-6 sm:px-6 lg:mt-6 lg:mb-5 lg:min-h-[calc(100dvh-2.75rem)] lg:rounded-xl lg:border lg:px-6 lg:py-8">
          <div className="w-full space-y-6">
            {saveAction && (
              <div className="hidden justify-end lg:flex xl:hidden">
                <div className="w-48">{saveAction}</div>
              </div>
            )}
            {header}
            {stageBlock}
            {children && <div className="space-y-5 empty:hidden">{children}</div>}
          </div>
        </div>
      </div>

      <aside
        aria-label={t("common.moduleSettings")}
        className={cn(
          "min-w-0 bg-background xl:sticky xl:top-0 xl:flex xl:h-dvh xl:flex-col",
          hasInspector
            ? "border-t border-border/60 xl:border-t-0"
            : "hidden xl:flex"
        )}
      >
        {saveAction && (
          <div
            className={cn(
              "hidden shrink-0 px-5 pt-6 pb-4 xl:block",
              hasInspector && "border-b border-border/50"
            )}
          >
            {saveAction}
          </div>
        )}
        {hasInspector && (
          <div className="min-h-0 flex-1 divide-y divide-border/50 py-2 [scrollbar-width:none] xl:overflow-y-auto xl:py-0 xl:pb-4 [&::-webkit-scrollbar]:hidden">
            {inspector}
          </div>
        )}
      </aside>
    </div>
  )
}
