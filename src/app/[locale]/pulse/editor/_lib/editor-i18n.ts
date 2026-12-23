import { useLocale, useTranslations } from "next-intl"
import enEditorMessages from "@/i18n/messages/pulse-editor/en.json"
import ruEditorMessages from "@/i18n/messages/pulse-editor/ru.json"
import type { ModuleDefinition, SidebarGroupId } from "./bundle-types"

export type EditorUiLocale = "ru" | "en"

function normalizeEditorLocale(raw: string | undefined): EditorUiLocale {
  return raw?.toLowerCase().startsWith("en") ? "en" : "ru"
}

export function useEditorI18n() {
  const rawLocale = useLocale()
  const locale = normalizeEditorLocale(rawLocale)
  const isEn = locale === "en"
  const defaultConfigLang: "ru_ru" | "en_us" = isEn ? "en_us" : "ru_ru"
  const t = useTranslations("PulseEditor")
  return { locale, isEn, defaultConfigLang, t }
}

const MESSAGES_BY_LOCALE = {
  ru: ruEditorMessages,
  en: enEditorMessages,
} as const

export function localizeSidebarGroupTitle(
  id: SidebarGroupId,
  fallbackRu: string,
  locale: EditorUiLocale
): string {
  const groups = MESSAGES_BY_LOCALE[locale].groups as Record<string, string>
  return groups[id] ?? fallbackRu
}

export function localizeModule(
  def: ModuleDefinition,
  locale: EditorUiLocale
): ModuleDefinition {
  const modules = MESSAGES_BY_LOCALE[locale].modules as Record<
    string,
    { title?: string; description?: string }
  >
  const meta = modules[def.id.replace(/:/g, "_")]
  if (!meta) return def
  return {
    ...def,
    title: meta.title ?? def.title,
    description: meta.description ?? def.description,
  }
}

export const FIELD_LABELS_EN: Record<string, string> = enEditorMessages.fields

export const CACHE_TYPE_LABELS_EN: Record<string, string> =
  enEditorMessages.cacheTypes

export const ENUM_SELECT_OPTIONS_EN: Record<
  string,
  Array<{ value: string; label: string }>
> = Object.fromEntries(
  Object.entries(enEditorMessages.enumOptions).map(([key, map]) => [
    key.replaceAll("__", "."),
    Object.entries(map).map(([value, label]) => ({ value, label })),
  ])
)
