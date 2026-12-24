"use client"

import { useEffect, useState } from "react"
import { ExternalLink } from "lucide-react"
import { useLocale } from "next-intl"
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts"
import { Link } from "@/i18n/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "@/components/ui/toast"
import { METRICS_API_BASE_URL } from "./metrics-config"

interface TwoAreaDataItem {
  date: string
  firstValue: number
  secondValue: number
}

export function TwoAreaChartComponent({
  firstAreaPath,
  secondAreaPath,
  title,
  titleHref,
  firstAreaLabel,
  secondAreaLabel,
}: {
  firstAreaPath: string
  secondAreaPath: string
  title: string
  titleHref?: string
  firstAreaLabel: string
  secondAreaLabel: string
}) {
  const chartConfig = {
    visitors: { label: title },
    firstValue: { label: firstAreaLabel, color: "var(--chart-1)" },
    secondValue: { label: secondAreaLabel, color: "var(--chart-2)" },
  } satisfies ChartConfig

  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<TwoAreaDataItem[]>([])
  const locale = useLocale() === "ru" ? "ru-RU" : "en-US"

  useEffect(() => {
    const controller = new AbortController()

    const fetchData = async () => {
      try {
        const [firstRes, secondRes] = await Promise.all([
          fetch(METRICS_API_BASE_URL + firstAreaPath, {
            signal: controller.signal,
          }),
          fetch(METRICS_API_BASE_URL + secondAreaPath, {
            signal: controller.signal,
          }),
        ])
        if (!firstRes.ok || !secondRes.ok) {
          return
        }
        const [firstArray, secondArray] = (
          await Promise.all([firstRes.json(), secondRes.json()])
        ).map((resData) => resData.values)

        const mergedArray = firstArray.map(
          (firstItem: { value: string; count: number }) => {
            const secondItem = secondArray.find(
              (item: { value: string }) => item.value === firstItem.value
            )
            return {
              date: firstItem.value,
              firstValue: firstItem.count || 0,
              secondValue: secondItem?.count || 0,
            }
          }
        )
        if (!controller.signal.aborted) {
          setData(mergedArray.slice(1, -1))
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Fetch error:", error)
          toast.add({ type: "error", description: String(error) })
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    fetchData()

    return () => {
      controller.abort()
    }
  }, [firstAreaPath, secondAreaPath])

  return (
    <Card className="h-full w-full border shadow-none ring-0">
      <CardHeader className="flex items-center justify-between border-b">
        <CardTitle
          className={
            titleHref ? "text-lg leading-tight font-bold sm:text-xl" : undefined
          }
        >
          {loading ? (
            <Skeleton className="h-6 w-25" />
          ) : titleHref ? (
            <Link
              href={titleHref}
              className="group inline-flex items-center gap-1.5 transition-colors hover:text-primary"
            >
              <span>{title}</span>
              <ExternalLink className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
            </Link>
          ) : (
            title
          )}
        </CardTitle>
        <div className="flex gap-4">
          {(["firstValue", "secondValue"] as const).map((chart) => {
            const lastValue = data[data.length - 1]?.[chart] ?? 0
            if (loading) {
              return (
                <div key={chart} className="flex items-end gap-1">
                  <Skeleton className="h-4 w-14" />
                  <Skeleton className="h-5 w-10" />
                </div>
              )
            }
            return (
              <div key={chart} className="flex items-baseline gap-1.5">
                <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <span
                    className="size-2.5 shrink-0 rounded-xs"
                    style={{ backgroundColor: chartConfig[chart].color }}
                  />
                  {chartConfig[chart].label}
                </span>
                <span className="text-xl leading-none font-bold tabular-nums">
                  {lastValue}
                </span>
              </div>
            )
          })}
        </div>
      </CardHeader>
      <CardContent className="px-6">
        {loading ? (
          <Skeleton className="aspect-auto h-72 w-full" />
        ) : (
          <ChartContainer
            config={chartConfig}
            className="aspect-auto h-72 w-full"
          >
            <AreaChart data={data}>
              <defs>
                <linearGradient id="fillFirstValue" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor="var(--color-firstValue)"
                    stopOpacity={0.8}
                  />
                  <stop
                    offset="95%"
                    stopColor="var(--color-firstValue)"
                    stopOpacity={0.1}
                  />
                </linearGradient>
                <linearGradient
                  id="fillSecondValue"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="5%"
                    stopColor="var(--color-secondValue)"
                    stopOpacity={0.8}
                  />
                  <stop
                    offset="95%"
                    stopColor="var(--color-secondValue)"
                    stopOpacity={0.1}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={32}
                tickFormatter={(value) =>
                  new Date(value).toLocaleDateString(locale, {
                    month: "short",
                    day: "numeric",
                  })
                }
              />
              <ChartTooltip
                cursor={false}
                content={
                  <ChartTooltipContent
                    labelFormatter={(value) =>
                      new Date(value as string).toLocaleDateString(locale, {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "numeric",
                      })
                    }
                    indicator="dot"
                  />
                }
              />
              <Area
                dataKey="secondValue"
                className="outline-none"
                type="natural"
                fill="url(#fillSecondValue)"
                stroke="var(--color-secondValue)"
                strokeWidth={2}
                stackId="b"
              />
              <Area
                dataKey="firstValue"
                className="outline-none"
                type="natural"
                fill="url(#fillFirstValue)"
                stroke="var(--color-firstValue)"
                strokeWidth={2}
                stackId="a"
              />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
