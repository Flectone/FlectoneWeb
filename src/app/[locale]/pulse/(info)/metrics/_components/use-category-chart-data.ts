"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useLocale } from "next-intl"
import { toast } from "@/components/ui/toast"
import { useCurrentTheme } from "@/hooks/use-current-theme"
import {
  buildChartConfig,
  buildChartData,
  METRICS_API_BASE_URL,
  MIN_VISIBLE_SHARE,
  processMetricValues,
  type ConvertType,
  type MetricItem,
  type SortType,
} from "./metrics-config"

export function useCategoryChartData({
  path,
  sort,
  convert,
  colors = "single",
  minShare = MIN_VISIBLE_SHARE,
}: {
  path: string
  sort: SortType
  convert?: ConvertType
  colors?: "single" | "multiple"
  minShare?: number
}) {
  const [loading, setLoading] = useState(true)
  const [rawProcessedData, setRawProcessedData] = useState<MetricItem[]>([])
  const [manualVisibility, setManualVisibility] = useState<
    Record<string, boolean>
  >({})
  const locale = useLocale()
  const theme = useCurrentTheme()
  const isDark = theme === "dark"

  useEffect(() => {
    const controller = new AbortController()

    const fetchData = async () => {
      setLoading(true)
      try {
        const res = await fetch(METRICS_API_BASE_URL + path, {
          signal: controller.signal,
        })
        if (!res.ok) throw new Error("Network response was not ok")

        const json = await res.json()
        const processed = processMetricValues(
          json.values as MetricItem[],
          sort,
          locale,
          convert
        )
        if (!controller.signal.aborted) setRawProcessedData(processed)
      } catch (error) {
        if (controller.signal.aborted) return
        toast.add({ type: "error", description: String(error) })
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    fetchData()
    return () => {
      controller.abort()
    }
  }, [path, sort, convert, locale])

  const fullData = useMemo(() => {
    const baseData = buildChartData(rawProcessedData, isDark, colors)
    return baseData.map((item) => ({
      ...item,
      hidden: manualVisibility[item.value] ?? false,
    }))
  }, [rawProcessedData, isDark, colors, manualVisibility])

  const toggleHidden = useCallback(
    (valueToChange: string) => {
      setManualVisibility((prev) => {
        const currentItem = fullData.find((i) => i.value === valueToChange)
        const isCurrentlyHidden = currentItem?.hidden ?? false
        return {
          ...prev,
          [valueToChange]: !isCurrentlyHidden,
        }
      })
    },
    [fullData]
  )

  const setHidden = useCallback((valueToChange: string, hidden: boolean) => {
    setManualVisibility((prev) => ({
      ...prev,
      [valueToChange]: hidden,
    }))
  }, [])

  const data = useMemo(() => {
    const enabled = fullData.filter((item) => !item.hidden)
    if (minShare <= 0 || enabled.length <= 1) return enabled

    const enabledTotal = enabled.reduce((sum, item) => sum + item.count, 0)
    if (enabledTotal <= 0) return enabled

    const maxCount = Math.max(...enabled.map((item) => item.count))
    return enabled.filter(
      (item) => item.count === maxCount || item.count / enabledTotal >= minShare
    )
  }, [fullData, minShare])

  const chartConfig = useMemo(() => buildChartConfig(data), [data])

  return {
    loading,
    data,
    fullData,
    chartConfig,
    toggleHidden,
    setHidden,
  }
}
