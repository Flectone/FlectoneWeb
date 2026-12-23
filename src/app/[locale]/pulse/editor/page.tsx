import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { loadDefaultPulseBundle } from "./_lib/load-pulse-configs"
import PulseEditorApp from "./_components/pulse-editor-app"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "Metadata.Pulse.Editor" })
  return {
    title: t("title"),
    description: t("description"),
  }
}

export default async function PulseEditorPage({
  searchParams,
}: {
  searchParams: Promise<{ platform?: string | string[] }>
}) {
  const sp = await searchParams
  const rawPlatform = Array.isArray(sp.platform) ? sp.platform[0] : sp.platform
  const initialPlatform =
    rawPlatform?.toLowerCase() === "hytale" ? "hytale" : "minecraft"
  const initialBundle = loadDefaultPulseBundle("minecraft")
  const hytaleBundle = loadDefaultPulseBundle("hytale")
  return (
    <PulseEditorApp
      initialBundle={initialBundle}
      hytaleBundle={hytaleBundle}
      initialPlatform={initialPlatform}
    />
  )
}
