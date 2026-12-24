import type { ChartConfig } from "@/components/ui/chart"

export const METRICS_API_BASE_URL = "/api/pulse/metrics/json/"

export const BITES_IN_GB = 8 * 1024 ** 3
export const MIN_VISIBLE_SHARE = 0.007
export const TREEMAP_MIN_COUNT = 10
export const TREEMAP_LOW_COUNT = 80

export const DARK_PIE_PALETTE = [
  "oklch(0.76 0.12 238)",
  "oklch(0.75 0.105 175)",
  "oklch(0.73 0.125 288)",
  "oklch(0.79 0.12 78)",
  "oklch(0.73 0.125 16)",
  "oklch(0.76 0.115 142)",
  "oklch(0.7 0.12 262)",
  "oklch(0.77 0.115 48)",
  "oklch(0.76 0.105 205)",
  "oklch(0.71 0.115 328)",
  "oklch(0.77 0.11 112)",
  "oklch(0.68 0.1 248)",
]

export const LIGHT_PIE_PALETTE = [
  "oklch(0.56 0.14 248)",
  "oklch(0.58 0.115 175)",
  "oklch(0.56 0.14 288)",
  "oklch(0.68 0.135 76)",
  "oklch(0.6 0.14 16)",
  "oklch(0.59 0.125 144)",
  "oklch(0.55 0.135 266)",
  "oklch(0.65 0.13 48)",
  "oklch(0.6 0.115 205)",
  "oklch(0.57 0.125 330)",
  "oklch(0.63 0.12 114)",
  "oklch(0.54 0.11 236)",
]

export const DARK_TREEMAP_SCALE = [
  { fill: "#e0766e", label: "#0f172a" },
  { fill: "#e5c56b", label: "#0f172a" },
  { fill: "#74cc98", label: "#0f172a" },
]

export const LIGHT_TREEMAP_SCALE = [
  { fill: "#e47b73", label: "#0f172a" },
  { fill: "#ecc965", label: "#0f172a" },
  { fill: "#6bc48f", label: "#0f172a" },
]

export type SortType =
  "alphabet" | "version" | "numeric" | "bit" | "quick" | "quickRevers"

export type ConvertType = "gb"

export interface MetricItem {
  value: string
  count: number
}

export interface ChartDataItem {
  value: string
  count: number
  secondCount?: number
  fill: string
  hidden: boolean
}

export function getSeriesColor(index: number, isDark: boolean): string {
  const palette = isDark ? DARK_PIE_PALETTE : LIGHT_PIE_PALETTE
  return palette[index % palette.length]
}

export function getTreemapStyle(
  count: number,
  maxCount: number,
  isDark: boolean
) {
  const scale = isDark ? DARK_TREEMAP_SCALE : LIGHT_TREEMAP_SCALE
  if (count < TREEMAP_LOW_COUNT) return scale[0]
  return count / maxCount >= 2 / 3 ? scale[2] : scale[1]
}

function convertBitsToGb(values: MetricItem[], locale: string): MetricItem[] {
  const groupedMap = new Map<string, number>()

  values.forEach((item) => {
    const bits = parseInt(item.value)
    if (isNaN(bits)) return

    const roundedGb = Math.ceil(bits / BITES_IN_GB)
    const key = `${roundedGb}`
    groupedMap.set(key, (groupedMap.get(key) || 0) + item.count)
  })

  return Array.from(groupedMap.entries()).map(([value, count]) => ({
    value: `${value} ${locale === "ru" ? "ГБ" : "GB"}`,
    count,
  }))
}

function sortMetricValues(
  values: MetricItem[],
  sort: SortType,
  locale: string,
  isGb: boolean
): MetricItem[] {
  const sorted = [...values]

  sorted.sort((a, b) => {
    switch (sort) {
      case "alphabet":
        return a.value.localeCompare(b.value, undefined, { numeric: true })
      case "version": {
        const partsA = a.value.split(".").map(Number)
        const partsB = b.value.split(".").map(Number)
        for (let i = 0; i < Math.max(partsA.length, partsB.length); i++) {
          const numA = partsA[i] || 0
          const numB = partsB[i] || 0
          if (numA !== numB) return numA - numB
        }
        return 0
      }
      case "numeric":
        return parseFloat(a.value) - parseFloat(b.value)
      case "bit": {
        const getWeight = (v: string) => {
          const num = parseFloat(v)
          return v.includes(locale === "ru" ? "ГБ" : "GB") ? num * 1024 : num
        }
        return getWeight(a.value) - getWeight(b.value)
      }
      case "quick":
        return a.count - b.count
      case "quickRevers":
        return b.count - a.count
      default:
        return 0
    }
  })

  if (isGb && sort !== "bit") {
    return sortMetricValues(sorted, "bit", locale, isGb)
  }

  return sorted
}

export function processMetricValues(
  rawValues: MetricItem[],
  sort: SortType,
  locale: string,
  convert?: ConvertType
): MetricItem[] {
  const converted =
    convert === "gb" ? convertBitsToGb(rawValues, locale) : rawValues
  return sortMetricValues(converted, sort, locale, convert === "gb")
}

export function buildChartData(
  values: MetricItem[],
  isDark: boolean,
  colors?: "single" | "multiple"
): ChartDataItem[] {
  return values.map((item, index) => ({
    value: item.value,
    count: Number(item.count) || 0,
    fill:
      colors === "multiple"
        ? getSeriesColor(index, isDark)
        : "var(--color-primary)",
    hidden: false,
  }))
}

export function buildChartConfig(data: ChartDataItem[]): ChartConfig {
  const config: ChartConfig = {}

  data.forEach((item) => {
    if (!item.value) return
    config[item.value] = {
      label: item.value,
      color: item.fill,
    }
  })

  return config
}
