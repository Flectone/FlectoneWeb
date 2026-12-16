"use client"

import { useTranslations } from "next-intl"
import { type ComponentType, type ReactNode, useMemo, useState } from "react"
import MiniMessageText from "./mini-message-text"
import { ChatInputContext } from "./chat-input-context"
import type { PreviewCapabilities } from "./mini-message-enhancer"
import {
  MinecraftBackgroundCanvas,
  MinecraftPingCanvas,
  MinecraftPixelImageCanvas,
  MinecraftSignPostCanvas,
  MinecraftStoneButton,
  MinecraftTooltipFrame,
} from "./minecraft-canvas"

interface PreviewProps {
  children: ReactNode
}

const TAB_PLAYERS: Array<{ name: string; namemcId?: string }> = [
  { name: "TheFaser", namemcId: "4ebc9a34fb5e55be" },
  { name: "Realepi_Bars_", namemcId: "df64f2e4705dfd18" },
  { name: "MISQZY" },
]

function ChatPreview({ children }: PreviewProps) {
  const t = useTranslations("FlectoneTools.ColorTextGenerator.Previews.Chat")
  const [chatInput, setChatInput] = useState("")

  const chatContext = useMemo(
    () => ({
      setChatInput,
      appendChatInput: (chunk: string) =>
        setChatInput((prev) => `${prev}${chunk}`),
    }),
    []
  )

  const lines = [
    { nick: "TheFaser", message: t("Content.hello") },
    { nick: "Realepi_Bars_", message: t("Content.hi") },
  ]

  return (
    <ChatInputContext.Provider value={chatContext}>
      <div className="relative flex h-107.5 w-full flex-col justify-end overflow-hidden rounded-lg bg-black font-[Minecraft] select-none sm:h-115">
        <MinecraftBackgroundCanvas
          variant="world"
          imageSrc="/assets/backgrounds/minecraft_taiga.webp"
        />

        <div className="relative z-10 mb-7 flex w-full max-w-175 items-stretch bg-black/55 py-1 pr-0.5 pl-1.5">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            {lines.map((line) => (
              <p
                key={line.nick}
                className="text-xl leading-[1.2] text-white! [text-shadow:2px_2px_0px_rgba(0,0,0,0.65)]"
              >
                <span className="text-[#85CCF7] [text-shadow:2px_2px_0px_#212F38]">
                  {line.nick}:
                </span>{" "}
                <span>{line.message}</span>
              </p>
            ))}
            <div className="min-h-6 text-xl leading-[1.2] text-white [text-shadow:2px_2px_0px_rgba(0,0,0,0.65)]">
              <span className="mr-1.5 text-[#85CCF7] [text-shadow:2px_2px_0px_#212F38]">
                MISQZY:
              </span>
              {children}
            </div>
          </div>
          <div className="ml-1.5 w-0.75 shrink-0 self-stretch bg-white/30" />
        </div>

        <div
          onClick={() => chatInput && setChatInput("")}
          className={`relative z-10 flex h-8 w-full items-center overflow-hidden bg-black/55 px-1.5 text-xl whitespace-nowrap text-white/90 [text-shadow:2px_2px_0px_rgba(0,0,0,0.65)] ${
            chatInput ? "cursor-pointer" : ""
          }`}
        >
          <span className="truncate">{chatInput}</span>
          <span className="animate-pulse">_</span>
        </div>
      </div>
    </ChatInputContext.Provider>
  )
}

function SignPreview({ children }: PreviewProps) {
  const t = useTranslations("FlectoneTools.ColorTextGenerator.Previews")

  return (
    <div className="relative flex h-107.5 w-full flex-col items-center justify-between overflow-hidden rounded-lg bg-black py-7 font-[Minecraft] select-none sm:h-115">
      <MinecraftBackgroundCanvas variant="world" dimAlpha={0.55} />

      <p className="relative z-10 text-xl text-white! [text-shadow:2px_2px_0px_#3F3F3F] sm:text-2xl">
        {t("Sign.Content.title")}
      </p>

      <div className="relative z-10 flex flex-col items-center">
        <div className="relative flex h-40 w-[320px] items-center justify-center shadow-[0_12px_28px_rgba(0,0,0,0.6)]">
          <MinecraftPixelImageCanvas
            src="/assets/containers/sign.webp"
            width={320}
            height={160}
            className="absolute inset-0 h-full w-full"
          />
          <div className="relative z-10 flex h-34 w-74 flex-col items-center justify-start overflow-hidden px-1 pt-1 text-center">
            {children}
          </div>
        </div>
        <MinecraftSignPostCanvas />
      </div>

      <div className="relative z-10 w-full max-w-100 px-4">
        <MinecraftStoneButton className="w-full">
          {t("Common.done")}
        </MinecraftStoneButton>
      </div>
    </div>
  )
}

