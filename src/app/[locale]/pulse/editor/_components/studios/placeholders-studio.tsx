"use client"

import { useState } from "react"
import { Braces, Eraser, Plus, RotateCcw, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useEditorI18n } from "../../_lib/editor-i18n"
import { ModulePageHeader } from "../module-header"

export function BundlePlaceholdersStudio({
  detectedPlaceholders,
  customPlaceholders,
  values,
  fallbackValue,
  onChangeValue,
  onClearAll,
  onAddCustom,
  onRemoveCustom,
  onResetAll,
}: {
  detectedPlaceholders: string[]
  customPlaceholders: string[]
  values: Record<string, string>
  fallbackValue: string | null
  onChangeValue: (placeholder: string, value: string) => void
  onClearAll: () => void
  onAddCustom: (placeholder: string, value: string) => void
  onRemoveCustom: (placeholder: string) => void
  onResetAll: () => void
}) {
  const { t } = useEditorI18n()
  const [newKey, setNewKey] = useState("")
  const [newValue, setNewValue] = useState("")

  const detectedSet = new Set(detectedPlaceholders)
  const extraCustom = customPlaceholders.filter((k) => !detectedSet.has(k))
  const allRows = [...detectedPlaceholders, ...extraCustom]

  const getDisplayedValue = (placeholder: string): string => {
    if (placeholder in values) return values[placeholder]
    if (fallbackValue !== null) return fallbackValue
    return placeholder
  }

  const hasAnyNonEmpty = allRows.some((k) => getDisplayedValue(k) !== "")
  const hasAnyModification =
    fallbackValue !== null ||
    extraCustom.length > 0 ||
    Object.keys(values).length > 0

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    const raw = newKey.trim()
    if (!raw) return
    const normalized =
      (raw.startsWith("%") && raw.endsWith("%")) ||
      (raw.startsWith("<") && raw.endsWith(">"))
        ? raw
        : `%${raw}%`
    onAddCustom(normalized, newValue)
    setNewKey("")
    setNewValue("")
  }

  return (
    <div className="space-y-6">
      <ModulePageHeader
        title={t("modules.placeholders.title")}
        docsHref="/pulse/docs"
        description={t("modules.placeholders.description")}
      />

      <section className="overflow-hidden rounded-lg border border-border/70 bg-card/50">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-muted/25 px-4 py-2.5">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Braces className="size-4 shrink-0 text-primary" />
            <span>{t("pulseEditorApp.placeholderMappingsTitle")}</span>
            {allRows.length > 0 && (
              <span className="rounded-md border border-border/60 bg-background/60 px-1.5 py-0.5 font-mono text-[11px] leading-none text-muted-foreground tabular-nums">
                {allRows.length}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {allRows.length > 0 && hasAnyNonEmpty && (
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={onClearAll}
                className="h-7 px-2.5 text-xs"
              >
                <Eraser className="size-3.5" />
                <span>{t("pulseEditorApp.clearAllPlaceholders")}</span>
              </Button>
            )}
            {hasAnyModification && (
              <Button
                type="button"
                size="xs"
                variant="ghost"
                onClick={onResetAll}
                className="h-7 px-2.5 text-xs text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="size-3.5" />
                <span>{t("pulseEditorApp.resetPlaceholders")}</span>
              </Button>
            )}
          </div>
        </div>

        {allRows.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-muted-foreground">
            {t("pulseEditorApp.placeholderEmptyList")}
          </div>
        ) : (
          <div className="divide-y divide-border/60">
            {allRows.map((placeholder) => {
              const isCustom = !detectedSet.has(placeholder)
              const currentVal = getDisplayedValue(placeholder)
              return (
                <div
                  key={placeholder}
                  className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <code className="inline-block rounded-md border border-border/60 bg-muted/40 px-2 py-0.5 font-mono text-xs break-all text-foreground">
                      {placeholder}
                    </code>
                  </div>
                  <div className="flex items-center gap-1.5 sm:w-72">
                    <Input
                      data-local-input="true"
                      value={currentVal}
                      onChange={(e) =>
                        onChangeValue(placeholder, e.target.value)
                      }
                      placeholder={t("pulseEditorApp.emptyValuePlaceholder")}
                      className="h-8 font-mono text-xs"
                    />
                    {currentVal !== "" && (
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="ghost"
                        onClick={() => onChangeValue(placeholder, "")}
                        aria-label={t("pulseEditorApp.clearValue")}
                        className="size-8 shrink-0 text-muted-foreground hover:text-foreground"
                      >
                        <Eraser className="size-3.5" />
                      </Button>
                    )}
                    {isCustom && (
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="ghost"
                        onClick={() => onRemoveCustom(placeholder)}
                        aria-label={t("pulseEditorApp.removePlaceholder")}
                        className="size-8 shrink-0 text-muted-foreground hover:text-destructive"
                      >
                        <X className="size-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <form
          onSubmit={handleAdd}
          className="flex flex-col gap-2 border-t border-border/60 bg-muted/20 px-4 py-3 sm:flex-row sm:items-center"
        >
          <Input
            data-local-input="true"
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
            placeholder={t("pulseEditorApp.placeholderKeyPlaceholder")}
            className="h-8 bg-background/60 font-mono text-xs sm:flex-1"
          />
          <Input
            data-local-input="true"
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            placeholder={t("pulseEditorApp.placeholderTestValue")}
            className="h-8 bg-background/60 font-mono text-xs sm:w-56"
          />
          <Button
            type="submit"
            size="sm"
            variant="outline"
            disabled={!newKey.trim()}
            className="h-8 shrink-0 px-3 text-xs"
          >
            <Plus className="size-3.5" />
            {t("common.add")}
          </Button>
        </form>
      </section>
    </div>
  )
}
