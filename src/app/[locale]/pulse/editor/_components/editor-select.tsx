"use client"

import type { ReactNode } from "react"
import { Select as SelectPrimitive } from "@base-ui/react"
import { Check, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { useEditorI18n } from "../_lib/editor-i18n"

export interface EditorSelectOption<T extends string = string> {
  value: T
  label: string
  description?: string
  icon?: ReactNode
  swatchColor?: string
}

export function EditorSelect<T extends string>({
  value,
  onChange,
  options,
  placeholder,
  className,
  ariaLabel,
}: {
  value: T
  onChange: (next: T) => void
  options: Array<EditorSelectOption<T>>
  placeholder?: string
  className?: string
  ariaLabel?: string
}) {
  const { t } = useEditorI18n()
  const active = options.find((o) => o.value === value)
  const effectivePlaceholder = placeholder ?? t("editorSelect.select")

  return (
    <SelectPrimitive.Root
      value={value}
      onValueChange={(next) => {
        if (typeof next === "string") {
          onChange(next as T)
        }
      }}
    >
      <SelectPrimitive.Trigger
        aria-label={ariaLabel}
        className={cn(
          "flex h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none select-none hover:bg-accent/40 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30 dark:hover:bg-input/50",
          className
        )}
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          {active?.swatchColor && (
            <span
              className="size-3 shrink-0 rounded-full border border-foreground/20"
              style={{ backgroundColor: active.swatchColor }}
            />
          )}
          {active?.icon && (
            <span className="shrink-0 text-muted-foreground">{active.icon}</span>
          )}
          <span className="truncate">
            {active ? active.label : effectivePlaceholder}
          </span>
        </span>
        <SelectPrimitive.Icon className="shrink-0 text-muted-foreground">
          <ChevronDown className="size-4" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Positioner
          side="bottom"
          sideOffset={6}
          align="start"
          alignItemWithTrigger={false}
          className="isolate z-50"
        >
          <SelectPrimitive.Popup
            className="max-h-72 min-w-(--anchor-width) origin-(--transform-origin) overflow-y-auto rounded-md bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
          >
            {options.map((opt) => (
              <SelectPrimitive.Item
                key={opt.value}
                value={opt.value}
                className="relative flex w-full cursor-default items-center gap-2 rounded-sm py-1.5 pr-8 pl-2 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
              >
                {opt.swatchColor && (
                  <span
                    className="size-3 shrink-0 rounded-full border border-foreground/20"
                    style={{ backgroundColor: opt.swatchColor }}
                  />
                )}
                {opt.icon && (
                  <span className="shrink-0 text-muted-foreground">
                    {opt.icon}
                  </span>
                )}
                <SelectPrimitive.ItemText className="min-w-0 flex-1 truncate">
                  {opt.label}
                </SelectPrimitive.ItemText>
                {opt.description && (
                  <span className="ml-auto shrink-0 font-mono text-xs text-muted-foreground">
                    {opt.description}
                  </span>
                )}
                <SelectPrimitive.ItemIndicator className="pointer-events-none absolute right-2 flex size-4 items-center justify-center">
                  <Check className="size-4" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Popup>
        </SelectPrimitive.Positioner>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  )
}