function BookPreview({ children }: PreviewProps) {
  const t = useTranslations("FlectoneTools.ColorTextGenerator.Previews")

  return (
    <div className="relative flex h-107.5 w-full flex-col items-center justify-center gap-4 overflow-hidden rounded-lg bg-black py-4 font-[Minecraft] select-none sm:h-115">
      <MinecraftBackgroundCanvas variant="world" dimAlpha={0.55} />

      <div className="relative z-10 h-91 w-74 shadow-[0_12px_30px_rgba(0,0,0,0.65)]">
        <MinecraftPixelImageCanvas
          src="/assets/containers/book.webp"
          width={296}
          height={364}
          className="absolute inset-0 h-full w-full"
        />
        <span className="absolute top-7 right-7 z-10 text-[16px] leading-none text-black">
          {t("Book.Content.page")}
        </span>
        <div className="absolute top-12.5 right-7 bottom-11 left-8 z-10 overflow-hidden">
          {children}
        </div>
      </div>

      <div className="relative z-10 flex w-full max-w-100 items-center gap-3 px-4">
        <MinecraftStoneButton className="flex-1">
          {t("Book.Content.sign")}
        </MinecraftStoneButton>
        <MinecraftStoneButton className="flex-1">
          {t("Common.done")}
        </MinecraftStoneButton>
      </div>
    </div>
  )
}

function MotdPreview({ children }: PreviewProps) {
  const t = useTranslations("FlectoneTools.ColorTextGenerator.Previews")

  return (
    <div className="relative flex h-107.5 w-full items-center justify-center overflow-hidden rounded-lg bg-black px-4 font-[Minecraft] select-none sm:h-115">
      <MinecraftBackgroundCanvas variant="dirt" />

      <div className="relative z-10 flex w-full max-w-208 items-center gap-4 border-2 border-white bg-black p-2">
        <MinecraftPixelImageCanvas
          src="/assets/minecraft_server_icon.webp"
          width={88}
          height={88}
          className="size-22 shrink-0"
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-7 items-center justify-between gap-2.5">
            <span className="truncate text-[26px] leading-none text-white [text-shadow:3px_3px_0px_#3F3F3F]">
              {t("Motd.Content.serverName")}
            </span>
            <div className="flex shrink-0 items-center gap-2.5 text-[26px] leading-none [text-shadow:3px_3px_0px_#2A2A2A]">
              <span>
                <span className="text-[#AAAAAA]">0</span>
                <span className="text-[#555555]">/</span>
                <span className="text-[#AAAAAA]">666</span>
              </span>
              <MinecraftPingCanvas bars={5} className="h-4.5 w-6" />
            </div>
          </div>
          <div className="h-15 overflow-hidden leading-7.5">{children}</div>
        </div>
      </div>
    </div>
  )
}

function NicknamePreview({ children }: PreviewProps) {
  return (
    <div className="relative flex h-107.5 w-full items-end justify-center overflow-hidden rounded-lg bg-black font-[Minecraft] select-none sm:h-115">
      <MinecraftBackgroundCanvas
        variant="world"
        imageSrc="/assets/backgrounds/minecraft_landscape.webp"
      />

      <div className="relative z-10 flex flex-col items-center">
        <div className="mb-2 inline-flex min-h-7 max-w-[90%] items-center justify-center bg-black/30 px-1.5 py-0 text-center">
          {children}
        </div>
        <MinecraftPixelImageCanvas
          src="/assets/minecraft_player.webp"
          width={290}
          height={400}
          className="-mb-46.25 h-100 w-72.5 drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)]"
        />
      </div>
    </div>
  )
}

