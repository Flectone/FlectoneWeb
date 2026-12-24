import type {
  CanvasPreset,
  EditorDocument,
  EditorLayer,
  FontOption,
  ImageLayer,
  PixelLayer,
  RectLayer,
  SpritePreset,
  TemplatePreset,
  TextLayer,
} from "./editor-types"
import { cloneCharStyles } from "./text-styles"

export const MIN_CANVAS_SIZE = 8
export const MAX_CANVAS_WIDTH = 256
export const MAX_CANVAS_HEIGHT = 128

export function getBrushOffsets(
  size: number,
  shape: "square" | "circle"
): [number, number][] {
  const s = Math.max(1, Math.min(8, Math.round(size)))
  const half = Math.floor(s / 2)
  const center = (s - 1) / 2
  const radiusSq = Math.pow(s / 2 - 0.15, 2)
  const offsets: [number, number][] = []

  for (let dy = 0; dy < s; dy++) {
    for (let dx = 0; dx < s; dx++) {
      if (shape === "circle") {
        const distSq = Math.pow(dx - center, 2) + Math.pow(dy - center, 2)
        if (distSq > radiusSq) continue
      }
      offsets.push([dx - half, dy - half])
    }
  }

  return offsets
}

export const AVAILABLE_FONTS: FontOption[] = [
  {
    id: "MinecraftSmallCaps",
    label: "Minecraft Small Caps",
    family: "MinecraftSmallCaps",
    defaultSize: 8,
    minSize: 6,
    maxSize: 32,
  },
  {
    id: "Minecraft",
    label: "Minecraft Regular",
    family: "Minecraft",
    defaultSize: 10,
    minSize: 6,
    maxSize: 32,
  },
  {
    id: "MinecraftBold",
    label: "Minecraft Bold",
    family: "MinecraftBold",
    defaultSize: 10,
    minSize: 6,
    maxSize: 32,
    isBoldNative: true,
  },
  {
    id: "MinecraftAlt",
    label: "Minecraft Galactic (Alt)",
    family: "MinecraftAlt",
    defaultSize: 10,
    minSize: 6,
    maxSize: 32,
  },
  {
    id: "MinecraftIllagerAlt",
    label: "Minecraft Illager Runes",
    family: "MinecraftIllagerAlt",
    defaultSize: 10,
    minSize: 6,
    maxSize: 32,
  },
]

export const MINECRAFT_PALETTE = [
  "#FFFFFF",
  "#AAAAAA",
  "#555555",
  "#000000",
  "#FF5555",
  "#AA0000",
  "#FFAA00",
  "#FFFF55",
  "#55FF55",
  "#00AA00",
  "#55FFFF",
  "#00AAAA",
  "#5555FF",
  "#0000AA",
  "#FF55FF",
  "#AA00AA",
]

export const CANVAS_PRESETS: CanvasPreset[] = [
  { id: "prefix-standard", labelKey: "standardPrefix", width: 48, height: 10 },
  { id: "prefix-compact", labelKey: "compactPrefix", width: 40, height: 8 },
  { id: "prefix-wide", labelKey: "wideBadge", width: 64, height: 12 },
  { id: "tag-short", labelKey: "shortTag", width: 32, height: 10 },
  { id: "icon-16", labelKey: "icon16", width: 16, height: 16 },
  { id: "icon-8", labelKey: "icon8", width: 8, height: 8 },
]

