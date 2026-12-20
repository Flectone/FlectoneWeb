"use client"
import { usePathname } from "next/navigation"
import { useFetchSearch } from "fumadocs-core/search/client"
import {
  SearchDialog,
  SearchDialogClose,
  SearchDialogContent,
  SearchDialogFooter,
  SearchDialogHeader,
  SearchDialogIcon,
  SearchDialogInput,
  SearchDialogList,
  SearchDialogOverlay,
  type SharedProps,
} from "fumadocs-ui/components/dialog/search"
import TagList from "./tag-list"
import TagListItem from "./tag-list-item"
import { useMemo, useState } from "react"
import { useLocale, useTranslations } from "next-intl"

export default function SearchComponent(props: SharedProps) {
  const pathname = usePathname()
  const locale = useLocale()
  const t = useTranslations("Header.Search")
  const currentTag = useMemo(() => {
    const segments = pathname.split("/")
    const validTags = ["hytale", "metrics", "api"]
    const foundTag = segments.find((s) => validTags.includes(s))
    return foundTag || "minecraft"
  }, [pathname])

  const [tagOverride, setTagOverride] = useState<{
    baseTag: string
    tag: string
  } | null>(null)
  const tag =
    tagOverride && tagOverride.baseTag === currentTag
      ? tagOverride.tag
      : currentTag
  const setTag = (nextTag: string) =>
    setTagOverride({ baseTag: currentTag, tag: nextTag })

  const search = useFetchSearch({
    tag,
    locale,
    api: "/api/search",
  })
  return (
    <SearchDialog {...search} {...props}>
      <SearchDialogOverlay />
      <SearchDialogContent className="overflow-visible">
        <SearchDialogHeader>
          <SearchDialogIcon />
          <SearchDialogInput />
          <SearchDialogClose />
        </SearchDialogHeader>
        <SearchDialogList />
        <SearchDialogFooter className="flex flex-row rounded-2xl px-1 py-1">
          <TagList currentTag={tag || "minecraft"}>
            <TagListItem
              isSelect={tag == "minecraft"}
              icon={"pickaxe"}
              title={t("Minecraft.name")}
              description={t("Minecraft.description")}
              onclick={() => setTag("minecraft")}
            />
            <TagListItem
              isSelect={tag == "hytale"}
              icon={"leaf"}
              title={t("Hytale.name")}
              description={t("Hytale.description")}
              onclick={() => setTag("hytale")}
            />
            <TagListItem
              isSelect={tag == "api"}
              icon={"chart-candlestick"}
              title={t("API.name")}
              description={t("API.description")}
              onclick={() => setTag("api")}
            />
          </TagList>
        </SearchDialogFooter>
      </SearchDialogContent>
    </SearchDialog>
  )
}
