import HeroCard from "@/components/shared/hero-card"
import PageTemplate from "@/components/shared/page-template"
import { createMetadata } from "@/lib/create-metadata"
import changelogEnData from "@/data/changelog-en.json"
import changelogRuData from "@/data/changelog-ru.json"
import Changelog from "./_components/changelog"
import type { ChangelogItem } from "./_components/changelog-component"

export const generateMetadata = createMetadata({
  namespace: "Pulse.Changelog",
  path: "/pulse/changelog",
})

export default async function ChangelogPage({
  params,
}: PageProps<"/[locale]/pulse/changelog">) {
  const { locale } = await params
  const items = (
    locale === "ru" ? changelogRuData : changelogEnData
  ) as ChangelogItem[]

  return (
    <PageTemplate className="justify-start">
      <HeroCard
        namespace="FlectonePulse.Changelog"
        background="/assets/flectonepulse/flectonepulse_changelog_preview_dark.webp"
      />
      <Changelog items={items} />
    </PageTemplate>
  )
}
