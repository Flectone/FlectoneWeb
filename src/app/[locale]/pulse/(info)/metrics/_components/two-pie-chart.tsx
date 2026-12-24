"use client"

import { useCallback, useMemo } from "react"
import type { PieSectorShapeProps } from "recharts/types/polar/Pie"
import { Pie, PieChart, Sector } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import { Skeleton } from "@/components/ui/skeleton"
import { useCurrentTheme } from "@/hooks/use-current-theme"
import { CategoryPanel, CategoryPanelSkeleton } from "./category-panel"
import {
  buildChartConfig,
  getSeriesColor,
  MIN_VISIBLE_SHARE,
  type ChartDataItem,
  type ConvertType,
  type SortType,
} from "./metrics-config"
import { useCategoryChartData } from "./use-category-chart-data"

export function TwoPieChartComponent({
  firstPiePath,
  secondPiePath,
  title,
  firstPieLabel,
  secondPieLabel,
  prefix,
  sort = "quickRevers",
  convert,
}: {
  firstPiePath: string
  secondPiePath: string
  title: string
  firstPieLabel: string
  secondPieLabel: string
  prefix?: string
  sort?: SortType
  convert?: ConvertType
}) {
  const theme = useCurrentTheme()
  const isDark = theme === "dark"

  const firstChart = useCategoryChartData({
    path: firstPiePath,
    sort,
    convert,
    colors: "multiple",
    minShare: MIN_VISIBLE_SHARE,
  })
  const secondChart = useCategoryChartData({
    path: secondPiePath,
    sort,
    convert,
    colors: "multiple",
    minShare: MIN_VISIBLE_SHARE,
  })

  const loading = firstChart.loading || secondChart.loading

  const { combinedFullData, firstData, secondData, firstConfig, secondConfig } =
    useMemo(() => {
      const map = new Map<string, ChartDataItem>()

      firstChart.fullData.forEach((item) => {
        map.set(item.value, { ...item, secondCount: 0 })
      })

      secondChart.fullData.forEach((item) => {
        if (!map.has(item.value)) {
          map.set(item.value, { ...item, count: 0, secondCount: item.count })
        } else {
          const existing = map.get(item.value)!
          map.set(item.value, {
            ...existing,
            secondCount: item.count,
            hidden: existing.hidden && item.hidden,
          })
        }
      })

      const colorMap = new Map<string, string>()
      const combined = Array.from(map.values()).map((item, index) => {
        const fill = getSeriesColor(index, isDark)
        colorMap.set(item.value, fill)
        return { ...item, fill }
      })

      const syncedFirst = firstChart.data.map((item) => ({
        ...item,
        fill: colorMap.get(item.value) ?? item.fill,
      }))
      const syncedSecond = secondChart.data.map((item) => ({
        ...item,
        fill: colorMap.get(item.value) ?? item.fill,
      }))

      return {
        combinedFullData: combined,
        firstData: syncedFirst,
        secondData: syncedSecond,
        firstConfig: buildChartConfig(syncedFirst),
        secondConfig: buildChartConfig(syncedSecond),
      }
    }, [
      firstChart.fullData,
      firstChart.data,
      secondChart.fullData,
      secondChart.data,
      isDark,
    ])

  const handleToggleValue = useCallback(
    (value: string) => {
      const current = combinedFullData.find((item) => item.value === value)
      const nextHidden = !(current?.hidden ?? false)
      firstChart.setHidden(value, nextHidden)
      secondChart.setHidden(value, nextHidden)
    },
    [combinedFullData, firstChart, secondChart]
  )

  return (
    <Card className="@container w-full gap-0 border py-0 shadow-none ring-0">
      <CardHeader className="flex items-center border-b py-4 [.border-b]:pb-4">
        <CardTitle className="min-w-0 truncate">
          {loading ? <Skeleton className="h-6 w-32" /> : title}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-row gap-0 p-0 max-sm:flex-col">
        <div className="min-w-0 flex-1 p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-8 sm:flex-row sm:gap-4">
              {Array.from({ length: 2 }).map((_, index) => (
                <div
                  key={index}
                  className="flex w-full min-w-0 flex-col items-center justify-center space-y-2"
                >
                  <Skeleton className="h-5 w-16" />
                  <Skeleton className="mx-auto aspect-square h-60 w-full max-w-60 rounded-full" />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-8 sm:flex-row sm:gap-4">
              <div className="flex w-full min-w-0 flex-col items-center justify-center space-y-2">
                <span className="text-sm font-medium text-muted-foreground">
                  {firstPieLabel}
                </span>
                <ChartContainer
                  config={firstConfig}
                  className="mx-auto aspect-square h-60 w-full max-w-60"
                >
                  <PieChart>
                    <ChartTooltip
                      cursor={false}
                      content={
                        <ChartTooltipContent
                          nameKey="value"
                          indicator="dot"
                          formatter={(value, name, item) => {
                            const itemColor =
                              item.payload?.fill ||
                              item.color ||
                              "var(--color-primary)"
                            return (
                              <div className="flex min-w-36 flex-col gap-2 font-medium">
                                <div className="flex items-center gap-2">
                                  <span
                                    className="h-3 w-3 shrink-0 rounded-xs"
                                    style={{ backgroundColor: itemColor }}
                                  />
                                  <span className="truncate">
                                    {name + (prefix ? " " + prefix : "")}
                                  </span>
                                </div>
                                <div className="flex w-full items-center justify-between text-xs">
                                  <span className="text-muted-foreground">
                                    {firstPieLabel}
                                  </span>
                                  <span className="ml-auto font-mono font-medium text-foreground">
                                    {value}
                                  </span>
                                </div>
                              </div>
                            )
                          }}
                        />
                      }
                    />
                    <Pie
                      innerRadius="46%"
                      outerRadius="86%"
                      data={firstData}
                      dataKey="count"
                      nameKey="value"
                      stroke="var(--card)"
                      strokeWidth={1}
                      shape={({
                        cx = 0,
                        cy = 0,
                        isActive,
                        ...props
                      }: PieSectorShapeProps) => (
                        <g
                          style={{
                            transformOrigin: `${cx}px ${cy}px`,
                            transition:
                              "transform 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)",
                            transform: isActive ? "scale(1.06)" : "scale(1)",
                            cursor: "pointer",
                          }}
                        >
                          <Sector {...props} cx={cx} cy={cy} />
                        </g>
                      )}
                    />
                  </PieChart>
                </ChartContainer>
              </div>

              <div className="flex w-full min-w-0 flex-col items-center justify-center space-y-2">
                <span className="text-sm font-medium text-muted-foreground">
                  {secondPieLabel}
                </span>
                <ChartContainer
                  config={secondConfig}
                  className="mx-auto aspect-square h-60 w-full max-w-60"
                >
                  <PieChart>
                    <ChartTooltip
                      cursor={false}
                      content={
                        <ChartTooltipContent
                          nameKey="value"
                          indicator="dot"
                          formatter={(value, name, item) => {
                            const itemColor =
                              item.payload?.fill ||
                              item.color ||
                              "var(--color-primary)"
                            return (
                              <div className="flex min-w-36 flex-col gap-2 font-medium">
                                <div className="flex items-center gap-2">
                                  <span
                                    className="h-3 w-3 shrink-0 rounded-xs"
                                    style={{ backgroundColor: itemColor }}
                                  />
                                  <span className="truncate">
                                    {name + (prefix ? " " + prefix : "")}
                                  </span>
                                </div>
                                <div className="flex w-full items-center justify-between text-xs">
                                  <span className="text-muted-foreground">
                                    {secondPieLabel}
                                  </span>
                                  <span className="ml-auto font-mono font-medium text-foreground">
                                    {value}
                                  </span>
                                </div>
                              </div>
                            )
                          }}
                        />
                      }
                    />
                    <Pie
                      innerRadius="46%"
                      outerRadius="86%"
                      data={secondData}
                      dataKey="count"
                      nameKey="value"
                      stroke="var(--card)"
                      strokeWidth={1}
                      shape={({
                        cx = 0,
                        cy = 0,
                        isActive,
                        ...props
                      }: PieSectorShapeProps) => (
                        <g
                          style={{
                            transformOrigin: `${cx}px ${cy}px`,
                            transition:
                              "transform 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)",
                            transform: isActive ? "scale(1.06)" : "scale(1)",
                            cursor: "pointer",
                          }}
                        >
                          <Sector {...props} cx={cx} cy={cy} />
                        </g>
                      )}
                    />
                  </PieChart>
                </ChartContainer>
              </div>
            </div>
          )}
        </div>

        {loading ? (
          <CategoryPanelSkeleton />
        ) : (
          <CategoryPanel
            fullData={combinedFullData}
            prefix={prefix}
            onToggleValue={handleToggleValue}
            firstLabel={firstPieLabel}
            secondLabel={secondPieLabel}
          />
        )}
      </CardContent>
    </Card>
  )
}
