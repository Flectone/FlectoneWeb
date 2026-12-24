"use client"

import { useMemo, useState } from "react"
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  FileCode2,
  FileDiff,
  Info,
  RotateCcw,
  Wrench,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  formatPointerPath,
  isPlainObject,
  KNOWN_HYTALE_PLUGINS,
  KNOWN_SERVER_PLUGINS,
} from "../_lib/bundle-diff"
import type { BundlePatchOp } from "../_lib/bundle-types"
import { useEditorI18n } from "../_lib/editor-i18n"
import { useEditorPlatform } from "../_lib/editor-platform"
import type { ConfigFileKey, InspectorFixKey, InspectorIssue } from "../_lib/types"
import { ModulePageHeader } from "./module-header"

export function InspectorView({
  issues,
  selectedPlugins,
  onTogglePlugin,
  onApplyFix,
  onNavigateModule,
}: {
  issues: InspectorIssue[]
  selectedPlugins: string[]
  onTogglePlugin: (plugin: string) => void
  onApplyFix: (fixKey: InspectorFixKey) => void
  onNavigateModule?: (moduleId: string) => void
}) {
  const { t } = useEditorI18n()
  const { isHytale } = useEditorPlatform()
  const availablePlugins = isHytale ? KNOWN_HYTALE_PLUGINS : KNOWN_SERVER_PLUGINS

  return (
    <div className="space-y-6">
      <ModulePageHeader
        title={t("otherStudios.inspector")}
        docsHref="/pulse/docs"
        description={
          isHytale
            ? t("otherStudios.checksYourHytaleConfigFor")
            : t("otherStudios.checksYourConfigForErrors")
        }
      />

      <section className="space-y-2.5 rounded-lg border border-border/70 bg-card/50 p-4">
        <div className="text-xs font-medium text-muted-foreground">
          {t("otherStudios.installedServerPlugins")}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {availablePlugins.map((plugin) => {
            const active = selectedPlugins.includes(plugin)
            return (
              <button
                key={plugin}
                type="button"
                aria-pressed={active}
                onClick={() => onTogglePlugin(plugin)}
                className={cn(
                  "cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
                  active
                    ? "border-primary/40 bg-primary/12 text-primary"
                    : "border-border/70 bg-background/40 text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                )}
              >
                {plugin}
              </button>
            )
          })}
        </div>
      </section>

      {issues.length === 0 ? (
        <section className="flex flex-col items-center justify-center gap-2 rounded-lg border border-border/70 bg-card/50 px-6 py-12 text-center">
          <CheckCircle2 className="size-6 text-success" />
          <div className="text-sm font-medium text-muted-foreground">
            {t("otherStudios.noConflictsDetected")}
          </div>
        </section>
      ) : (
        <section className="divide-y divide-border/60 overflow-hidden rounded-lg border border-border/70 bg-card/50">
          {issues.map((issue) => {
            const isWarn = issue.severity === "warning"
            return (
              <div
                key={issue.id}
                className="flex flex-col justify-between gap-4 px-4 py-4 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-start gap-3">
                  {isWarn ? (
                    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />
                  ) : (
                    <Info className="mt-0.5 size-4 shrink-0 text-primary" />
                  )}
                  <div className="min-w-0 space-y-1">
                    <div className="text-sm font-medium text-foreground">
                      {issue.title}
                    </div>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {issue.description}
                    </p>
                  </div>
                </div>
                {issue.fixKey && issue.fixLabel ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onApplyFix(issue.fixKey!)}
                    className="shrink-0"
                  >
                    <Wrench className="size-3.5" />
                    <span>{issue.fixLabel}</span>
                  </Button>
                ) : issue.navigateModuleId && onNavigateModule ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onNavigateModule(issue.navigateModuleId!)}
                    className="shrink-0"
                  >
                    <span>{issue.navigateLabel ?? t("otherStudios.open")}</span>
                    <ArrowUpRight className="size-3.5" />
                  </Button>
                ) : null}
              </div>
            )
          })}
        </section>
      )}
    </div>
  )
}

