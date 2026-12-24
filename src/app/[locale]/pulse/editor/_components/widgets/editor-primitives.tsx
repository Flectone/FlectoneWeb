"use client"

import {
  type ReactNode,
  useId,
  useState,
} from "react"
import {
  Languages,
  Plus,
  Search,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Slider } from "@/components/ui/slider"
import { cn } from "@/lib/utils"
import { useEditorI18n } from "../../_lib/editor-i18n"
import { EditorSelect } from "../editor-select"
import { PulseMiniMessageInput } from "../pulse-minimessage-input"

export function EditorCheckbox({
  label,
  checked,
  onCheckedChange,
  hint,
  className,
}: {
  label: ReactNode
  checked: boolean
  onCheckedChange: (next: boolean) => void
  hint?: ReactNode
  className?: string
}) {
  const id = useId()
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(c) => onCheckedChange(Boolean(c))}
      />
      <label
        htmlFor={id}
        className="inline-flex cursor-pointer items-center gap-2 text-sm leading-snug font-normal text-foreground select-none"
      >
        <span>{label}</span>
        {hint ? (
          <span className="font-mono text-sm text-muted-foreground">{hint}</span>
        ) : null}
      </label>
    </div>
  )
}

export function EditorSegmented<T extends string>({
  items,
  value,
  onChange,
  ariaLabel,
  fullWidth = false,
  mono = false,
  className,
}: {
  items: Array<{ id: T; label: ReactNode }>
  value: T
  onChange: (next: T) => void
  ariaLabel?: string
  fullWidth?: boolean
  mono?: boolean
  className?: string
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "items-center gap-0.5 rounded-lg bg-muted p-1 text-sm",
        fullWidth ? "flex w-full" : "inline-flex flex-wrap",
        className
      )}
    >
      {items.map((item) => {
        const active = item.id === value
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={cn(
              "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 py-1 text-sm font-medium whitespace-nowrap transition-colors select-none",
              fullWidth && "flex-1",
              mono && "font-mono",
              active
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {item.label}
          </button>
        )
      })}
    </div>
  )
}

export const KNOWN_LOCALE_LABELS: Record<string, string> = {
  ru_ru: "Русский",
  en_us: "English",
  uk_ua: "Українська",
  be_by: "Беларуская",
  kk_kz: "Қазақша",
  de_de: "Deutsch",
  es_es: "Español",
  fr_fr: "Français",
  pl_pl: "Polski",
  pt_br: "Português (BR)",
  it_it: "Italiano",
  tr_tr: "Türkçe",
  zh_cn: "中文 (简体)",
  ja_jp: "日本語",
  ko_kr: "한국어",
}

export function formatLocaleLabel(code: string): string {
  const known = KNOWN_LOCALE_LABELS[code.toLowerCase()]
  return known ? `${known} (${code})` : code
}

