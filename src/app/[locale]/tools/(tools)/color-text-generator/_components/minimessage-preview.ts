import {
  Component,
  MiniMessage,
  type ResourcePacks,
  Tag,
  TagResolver,
} from "minimessage-js/dist/minimessage.esm.js"

const ATLAS_FOLDERS = new Map([
  ["blocks", ""],
  ["items", ""],
  ["gui", "gui/sprites/"],
  ["mob_effects", "mob_effect/"],
  ["particles", "particle/"],
  ["paintings", "painting/"],
])
const SVG_NAMESPACE = "http://www.w3.org/2000/svg"

export function getSpriteUrl(atlas: string, path: string): string | undefined {
  const folder = ATLAS_FOLDERS.get(atlas)
  if (
    folder === undefined ||
    !/^[a-z0-9_./-]+$/.test(path) ||
    path.split("/").some((part) => part === "." || part === "..")
  ) {
    return
  }

  return `https://raw.githubusercontent.com/misode/mcmeta/1.21.9-assets/assets/minecraft/textures/${folder}${path}.png`
}

const spriteTextures: ResourcePacks = {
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

    const texture = getSpriteUrl(atlas?.value() ?? "blocks", key.value())
    if (!texture) return null

    return {
      key,
      atlas: atlas ?? null,
      async use<T>(
        callback: (info: ResourcePacks.SpriteRenderInfo) => T
      ): Promise<Awaited<T>> {
        const response = await fetch(texture)
        if (!response.ok) throw new Error(`Missing sprite: ${key.asString()}`)

        const blob = await response.blob()
        const bitmap = await createImageBitmap(blob)
        const { width, height } = bitmap
        bitmap.close()

        const url = URL.createObjectURL(blob)
        try {
          return await callback({ url, blob, width, height, animation: null })
        } finally {
          URL.revokeObjectURL(url)
        }
      },
    }
  },
}

export const previewMiniMessage = MiniMessage.builder()
  .resourcePacks(spriteTextures)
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
  filterPrefix: string
) {
  const content = document.createElement("span")
  previewMiniMessage.toHTML(component, content)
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
