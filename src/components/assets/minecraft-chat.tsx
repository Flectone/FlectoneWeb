"use client"

import { useTranslations } from "next-intl"
import { ReactNode } from "react"

interface MinecraftChatProps {
  message?: ReactNode
  prefix?: ReactNode
  addString?: ReactNode
}

interface ChatLineProps {
  nick: string
  text: ReactNode
  prefix?: ReactNode
  children?: ReactNode
}

function ChatLine({ nick, text, prefix, children }: ChatLineProps) {
  return (
    <div className="flex items-start gap-1">
      {prefix}
      <div className="flex min-h-3.5 shrink-0 items-center gap-1">
        <p className="text-[#ABD5E3]! [text-shadow:1.2px_1.2px_0px_#212F38]">
          {nick}:
        </p>
        <p className="text-white! [text-shadow:1.2px_1.2px_0px_#252525]">
          {text}
        </p>
      </div>
      {children}
    </div>
  )
}

export default function MinecraftChat({
  message,
  prefix,
  addString,
}: MinecraftChatProps) {
  const t = useTranslations()
  const content = "FlectoneTools.ColorTextGenerator.Previews.Chat.Content"

  return (
    <div className="relative flex h-full w-full items-end justify-start pt-8 font-[Minecraft] transition-transform">
      <div className="mb-5 flex h-fit w-3/4 min-w-0 flex-col items-start justify-end gap-1.5 bg-black/60 pt-1 pr-6 pb-1 pl-1 leading-3.5">
        <ChatLine
          nick="TheFaser"
          text={t(`${content}.hello`)}
          prefix={prefix}
        />
        <ChatLine nick="vpllll" text={t(`${content}.hello`)} />
        <ChatLine nick="Terrona" text={t(`${content}.qq`)} />
        <ChatLine nick="Realepi_Bars_" text={t(`${content}.hi`)}>
          <div className="min-w-0 [overflow-wrap:anywhere]">{message}</div>
        </ChatLine>
        {addString && addString}
      </div>
      <div className="absolute bottom-0 flex h-4 w-full bg-black/60 pb-2"></div>
    </div>
  )
}
