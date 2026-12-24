import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import {
  getServerAdminSession,
  isAdminAuthConfigured,
  isTotpEnabled,
} from "@/lib/pulse-admin-auth"
import PulseAdminApp from "./_components/pulse-admin-app"

export const dynamic = "force-dynamic"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "Metadata.Pulse.Admin" })
  return {
    title: t("title"),
    robots: {
      index: false,
      follow: false,
      nocache: true,
    },
  }
}

export default async function PulseAdminPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const configured = isAdminAuthConfigured()
  const totpRequired = isTotpEnabled()
  const session = configured ? await getServerAdminSession() : null

  return (
    <PulseAdminApp
      locale={locale?.toLowerCase().startsWith("en") ? "en" : "ru"}
      initialAuthenticated={Boolean(session)}
      configured={configured}
      totpRequired={totpRequired}
    />
  )
}
