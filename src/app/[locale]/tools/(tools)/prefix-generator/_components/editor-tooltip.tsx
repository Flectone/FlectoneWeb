"use client"

import React from "react"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { Kbd, KbdGroup } from "@/components/ui/kbd"

interface EditorTooltipProps {
  label: string
  shortcut?: string
  side?: "top" | "bottom" | "left" | "right"
  children: React.ReactElement
}

export function EditorTooltip({
  label,
  shortcut,
  side = "top",
  children,
}: EditorTooltipProps) {
  const parts =
    shortcut && shortcut.length > 1 && shortcut.includes("+")
      ? shortcut.split("+").filter(Boolean)
      : null

  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side={side}>
        <span>{label}</span>
        {shortcut &&
          (parts ? (
            <KbdGroup className="ml-1">
              {parts.map((part) => (
                <Kbd key={part}>{part}</Kbd>
              ))}
            </KbdGroup>
          ) : (
            <Kbd className="ml-1">{shortcut}</Kbd>
          ))}
      </TooltipContent>
    </Tooltip>
  )
}
