import { Toaster } from "@/components/ui/toast"
import { EditorScopedStyles } from "./_components/editor-scoped-styles"

export default function EditorLayout({
  children,
}: LayoutProps<"/[locale]/pulse/editor">) {
  return (
    <div className="fp-editor-root min-h-screen w-full bg-background text-foreground">
      <EditorScopedStyles includeHtmlScale />
      {children}
      <Toaster />
    </div>
  )
}
