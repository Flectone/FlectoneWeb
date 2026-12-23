"use client"

import { useMemo, useState } from "react"
import {
  CheckCircle2,
  FlaskConical,
  Plus,
  Trash2,
  XCircle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { useEditorI18n } from "../../_lib/editor-i18n"
import {
  compileJavaRegex,
  testJavaRegexMatches,
  type JavaRegexMatchMode,
} from "../../_lib/java-regex"

export function RegexField({
  label,
  value,
  onChange,
  placeholder = "Java Regex (Pattern)",
  defaultSample,
  triggerValue = "@",
  matchMode = "find",
}: {
  label: string
  value: string
  onChange: (next: string) => void
  placeholder?: string
  defaultSample?: string
  triggerValue?: string
  matchMode?: JavaRegexMatchMode
}) {
  const { locale, t } = useEditorI18n()
  const [testing, setTesting] = useState(false)
  const [sample, setSample] = useState(
    () =>
      defaultSample ??
      t("regexFields.helloThefaserOk3")
  )

  const compiled = useMemo(
    () =>
      compileJavaRegex(value, {
        triggerFallback: triggerValue,
        matchMode,
        locale,
      }),
    [value, triggerValue, matchMode, locale]
  )

  const segments = useMemo(
    () =>
      testing ? testJavaRegexMatches(compiled, sample) : { parts: [], count: 0 },
    [testing, compiled, sample]
  )

  return (
    <Field>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <FieldLabel>{label}</FieldLabel>
        <span className="font-mono text-[11px] text-muted-foreground">
          {matchMode === "matches" ? "Java matches()" : "Java Pattern"}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={cn(
            "min-w-0 flex-1 font-mono text-sm",
            compiled.error &&
              "border-destructive focus-visible:ring-destructive/40"
          )}
        />
        <Button
          type="button"
          size="sm"
          variant={testing ? "default" : "outline"}
          className="shrink-0"
          onClick={() => setTesting((v) => !v)}
        >
          <FlaskConical className="size-3.5" />
          <span className="hidden sm:inline">{t("regexFields.test")}</span>
        </Button>
      </div>

      {compiled.javaFlags.length > 0 && !compiled.error && (
        <div className="flex flex-wrap items-center gap-1">
          {compiled.javaFlags.map((flag) => (
            <span
              key={flag}
              className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
            >
              {flag}
            </span>
          ))}
        </div>
      )}

      {compiled.error && (
        <div className="flex items-center gap-1.5 text-sm text-destructive">
          <XCircle className="size-3.5 shrink-0" />
          <span className="truncate font-mono">{compiled.error}</span>
        </div>
      )}

      {testing && !compiled.error && (
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-muted-foreground">
              {matchMode === "matches"
                ? t("regexFields.fullStringCheck")
                : t("regexFields.testString")}
            </span>
            {value.trim() ? (
              segments.count > 0 ? (
                <span className="inline-flex items-center gap-1 font-medium text-success">
                  <CheckCircle2 className="size-3.5" />
                  {matchMode === "matches"
                    ? t("regexFields.matches2")
                    : t("regexFields.matches", { count: segments.count })}
                </span>
              ) : (
                <span className="text-muted-foreground">
                  {matchMode === "matches"
                    ? t("regexFields.noMatch")
                    : t("regexFields.noMatches")}
                </span>
              )
            ) : (
              <span className="text-muted-foreground">
                {t("regexFields.enterAPatternAbove")}
              </span>
            )}
          </div>

          <Input
            value={sample}
            onChange={(e) => setSample(e.target.value)}
            placeholder={t("regexFields.enterTextToTest")}
            className="text-sm"
          />

          {value.trim() && sample && (
            <div className="rounded-md bg-background px-3 py-2 font-mono text-sm leading-relaxed break-words ring-1 ring-foreground/10">
              {segments.parts.length > 0 ? (
                segments.parts.map((part, idx) =>
                  part.match ? (
                    <mark
                      key={idx}
                      className="rounded-xs bg-success/25 px-0.5 text-foreground ring-1 ring-success/50"
                    >
                      {part.text}
                    </mark>
                  ) : (
                    <span key={idx}>{part.text}</span>
                  )
                )
              ) : (
                <span className="text-muted-foreground">{sample}</span>
              )}
            </div>
          )}
        </div>
      )}
    </Field>
  )
}

export function RegexListField({
  label,
  values,
  onChange,
  defaultSample,
}: {
  label: string
  values: string[]
  onChange: (next: string[]) => void
  defaultSample?: string
}) {
  const { locale, t } = useEditorI18n()
  const [testing, setTesting] = useState(false)
  const [sample, setSample] = useState(
    () =>
      defaultSample ??
      t("regexFields.helloThisIsATest")
  )

  const itemCompiled = useMemo(
    () => values.map((v) => compileJavaRegex(v, { matchMode: "find", locale })),
    [values, locale]
  )

  const combinedPattern = useMemo(
    () => values.filter((v) => v.trim().length > 0).join("|"),
    [values]
  )
  const combinedCompiled = useMemo(
    () => compileJavaRegex(combinedPattern, { matchMode: "find", locale }),
    [combinedPattern, locale]
  )
  const segments = useMemo(
    () =>
      testing
        ? testJavaRegexMatches(combinedCompiled, sample)
        : { parts: [], count: 0 },
    [testing, combinedCompiled, sample]
  )

  return (
    <Field>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <FieldLabel>{label}</FieldLabel>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="xs"
            variant={testing ? "default" : "outline"}
            onClick={() => setTesting((v) => !v)}
          >
            <FlaskConical className="size-3" />
            {t("regexFields.test")}
          </Button>
          <Button
            type="button"
            size="xs"
            variant="outline"
            onClick={() => onChange([...values, ""])}
          >
            <Plus className="size-3" />
            {t("common.rule")}
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        {values.map((pattern, idx) => {
          const err = itemCompiled[idx]?.error
          return (
            <div key={idx} className="space-y-1">
              <div className="flex items-center gap-1.5">
                <Input
                  value={pattern}
                  onChange={(e) => {
                    const copy = [...values]
                    copy[idx] = e.target.value
                    onChange(copy)
                  }}
                  placeholder="Java Regex"
                  className={cn(
                    "min-w-0 flex-1 font-mono text-sm",
                    err &&
                      "border-destructive focus-visible:ring-destructive/40"
                  )}
                />
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  className="shrink-0 text-muted-foreground hover:text-destructive"
                  aria-label={t("regexFields.deletePattern")}
                  onClick={() => onChange(values.filter((_, i) => i !== idx))}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
              {err && (
                <div className="flex items-center gap-1 text-xs text-destructive">
                  <XCircle className="size-3 shrink-0" />
                  <span className="truncate font-mono">{err}</span>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {testing && (
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-muted-foreground">
              {t("regexFields.combinedJavaPatternCheck")}
            </span>
            {combinedCompiled.error ? (
              <span className="text-destructive">
                {t("regexFields.patternError")}
              </span>
            ) : segments.count > 0 ? (
              <span className="inline-flex items-center gap-1 font-medium text-success">
                <CheckCircle2 className="size-3.5" />
                {t("regexFields.matches", { count: segments.count })}
              </span>
            ) : (
              <span className="text-muted-foreground">
                {t("regexFields.noMatches")}
              </span>
            )}
          </div>
          <Input
            value={sample}
            onChange={(e) => setSample(e.target.value)}
            placeholder={t("regexFields.enterTextToTest")}
            className="text-sm"
          />
          {!combinedCompiled.error && combinedPattern && sample && (
            <div className="rounded-md bg-background px-3 py-2 font-mono text-sm leading-relaxed break-words ring-1 ring-foreground/10">
              {segments.parts.length > 0 ? (
                segments.parts.map((part, idx) =>
                  part.match ? (
                    <mark
                      key={idx}
                      className="rounded-xs bg-success/25 px-0.5 text-foreground ring-1 ring-success/50"
                    >
                      {part.text}
                    </mark>
                  ) : (
                    <span key={idx}>{part.text}</span>
                  )
                )
              ) : (
                <span className="text-muted-foreground">{sample}</span>
              )}
            </div>
          )}
        </div>
      )}
    </Field>
  )
}
