"use client"

import React, { useRef, useState } from "react"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { Sparkles, Upload } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { BUILTIN_SPRITES } from "../_lib/editor-presets"

interface ImagePickerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelectImage: (
    src: string,
    naturalWidth: number,
    naturalHeight: number,
    label: string
  ) => void
  onUploadFile: (file: File) => void
}

export function ImagePickerDialog({
  open,
  onOpenChange,
  onSelectImage,
  onUploadFile,
}: ImagePickerDialogProps) {
  const t = useTranslations("FlectoneTools.PrefixGenerator")
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const pixelSprites = BUILTIN_SPRITES.filter((s) => s.category === "pixel")

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      onUploadFile(file)
      onOpenChange(false)
    }
    e.target.value = ""
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file && file.type.startsWith("image/")) {
      onUploadFile(file)
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("ImagePicker.title")}</DialogTitle>
          <DialogDescription>{t("ImagePicker.description")}</DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="pixel" className="w-full">
          <TabsList className="w-full">
            <TabsTrigger value="pixel">
              <Sparkles className="size-3.5" />
              {t("ImagePicker.pixelIcons")}
            </TabsTrigger>
            <TabsTrigger value="upload">
              <Upload className="size-3.5" />
              {t("ImagePicker.upload")}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pixel" className="pt-2">
            <div className="grid grid-cols-5 gap-2">
              {pixelSprites.map((sprite) => (
                <button
                  key={sprite.id}
                  type="button"
                  onClick={() => {
                    onSelectImage(
                      sprite.src,
                      sprite.width,
                      sprite.height,
                      sprite.label
                    )
                    onOpenChange(false)
                  }}
                  className="flex flex-col items-center gap-1.5 rounded-lg bg-muted-card p-2.5 transition hover:bg-accent"
                >
                  <div className="flex size-9 items-center justify-center rounded bg-background">
                    <Image
                      unoptimized
                      src={sprite.src}
                      alt={sprite.label}
                      width={sprite.width * 3}
                      height={sprite.height * 3}
                      style={{
                        imageRendering: "pixelated",
                        width: `${sprite.width * 3}px`,
                        height: `${sprite.height * 3}px`,
                      }}
                    />
                  </div>
                  <span className="max-w-full truncate text-[11px] font-medium">
                    {sprite.label}
                  </span>
                </button>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="upload" className="pt-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/webp,image/jpeg,image/gif,image/svg+xml"
              className="hidden"
              onChange={handleFileChange}
            />
            <div
              onDragOver={(e) => {
                e.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-8 text-center transition",
                dragging
                  ? "border-primary bg-primary/10"
                  : "border-border bg-muted-card/40 hover:border-primary/60 hover:bg-muted-card"
              )}
            >
              <Upload className="size-8 text-muted-foreground" />
              <div className="flex flex-col gap-1">
                <span className="text-sm font-medium">
                  {t("ImagePicker.dropHint")}
                </span>
                <span className="text-xs text-muted-foreground">
                  {t("ImagePicker.formatsHint")}
                </span>
              </div>
              <Button type="button" variant="secondary" size="sm">
                {t("ImagePicker.chooseFile")}
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
