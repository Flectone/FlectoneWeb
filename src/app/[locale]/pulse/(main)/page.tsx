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
import { getTranslations } from "next-intl/server"

export const generateMetadata = createMetadata({
  namespace: "Pulse",
  path: "/pulse",
})

export default async function PulseHomePage() {
  const t = await getTranslations("FlectonePulse.Main")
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
    </PageTemplate>
  )
}
