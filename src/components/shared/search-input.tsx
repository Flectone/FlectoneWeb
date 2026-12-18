"use client"

import { Search } from "lucide-react"
import { useTranslations } from "next-intl"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { cn } from "@/lib/utils"

interface SearchInputProps {
  value: string
  onChange: (value: string) => void
  className?: string
}

export default function SearchInput({
  value,
  onChange,
  className,
}: SearchInputProps) {
  const t = useTranslations("Shared")

  return (
    <InputGroup className={cn("h-8 border border-border", className)}>
      <InputGroupInput
        value={value}
        placeholder={t("search")}
        className="h-8"
        onChange={(event) => onChange(event.target.value)}
      />
      <InputGroupAddon>
        <Search />
      </InputGroupAddon>
    </InputGroup>
  )
}
