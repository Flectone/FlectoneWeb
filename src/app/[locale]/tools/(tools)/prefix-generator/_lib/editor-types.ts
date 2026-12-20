export type EditorTool =
  "select" | "pencil" | "brush" | "eraser" | "fill" | "eyedropper" | "pan"

export type LayerType = "text" | "rect" | "image" | "pixel"

export type TextAlign = "left" | "center" | "right"

export type OutlineMode = "4-way" | "8-way"

export type StageBackdrop = "checker" | "dark" | "light"

export interface LayerBase {
  id: string
  name: string
  type: LayerType
  x: number
  y: number
  visible: boolean
  locked: boolean
  opacity: number
}

export interface TextCharStyle {
  fontId?: string
  fontSize?: number
  color?: string
  bold?: boolean
  italic?: boolean
}

export interface TextLayer extends LayerBase {
  type: "text"
  text: string
  fontId: string
  fontSize: number
  bold: boolean
  italic: boolean
  underline: boolean
  strikethrough: boolean
  uppercase: boolean
  letterSpacing: number
  align: TextAlign
  colors: string[]
  gradientAngle: number
  charStyles?: (TextCharStyle | null)[]
  shadowEnabled: boolean
  shadowColor: string
  shadowOffsetX: number
  shadowOffsetY: number
  shadowOpacity: number
  outlineEnabled: boolean
  outlineColor: string
  outlineMode: OutlineMode
}

export interface RectLayer extends LayerBase {
  type: "rect"
  width: number
  height: number
  fillEnabled: boolean
  colors: string[]
  gradientAngle: number
  cornerCut: number
  borderEnabled: boolean
  borderColors: string[]
  borderGradientAngle: number
  borderSame: boolean
  borderTop: number
  borderRight: number
  borderBottom: number
  borderLeft: number
}

export interface ImageLayer extends LayerBase {
  type: "image"
  src: string
  naturalWidth: number
  naturalHeight: number
  width: number
  height: number
  lockAspectRatio: boolean
  flipX: boolean
  flipY: boolean
  tintEnabled: boolean
  tintColor: string
  pixelateThreshold: boolean
}

export interface PixelLayer extends LayerBase {
  type: "pixel"
  pixels: Record<string, string>
}

export type EditorLayer = TextLayer | RectLayer | ImageLayer | PixelLayer

export interface EditorDocument {
  width: number
  height: number
  layers: EditorLayer[]
}

export interface LayerBounds {
  x: number
  y: number
  width: number
  height: number
}

export interface FontOption {
  id: string
  label: string
  family: string
  defaultSize: number
  minSize: number
  maxSize: number
  isBoldNative?: boolean
}

export interface CanvasPreset {
  id: string
  labelKey: string
  width: number
  height: number
}

export interface SpritePreset {
  id: string
  label: string
  category: "pixel" | "minecraft"
  src: string
  width: number
  height: number
}

export interface TemplatePreset {
  id: string
  labelKey: string
  create: () => EditorDocument
}
