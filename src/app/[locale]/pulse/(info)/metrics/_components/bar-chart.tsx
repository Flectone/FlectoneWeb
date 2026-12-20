"use client"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { CategoryPanel, CategoryPanelSkeleton } from "./category-panel"
import type { ConvertType, SortType } from "./metrics-config"
import { useCategoryChartData } from "./use-category-chart-data"

export function BarChartComponent({
  barPath,
  title,
  barLabel,
  prefix,
  sort = "quickRevers",
  convert,
  layout = "vertical",
}: {
  barPath: string
  title: string
  barLabel: string
  prefix?: string
  sort?: SortType
  convert?: ConvertType
  layout?: "vertical" | "horizontal"
}) {
  const { loading, data, fullData, chartConfig, toggleHidden } =
    useCategoryChartData({
      path: barPath,
      sort,
      convert,
      minShare: 0,
    })

  const isHorizontal = layout === "horizontal"
  const horizontalChartHeight = Math.max(288, data.length * 28)
  const isScrollableHorizontal = isHorizontal && horizontalChartHeight > 288

  const chartNode = (
    <ChartContainer
      config={chartConfig}
      className={cn("aspect-auto w-full", !isHorizontal && "h-72")}
      style={isHorizontal ? { height: horizontalChartHeight } : undefined}
    >
      <BarChart
        data={data}
        layout={isHorizontal ? "vertical" : "horizontal"}
        margin={isHorizontal ? { left: 8 } : undefined}
      >
        <CartesianGrid vertical={isHorizontal} horizontal={!isHorizontal} />
        {isHorizontal ? (
          <>
            <XAxis type="number" dataKey="count" hide />
            <YAxis
              type="category"
              dataKey="value"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              interval={0}
              width={90}
              tickFormatter={(value) => value + (prefix ? " " + prefix : "")}
            />
          </>
        ) : (
          <XAxis
            dataKey="value"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            interval={0}
            angle={data.length > 8 ? -35 : 0}
            textAnchor={data.length > 8 ? "end" : "middle"}
            height={data.length > 8 ? 50 : undefined}
            tickFormatter={(value) => value + (prefix ? " " + prefix : "")}
          />
        )}
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              nameKey="value"
              indicator="dot"
              hideLabel
              formatter={(value, name, item) => {
                return (
                  <div className="flex min-w-36 flex-col gap-2 font-medium">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 shrink-0 rounded-xs"
                        style={{
                          backgroundColor: "var(--color-primary)",
                        }}
                      />
                      <span className="font-medium">
                        {item.payload?.value + (prefix ? " " + prefix : "")}
                      </span>
                    </div>

                    <div className="flex w-full items-center justify-between text-xs">
                      <span className="text-muted-foreground">{barLabel}</span>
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
        <Bar dataKey="count" radius={4} />
      </BarChart>
    </ChartContainer>
  )

  return (
    <Card className="@container w-full gap-0 border py-0 shadow-none ring-0">
      <CardHeader className="flex items-center border-b py-4 [.border-b]:pb-4">
        <CardTitle className="min-w-0 truncate">
          {loading ? <Skeleton className="h-6 w-24" /> : title}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-row gap-0 p-0 max-sm:flex-col">
        <div className="min-w-0 flex-1 p-6">
          {loading ? (
            <Skeleton className="aspect-auto h-72 w-full" />
          ) : isScrollableHorizontal ? (
            <div className="h-72 w-full overflow-y-auto">{chartNode}</div>
          ) : (
            chartNode
          )}
        </div>

        {loading ? (
          <CategoryPanelSkeleton />
        ) : (
          <CategoryPanel
            fullData={fullData}
            prefix={prefix}
            onToggleValue={toggleHidden}
          />
        )}
      </CardContent>
    </Card>
  )
}