function formatYamlValueLines(key: string, value: unknown, indent = 0): string[] {
  const pad = " ".repeat(indent)
  if (value === null || value === undefined) return [`${pad}${key}: null`]
  if (typeof value === "string") {
    return [`${pad}${key}: ${JSON.stringify(value)}`]
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return [`${pad}${key}: ${String(value)}`]
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return [`${pad}${key}: []`]
    const lines = [`${pad}${key}:`]
    for (const item of value) {
      if (isPlainObject(item)) {
        const entries = Object.entries(item)
        entries.forEach(([k, v], i) => {
          const sub = formatYamlValueLines(k, v, indent + 2)
          if (i === 0) {
            lines.push(`${pad}  - ${sub[0].trimStart()}`, ...sub.slice(1))
          } else {
            lines.push(...sub.map((s) => `  ${s}`))
          }
        })
      } else {
        lines.push(`${pad}  - ${JSON.stringify(item)}`)
      }
    }
    return lines
  }
  if (!isPlainObject(value)) return [`${pad}${key}: ${String(value)}`]
  const entries = Object.entries(value)
  if (entries.length === 0) return [`${pad}${key}: {}`]
  const lines = [`${pad}${key}:`]
  for (const [k, v] of entries) {
    lines.push(...formatYamlValueLines(k, v, indent + 2))
  }
  return lines
}

function getDiffStats(ops: BundlePatchOp[]) {
  let additions = 0
  let deletions = 0
  for (const op of ops) {
    const leaf = op.path.split("/").pop() ?? "value"
    if (op.op === "add") {
      additions += formatYamlValueLines(leaf, op.value).length
    } else if (op.op === "remove") {
      deletions += formatYamlValueLines(leaf, op.oldValue).length
    } else {
      deletions += formatYamlValueLines(leaf, op.oldValue).length
      additions += formatYamlValueLines(leaf, op.value).length
    }
  }
  return { additions, deletions }
}

