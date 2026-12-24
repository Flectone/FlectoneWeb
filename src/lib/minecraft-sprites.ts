import type { ResourcePacks } from "minimessage-js"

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

export type SpriteVersion = (typeof SPRITE_VERSIONS)[number]

export const DEFAULT_SPRITE_VERSION = SPRITE_VERSIONS[0]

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
  const response = await fetch(url, {
    cache: "force-cache",
  })

  if (response.status === 404) return null

  if (!response.ok) {
    throw new Error(`Unable to load sprite (HTTP ${response.status})`)
  }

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
      if (spriteCache.get(url) === request) {
        spriteCache.delete(url)
      }

      throw error
    }
  )

  spriteCache.set(url, request)

  if (spriteCache.size > SPRITE_CACHE_SIZE) {
    const oldest = spriteCache.keys().next().value

    if (oldest !== undefined) {
      spriteCache.delete(oldest)
    }
  }

  return request
}

export function createSpriteTextures(version: SpriteVersion): ResourcePacks {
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

      if (!texture || spriteCache.get(texture) === null) {
        return null
      }

      return {
        key,
        atlas: atlas ?? null,

        async use<T>(
          callback: (info: ResourcePacks.SpriteRenderInfo) => T
        ): Promise<Awaited<T>> {
          const image = await loadSpriteTexture(texture)

          if (!image) {
            throw new Error(`Missing sprite: ${key.asString()}`)
          }

          const url = URL.createObjectURL(image.blob)

          try {
            return await callback({
              ...image,
              url,
              animation: null,
            })
          } finally {
            URL.revokeObjectURL(url)
          }
        },
      }
    },
  }
}

function textShadowToDropShadow(textShadow: string): string | null {
  if (!textShadow || textShadow === "none") return null

  const colorFirst =
    /^(rgba?\([^)]+\)|hsla?\([^)]+\)|#[0-9a-f]{3,8}|[a-z]+)\s+(-?\d*\.?\d+\w*\s+-?\d*\.?\d+\w*(?:\s+-?\d*\.?\d+\w*)?)/i.exec(
      textShadow.trim()
    )
  if (colorFirst) {
    return `drop-shadow(${colorFirst[2]} ${colorFirst[1]})`
  }

  const lengthsFirst =
    /^(-?\d*\.?\d+\w*\s+-?\d*\.?\d+\w*(?:\s+-?\d*\.?\d+\w*)?)\s+(rgba?\([^)]+\)|hsla?\([^)]+\)|#[0-9a-f]{3,8}|[a-z]+)/i.exec(
      textShadow.trim()
    )
  if (lengthsFirst) {
    return `drop-shadow(${lengthsFirst[1]} ${lengthsFirst[2]})`
  }

  return `drop-shadow(${textShadow})`
}

function resolveSpriteDropShadow(
  el: HTMLElement,
  includeExplicitShadow: boolean
): string | null {
  const shadowAncestor = el.closest<HTMLElement>("[data-mm-shadow]")
  if (shadowAncestor) {
    if (!includeExplicitShadow) return null
    const shadowColor = shadowAncestor.dataset.mmShadow?.trim()
    if (
      !shadowColor ||
      shadowColor === "#00000000" ||
      shadowColor === "rgba(0, 0, 0, 0)"
    ) {
      return null
    }
    return `drop-shadow(0.107143em 0.107143em 0px ${shadowColor})`
  }

  return textShadowToDropShadow(getComputedStyle(el).textShadow)
}

function resolveExplicitMiniMessageColor(
  el: HTMLElement,
  boundary: HTMLElement
): string | null {
  let current: HTMLElement | null = el
  while (current && current !== boundary) {
    if (current.style.color) {
      return getComputedStyle(current).color
    }
    current = current.parentElement
  }
  return null
}

export function tintSprites(content: HTMLElement, filterPrefix: string) {
  const definitions = document.createElementNS(SVG_NAMESPACE, "svg")

  definitions.setAttribute("width", "0")
  definitions.setAttribute("height", "0")
  definitions.setAttribute("aria-hidden", "true")
  definitions.style.position = "absolute"

  const filters = new Map<string, string>()

  for (const sprite of content.querySelectorAll<HTMLElement>(
    "[data-mm-sprite]"
  )) {
    const explicitColor = resolveExplicitMiniMessageColor(sprite, content)
    const dropShadow = resolveSpriteDropShadow(sprite, true)
    const activeFilters: string[] = []

    sprite.style.color = "#ffffff"

    if (explicitColor && explicitColor !== "rgb(255, 255, 255)") {
      let id = filters.get(explicitColor)

      if (!id) {
        id = `${filterPrefix}-${filters.size}`

        const filter = document.createElementNS(SVG_NAMESPACE, "filter")

        filter.id = id
        filter.setAttribute("color-interpolation-filters", "sRGB")

        const tint = document.createElementNS(SVG_NAMESPACE, "feFlood")

        tint.setAttribute("flood-color", explicitColor)
        tint.setAttribute("result", "tint")

        const multiply = document.createElementNS(SVG_NAMESPACE, "feComposite")

        multiply.setAttribute("in", "SourceGraphic")
        multiply.setAttribute("in2", "tint")
        multiply.setAttribute("operator", "arithmetic")
        multiply.setAttribute("k1", "1")

        filter.append(tint, multiply)
        definitions.append(filter)

        filters.set(explicitColor, id)
      }

      activeFilters.push(`url("#${id}")`)
    }

    if (dropShadow) {
      activeFilters.push(dropShadow)
    }

    if (activeFilters.length) {
      sprite.style.filter = activeFilters.join(" ")
    }
  }

  for (const head of content.querySelectorAll<HTMLElement>(
    "[data-mc-player-head], [data-mm-player-head]"
  )) {
    const explicitColor = resolveExplicitMiniMessageColor(head, content)
    if (!explicitColor) {
      head.style.color = "#ffffff"
    }
    head.style.display = "inline-block"
    const dropShadow = resolveSpriteDropShadow(head, false)
    if (dropShadow) {
      head.style.filter = dropShadow
    }
  }

  if (filters.size) {
    content.append(definitions)
  }

  return () => definitions.remove()
}
