import { defineDocs } from "fumadocs-mdx/macro"
import { type InferPageType, loader } from "fumadocs-core/source"
import { lucideIconsPlugin } from "fumadocs-core/source/lucide-icons"
import { i18n } from "@/i18n/i18n"
import { icons } from "lucide-react"
import { createElement } from "react"
import { z } from "zod"

const docs = defineDocs({
  dir: "./src/pulse/content/docs",
  docs: {
    async: false,
    schema: z.object({
      title: z.string(),
      description: z.string().optional(),
      icon: z.string().optional(),
      authors: z.array(z.string()).optional(),
      tag: z.string().optional(),
    }),
  },
})

export const source = loader({
  icon(icon) {
    if (!icon) {
      return
    }

    if (icon in icons) return createElement(icons[icon as keyof typeof icons])
  },
  baseUrl: "/pulse/docs",
  source: docs.toFumadocsSource(),
  plugins: [lucideIconsPlugin()],
  i18n,
})

export function getPageImage(page: InferPageType<typeof source>) {
  const segments = [page.locale, ...page.slugs, "image.webp"]

  return {
    segments,
    url: `https://flectone.net/og/docs/${segments.join("/")}`,
  }
}
