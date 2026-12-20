"use client"

import { Server, Users } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import type { ChartDataItem } from "./metrics-config"

export function CategoryPanel({
  fullData,
  prefix,
  onToggleValue,
  firstLabel,
  secondLabel,
  className,
}: {
  fullData: ChartDataItem[]
  prefix?: string
  onToggleValue: (value: string) => void
  firstLabel?: string
  secondLabel?: string
  className?: string
}) {
  return (
    <div
      className={cn(
        "relative flex w-36 shrink-0 flex-col border-l border-border max-sm:w-full max-sm:border-t max-sm:border-l-0",
        className
      )}
    >
      <div className="flex w-full flex-col gap-0.5 overflow-y-auto px-2.5 py-2.5 max-sm:max-h-60 sm:absolute sm:inset-0">
        {fullData.map((item) => {
          const label = item.value + (prefix ? " " + prefix : "")
          const isVisible = !item.hidden
          const hasDualCounts = item.secondCount !== undefined
          const tooltipTitle = hasDualCounts
            ? `${label} — ${firstLabel ?? ""}: ${item.count}, ${secondLabel ?? ""}: ${item.secondCount}`
            : label

          return (
            <button
              key={item.value}
              type="button"
              onClick={() => onToggleValue(item.value)}
              aria-pressed={isVisible}
              title={tooltipTitle}
              className={cn(
                "flex w-full cursor-pointer rounded-md px-1.5 py-1.5 text-left text-xs transition-colors",
                hasDualCounts ? "flex-col gap-1" : "items-center gap-1.5",
                isVisible
                  ? "bg-secondary text-foreground hover:bg-secondary/80"
                  : "text-muted-foreground opacity-60 hover:bg-muted/60 hover:opacity-100"
              )}
            >
              {hasDualCounts ? (
                <>
                  <span className="flex w-full items-center gap-1.5">
                    <span
                      className="size-2.5 shrink-0 rounded-xs"
                      style={{ backgroundColor: item.fill }}
                    />
                    <span className="min-w-0 flex-1 truncate font-medium">
                      {label}
                    </span>
                  </span>
                  <span className="flex items-center gap-2 pl-4 font-mono text-[11px] text-muted-foreground tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Server className="size-2.5 shrink-0" />
                      {item.count}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="size-2.5 shrink-0" />
                      {item.secondCount}
                    </span>
                  </span>
                </>
              ) : (
                <>
                  <span
                    className="size-2.5 shrink-0 rounded-xs"
                    style={{ backgroundColor: item.fill }}
                  />
                  <span className="min-w-0 flex-1 truncate font-medium">
                    {label}
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    {item.count}
                  </span>
                </>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function CategoryPanelSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative flex w-36 shrink-0 flex-col border-l border-border max-sm:w-full max-sm:border-t max-sm:border-l-0",
        className
      )}
    >
      <div className="flex w-full flex-col gap-1.5 overflow-hidden px-2.5 py-2.5 max-sm:h-60 sm:absolute sm:inset-0">
        {Array.from({ length: 8 }).map((_, index) => (
          <Skeleton key={index} className="h-6 w-full shrink-0 rounded-md" />
        ))}
      </div>
    </div>
  )
}