export function LocaleSwitcher({
  value,
  onChange,
  availableLocales = ["ru_ru", "en_us"],
}: {
  value: string
  onChange: (next: string) => void
  availableLocales?: string[]
}) {
  const { t } = useEditorI18n()
  const locales =
    availableLocales.length > 0 ? availableLocales : ["ru_ru", "en_us"]
  const shortBadge = (value.split("_")[0] || value).toUpperCase().slice(0, 6)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={t("editorPrimitives.localizationLanguage")}
            className="gap-1.5 px-2 text-muted-foreground hover:text-foreground"
          />
        }
      >
        <Languages className="size-4" />
        <span className="text-xs font-medium uppercase">{shortBadge}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            {t("editorPrimitives.localizationLanguage")}
          </DropdownMenuLabel>
          {locales.map((code) => {
            const label = KNOWN_LOCALE_LABELS[code.toLowerCase()] ?? code
            return (
              <DropdownMenuItem
                key={code}
                className="cursor-pointer justify-between gap-3"
                disabled={value === code}
                onClick={() => onChange(code)}
              >
                <span>{label}</span>
                <span className="font-mono text-xs text-muted-foreground">
                  {code}
                </span>
              </DropdownMenuItem>
            )
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

interface CreateEntityField {
  key: string
  label: string
  placeholder?: string
  defaultValue?: string
  mono?: boolean
  required?: boolean
  options?: Array<{ value: string; label: string }>
}

export function CreateEntityDialog({
  open,
  onOpenChange,
  title,
  description,
  fields,
  submitLabel,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  fields: CreateEntityField[]
  submitLabel?: string
  onSubmit: (values: Record<string, string>) => boolean | void
}) {
  const { t } = useEditorI18n()
  const [values, setValues] = useState<Record<string, string>>({})

  const getVal = (f: CreateEntityField) =>
    f.key in values ? values[f.key] : (f.defaultValue ?? "")

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) setValues({})
    onOpenChange(nextOpen)
  }

  const handleSubmit = () => {
    const collected: Record<string, string> = {}
    for (const f of fields) {
      collected[f.key] = getVal(f)
    }
    const res = onSubmit(collected)
    if (res !== false) {
      setValues({})
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <div className="space-y-3.5 py-1">
          {fields.map((f, idx) => (
            <Field key={f.key}>
              <FieldLabel>{f.label}</FieldLabel>
              {f.options ? (
                <EditorSelect
                  ariaLabel={f.label}
                  value={getVal(f)}
                  options={f.options}
                  onChange={(next) =>
                    setValues((prev) => ({ ...prev, [f.key]: next }))
                  }
                />
              ) : (
                <Input
                  value={getVal(f)}
                  onChange={(e) =>
                    setValues((prev) => ({ ...prev, [f.key]: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      handleSubmit()
                    }
                  }}
                  placeholder={f.placeholder}
                  className={cn("text-sm", f.mono && "font-mono")}
                  autoFocus={idx === 0}
                />
              )}
            </Field>
          ))}
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={() => handleClose(false)}
          >
            {t("common.cancel")}
          </Button>
          <Button type="button" onClick={handleSubmit}>
            {submitLabel ?? t("common.create")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function InspectorSection({
  title,
  checked,
  onCheckedChange,
  action,
  children,
  className,
}: {
  title: ReactNode
  checked?: boolean
  onCheckedChange?: (next: boolean) => void
  action?: ReactNode
  children?: ReactNode
  className?: string
}) {
  const isToggleable = typeof onCheckedChange === "function"
  const isOpen = isToggleable ? Boolean(checked) : true

  return (
    <section className={cn("px-5 py-4 [overflow-anchor:none]", className)}>
      <div className="flex items-center justify-between gap-3">
        {isToggleable ? (
          <EditorSwitch
            label={
              <span className="text-sm font-semibold text-foreground">
                {title}
              </span>
            }
            checked={Boolean(checked)}
            onCheckedChange={onCheckedChange}
          />
        ) : (
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        )}
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {isOpen && children ? (
        <div className="mt-4 space-y-4">{children}</div>
      ) : null}
    </section>
  )
}

interface VisualMessageItem {
  id: string
  label: string
  value: string
  previewText?: string
}

export function VisualMessageList({
  items,
  activeId,
  onSelect,
  title,
}: {
  items: VisualMessageItem[]
  activeId: string
  onSelect: (id: string) => void
  title?: string
}) {
  const { t } = useEditorI18n()
  const [query, setQuery] = useState("")
  const showSearch = items.length > 7
  const q = query.trim().toLowerCase()
  const filtered =
    showSearch && q
      ? items.filter(
          (item) =>
            item.label.toLowerCase().includes(q) ||
            item.value.toLowerCase().includes(q)
        )
      : items

  if (items.length <= 1) return null

  return (
    <section className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-foreground">
          {title ?? t("editorPrimitives.messages")}
          <span className="ml-1.5 font-normal text-muted-foreground">
            {items.length}
          </span>
        </h2>
        {showSearch && (
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("common.search")}
              className="h-8 pl-8 text-sm"
            />
          </div>
        )}
      </div>

      <div
        role="listbox"
        aria-label={title ?? t("editorPrimitives.messages")}
        className={cn(
          "divide-y divide-border/50 overflow-hidden rounded-xl border border-border/60",
          showSearch && "max-h-[360px] overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        )}
      >
        {filtered.map((item) => {
          const active = item.id === activeId
          return (
            <button
              key={item.id}
              type="button"
              role="option"
              aria-selected={active}
              onClick={() => onSelect(item.id)}
              className={cn(
                "flex w-full cursor-pointer items-center gap-2.5 px-3.5 py-2.5 text-left text-sm transition-colors outline-none focus-visible:bg-accent/60",
                active
                  ? "bg-primary/10 font-medium text-foreground"
                  : "bg-transparent font-normal text-muted-foreground hover:bg-accent/40 hover:text-foreground"
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "size-1.5 shrink-0 rounded-full transition-colors",
                  active ? "bg-primary" : "bg-transparent"
                )}
              />
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
            </button>
          )
        })}

        {filtered.length === 0 && (
          <div className="py-6 text-center text-sm text-muted-foreground">
            {t("common.nothingFound")}
          </div>
        )}
      </div>
    </section>
  )
}

export function EditorChipList({
  label,
  items,
  placeholder,
  prefix = "",
  minItems = 0,
  onChange,
}: {
  label?: ReactNode
  items: string[]
  placeholder?: string
  prefix?: string
  minItems?: number
  onChange: (next: string[]) => void
}) {
  const { t } = useEditorI18n()
  const effectivePlaceholder =
    placeholder ?? t("editorPrimitives.typeAndPressEnter")
  const [draft, setDraft] = useState("")
  const add = () => {
    const clean = prefix
      ? draft.trim().replace(new RegExp(`^\\${prefix}`), "")
      : draft.trim()
    if (!clean || items.includes(clean)) return
    onChange([...items, clean])
    setDraft("")
  }

  return (
    <Field>
      {label && <FieldLabel>{label}</FieldLabel>}
      {items.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {items.map((item, idx) => (
            <span
              key={`${item}-${idx}`}
              className="inline-flex items-center gap-1.5 rounded-md border border-border/70 bg-muted/60 px-2 py-0.5 font-mono text-sm"
            >
              <span>
                {prefix}
                {item}
              </span>
              {items.length > minItems && (
                <button
                  type="button"
                  aria-label={t("editorPrimitives.remove", { item })}
                  className="cursor-pointer opacity-60 hover:opacity-100"
                  onClick={() => onChange(items.filter((_, i) => i !== idx))}
                >
                  ×
                </button>
              )}
            </span>
          ))}
        </div>
      )}
      <div className="flex items-center gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault()
              add()
            }
          }}
          placeholder={effectivePlaceholder}
          className="min-w-0 flex-1 font-mono text-sm"
        />
        <Button type="button" size="sm" variant="outline" onClick={add}>
          <Plus className="size-4" />
        </Button>
      </div>
    </Field>
  )
}

export function EditorSliderField({
  label,
  displayValue,
  value,
  min,
  max,
  step = 1,
  onValueChange,
  trailing,
}: {
  label: ReactNode
  displayValue: ReactNode
  value: number
  min: number
  max: number
  step?: number
  onValueChange: (next: number) => void
  trailing?: ReactNode
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <span className="min-w-0 truncate text-sm text-muted-foreground">
          {label}
        </span>
        <div className="shrink-0">
          {trailing ?? (
            <span className="font-mono text-sm whitespace-nowrap tabular-nums text-foreground">
              {displayValue}
            </span>
          )}
        </div>
      </div>
      <Slider
        min={min}
        max={max}
        step={step}
        value={[value]}
        onValueChange={(vals) => {
          const n = Array.isArray(vals) ? vals[0] : vals
          onValueChange(Number(n))
        }}
      />
    </div>
  )
}

export function EditorToggleSliderRow({
  label,
  checked,
  onCheckedChange,
  displayValue,
  value,
  min,
  max,
  step = 1,
  onValueChange,
}: {
  label: ReactNode
  checked: boolean
  onCheckedChange: (next: boolean) => void
  displayValue: ReactNode
  value: number
  min: number
  max: number
  step?: number
  onValueChange: (next: number) => void
}) {
  return (
    <div className="space-y-2 [overflow-anchor:none]">
      <div className="flex items-center justify-between gap-3">
        <EditorSwitch
          label={label}
          checked={checked}
          onCheckedChange={onCheckedChange}
        />
        {checked && (
          <span className="shrink-0 font-mono text-sm whitespace-nowrap tabular-nums text-foreground">
            {displayValue}
          </span>
        )}
      </div>
      {checked && (
        <Slider
          min={min}
          max={max}
          step={step}
          value={[value]}
          onValueChange={(vals) => {
            const n = Array.isArray(vals) ? vals[0] : vals
            onValueChange(Number(n))
          }}
        />
      )}
    </div>
  )
}

export function EditorSwitch({
  checked,
  onCheckedChange,
  label,
  hint,
  ariaLabel,
  title,
  id: externalId,
  className,
}: {
  checked: boolean
  onCheckedChange: (next: boolean) => void
  label?: ReactNode
  hint?: ReactNode
  ariaLabel?: string
  title?: string
  id?: string
  className?: string
}) {
  const autoId = useId()
  const switchId = externalId ?? autoId

  const button = (
    <button
      id={switchId}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      title={title}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-transparent transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
        checked ? "bg-primary" : "bg-muted-foreground/30 hover:bg-muted-foreground/40",
        !label && className
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none block size-4 rounded-full bg-white shadow-xs transition-transform duration-150",
          checked ? "translate-x-4" : "translate-x-0.5"
        )}
      />
    </button>
  )

  if (!label) return button

  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      {button}
      <label
        htmlFor={switchId}
        className="inline-flex cursor-pointer flex-wrap items-center gap-1.5 text-sm leading-snug font-normal text-foreground select-none"
      >
        <span>{label}</span>
        {hint ? (
          <span
            className={cn(
              "font-mono text-sm text-muted-foreground transition-opacity",
              !checked && "opacity-45"
            )}
          >
            {hint}
          </span>
        ) : null}
      </label>
    </div>
  )
}

