import { getRequestConfig } from "next-intl/server"
import { hasLocale } from "next-intl"
import { routing } from "./routing"

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale

  const [baseMessages, editorMessages] = await Promise.all([
    import(`./messages/${locale}.json`),
    import(`./messages/pulse-editor/${locale}.json`),
  ])

  return {
    locale,
    messages: {
      ...baseMessages.default,
      PulseEditor: editorMessages.default,
    },
  }
})