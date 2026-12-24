"use client"

import { Sun, Moon } from "lucide-react"
import { useTheme } from "next-themes"
import { Button } from "../ui/button"
import { useSyncExternalStore } from "react"

const emptySubscribe = () => () => {}

export default function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  )

  const toggleTheme = () => {
    setTheme(resolvedTheme === "light" ? "dark" : "light")
  }

  if (!mounted) {
    return (
      <Button
        variant="ghost"
        size="icon-sm"
        className="h-8 w-8"
        aria-hidden="true"
      >
        <Moon fill="currentColor" />
      </Button>
    )
  }

  return (
    <Button variant="ghost" size="icon-sm" onClick={toggleTheme}>
      {resolvedTheme === "dark" ? (
        <Moon fill="currentColor" />
      ) : (
        <Sun fill="currentColor" />
      )}
    </Button>
  )
}
