"use client"

import { useEffect, useMemo, useState } from "react"
import ReactECharts from "echarts-for-react"
import type { EChartsOption } from "echarts"
import type { TopLevelFormatterParams } from "echarts/types/dist/shared"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "@/components/ui/toast"
import { useCurrentTheme } from "@/hooks/use-current-theme"
import {
  getTreemapStyle,
  METRICS_API_BASE_URL,
  TREEMAP_MIN_COUNT,
  type MetricItem,
} from "./metrics-config"

interface TreemapNode {
  name: string
  value: number
  itemStyle: {
    color: string
    borderRadius: number
  }
  label: {
    color: string
  }
}

interface TreemapInfo {
  name?: string
  value?: number
  treePathInfo?: unknown[]
}

export function TreemapChartComponent({
  treemapPath,
  title,
  treemapLabel,
}: {
  treemapPath: string
  title: string
  treemapLabel: string
}) {
  const [loading, setLoading] = useState(true)
  const [chartData, setChartData] = useState<MetricItem[]>([])
  const theme = useCurrentTheme()

  useEffect(() => {
    const controller = new AbortController()

    const fetchData = async () => {
      try {
        const res = await fetch(METRICS_API_BASE_URL + treemapPath, {
          signal: controller.signal,
        })
        if (!res.ok) throw new Error("Network response was not ok")

        const json = await res.json()
        if (!controller.signal.aborted) {
          setChartData(json.values ?? [])
        }
      } catch (error) {
        if (controller.signal.aborted) return
        toast.add({ type: "error", description: String(error) })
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
  }, [treemapPath])

  const treemapOption = useMemo((): EChartsOption => {
    const isDark = theme === "dark"
    const rawValues = chartData.filter((v) => v.count > TREEMAP_MIN_COUNT)
    const maxCount = Math.max(...rawValues.map((v) => v.count), 1)

    const formattedData: TreemapNode[] = rawValues
      .map((item) => {
        const style = getTreemapStyle(item.count, maxCount, isDark)
        return {
          name: item.value,
          value: item.count,
          itemStyle: {
            color: style.fill,
            borderRadius: 6,
          },
          label: {
            color: style.label,
          },
        }
      })
      .sort((a, b) => b.value - a.value)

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
          const info = params as TreemapInfo
          if (
            !info.name ||
            (info.treePathInfo && info.treePathInfo.length <= 1)
          ) {
            return ""
          }
          return `
      <div style="display: flex; flex-direction: column; gap: 4px; min-width: 120px;">
        <div style="font-weight: 500; font-size: 13px; color: ${isDark ? "#ffffff" : "#18181b"};">
          ${info.name}
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 16px;">
          <span style="color: ${isDark ? "#a1a1aa" : "#71717a"}; font-size: 12px; font-weight: 500;">${treemapLabel}</span>
          <span style="font-family: monospace; font-weight: 500; color: ${isDark ? "#f4f4f5" : "#18181b"};">${info.value}</span>
        </div>
      </div>
    `
        },
      },
      series: [
        {
          name: title,
          type: "treemap",
          data: formattedData,
          roam: true,
          breadcrumb: { show: false },
          label: {
            show: true,
            formatter: "{b}",
            fontSize: 12,
            fontWeight: 500,
          },
          itemStyle: { borderColor: "transparent", gapWidth: 4 },
          levels: [{ itemStyle: { gapWidth: 4, borderRadius: 6 } }],
        },
      ],
    } as EChartsOption
  }, [chartData, title, treemapLabel, theme])

  return (
    <Card className="w-full border shadow-none ring-0">
      <CardHeader className="flex items-center justify-between border-b">
        <CardTitle>
          {loading ? <Skeleton className="h-6 w-24" /> : title}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-6">
        {loading ? (
          <Skeleton className="aspect-auto h-[26rem] w-full" />
        ) : (
          <ReactECharts
            option={treemapOption}
            style={{ height: "26rem", width: "100%" }}
            notMerge
          />
        )}
      </CardContent>
    </Card>
  )
}
