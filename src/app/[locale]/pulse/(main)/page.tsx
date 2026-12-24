import HeroCard from "./_components/hero-card"
import EditorPreview from "./_components/editor-preview"
import AddonsCarousel from "./_components/addons-carousel"
import { createMetadata } from "@/lib/create-metadata"
import { TwoAreaChartComponent } from "../(info)/metrics/_components/two-area-chart"
import {
  VersionCard,
  type ChangelogItem,
} from "../(info)/changelog/_components/changelog-component"
import changelogEnData from "@/data/changelog-en.json"
import changelogRuData from "@/data/changelog-ru.json"
import { loadDefaultPulseBundle } from "../editor/_lib/load-pulse-configs"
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
  const defaultBundle = loadDefaultPulseBundle("minecraft")

  return (
    <main className="flex w-full flex-col items-center gap-12 overflow-x-clip pb-16 sm:gap-16 sm:pb-20">
      <HeroCard latestVersion={latestChangelog?.version} />

      <section className="w-full">
        <AddonsCarousel />
      </section>

      <section className="container mx-auto">
        <EditorPreview bundle={defaultBundle} />
      </section>

      {latestChangelog && (
        <section id="download" className="container mx-auto scroll-mt-24">
          <VersionCard item={latestChangelog} compact />
        </section>
      )}

      <section className="container mx-auto">
        <TwoAreaChartComponent
          title={t("Metrics.activity")}
          titleHref="/pulse/metrics"
          firstAreaPath="serverCount"
          secondAreaPath="playerCount"
          firstAreaLabel={t("Metrics.serverCount")}
          secondAreaLabel={t("Metrics.playerCount")}
        />
      </section>
    </main>
  )
}
