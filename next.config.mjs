import createNextIntlPlugin from "next-intl/plugin"
import { createMDX } from "fumadocs-mdx/next"

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts")

/** @type {import('next').NextConfig} */
const config = {
  async redirects() {
    return [
      {
        source: "/pulse/docs/changelog",
        destination: "/pulse/changelog",
        permanent: true,
      },
      {
        source: "/:locale(en|ru)/pulse/docs/changelog",
        destination: "/:locale/pulse/changelog",
        permanent: true,
      },
    ]
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "https://flectone.net/api/:path*",
      },
    ]
  },
  turbopack: {
    resolveAlias: {
      "minimessage-js": "./node_modules/minimessage-js/dist/minimessage.esm.js",
    },
  },
  serverExternalPackages: ["@takumi-rs/core"],
  reactStrictMode: true,
  output: "standalone",
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "github.com",
      },
      {
        protocol: "https",
        hostname: "flectone.net",
      },
    ],
  },
}

const withMDX = createMDX({
  configPath: "source.config.ts",
})

export default withNextIntl(withMDX(config))
