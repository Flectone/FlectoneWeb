import HeroCard from "@/components/shared/hero-card"
import PageTemplate from "@/components/shared/page-template"
import { createMetadata } from "@/lib/create-metadata"
import PulseAddons from "./_components/pulse-addons"

export const generateMetadata = createMetadata({
  namespace: "Pulse.Addons",
  path: "/pulse/addons",
})

export default function AddonsPage() {
  return (
    <PageTemplate>
      <HeroCard
        namespace="FlectonePulse.Addons"
        background="/assets/flectonepulse/flectonepulse_addons_preview_dark.webp"
      />
      <PulseAddons />
    </PageTemplate>
  )
}
