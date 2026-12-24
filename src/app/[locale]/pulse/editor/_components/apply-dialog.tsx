"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  Check,
  CheckCircle2,
  Copy,
  FileCode2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Terminal,
} from "lucide-react"
import Callout from "@/components/shared/callout"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { toast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"
import { copyTextToClipboard } from "../_lib/clipboard"
import { formatPointerPath } from "../_lib/bundle-diff"
import type { BundlePatchOp } from "../_lib/bundle-types"
import { useEditorI18n } from "../_lib/editor-i18n"
import {
  createEditorPatch,
  EditorSessionError,
  type EditorSessionMeta,
  fetchEditorPatchStatus,
} from "../_lib/editor-session"

const DEMO_CONNECT_COMMAND = "/fp editor"

export function ApplyDialog({
  open,
  onOpenChange,
  operations,
  uploadedImages,
  sessionMeta,
  onApplied,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  operations: BundlePatchOp[]
  uploadedImages?: Record<string, string>
  sessionMeta?: EditorSessionMeta | null
  onApplied?: (status: {
    trialRemaining: number | null
    trialLimit: number | null
  }) => void
}) {
  const { t } = useEditorI18n()
  const [activeTab, setActiveTab] = useState<"summary" | "patch">("summary")
  const [copiedCommand, setCopiedCommand] = useState(false)
  const [copiedUndo, setCopiedUndo] = useState(false)
  const [copiedJson, setCopiedJson] = useState(false)
  const [savingPatch, setSavingPatch] = useState(false)
  const [patchError, setPatchError] = useState<string | null>(null)
  const [liveCode, setLiveCode] = useState<string | null>(null)
  const [liveCommand, setLiveCommand] = useState<string | null>(null)
  const [appliedOnServer, setAppliedOnServer] = useState(false)
  const [appliedTrial, setAppliedTrial] = useState<{
    remaining: number | null
    limit: number | null
  } | null>(null)
  const [snapshotOps, setSnapshotOps] = useState<BundlePatchOp[]>([])
  const [snapshotImageNames, setSnapshotImageNames] = useState<string[]>([])
  const cmdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const jsonTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const onAppliedRef = useRef(onApplied)
  useEffect(() => {
    onAppliedRef.current = onApplied
  }, [onApplied])

  useEffect(() => {
    return () => {
      if (cmdTimerRef.current) clearTimeout(cmdTimerRef.current)
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
      if (jsonTimerRef.current) clearTimeout(jsonTimerRef.current)
    }
  }, [])

  const sessionId = sessionMeta?.sessionId ?? null
  const patchSecret = sessionMeta?.patchSecret ?? ""
  const isLiveSession = Boolean(sessionId && patchSecret)
  const [attemptNonce, setAttemptNonce] = useState(0)

  const triggerRetry = useCallback(() => {
    setLiveCode(null)
    setLiveCommand(null)
    setPatchError(null)
    setAppliedOnServer(false)
    setAppliedTrial(null)
    setSavingPatch(true)
    setAttemptNonce((n) => n + 1)
  }, [])

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        setLiveCode(null)
        setLiveCommand(null)
        setPatchError(null)
        setSavingPatch(false)
        setAppliedOnServer(false)
        setAppliedTrial(null)
        setSnapshotOps([])
        setSnapshotImageNames([])
      }
      onOpenChange(nextOpen)
    },
    [onOpenChange]
  )

  const uploadedImageNames = useMemo(
    () => Object.keys(uploadedImages ?? {}),
    [uploadedImages]
  )

  useEffect(() => {
    if (
      !open ||
      appliedOnServer ||
      !sessionId ||
      !patchSecret ||
      (operations.length === 0 && uploadedImageNames.length === 0)
    ) {
      return
    }

    let cancelled = false
    Promise.resolve()
      .then(() => {
        if (cancelled) return null
        setSavingPatch(true)
        setPatchError(null)
        setSnapshotOps(operations)
        setSnapshotImageNames(uploadedImageNames)
        return createEditorPatch(sessionId, patchSecret, operations, uploadedImages)
      })
      .then((created) => {
        if (cancelled || !created) return
        setLiveCode(created.applyCode)
        setLiveCommand(created.command)
      })
      .catch((err) => {
        if (cancelled) return
        setLiveCode(null)
        setLiveCommand(null)
        if (err instanceof EditorSessionError && err.code === "SESSION_NOT_FOUND") {
          setPatchError(
            t("applyDialog.sessionExpiredRunFpEditor")
          )
        } else if (
          err instanceof EditorSessionError &&
          err.code === "TRIAL_EXHAUSTED"
        ) {
          setPatchError(t("applyDialog.trialLimitExhausted"))
        } else {
          const msg = err instanceof Error ? err.message : "Unknown error"
          setPatchError(
            t("applyDialog.failedToSavePatch", { msg })
          )
        }
      })
      .finally(() => {
        if (!cancelled) setSavingPatch(false)
      })

    return () => {
      cancelled = true
    }
  }, [
    open,
    appliedOnServer,
    sessionId,
    patchSecret,
    operations,
    uploadedImages,
    uploadedImageNames,
    attemptNonce,
    t,
  ])

  useEffect(() => {
    if (!open || !isLiveSession || !sessionId || !patchSecret || !liveCode || appliedOnServer) {
      return
    }

    let cancelled = false
    const checkStatus = async () => {
      try {
        const status = await fetchEditorPatchStatus(sessionId, patchSecret, liveCode)
        if (cancelled) return
        if (status.applied) {
          setAppliedOnServer(true)
          setAppliedTrial({
            remaining: status.trialRemaining,
            limit: status.trialLimit,
          })
          onAppliedRef.current?.({
            trialRemaining: status.trialRemaining,
            trialLimit: status.trialLimit,
          })
        } else if (status.expired) {
          setLiveCode(null)
          setLiveCommand(null)
          setPatchError(t("applyDialog.codeExpiredGenerateAgain"))
        }
      } catch (err) {
        if (cancelled) return
        if (
          err instanceof EditorSessionError &&
          (err.code === "APPLY_CODE_NOT_FOUND" || err.code === "SESSION_NOT_FOUND")
        ) {
          setLiveCode(null)
          setLiveCommand(null)
          setPatchError(
            err.code === "SESSION_NOT_FOUND"
              ? t("applyDialog.sessionExpiredRunFpEditor")
              : t("applyDialog.codeExpiredGenerateAgain")
          )
        }
      }
    }

    const timer = window.setInterval(() => {
      void checkStatus()
    }, 2000)

    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [open, isLiveSession, sessionId, patchSecret, liveCode, appliedOnServer, t])

  const displayedOps =
    appliedOnServer && snapshotOps.length > 0 ? snapshotOps : operations
  const displayedImageNames =
    appliedOnServer && snapshotImageNames.length > 0
      ? snapshotImageNames
      : uploadedImageNames
  const totalSummaryCount = displayedOps.length + displayedImageNames.length

  const applyCode = isLiveSession ? (liveCode ?? "...") : ""
  const command = isLiveSession
    ? (liveCommand ?? `/fp editor apply ${applyCode}`)
    : DEMO_CONNECT_COMMAND

  const groupedByFile = useMemo(() => {
    const map = new Map<string, BundlePatchOp[]>()
    for (const op of displayedOps) {
      const list = map.get(op.file)
      if (list) {
        list.push(op)
      } else {
        map.set(op.file, [op])
      }
    }
    return Array.from(map.entries())
  }, [displayedOps])

  const totalFilesCount =
    groupedByFile.length + (displayedImageNames.length > 0 ? 1 : 0)

  const patchJson = useMemo(
    () =>
      JSON.stringify(
        {
          protocolVersion: 1,
          applyCode,
          operations: displayedOps.map(({ file, op, path, value }) => ({
            file,
            op,
            path,
            ...(value !== undefined ? { value } : {}),
          })),
        },
        null,
        2
      ),
    [applyCode, displayedOps]
  )

  const copyCommand = async () => {
    if (isLiveSession && (!liveCommand || savingPatch)) return
    try {
      await copyTextToClipboard(command)
      setCopiedCommand(true)
      toast.add({
        type: "success",
        description: t("applyDialog.commandCopiedRunItOn", { command }),
      })
      if (cmdTimerRef.current) clearTimeout(cmdTimerRef.current)
      cmdTimerRef.current = setTimeout(() => setCopiedCommand(false), 2000)
    } catch {
      toast.add({
        type: "error",
        description: t("applyDialog.failedToCopyToClipboard"),
      })
    }
  }

  const copyUndoCommand = async () => {
    try {
      await copyTextToClipboard("/fp editor undo")
      setCopiedUndo(true)
      toast.add({
        type: "success",
        description: t("applyDialog.commandCopiedRunItOn", {
          command: "/fp editor undo",
        }),
      })
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
      undoTimerRef.current = setTimeout(() => setCopiedUndo(false), 2000)
    } catch {
      toast.add({
        type: "error",
        description: t("applyDialog.failedToCopyToClipboard"),
      })
    }
  }

  const copyJson = async () => {
    try {
      await copyTextToClipboard(patchJson)
      setCopiedJson(true)
      toast.add({
        type: "success",
        description: t("applyDialog.jsonPatchCopied"),
      })
      if (jsonTimerRef.current) clearTimeout(jsonTimerRef.current)
      jsonTimerRef.current = setTimeout(() => setCopiedJson(false), 2000)
    } catch {
      toast.add({
        type: "error",
        description: t("applyDialog.failedToCopyJsonPatch"),
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {appliedOnServer ? (
              <CheckCircle2 className="size-4 text-emerald-500" />
            ) : (
              <Terminal className="size-4 text-primary" />
            )}
            {appliedOnServer
              ? t("applyDialog.successfullyApplied")
              : t("applyDialog.applyChanges")}
          </DialogTitle>
          <DialogDescription>
            {appliedOnServer
              ? t("applyDialog.appliedOnServerDescription")
              : isLiveSession
                ? t("applyDialog.runTheCommandInGame")
                : t("applyDialog.demoModeRunFpEditor")}
          </DialogDescription>
        </DialogHeader>

        {appliedOnServer ? (
          <Callout
            type="idea"
            margin="none"
            title={t("applyDialog.successfullyApplied")}
          >
            <div className="space-y-2">
              {sessionMeta?.authMode === "TRIAL" &&
                (appliedTrial?.remaining ?? sessionMeta.trialRemaining) !== null &&
                (appliedTrial?.limit ?? sessionMeta.trialLimit) !== null && (
                  <p className="text-xs text-muted-foreground">
                    {t("applyDialog.trial", {
                      trialRemaining:
                        appliedTrial?.remaining ?? sessionMeta.trialRemaining ?? 0,
                      trialLimit:
                        appliedTrial?.limit ?? sessionMeta.trialLimit ?? 0,
                    })}
                  </p>
                )}
              {sessionMeta?.authMode === "TRIAL" &&
                (appliedTrial?.remaining ?? sessionMeta.trialRemaining) === 0 && (
                  <p className="text-xs">
                    {t("applyDialog.trialExhaustedHint")}{" "}
                    <a
                      href="https://discord.flectone.net"
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium underline underline-offset-2"
                    >
                      discord.flectone.net
                    </a>
                  </p>
                )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm">
                  {t("applyDialog.rollbackWithCommand")}{" "}
                  <code className="rounded px-1.5 py-0.5 font-mono text-xs">
                    /fp editor undo
                  </code>
                </p>
                <Button
                  size="xs"
                  variant="outline"
                  className="h-8 shrink-0"
                  onClick={() => void copyUndoCommand()}
                >
                  {copiedUndo ? (
                    <Check className="size-3.5" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                  <span>
                    {copiedUndo ? t("applyDialog.copied") : t("applyDialog.copy")}
                  </span>
                </Button>
              </div>
            </div>
          </Callout>
        ) : (
          <div className="overflow-hidden rounded-lg border border-border/70 bg-card/50">
            <div className="flex items-center justify-between gap-2 border-b border-border/60 px-3.5 py-2">
              <span className="text-xs font-medium text-foreground">
                {isLiveSession
                  ? t("applyDialog.serverCommand")
                  : t("applyDialog.connectServerCommand")}
              </span>
              <span className="text-xs text-muted-foreground">
                {isLiveSession
                  ? sessionMeta?.authMode === "TRIAL" &&
                    sessionMeta.trialRemaining !== null &&
                    sessionMeta.trialLimit !== null
                    ? t("applyDialog.trial", { trialRemaining: sessionMeta.trialRemaining, trialLimit: sessionMeta.trialLimit })
                    : t("applyDialog.validFor30Min")
                  : t("applyDialog.demo")}
              </span>
            </div>

            <div className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center">
              {patchError ? (
                <div className="min-w-0 flex-1">
                  <Callout type="error" margin="none">
                    {patchError}
                  </Callout>
                </div>
              ) : (
                <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto rounded-md border border-border/60 bg-background px-3 py-2 font-mono text-sm font-semibold text-primary select-all">
                  {savingPatch ? (
                    <>
                      <Loader2 className="size-4 shrink-0 animate-spin" />
                      <span className="text-xs font-normal text-muted-foreground">
                        {t("applyDialog.generatingApplyCode")}
                      </span>
                    </>
                  ) : (
                    command
                  )}
                </div>
              )}

              {patchError ? (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-9 shrink-0"
                  onClick={triggerRetry}
                >
                  <RefreshCw className="size-4" />
                  <span>{t("applyDialog.retry")}</span>
                </Button>
              ) : (
                <Button
                  size="sm"
                  className="h-9 shrink-0"
                  disabled={savingPatch || (isLiveSession && !liveCommand)}
                  onClick={() => void copyCommand()}
                >
                  {copiedCommand ? (
                    <Check className="size-4" />
                  ) : (
                    <Copy className="size-4" />
                  )}
                  <span>
                    {copiedCommand
                      ? t("applyDialog.copied")
                      : t("applyDialog.copy")}
                  </span>
                </Button>
              )}
            </div>

            {isLiveSession && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 bg-background/35 px-3.5 py-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="size-3.5 shrink-0 text-primary" />
                  <span>
                    {t("applyDialog.aBackupIsCreatedBefore")}{" "}
                    <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px] text-foreground">
                      /fp editor undo
                    </code>
                  </span>
                </div>
                {liveCode && !savingPatch && !patchError && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <Loader2 className="size-3 animate-spin text-primary" />
                    <span>{t("applyDialog.waitingForServer")}</span>
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {(isLiveSession || totalSummaryCount > 0) && (
          <div className="overflow-hidden rounded-lg border border-border/70 bg-card/50">
            <div className="flex items-center justify-between gap-3 border-b border-border/60 px-4">
              <div role="tablist" className="flex items-center gap-5">
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isLiveSession || activeTab === "summary"}
                  onClick={() => setActiveTab("summary")}
                  className={cn(
                    "relative cursor-pointer py-2.5 text-sm font-medium transition-colors outline-none",
                    !isLiveSession || activeTab === "summary"
                      ? "text-foreground after:absolute after:right-0 after:bottom-0 after:left-0 after:h-[2px] after:bg-primary"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {t("applyDialog.summary")} ({totalSummaryCount})
                </button>
                {isLiveSession && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "patch"}
                    onClick={() => setActiveTab("patch")}
                    className={cn(
                      "relative cursor-pointer py-2.5 text-sm font-medium transition-colors outline-none",
                      activeTab === "patch"
                        ? "text-foreground after:absolute after:right-0 after:bottom-0 after:left-0 after:h-[2px] after:bg-primary"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    JSON Patch
                  </button>
                )}
              </div>

              {!isLiveSession || activeTab === "summary" ? (
                <span className="text-xs text-muted-foreground">
                  {t("applyDialog.files", { groupedByFileCount: totalFilesCount })}
                </span>
              ) : (
                <Button
                  size="xs"
                  variant="ghost"
                  className="text-muted-foreground hover:text-foreground"
                  onClick={() => void copyJson()}
                >
                  {copiedJson ? (
                    <Check className="size-3.5" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                  <span>
                    {copiedJson
                      ? t("applyDialog.copied")
                      : t("applyDialog.copy")}
                  </span>
                </Button>
              )}
            </div>

            {!isLiveSession || activeTab === "summary" ? (
              <div className="fp-scroll max-h-60 overflow-y-auto divide-y divide-border/50">
                {displayedImageNames.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between gap-2 bg-muted/35 px-3.5 py-1.5">
                      <span className="flex min-w-0 items-center gap-1.5 font-mono text-xs font-medium text-foreground">
                        <FileCode2 className="size-3.5 shrink-0 text-primary" />
                        <span className="truncate">images/</span>
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {displayedImageNames.length}
                      </span>
                    </div>
                    <div className="divide-y divide-border/40">
                      {displayedImageNames.map((imgName) => (
                        <div
                          key={`img:${imgName}`}
                          className="flex items-center justify-between gap-3 px-3.5 py-2 text-xs"
                        >
                          <span className="min-w-0 truncate font-mono text-foreground/90">
                            {imgName}
                          </span>
                          <span className="shrink-0 rounded bg-emerald-500/12 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-500 uppercase">
                            {t("applyDialog.added")}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {groupedByFile.map(([file, fileOps]) => (
                  <div key={file}>
                    <div className="flex items-center justify-between gap-2 bg-muted/35 px-3.5 py-1.5">
                      <span className="flex min-w-0 items-center gap-1.5 font-mono text-xs font-medium text-foreground">
                        <FileCode2 className="size-3.5 shrink-0 text-primary" />
                        <span className="truncate">{file}</span>
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {fileOps.length}
                      </span>
                    </div>
                    <div className="divide-y divide-border/40">
                      {fileOps.map((op) => {
                        const readablePath = formatPointerPath(op.path)
                        return (
                          <div
                            key={`${op.file}:${op.op}:${op.path}`}
                            className="flex items-center justify-between gap-3 px-3.5 py-2 text-xs"
                          >
                            <span className="min-w-0 truncate font-mono text-foreground/90">
                              {readablePath}
                            </span>
                            <span
                              className={cn(
                                "shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase",
                                op.op === "add"
                                  ? "bg-emerald-500/12 text-emerald-500"
                                  : op.op === "remove"
                                    ? "bg-destructive/12 text-destructive"
                                    : "bg-primary/12 text-primary"
                              )}
                            >
                              {op.op === "add"
                                ? t("applyDialog.added")
                                : op.op === "remove"
                                  ? t("applyDialog.removed")
                                  : t("applyDialog.changed")}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <pre className="fp-scroll max-h-60 overflow-auto p-3.5 font-mono text-xs leading-relaxed text-foreground/90">
                {patchJson}
              </pre>
            )}
          </div>
        )}

        <DialogFooter>
          <Button
            size="sm"
            variant={appliedOnServer ? "default" : "outline"}
            onClick={() => handleOpenChange(false)}
          >
            {appliedOnServer
              ? t("applyDialog.done")
              : t("applyDialog.continueEditing")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
