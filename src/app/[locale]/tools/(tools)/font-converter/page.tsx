import HeroCard from "@/components/shared/hero-card"
import PageTemplate from "@/components/shared/page-template"
import { createMetadata } from "@/lib/create-metadata"
import { useTranslations } from "next-intl"
import FontConverter from "./_components/font-converter"

export const generateMetadata = createMetadata({
  namespace: "Tools.FontConverter",
  path: "/tools/font-converter",
})

export default function FontConverterPage() {
  const t = useTranslations("FlectoneTools.Main")

  return (
    <PageTemplate>
      <HeroCard
        namespace="FlectoneTools.FontConverter"
        background={t("background")}
      />
      <FontConverter />
    </PageTemplate>
  )
}