export function DiffView({
  operations,
  onRevertOperation,
  onRevertFile,
}: {
  operations: BundlePatchOp[]
  onRevertOperation?: (op: BundlePatchOp) => void
  onRevertFile?: (file: ConfigFileKey) => void
}) {
  const { t } = useEditorI18n()
  const { touchedFiles, fileEntries } = useMemo(() => {
    const opsByFile = new Map<ConfigFileKey, BundlePatchOp[]>()
    for (const op of operations) {
      const list = opsByFile.get(op.file)
      if (list) list.push(op)
      else opsByFile.set(op.file, [op])
    }
    const entries = new Map<
      ConfigFileKey,
      { ops: BundlePatchOp[]; stats: { additions: number; deletions: number } }
    >()
    for (const [file, ops] of opsByFile) {
      entries.set(file, { ops, stats: getDiffStats(ops) })
    }
    return { touchedFiles: Array.from(opsByFile.keys()), fileEntries: entries }
  }, [operations])

  const [activeFile, setActiveFile] = useState<ConfigFileKey | null>(null)
  const currentFile =
    (activeFile && fileEntries.has(activeFile)
      ? activeFile
      : touchedFiles[0]) ?? null

  const currentEntry = currentFile ? fileEntries.get(currentFile) : undefined
  const currentOps = currentEntry?.ops ?? []
  const currentStats = currentEntry?.stats ?? { additions: 0, deletions: 0 }

  return (
    <div className="space-y-6">
      <ModulePageHeader
        title={t("otherStudios.changes")}
        description={t("otherStudios.beforeAfterComparisonForEvery")}
      />

      {operations.length === 0 ? (
        <section className="flex flex-col items-center justify-center gap-2 rounded-lg border border-border/70 bg-card/50 px-6 py-12 text-center">
          <FileDiff className="size-6 text-muted-foreground/50" />
          <div className="text-sm font-medium text-muted-foreground">
            {t("otherStudios.noChangesYet")}
          </div>
        </section>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[230px_minmax(0,1fr)]">
          <section className="h-fit overflow-hidden rounded-lg border border-border/70 bg-card/50">
            <div className="space-y-0.5 p-1.5">
              {touchedFiles.map((file) => {
                const stats = fileEntries.get(file)?.stats ?? {
                  additions: 0,
                  deletions: 0,
                }
                const active = currentFile === file
                return (
                  <button
                    key={file}
                    type="button"
                    onClick={() => setActiveFile(file)}
                    className={cn(
                      "flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left font-mono text-xs transition-colors",
                      active
                        ? "bg-primary/12 font-medium text-primary"
                        : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <FileCode2 className="size-3.5 shrink-0 opacity-75" />
                      <span className="truncate">{file}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1 font-mono text-[11px] tabular-nums">
                      {stats.additions > 0 && (
                        <span className="text-success">+{stats.additions}</span>
                      )}
                      {stats.deletions > 0 && (
                        <span className="text-destructive">
                          -{stats.deletions}
                        </span>
                      )}
                    </span>
                  </button>
                )
              })}
            </div>
          </section>

          <section className="min-w-0 overflow-hidden rounded-lg border border-border/70 bg-card/50">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-muted/25 px-4 py-2.5">
              <div className="flex min-w-0 items-center gap-2 font-mono text-xs font-medium text-foreground">
                <FileCode2 className="size-4 shrink-0 text-primary" />
                <span className="truncate">{currentFile}</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 font-mono text-xs tabular-nums">
                  {currentStats.additions > 0 && (
                    <span className="text-success">
                      +{currentStats.additions}
                    </span>
                  )}
                  {currentStats.deletions > 0 && (
                    <span className="text-destructive">
                      -{currentStats.deletions}
                    </span>
                  )}
                </div>
                {onRevertFile && currentFile && (
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    onClick={() => onRevertFile(currentFile)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <RotateCcw className="size-3.5" />
                    <span>{t("otherStudios.revertFile")}</span>
                  </Button>
                )}
              </div>
            </div>

            <div className="divide-y divide-border/60 font-mono text-xs leading-relaxed">
              {currentOps.map((op) => {
                const readablePath = formatPointerPath(op.path)
                const leafKey =
                  readablePath.split(".").pop() ?? readablePath
                const oldLines =
                  op.op === "remove" || op.op === "replace"
                    ? formatYamlValueLines(leafKey, op.oldValue)
                    : []
                const newLines =
                  op.op === "add" || op.op === "replace"
                    ? formatYamlValueLines(leafKey, op.value)
                    : []

                return (
                  <div key={`${op.file}:${op.op}:${op.path}`}>
                    <div className="flex items-center justify-between gap-2 bg-primary/[0.06] px-4 py-1 text-xs">
                      <span className="min-w-0 truncate text-primary">
                        @@ {readablePath} @@
                      </span>
                      {onRevertOperation && (
                        <Button
                          type="button"
                          size="xs"
                          variant="ghost"
                          onClick={() => onRevertOperation(op)}
                          className="h-6 shrink-0 px-2 font-sans text-xs text-muted-foreground hover:text-foreground"
                        >
                          <RotateCcw className="size-3" />
                          <span>{t("otherStudios.revert")}</span>
                        </Button>
                      )}
                    </div>

                    {oldLines.map((line, i) => (
                      <div
                        key={`old-${i}`}
                        className="flex bg-destructive/10 text-destructive"
                      >
                        <span className="w-8 shrink-0 border-r border-destructive/20 px-2 py-1 text-center font-bold select-none">
                          −
                        </span>
                        <pre className="overflow-x-auto px-3 py-1 break-all whitespace-pre-wrap">
                          {line}
                        </pre>
                      </div>
                    ))}

                    {newLines.map((line, i) => (
                      <div
                        key={`new-${i}`}
                        className="flex bg-success/10 text-success"
                      >
                        <span className="w-8 shrink-0 border-r border-success/20 px-2 py-1 text-center font-bold select-none">
                          +
                        </span>
                        <pre className="overflow-x-auto px-3 py-1 break-all whitespace-pre-wrap">
                          {line}
                        </pre>
                      </div>
                    ))}
                  </div>
                )
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
