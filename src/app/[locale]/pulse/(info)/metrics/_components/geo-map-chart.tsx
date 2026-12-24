"use client"

import { useEffect, useMemo, useState } from "react"
import { useLocale } from "next-intl"
import ReactECharts from "echarts-for-react"
import * as echarts from "echarts"
import type { EChartsOption } from "echarts"
import type { TopLevelFormatterParams } from "echarts/types/dist/shared"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "@/components/ui/toast"
import { useCurrentTheme } from "@/hooks/use-current-theme"
import {
  METRICS_API_BASE_URL,
  processMetricValues,
  type ConvertType,
  type MetricItem,
  type SortType,
} from "./metrics-config"

interface GeoTooltipInfo {
  name?: string
  value?: number
}

export function GeoMapChartComponent({
  geoPath,
  title,
  geoLabel,
  sort = "quickRevers",
  convert,
}: {
  geoPath: string
  title: string
  geoLabel: string
  sort?: SortType
  convert?: ConvertType
}) {
  const [loading, setLoading] = useState(true)
  const [chartData, setChartData] = useState<MetricItem[]>([])
  const [mapLoaded, setMapLoaded] = useState(false)
  const locale = useLocale()
  const theme = useCurrentTheme()

  useEffect(() => {
    const controller = new AbortController()

    const fetchGeoAndData = async () => {
      setLoading(true)
      try {
        const mapRes = await fetch(
          "https://fastly.jsdelivr.net/npm/echarts@4.9.0/map/json/world.json",
          { signal: controller.signal }
        )
        const worldJson = await mapRes.json()
        if (controller.signal.aborted) return
        echarts.registerMap("world", worldJson)
        setMapLoaded(true)

        const res = await fetch(METRICS_API_BASE_URL + geoPath, {
          signal: controller.signal,
        })
        if (!res.ok) throw new Error("Network response was not ok")

        const json = await res.json()
        const filteredValues = ((json.values as MetricItem[]) || []).filter(
          (item) => item.value !== "null" && item.value !== "Unknown"
        )

        const processed = processMetricValues(
          filteredValues,
          sort,
          locale,
          convert
        )

        if (!controller.signal.aborted) setChartData(processed)
      } catch (error) {
        if (controller.signal.aborted) return
        toast.add({ type: "error", description: String(error) })
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    fetchGeoAndData()
    return () => {
      controller.abort()
    }
  }, [geoPath, sort, convert, locale])

  const geoOption = useMemo((): EChartsOption => {
    const maxVal = Math.max(...chartData.map((d) => d.count), 1)
    const isDark = theme === "dark"

    return {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "item",
        backgroundColor: isDark ? "#1b1b1b" : "#fcfcfc",
        borderColor: isDark
          ? "rgba(255, 255, 255, 0.08)"
          : "rgba(0, 0, 0, 0.08)",
        borderWidth: 1,
        borderRadius: 10,
        padding: 8,
        textStyle: {
          color: isDark ? "rgba(255, 255, 255, 0.85)" : "#18181b",
          fontFamily: "Inter, sans-serif",
          fontSize: 12,
        },
        extraCssText:
          "backdrop-filter: blur(4px); box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);",
        formatter: (params: TopLevelFormatterParams) => {
          if (Array.isArray(params)) return ""
          const info = params as GeoTooltipInfo
          const val =
            typeof info.value === "number" && !Number.isNaN(info.value)
              ? info.value
              : 0
          return `
            <div style="display: flex; flex-direction: column; gap: 4px; min-width: 120px;">
              <div style="font-weight: 500; font-size: 13px; color: ${isDark ? "#ffffff" : "#18181b"};">
                ${info.name ?? ""}
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 16px;">
                <span style="color: ${isDark ? "#a1a1aa" : "#71717a"}; font-size: 12px; font-weight: 500;">${geoLabel}</span>
                <span style="font-family: monospace; font-weight: 500; color: ${isDark ? "#f4f4f5" : "#18181b"};">${val}</span>
              </div>
            </div>
          `
        },
      },
      visualMap: {
        min: 0,
        max: maxVal,
        left: "5%",
        bottom: "5%",
        orient: "vertical",
        text: ["Max", "Min"],
        calculable: true,
        inRange: {
          color: isDark ? ["#253c56", "#72c1f3"] : ["#dbeafe", "#3b6fbe"],
        },
        textStyle: { color: isDark ? "#a1a1aa" : "#71717a" },
      },
      series: [
        {
          name: title,
          type: "map",
          map: "world",
          roam: true,
          label: { show: false },
          itemStyle: {
            areaColor: isDark ? "#262626" : "#f1f1f1",
            borderColor: isDark ? "#333333" : "#dddddd",
          },
          emphasis: {
            label: { show: false },
            itemStyle: {
              areaColor: isDark ? "#93d2f7" : "#2c579d",
            },
          },
          data: chartData.map((item) => ({
            name: item.value === "The Netherlands" ? "Netherlands" : item.value,
            value: item.count,
          })),
        },
      ],
    } as EChartsOption
  }, [chartData, title, theme, geoLabel])

  return (
    <Card className="w-full border shadow-none ring-0">
      <CardHeader className="flex items-center justify-between border-b">
        <CardTitle>
          {loading ? <Skeleton className="h-6 w-32" /> : title}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-6">
        {loading || !mapLoaded ? (
          <Skeleton className="aspect-auto h-[550px] w-full" />
        ) : (
          <ReactECharts
            option={geoOption}
            style={{ height: "550px", width: "100%" }}
            notMerge
          />
        )}
      </CardContent>
    </Card>
  )
}