function LorePreview({ children }: PreviewProps) {
  const t = useTranslations("FlectoneTools.ColorTextGenerator.Previews")

  return (
    <div className="relative flex h-107.5 w-full items-center justify-center overflow-hidden rounded-lg bg-black px-4 font-[Minecraft] select-none sm:h-115">
      <MinecraftBackgroundCanvas variant="world" dimAlpha={0.62} />

      <div className="relative z-10">
        <MinecraftTooltipFrame>
          <span className="text-xl leading-snug text-white [text-shadow:2px_2px_0px_#3F3F3F]">
            {t("Lore.Content.sword")}
          </span>
          <div className="min-h-6 leading-snug">{children}</div>
          <span className="mt-3 text-xl leading-snug text-[#AAAAAA] [text-shadow:2px_2px_0px_#2A2A2A]">
            {t("Lore.Content.mainHand")}:
          </span>
          <span className="pl-3 text-xl leading-snug text-[#00AA00] [text-shadow:2px_2px_0px_#002A00]">
            {t("Lore.Content.damage")}: 7
          </span>
          <span className="pl-3 text-xl leading-snug text-[#00AA00] [text-shadow:2px_2px_0px_#002A00]">
            {t("Lore.Content.attackSpeed")}: 1.6
          </span>
        </MinecraftTooltipFrame>
      </div>
    </div>
  )
}

function KickPreview({ children }: PreviewProps) {
  const t = useTranslations("FlectoneTools.ColorTextGenerator.Previews")

  return (
    <div className="relative flex h-107.5 w-full flex-col items-center justify-center overflow-hidden rounded-lg bg-black px-6 font-[Minecraft] select-none sm:h-115">
      <MinecraftBackgroundCanvas variant="dirt" />

      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center gap-5 text-center">
        <span className="text-xl text-[#AAAAAA] [text-shadow:2px_2px_0px_#2A2A2A]">
          {t("Kick.Content.connection")}
        </span>
        <div className="min-h-7 max-w-full">{children}</div>
        <MinecraftStoneButton className="mt-2 w-full max-w-100">
          {t("Kick.Content.back")}
        </MinecraftStoneButton>
      </div>
    </div>
  )
}

function TabPreview({ children }: PreviewProps) {
  const t = useTranslations("FlectoneTools.ColorTextGenerator.Previews")

  return (
    <div className="relative flex h-107.5 w-full items-center justify-center overflow-hidden rounded-lg bg-black px-4 font-[Minecraft] select-none sm:h-115">
      <MinecraftBackgroundCanvas
        variant="world"
        imageSrc="/assets/backgrounds/minecraft_taiga.webp"
        dimAlpha={0.28}
      />

      <div className="relative z-10 flex w-fit max-w-full min-w-0 flex-col items-center gap-3 overflow-hidden bg-black/60 px-3 py-3 sm:px-5">
        <div className="min-h-6 w-full text-center wrap-anywhere">
          {children}
        </div>

        <div className="flex w-full max-w-full min-w-0 flex-col gap-0.5">
          {TAB_PLAYERS.map((player) => (
            <div
              key={player.name}
              className="flex h-5 min-w-0 items-center justify-between gap-4 bg-white/12 pr-0.5 sm:gap-8"
            >
              <div className="flex h-full min-w-0 items-center">
                {player.namemcId ? (
                  <MinecraftPixelImageCanvas
                    src={`https://s.namemc.com/2d/skin/face.png?id=${player.namemcId}&scale=4`}
                    width={20}
                    height={20}
                    className="size-5 shrink-0"
                  />
                ) : (
                  <MiniMessageText
                    text={`<white><head:${player.name}></white>`}
                    interactive={false}
                    className="inline-flex size-5 shrink-0 items-center justify-center text-[20px] leading-none [image-rendering:pixelated]"
                  />
                )}
                <span className="mr-2 ml-0.5 h-full w-1.25 shrink-0 bg-[#82F582] [box-shadow:1.5px_1.5px_0_#244A24]" />
                <span className="-mt-0.75 truncate text-[20px] leading-none text-[#85CCF7] [text-shadow:2px_2px_0px_#212F38]">
                  {player.name}
                </span>
              </div>
              <MinecraftPingCanvas bars={5} />
            </div>
          ))}
        </div>

        <div className="mt-0.5 text-center text-xl leading-snug text-[#85CCF7] [text-shadow:2px_2px_0px_#212F38]">
          TPS <span className="text-white">20.0</span> •{" "}
          {t("Tab.Content.online")}:{" "}
          <span className="text-white">{TAB_PLAYERS.length}</span>
        </div>
      </div>
    </div>
  )
}

