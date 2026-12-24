"use client"

import type { PieSectorShapeProps } from "recharts/types/polar/Pie"
import { Pie, PieChart, Sector } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import { Skeleton } from "@/components/ui/skeleton"
import { CategoryPanel, CategoryPanelSkeleton } from "./category-panel"
import {
  MIN_VISIBLE_SHARE,
  type ConvertType,
  type SortType,
} from "./metrics-config"
import { useCategoryChartData } from "./use-category-chart-data"

export function PieChartComponent({
  piePath,
  title,
  pieLabel,
  prefix,
  sort = "quickRevers",
  convert,
}: {
  piePath: string
  title: string
  pieLabel: string
  prefix?: string
  sort?: SortType
  convert?: ConvertType
}) {
  const { loading, data, fullData, chartConfig, toggleHidden } =
    useCategoryChartData({
      path: piePath,
      sort,
      convert,
      colors: "multiple",
      minShare: MIN_VISIBLE_SHARE,
    })

  return (
    <Card className="@container w-full gap-0 border py-0 shadow-none ring-0">
      <CardHeader className="flex items-center border-b py-4 [.border-b]:pb-4">
        <CardTitle className="min-w-0 truncate">
          {loading ? <Skeleton className="h-6 w-24" /> : title}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-row gap-0 p-0 max-sm:flex-col">
        <div className="flex min-w-0 flex-1 items-center justify-center p-4 @3xl:p-6">
          {loading ? (
            <Skeleton className="mx-auto aspect-square h-60 w-full max-w-60 rounded-full @3xl:h-68 @3xl:max-w-68" />
          ) : (
            <ChartContainer
              config={chartConfig}
              className="mx-auto aspect-square h-60 w-full max-w-60 @3xl:h-68 @3xl:max-w-68"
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
                                {pieLabel}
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
                  data={data}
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