export function ToggleRow({
  label,
  checked,
  onCheckedChange,
  hint,
  children,
  className,
}: {
  label: ReactNode
  checked: boolean
  onCheckedChange: (next: boolean) => void
  hint?: ReactNode
  children?: ReactNode
  className?: string
}) {
  if (!children) {
    return (
      <EditorSwitch
        label={label}
        checked={checked}
        onCheckedChange={onCheckedChange}
        hint={hint}
        className={className}
      />
    )
  }

  return (
    <div className={cn("space-y-4 [overflow-anchor:none]", className)}>
      <EditorSwitch
        label={label}
        checked={checked}
        onCheckedChange={onCheckedChange}
        hint={hint}
      />
      <div
        aria-disabled={!checked}
        className={cn(
          "space-y-4 transition-opacity",
          !checked && "pointer-events-none opacity-40 select-none"
        )}
      >
        {children}
      </div>
    </div>
  )
}

export function MiniMessageField({
  label,
  value,
  onChange,
  rows = 3,
  singleLine = false,
  newlineMode = "br",
}: {
  label?: string
  value: string
  onChange: (next: string) => void
  rows?: number
  singleLine?: boolean
  newlineMode?: "br" | "newline"
}) {
  return (
    <PulseMiniMessageInput
      label={label}
      value={value}
      onChange={onChange}
      rows={rows}
      singleLine={singleLine}
      newlineMode={newlineMode}
    />
  )
}