type PreviewMode =
  "Chat" | "Sign" | "Book" | "Motd" | "Nickname" | "Lore" | "Kick" | "Tab"

const PREVIEW_MODES: PreviewMode[] = [
  "Chat",
  "Sign",
  "Book",
  "Motd",
  "Nickname",
  "Lore",
  "Kick",
  "Tab",
]

const TEXT_SHADOW = "[text-shadow:2px_2px_0px_rgba(0,0,0,0.65)]"

const CHAT_CLICK_ACTIONS = [
  "run_command",
  "suggest_command",
  "open_url",
  "copy_to_clipboard",
  "custom",
] as const

const PREVIEW_CONFIG: Record<
  PreviewMode,
  {
    Component: ComponentType<{ children: ReactNode }>
    textClassName: string
    icon: string
    capabilities: PreviewCapabilities
  }
> = {
  Chat: {
    Component: ChatPreview,
    textClassName: `font-[Minecraft] text-xl leading-[1.2] break-words whitespace-pre-wrap text-white ${TEXT_SHADOW}`,
    icon: "/assets/sprites/paper.png",
    capabilities: {
      hover: true,
      click: true,
      allowedClickActions: CHAT_CLICK_ACTIONS,
      insert: true,
      scoreNbtSelector: true,
    },
  },
  Sign: {
    Component: SignPreview,
    textClassName:
      "block w-full text-center font-[Minecraft] text-[28px] leading-[32px] whitespace-pre text-black",
    icon: "/assets/sprites/oak_sign.png",
    capabilities: {
      hover: false,
      click: false,
      insert: false,
      scoreNbtSelector: true,
    },
  },
  Book: {
    Component: BookPreview,
    textClassName:
      "block w-full font-[Minecraft] text-[16px] leading-[19px] whitespace-pre text-black",
    icon: "/assets/sprites/writable_book.png",
    capabilities: {
      hover: false,
      click: false,
      insert: false,
      scoreNbtSelector: true,
    },
  },
  Motd: {
    Component: MotdPreview,
    textClassName:
      "block w-full font-[Minecraft] text-[26px] leading-[30px] break-words whitespace-pre-wrap text-[#808080] [text-shadow:3px_3px_0px_rgba(0,0,0,0.65)]",
    icon: "/assets/sprites/ping_5.png",
    capabilities: {
      hover: false,
      click: false,
      insert: false,
      scoreNbtSelector: false,
    },
  },
  Nickname: {
    Component: NicknamePreview,
    textClassName: `block -mt-[2px] font-[Minecraft] text-[26px] leading-[28px] whitespace-pre-wrap text-white ${TEXT_SHADOW}`,
    icon: "/assets/sprites/name_tag.png",
    capabilities: {
      hover: false,
      click: false,
      insert: false,
      scoreNbtSelector: false,
    },
  },
  Lore: {
    Component: LorePreview,
    textClassName: `block font-[Minecraft] text-xl leading-snug break-words whitespace-pre-wrap text-[#AA00AA] italic ${TEXT_SHADOW}`,
    icon: "/assets/sprites/diamond_sword.png",
    capabilities: {
      hover: false,
      click: false,
      insert: false,
      scoreNbtSelector: false,
    },
  },
  Kick: {
    Component: KickPreview,
    textClassName: `block text-center font-[Minecraft] text-xl leading-snug break-words whitespace-pre-wrap text-white ${TEXT_SHADOW}`,
    icon: "/assets/sprites/barrier.png",
    capabilities: {
      hover: true,
      click: false,
      insert: false,
      scoreNbtSelector: false,
    },
  },
  Tab: {
    Component: TabPreview,
    textClassName: `block text-center font-[Minecraft] text-xl leading-snug break-words whitespace-pre-wrap text-white ${TEXT_SHADOW}`,
    icon: "/assets/sprites/filled_map.png",
    capabilities: {
      hover: false,
      click: false,
      insert: false,
      scoreNbtSelector: false,
    },
  },
}

export {
  TabPreview,
  ChatPreview,
  SignPreview,
  BookPreview,
  MotdPreview,
  NicknamePreview,
  LorePreview,
  KickPreview,
  PREVIEW_MODES,
  PREVIEW_CONFIG,
}
export type { PreviewMode }
