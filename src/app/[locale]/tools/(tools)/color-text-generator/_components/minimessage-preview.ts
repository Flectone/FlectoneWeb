import {
  Component,
  MiniMessage,
  type ResourcePacks,
  Tag,
  TagResolver,
} from "minimessage-js/dist/minimessage.esm.js"

export const SPRITE_VERSIONS = [
  "26.3",
  "26.2",
  "26.1.2",
  "26.1.1",
  "26.1",
  "1.21.11",
  "1.21.10",
  "1.21.9",
] as const
export const DEFAULT_SPRITE_VERSION = SPRITE_VERSIONS[0]
export type SpriteVersion = (typeof SPRITE_VERSIONS)[number]

const ATLAS_FOLDERS = new Map([
  ["blocks", ""],
  ["items", ""],
  ["gui", "gui/sprites/"],
  ["mob_effects", "mob_effect/"],
  ["particles", "particle/"],
  ["paintings", "painting/"],
])
const SVG_NAMESPACE = "http://www.w3.org/2000/svg"
const SPRITE_CACHE_SIZE = 256

type SpriteTexture = Pick<
  ResourcePacks.SpriteRenderInfo,
  "blob" | "width" | "height"
>

const spriteCache = new Map<string, Promise<SpriteTexture | null> | null>()
const renderers = new Map<SpriteVersion, MiniMessage>()

export function getSpriteUrl(
  version: SpriteVersion,
  atlas: string,
  path: string
): string | undefined {
  const folder = ATLAS_FOLDERS.get(atlas)
  if (
    folder === undefined ||
    !/^[a-z0-9_./-]+$/.test(path) ||
    path.split("/").some((part) => part === "." || part === "..")
  ) {
    return
  }

  return `https://raw.githubusercontent.com/misode/mcmeta/${version}-assets/assets/minecraft/textures/${folder}${path}.png`
}

async function fetchSpriteTexture(url: string): Promise<SpriteTexture | null> {
  const response = await fetch(url, { cache: "force-cache" })
  if (response.status === 404) return null
  if (!response.ok)
    throw new Error(`Unable to load sprite (HTTP ${response.status})`)

  const blob = await response.blob()
  const bitmap = await createImageBitmap(blob)
  const { width, height } = bitmap
  bitmap.close()
  return { blob, width, height }
}

function loadSpriteTexture(url: string): Promise<SpriteTexture | null> {
  const cached = spriteCache.get(url)
  if (cached !== undefined) {
    spriteCache.delete(url)
    spriteCache.set(url, cached)
    return Promise.resolve(cached)
  }

  const request = fetchSpriteTexture(url).then(
    (image) => {
      if (image === null && spriteCache.get(url) === request) {
        spriteCache.set(url, null)
      }
      return image
    },
    (error: unknown) => {
      if (spriteCache.get(url) === request) spriteCache.delete(url)
      throw error
    }
  )
  spriteCache.set(url, request)

  if (spriteCache.size > SPRITE_CACHE_SIZE) {
    const oldest = spriteCache.keys().next().value
    if (oldest) spriteCache.delete(oldest)
  }

  return request
}

function createSpriteTextures(version: SpriteVersion): ResourcePacks {
  return {
    textures: [],
    atlases: [],
    atlasTextures: () => null,
    sprite(key, atlas) {
      if (
        key.namespace() !== "minecraft" ||
        (atlas && atlas.namespace() !== "minecraft")
      ) {
        return null
      }

      const texture = getSpriteUrl(
        version,
        atlas?.value() ?? "blocks",
        key.value()
      )
      if (!texture || spriteCache.get(texture) === null) return null

      return {
        key,
        atlas: atlas ?? null,
        async use<T>(
          callback: (info: ResourcePacks.SpriteRenderInfo) => T
        ): Promise<Awaited<T>> {
          const image = await loadSpriteTexture(texture)
          if (!image) throw new Error(`Missing sprite: ${key.asString()}`)

          const url = URL.createObjectURL(image.blob)
          try {
            return await callback({ ...image, url, animation: null })
          } finally {
            URL.revokeObjectURL(url)
          }
        },
      }
    },
  }
}

function getPreviewRenderer(version: SpriteVersion): MiniMessage {
  const cached = renderers.get(version)
  if (cached) return cached

  const renderer = MiniMessage.builder()
    .resourcePacks(createSpriteTextures(version))
    .build()
  renderers.set(version, renderer)
  return renderer
}

export const previewMiniMessage = MiniMessage.builder()
  .editTags((tags) =>
    tags.resolver(
      TagResolver.dynamic("padding", (args) => {
        const count = args.peek()?.asInt() ?? 0
        const spaces = Math.max(0, Math.min(512, count))
        return Tag.selfClosingInserting(Component.text(" ".repeat(spaces)))
      })
    )
  )
  .build()

export function parsePreview(input: string): Component {
  try {
    return previewMiniMessage.deserialize(input)
  } catch {
    return Component.text(input)
  }
}

export function renderMiniMessagePreview(
  component: Component,
  target: HTMLElement,
  filterPrefix: string,
  version: SpriteVersion
) {
  const content = document.createElement("span")
  getPreviewRenderer(version).toHTML(component, content)
  target.replaceChildren(content)

  const definitions = document.createElementNS(SVG_NAMESPACE, "svg")
  definitions.setAttribute("width", "0")
  definitions.setAttribute("height", "0")
  definitions.setAttribute("aria-hidden", "true")
  definitions.style.position = "absolute"
  const filters = new Map<string, string>()

  for (const sprite of content.querySelectorAll<HTMLElement>(
    "[data-mm-sprite]"
  )) {
    const color = getComputedStyle(sprite).color
    if (color === "rgb(255, 255, 255)") continue

    let id = filters.get(color)
    if (!id) {
      id = `${filterPrefix}-${filters.size}`
      const filter = document.createElementNS(SVG_NAMESPACE, "filter")
      filter.id = id
      filter.setAttribute("color-interpolation-filters", "sRGB")

      const tint = document.createElementNS(SVG_NAMESPACE, "feFlood")
      tint.setAttribute("flood-color", color)
      tint.setAttribute("result", "tint")

      const multiply = document.createElementNS(SVG_NAMESPACE, "feComposite")
      multiply.setAttribute("in", "SourceGraphic")
      multiply.setAttribute("in2", "tint")
      multiply.setAttribute("operator", "arithmetic")
      multiply.setAttribute("k1", "1")

      filter.append(tint, multiply)
      definitions.append(filter)
      filters.set(color, id)
    }

    sprite.style.color = "#ffffff"
    sprite.style.filter = `url("#${id}")`
  }

  if (filters.size) content.append(definitions)

  return () => content.replaceChildren()
}
