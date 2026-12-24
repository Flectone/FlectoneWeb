"use client"
import { Badge } from "@/components/ui/badge"
import { Archive } from "lucide-react"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { cn } from "@/lib/utils"
import Container from "@/components/shared/container"

interface ProjectCardProps {
  href: string
  title: string
  description: string
  align?: "vertical" | "horizontal"
  src: string
  archive?: boolean
  loading?: "eager" | "lazy"
}

export default function ProjectCard({
  href,
  title,
  description,
  src,
  align = "horizontal",
  archive = false,
  loading,
}: ProjectCardProps) {
  const t = useTranslations("Main")

  return (
    <Container
      href={href}
      className={cn(
        "group flex h-full items-stretch justify-between gap-4",
        align === "vertical"
          ? "w-1/2 flex-col max-md:w-full"
          : "w-full flex-row max-md:flex-col"
      )}
    >
      <div
        className={cn(
          "flex flex-col gap-1",
          align === "horizontal" && !archive && "justify-center"
        )}
      >
        <div className="flex items-center gap-2">
          <h2 className={cn("font-bold", archive ? "text-xl" : "text-2xl")}>
            Flectone<b>{title}</b>
          </h2>
          {archive && (
            <Badge
              variant={"outline"}
              className="bg-muted-card text-muted-foreground"
            >
              <Archive />
              {t("archive")}
            </Badge>
          )}
        </div>
        <p className="text-sm">{description}</p>
      </div>
      {!archive &&
        (align === "horizontal" ? (
          <div
            className={
              "relative min-h-31 overflow-hidden rounded-sm max-md:w-full md:flex-1"
            }
          >
            <Image
              src={src}
              alt={src.split("/")[src.split("/").length - 1].split(".")[0]}
              fill
              loading={loading}
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="object-cover"
            />
          </div>
        ) : (
          <div className={"relative h-31 w-full overflow-hidden rounded-sm"}>
            <Image
              src={src}
              alt={src.split("/")[src.split("/").length - 1].split(".")[0]}
              fill
              loading={loading}
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="w-full object-cover"
            />
          </div>
        ))}
    </Container>
  )
}