function makePixelSvgDataUrl(
  rows: string[],
  palette: Record<string, string>
): string {
  const height = rows.length
  const width = rows[0]?.length ?? 1
  const rects: string[] = []

  for (let y = 0; y < height; y++) {
    const row = rows[y]
    for (let x = 0; x < width; x++) {
      const ch = row[x]
      const fill = palette[ch]
      if (fill) {
        rects.push(
          `<rect x="${x}" y="${y}" width="1" height="1" fill="${fill}"/>`
        )
      }
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${rects.join("")}</svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export const BUILTIN_SPRITES: SpritePreset[] = [
  {
    id: "pixel-crown",
    label: "Crown",
    category: "pixel",
    width: 7,
    height: 5,
    src: makePixelSvgDataUrl(
      ["Y..Y..Y", "Y.YYY.Y", "YYYYYYY", "YRYBYRY", "OOOOOOO"],
      { Y: "#FFD54F", O: "#E69B00", R: "#FF4D4D", B: "#38BDF8" }
    ),
  },
  {
    id: "pixel-star",
    label: "Star",
    category: "pixel",
    width: 5,
    height: 5,
    src: makePixelSvgDataUrl(["..Y..", "YYYYY", ".YWY.", ".YYY.", "Y...Y"], {
      Y: "#FFCC33",
      W: "#FFF6CC",
    }),
  },
  {
    id: "pixel-heart",
    label: "Heart",
    category: "pixel",
    width: 7,
    height: 6,
    src: makePixelSvgDataUrl(
      [".RR.RR.", "RWRRRRr", "RRRRRRr", ".RRRRr.", "..RRr..", "...r..."],
      { R: "#EF4444", r: "#B91C1C", W: "#FCA5A5" }
    ),
  },
  {
    id: "pixel-shield",
    label: "Shield",
    category: "pixel",
    width: 5,
    height: 7,
    src: makePixelSvgDataUrl(
      [".BBB.", "BCCCB", "BCWCB", "BCCCB", "BCCCB", ".BCB.", "..B.."],
      { B: "#1D4ED8", C: "#60A5FA", W: "#EFF6FF" }
    ),
  },
  {
    id: "pixel-bolt",
    label: "Lightning",
    category: "pixel",
    width: 6,
    height: 7,
    src: makePixelSvgDataUrl(
      ["...YY.", "..YY..", ".YYYY.", "YYYY..", "..YY..", ".YY...", "Y....."],
      { Y: "#FACC15" }
    ),
  },
  {
    id: "pixel-diamond",
    label: "Diamond",
    category: "pixel",
    width: 7,
    height: 6,
    src: makePixelSvgDataUrl(
      ["..CCC..", ".CWWCC.", "CWCCCCB", ".CCCCB.", "..CCB..", "...B..."],
      { C: "#38BDF8", W: "#E0F2FE", B: "#0284C7" }
    ),
  },
  {
    id: "pixel-flame",
    label: "Flame",
    category: "pixel",
    width: 7,
    height: 7,
    src: makePixelSvgDataUrl(
      [
        "...R...",
        "..RRO..",
        ".RROOR.",
        "RROYYOR",
        "ROYYYYR",
        ".OYYYO.",
        "..OOO..",
      ],
      { R: "#EF4444", O: "#F97316", Y: "#FDE047" }
    ),
  },
  {
    id: "pixel-sword",
    label: "Mini Sword",
    category: "pixel",
    width: 7,
    height: 7,
    src: makePixelSvgDataUrl(
      [
        ".....CC",
        "....CCC",
        "...CCC.",
        ".GCCC..",
        "..GG...",
        ".B..G..",
        "B......",
      ],
      { C: "#67E8F9", G: "#F59E0B", B: "#78350F" }
    ),
  },
  {
    id: "pixel-check",
    label: "Verified",
    category: "pixel",
    width: 7,
    height: 7,
    src: makePixelSvgDataUrl(
      [
        "..GGG..",
        ".GGGGG.",
        "GGGGWGG",
        "GGWGGWG",
        "GGGWWGG",
        ".GGGGG.",
        "..GGG..",
      ],
      { G: "#22C55E", W: "#FFFFFF" }
    ),
  },
  {
    id: "pixel-skull",
    label: "Skull",
    category: "pixel",
    width: 7,
    height: 6,
    src: makePixelSvgDataUrl(
      [".WWWWW.", "WWWWWWW", "WKWWWKW", "WKWWWKW", "WWWWWWW", ".W.W.W."],
      { W: "#F1F5F9", K: "#0F172A" }
    ),
  },
  {
    id: "mc-diamond-sword",
    label: "Diamond Sword",
    category: "minecraft",
    width: 16,
    height: 16,
    src: "/assets/sprites/diamond_sword.png",
  },
  {
    id: "mc-name-tag",
    label: "Name Tag",
    category: "minecraft",
    width: 16,
    height: 16,
    src: "/assets/sprites/name_tag.png",
  },
  {
    id: "mc-barrier",
    label: "Barrier",
    category: "minecraft",
    width: 16,
    height: 16,
    src: "/assets/sprites/barrier.png",
  },
  {
    id: "mc-paper",
    label: "Paper",
    category: "minecraft",
    width: 16,
    height: 16,
    src: "/assets/sprites/paper.png",
  },
  {
    id: "mc-oak-sign",
    label: "Oak Sign",
    category: "minecraft",
    width: 16,
    height: 16,
    src: "/assets/sprites/oak_sign.png",
  },
  {
    id: "mc-writable-book",
    label: "Book",
    category: "minecraft",
    width: 16,
    height: 16,
    src: "/assets/sprites/writable_book.png",
  },
  {
    id: "mc-filled-map",
    label: "Map",
    category: "minecraft",
    width: 16,
    height: 16,
    src: "/assets/sprites/filled_map.png",
  },
  {
    id: "mc-ping",
    label: "Ping",
    category: "minecraft",
    width: 10,
    height: 8,
    src: "/assets/sprites/ping_5.png",
  },
  {
    id: "mc-ender-eye",
    label: "Ender Eye",
    category: "minecraft",
    width: 16,
    height: 16,
    src: "/assets/icons/ender_eye.webp",
  },
  {
    id: "mc-beacon",
    label: "Beacon",
    category: "minecraft",
    width: 16,
    height: 16,
    src: "/assets/icons/beacon.webp",
  },
  {
    id: "mc-anvil",
    label: "Anvil",
    category: "minecraft",
    width: 16,
    height: 16,
    src: "/assets/icons/anvil.webp",
  },
  {
    id: "mc-player-head",
    label: "Player Head",
    category: "minecraft",
    width: 16,
    height: 16,
    src: "/assets/icons/player_head.webp",
  },
]

let layerCounter = 1

export function createLayerId(prefix = "layer"): string {
  layerCounter += 1
  return `${prefix}-${Date.now().toString(36)}-${layerCounter}`
}

export function createTextLayer(overrides: Partial<TextLayer> = {}): TextLayer {
  return {
    id: createLayerId("text"),
    name: "Text",
    type: "text",
    x: 4,
    y: 2,
    visible: true,
    locked: false,
    opacity: 1,
    text: "TEXT",
    fontId: "MinecraftSmallCaps",
    fontSize: 8,
    bold: false,
    italic: false,
    underline: false,
    strikethrough: false,
    uppercase: false,
    letterSpacing: 0,
    align: "left",
    colors: ["#FFFFFF"],
    gradientAngle: 0,
    shadowEnabled: true,
    shadowColor: "#000000",
    shadowOffsetX: 1,
    shadowOffsetY: 1,
    shadowOpacity: 0.45,
    outlineEnabled: false,
    outlineColor: "#000000",
    outlineMode: "4-way",
    ...overrides,
  }
}

export function createRectLayer(overrides: Partial<RectLayer> = {}): RectLayer {
  return {
    id: createLayerId("rect"),
    name: "Background",
    type: "rect",
    x: 0,
    y: 0,
    visible: true,
    locked: false,
    opacity: 1,
    width: 48,
    height: 10,
    fillEnabled: true,
    colors: ["#C96439", "#FFB800"],
    gradientAngle: 0,
    cornerCut: 1,
    borderEnabled: false,
    borderColors: ["#FFFFFF"],
    borderGradientAngle: 0,
    borderSame: true,
    borderTop: 1,
    borderRight: 1,
    borderBottom: 1,
    borderLeft: 1,
    ...overrides,
  }
}

export function createImageLayer(
  src: string,
  naturalWidth: number,
  naturalHeight: number,
  overrides: Partial<ImageLayer> = {}
): ImageLayer {
  return {
    id: createLayerId("img"),
    name: "Image",
    type: "image",
    x: 2,
    y: 1,
    visible: true,
    locked: false,
    opacity: 1,
    src,
    naturalWidth,
    naturalHeight,
    width: naturalWidth,
    height: naturalHeight,
    lockAspectRatio: true,
    flipX: false,
    flipY: false,
    tintEnabled: false,
    tintColor: "#FFFFFF",
    pixelateThreshold: false,
    ...overrides,
  }
}

export function createPixelLayer(
  overrides: Partial<PixelLayer> = {}
): PixelLayer {
  return {
    id: createLayerId("pixel"),
    name: "Pixels",
    type: "pixel",
    x: 0,
    y: 0,
    visible: true,
    locked: false,
    opacity: 1,
    pixels: {},
    ...overrides,
  }
}

export function cloneLayer(layer: EditorLayer): EditorLayer {
  if (layer.type === "pixel") {
    return {
      ...layer,
      id: createLayerId("pixel"),
      pixels: { ...layer.pixels },
    }
  }
  if (layer.type === "text") {
    return {
      ...layer,
      id: createLayerId("text"),
      colors: [...layer.colors],
      charStyles: cloneCharStyles(layer.charStyles),
    }
  }
  if (layer.type === "rect") {
    return {
      ...layer,
      id: createLayerId("rect"),
      colors: [...layer.colors],
      borderColors: [...layer.borderColors],
    }
  }
  return {
    ...layer,
    id: createLayerId("img"),
  }
}

export function createAdminDocument(): EditorDocument {
  return {
    width: 40,
    height: 10,
    layers: [
      createRectLayer({
        id: "tpl-admin-bg",
        name: "Background",
        x: 0,
        y: 0,
        width: 40,
        height: 10,
        colors: ["#C96439", "#FFB800"],
        gradientAngle: 0,
        cornerCut: 1,
        borderEnabled: true,
        borderColors: ["#6B2F18"],
        borderSame: true,
        borderTop: 1,
        borderRight: 1,
        borderBottom: 1,
        borderLeft: 1,
      }),
      createTextLayer({
        id: "tpl-admin-text",
        name: "ADMIN",
        x: 6,
        y: 2,
        text: "admin",
        fontId: "MinecraftSmallCaps",
        fontSize: 8,
        colors: ["#FFF8DC", "#EBDFB0"],
        gradientAngle: 90,
        shadowEnabled: true,
        shadowColor: "#4A1E0C",
        shadowOffsetX: 1,
        shadowOffsetY: 1,
        shadowOpacity: 0.7,
      }),
    ],
  }
}

export function createVipDocument(): EditorDocument {
  const star = BUILTIN_SPRITES.find((s) => s.id === "pixel-star")!
  return {
    width: 32,
    height: 10,
    layers: [
      createRectLayer({
        id: "tpl-vip-bg",
        name: "Badge",
        x: 0,
        y: 0,
        width: 32,
        height: 10,
        colors: ["#059669", "#34D399"],
        gradientAngle: 0,
        cornerCut: 1,
        borderEnabled: true,
        borderColors: ["#064E3B"],
        borderSame: true,
        borderTop: 1,
        borderRight: 1,
        borderBottom: 1,
        borderLeft: 1,
      }),
      createImageLayer(star.src, star.width, star.height, {
        id: "tpl-vip-icon",
        name: "Star",
        x: 4,
        y: 2,
        width: star.width,
        height: star.height,
      }),
      createTextLayer({
        id: "tpl-vip-text",
        name: "VIP",
        x: 12,
        y: 2,
        text: "vip",
        fontId: "MinecraftSmallCaps",
        fontSize: 8,
        colors: ["#FFFFFF", "#D1FAE5"],
        gradientAngle: 90,
        shadowEnabled: true,
        shadowColor: "#064E3B",
        shadowOffsetX: 1,
        shadowOffsetY: 1,
        shadowOpacity: 0.75,
      }),
    ],
  }
}

export function createOwnerDocument(): EditorDocument {
  const crown = BUILTIN_SPRITES.find((s) => s.id === "pixel-crown")!
  return {
    width: 48,
    height: 10,
    layers: [
      createRectLayer({
        id: "tpl-owner-bg",
        name: "Background",
        x: 0,
        y: 0,
        width: 48,
        height: 10,
        colors: ["#581C87", "#BE123C"],
        gradientAngle: 0,
        cornerCut: 1,
        borderEnabled: true,
        borderColors: ["#FDE047", "#F59E0B"],
        borderGradientAngle: 90,
        borderSame: true,
        borderTop: 1,
        borderRight: 1,
        borderBottom: 1,
        borderLeft: 1,
      }),
      createImageLayer(crown.src, crown.width, crown.height, {
        id: "tpl-owner-crown",
        name: "Crown",
        x: 4,
        y: 2,
        width: crown.width,
        height: crown.height,
      }),
      createTextLayer({
        id: "tpl-owner-text",
        name: "OWNER",
        x: 14,
        y: 2,
        text: "owner",
        fontId: "MinecraftSmallCaps",
        fontSize: 8,
        colors: ["#FEF08A", "#FACC15"],
        gradientAngle: 90,
        shadowEnabled: true,
        shadowColor: "#2E1065",
        shadowOffsetX: 1,
        shadowOffsetY: 1,
        shadowOpacity: 0.85,
      }),
    ],
  }
}

export function createModDocument(): EditorDocument {
  const shield = BUILTIN_SPRITES.find((s) => s.id === "pixel-shield")!
  return {
    width: 36,
    height: 11,
    layers: [
      createRectLayer({
        id: "tpl-mod-bg",
        name: "Background",
        x: 0,
        y: 0,
        width: 36,
        height: 11,
        colors: ["#0369A1", "#06B6D4"],
        gradientAngle: 0,
        cornerCut: 1,
        borderEnabled: true,
        borderColors: ["#0C4A6E"],
        borderSame: true,
        borderTop: 1,
        borderRight: 1,
        borderBottom: 1,
        borderLeft: 1,
      }),
      createImageLayer(shield.src, shield.width, shield.height, {
        id: "tpl-mod-shield",
        name: "Shield",
        x: 4,
        y: 2,
        width: shield.width,
        height: shield.height,
      }),
      createTextLayer({
        id: "tpl-mod-text",
        name: "MOD",
        x: 14,
        y: 3,
        text: "mod",
        fontId: "MinecraftSmallCaps",
        fontSize: 8,
        colors: ["#FFFFFF"],
        shadowEnabled: false,
        outlineEnabled: true,
        outlineColor: "#082F49",
        outlineMode: "4-way",
      }),
    ],
  }
}

export function createBlankDocument(): EditorDocument {
  return {
    width: 48,
    height: 10,
    layers: [
      createPixelLayer({
        id: "tpl-blank-pixel",
        name: "Pixels",
      }),
    ],
  }
}

export const TEMPLATE_PRESETS: TemplatePreset[] = [
  { id: "admin", labelKey: "admin", create: createAdminDocument },
  { id: "vip", labelKey: "vip", create: createVipDocument },
  { id: "owner", labelKey: "owner", create: createOwnerDocument },
  { id: "mod", labelKey: "mod", create: createModDocument },
  { id: "blank", labelKey: "blank", create: createBlankDocument },
]
