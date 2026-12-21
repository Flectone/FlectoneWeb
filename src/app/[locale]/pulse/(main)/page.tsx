import PageTemplate from "@/components/shared/page-template"
import HeroCard from "./_components/hero-card"
import Features from "./_components/features"
import Title from "./_components/title"
import { Separator } from "@/components/ui/separator"
import Modules from "./_components/modules"
import Download from "./_components/download"
import AddonsCarousel from "./_components/addons-carousel"
import { createMetadata } from "@/lib/create-metadata"
import { TwoAreaChartComponent } from "../(info)/metrics/_components/two-area-chart"
import {
  VersionCard,
  type ChangelogItem,
} from "../(info)/changelog/_components/changelog-component"
import changelogEnData from "@/data/changelog-en.json"
import changelogRuData from "@/data/changelog-ru.json"
import { getTranslations } from "next-intl/server"

export const generateMetadata = createMetadata({
  namespace: "Pulse",
  path: "/pulse",
})

export default async function PulseHomePage({
  params,
}: PageProps<"/[locale]/pulse">) {
  const { locale } = await params
  const t = await getTranslations("FlectonePulse.Main")
  const latestChangelog = (
    (locale === "ru" ? changelogRuData : changelogEnData) as ChangelogItem[]
  )[0]

  return (
    <PageTemplate>
      <HeroCard />
      <Separator />
      <Title title={t.raw("Addons.title")} href="/pulse/addons" />
      <AddonsCarousel />
      <Separator />
      <Title title={t.raw("Features.title")} href="/pulse/docs" />
      <Features />
      <Separator />
      <Title title={t.raw("Modules.title")} href="/pulse/docs" />
      <Modules />
      <Separator />
      <Download />
      <Separator />
      <Title title={t.raw("Metrics.title")} href="/pulse/metrics" />
      <TwoAreaChartComponent
        title={t("Metrics.activity")}
        firstAreaPath="serverCount"
        secondAreaPath="playerCount"
        firstAreaLabel={t("Metrics.serverCount")}
        secondAreaLabel={t("Metrics.playerCount")}
      />
      {latestChangelog && (
        <>
          <Separator />
          <Title title={t.raw("Changelog.title")} href="/pulse/changelog" />
          <VersionCard item={latestChangelog} isLatest />
        </>
      )}
    </PageTemplate>
  )
}
