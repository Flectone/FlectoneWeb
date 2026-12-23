import { Toaster } from "@/components/ui/toast"

export default function EditorLayout({
  children,
}: LayoutProps<"/[locale]/pulse/editor">) {
  return (
    <div className="fp-editor-root min-h-screen w-full bg-background text-foreground">
      <style>{`
        @font-face{font-family:"MinecraftJava";src:url("/fonts/minecraft/MinecraftDefault-Regular.ttf") format("truetype");font-weight:400;font-style:normal;size-adjust:150%;font-display:swap}
        @font-face{font-family:"MinecraftJava";src:url("/fonts/minecraft/MinecraftDefault-Bold.ttf") format("truetype");font-weight:700;font-style:normal;size-adjust:150%;font-display:swap}
        @font-face{font-family:"MinecraftJavaUniform";src:url("/fonts/minecraft/MinecraftUniform.woff2") format("woff2");font-weight:400;unicode-range:U+0000-FFFF;font-display:swap}
        @font-face{font-family:"MinecraftJavaUpper";src:url("/fonts/minecraft/MinecraftUniformUpper.woff2") format("woff2");font-weight:400;unicode-range:U+10000-1FFFF;font-display:swap}
        html{font-size:102%;scrollbar-gutter:stable;scrollbar-width:thin;scrollbar-color:rgba(148,163,184,.22) transparent}
        @media(min-width:640px){html{font-size:106%}}
        .fp-editor-root .minimessage,.fp-editor-root .font-\\[Minecraft\\]{font-family:"MinecraftJava","MinecraftJavaUniform","MinecraftJavaUpper",monospace!important;font-variant-emoji:text}
        .fp-editor-root [data-platform="hytale"] .minimessage,.fp-editor-root [data-platform="hytale"] .font-\\[Minecraft\\]{font-family:var(--font-sans),"Segoe UI",system-ui,sans-serif!important;font-variant-emoji:normal;letter-spacing:0.005em}
        @layer base{
          .fp-editor-root .minimessage [style*="bold"],.fp-editor-root .minimessage [style*="700"]{font-weight:700!important;font-family:"MinecraftJava","MinecraftJavaUniform","MinecraftJavaUpper",monospace!important}
          .fp-editor-root [data-platform="hytale"] .minimessage [style*="bold"],.fp-editor-root [data-platform="hytale"] .minimessage [style*="700"]{font-weight:700!important;font-family:var(--font-sans),"Segoe UI",system-ui,sans-serif!important}
          .fp-editor-root .minimessage [data-mm-sprite],.fp-editor-root .minimessage [data-mc-player-head],.fp-editor-root .minimessage [data-mm-player-head]{vertical-align:0em!important;margin-top:-0.25em!important}
          .fp-editor-root [data-platform="hytale"] .minimessage [data-mm-sprite],.fp-editor-root [data-platform="hytale"] .minimessage [data-mc-player-head],.fp-editor-root [data-platform="hytale"] .minimessage [data-mm-player-head]{display:none!important}
          .fp-editor-root .minimessage [data-mm-sprite]>canvas,.fp-editor-root .minimessage [data-mm-sprite]>img,.fp-editor-root .minimessage [data-mc-player-head]>img,.fp-editor-root .minimessage [data-mm-player-head]>img{display:block!important;width:100%!important;height:100%!important;image-rendering:pixelated!important}
        }
        .fp-color-picker .react-colorful{width:216px!important;gap:14px!important}
        .fp-color-picker .react-colorful__saturation{border-radius:6px!important;border-bottom:none!important}
        .fp-color-picker .react-colorful__hue,.fp-color-picker .react-colorful__alpha{height:12px!important;border-radius:9999px!important;flex-shrink:0!important}
        .fp-color-picker .react-colorful__alpha-gradient{border-radius:9999px!important}
        .fp-color-picker .react-colorful__pointer{width:16px!important;height:16px!important;border-width:2px!important;box-shadow:0 1px 3px rgba(0,0,0,.45)!important}
        .fp-scroll{scrollbar-width:thin;scrollbar-color:rgba(148,163,184,.25) transparent}
        .fp-scroll::-webkit-scrollbar{width:6px;height:6px}
        .fp-scroll::-webkit-scrollbar-track{background:transparent}
        .fp-scroll::-webkit-scrollbar-thumb{background:rgba(148,163,184,.25);border-radius:9999px}
        .fp-scroll::-webkit-scrollbar-thumb:hover{background:rgba(148,163,184,.42)}
        .fp-mc-btn{border-style:solid;border-width:4px;border-image-source:url("https://raw.githubusercontent.com/misode/mcmeta/1.21.11-assets/assets/minecraft/textures/gui/sprites/widget/button.png");border-image-slice:3 3 3 3 fill;border-image-repeat:stretch;image-rendering:pixelated;background:transparent}
        .fp-mc-btn:hover,.fp-mc-btn[data-active="true"]{border-image-source:url("https://raw.githubusercontent.com/misode/mcmeta/1.21.11-assets/assets/minecraft/textures/gui/sprites/widget/button_highlighted.png")}
      `}</style>
      {children}
      <Toaster />
    </div>
  )
}
