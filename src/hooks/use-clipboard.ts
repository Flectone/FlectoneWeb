import { useRef, useCallback } from "react"

export function useClipboard<
  T extends HTMLTextAreaElement | HTMLInputElement = HTMLTextAreaElement,
>() {
  const ref = useRef<T | null>(null)

  const replaceSelection = useCallback((text: string) => {
    const el = ref.current
    if (!el) return

    const start = el.selectionStart ?? el.value.length
    const end = el.selectionEnd ?? el.value.length

    if (text === "" && start === end) return

    const expectedValue = el.value.slice(0, start) + text + el.value.slice(end)

    el.focus()
    el.setSelectionRange(start, end)

    const executed =
      document.activeElement === el &&
      typeof document.execCommand === "function" &&
      (text === ""
        ? document.execCommand("delete")
        : document.execCommand("insertText", false, text)) &&
      el.value === expectedValue

    if (!executed) {
      el.setRangeText(text, start, end, "end")
      el.dispatchEvent(new Event("input", { bubbles: true }))
    }
  }, [])

  const getSelected = useCallback(() => {
    const el = ref.current
    if (!el) return ""
    return el.value.slice(el.selectionStart ?? 0, el.selectionEnd ?? 0)
  }, [])

  const copy = useCallback(async () => {
    const selected = getSelected()
    if (!selected) return false

    try {
      await navigator.clipboard.writeText(selected)
      return true
    } catch (err) {
      console.error(err)
      return false
    }
  }, [getSelected])

  const cut = useCallback(async () => {
    const selected = getSelected()
    if (!selected) return false

    try {
      await navigator.clipboard.writeText(selected)
      replaceSelection("")
      return true
    } catch (err) {
      console.error(err)
      return false
    }
  }, [getSelected, replaceSelection])

  const paste = useCallback(async () => {
    const el = ref.current
    if (!el) return false

    try {
      const clip = await navigator.clipboard.readText()
      replaceSelection(clip)
      return true
    } catch (err) {
      console.error(err)
      return false
    }
  }, [replaceSelection])

  return {
    ref,
    getSelected,
    copy,
    cut,
    paste,
  }
}
