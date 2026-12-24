import { useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { clampBrushSize } from "./editor-storage"
import type { EditorDocument, EditorLayer, EditorTool } from "./editor-types"

interface UseEditorShortcutsOptions {
  docRef: React.RefObject<EditorDocument>
  selectedLayerId: string | null
  pastedImageMessage: string
  onSetTool: (tool: EditorTool) => void
  onChangeBrushSize: (updater: (prev: number) => number) => void
  onUndo: () => void
  onRedo: () => void
  onDuplicateLayer: (id: string) => void
  onDeleteLayer: (id: string) => void
  onUpdateLayer: (id: string, patch: Partial<EditorLayer>) => void
  onPasteImageFile: (file: File) => void
}

export function useEditorShortcuts({
  docRef,
  selectedLayerId,
  pastedImageMessage,
  onSetTool,
  onChangeBrushSize,
  onUndo,
  onRedo,
  onDuplicateLayer,
  onDeleteLayer,
  onUpdateLayer,
  onPasteImageFile,
}: UseEditorShortcutsOptions) {
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items
      if (!items) return
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile()
          if (file) {
            e.preventDefault()
            onPasteImageFile(file)
            toast.add({ title: pastedImageMessage, type: "info" })
          }
          break
        }
      }
    }
    window.addEventListener("paste", onPaste)
    return () => window.removeEventListener("paste", onPaste)
  }, [onPasteImageFile, pastedImageMessage])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const isEditingInput =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable

      const code = e.code
      const hasMod = e.ctrlKey || e.metaKey

      if (hasMod && code === "KeyZ") {
        if (isEditingInput) return
        e.preventDefault()
        if (e.shiftKey) {
          onRedo()
        } else {
          onUndo()
        }
        return
      }

      if (hasMod && code === "KeyY") {
        if (isEditingInput) return
        e.preventDefault()
        onRedo()
        return
      }

      if (hasMod && code === "KeyD") {
        if (isEditingInput || !selectedLayerId) return
        e.preventDefault()
        onDuplicateLayer(selectedLayerId)
        return
      }

      if (isEditingInput || hasMod || e.altKey) return

      if (code === "KeyV") onSetTool("select")
      else if (code === "KeyB") onSetTool("pencil")
      else if (code === "KeyP") onSetTool("brush")
      else if (code === "KeyE") onSetTool("eraser")
      else if (code === "KeyG") onSetTool("fill")
      else if (code === "KeyI") onSetTool("eyedropper")
      else if (code === "KeyH") onSetTool("pan")
      else if (code === "BracketLeft") {
        e.preventDefault()
        onChangeBrushSize((s) => clampBrushSize(s - 1))
      } else if (code === "BracketRight") {
        e.preventDefault()
        onChangeBrushSize((s) => clampBrushSize(s + 1))
      } else if (
        (code === "Delete" || code === "Backspace") &&
        selectedLayerId
      ) {
        e.preventDefault()
        onDeleteLayer(selectedLayerId)
      } else if (
        selectedLayerId &&
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(code)
      ) {
        const layer = docRef.current.layers.find(
          (l) => l.id === selectedLayerId
        )
        if (!layer || layer.locked) return
        e.preventDefault()
        const step = e.shiftKey ? 4 : 1
        const dx =
          code === "ArrowLeft" ? -step : code === "ArrowRight" ? step : 0
        const dy = code === "ArrowUp" ? -step : code === "ArrowDown" ? step : 0
        onUpdateLayer(selectedLayerId, {
          x: layer.x + dx,
          y: layer.y + dy,
        })
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [
    docRef,
    onChangeBrushSize,
    onDeleteLayer,
    onDuplicateLayer,
    onRedo,
    onSetTool,
    onUndo,
    onUpdateLayer,
    selectedLayerId,
  ])
}
