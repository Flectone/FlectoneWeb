import MinecraftChat from "@/components/assets/minecraft-chat"
import MinecraftTab from "@/components/assets/minecraft-tab"
import { useTranslations } from "next-intl"
import { ReactNode } from "react"

interface PreviewProps {
  children: ReactNode
}

function TabPreview({ children }: PreviewProps) {
  return (
    <div className="flex h-70 items-center justify-center overflow-hidden rounded-lg bg-[url('/assets/backgrounds/minecraft_taiga.webp')] bg-cover bg-center">
      <MinecraftTab
        tabText={
          <div className="flex items-start gap-1">
            <div className="flex items-center gap-1">{children}</div>
          </div>
        }
      />
    </div>
  )
}

function ChatPreview({ children }: PreviewProps) {
  return (
    <div className="h-70 overflow-hidden rounded-lg bg-[url('/assets/backgrounds/minecraft_taiga.webp')] bg-cover bg-center">
      <MinecraftChat
        addString={
          <div className="flex items-end gap-1">
            <div className="flex h-3.5 items-center gap-1">
              <p className="text-[#ABD5E3]! [text-shadow:1.2px_1.2px_0px_#212F38]">
                MISQZY:
              </p>
              <p className="text-white! [text-shadow:1.2px_1.2px_0px_#252525]">
                {children}
              </p>
            </div>
          </div>
        }
      />
    </div>
  )
}

function SignPreview({ children }: PreviewProps) {
  return (
    <div className="relative flex h-70 w-full items-center justify-center overflow-hidden rounded-lg bg-black">
      <img
        src="/assets/backgrounds/minecraft_taiga.webp"
        className="absolute inset-0 h-full w-full object-cover opacity-40"
      />
      <div className="relative z-10 flex h-24 w-48 items-start justify-center">
        <img src="/assets/containers/sign.webp" className="absolute -z-1" />
        {children}
      </div>
    </div>
  )
}

function BookPreview({ children }: PreviewProps) {
  return (
    <div className="relative flex h-70 w-full items-center justify-center overflow-hidden rounded-lg bg-black">
      <img
        src="/assets/backgrounds/minecraft_taiga.webp"
        className="absolute inset-0 h-full w-full object-cover opacity-40"
      />
      <div className="relative z-10 flex h-59 w-48 items-start justify-start">
        <img
          src="/assets/containers/book.webp"
          className="absolute -z-1 w-48"
        />
        {children}
      </div>
    </div>
  )
}

function MotdPreview({ children }: PreviewProps) {
  const t = useTranslations("FlectoneTools.ColorTextGenerator.Previews")
  return (
    <div className="as relative flex h-70 w-full items-center justify-center overflow-hidden rounded-lg bg-black p-6 font-[Minecraft]">
      <img
        src="/assets/backgrounds/minecraft_dirt.webp"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="z-10 flex w-full items-center bg-black/60 p-1">
        <div className="flex h-full w-10 shrink-0 items-center">
          <img
            src="/assets/minecraft_server_icon.webp"
            className="w-full"
            alt=""
          />
        </div>
        <div className="flex h-full w-full flex-col justify-center gap-1 px-1 text-[1em]">
          <div className="flex w-full items-center justify-between">
            <p className="leading-3 text-white!">
              {t("Motd.Content.serverName")}
            </p>
            <p className="leading-3 text-white/50!">0/6</p>
          </div>
          <div className="justify start flex h-6 flex-col leading-3">
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}

function NicknamePreview({ children }: PreviewProps) {
  return (
    <div className="relative flex h-70 w-full items-center justify-center overflow-hidden rounded-lg bg-black">
      <img
        src="/assets/backgrounds/minecraft_taiga.webp"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="relative z-10 flex items-center justify-center bg-black/50 px-1 text-[2em]">
        {children}
        <img
          className="absolute top-10 max-w-45"
          src="/assets/minecraft_player.webp"
        />
      </div>
    </div>
  )
}

function LorePreview({ children }: PreviewProps) {
  const t = useTranslations("FlectoneTools.ColorTextGenerator.Previews")
  return (
    <div className="relative h-70 w-full overflow-hidden rounded-lg bg-black">
      <img
        src="/assets/backgrounds/minecraft_taiga.webp"
        className="absolute inset-0 h-full w-full object-cover opacity-50"
      />
      <div className="relative z-10 flex h-full w-full items-center justify-center">
        <div
          className="flex flex-col gap-0.5 rounded border border-[#2d0a63] bg-[#100010]/95 px-3 py-2"
          style={{ boxShadow: "0 0 8px #2d0a6380" }}
        >
          <span
            style={{
              fontFamily: "Minecraft, monospace",
              fontSize: "1em",
              color: "#FFFFFF",
            }}
          >
            {t("Lore.Content.sword")}
          </span>
          <div className="my-1 h-px w-full bg-[#2d0a63]" />
          {children}
          <span
            style={{
              fontFamily: "Minecraft, monospace",
              fontSize: "11px",
              color: "#AAAAAA",
            }}
          >
            {t("Lore.Content.mainHand")}:
          </span>
          <span
            style={{
              fontFamily: "Minecraft, monospace",
              fontSize: "11px",
              color: "#AAAAAA",
            }}
          >
            7 {t("Lore.Content.damage")}
          </span>
        </div>
      </div>
    </div>
  )
}

function KickPreview({ children }: PreviewProps) {
  const t = useTranslations("FlectoneTools.ColorTextGenerator.Previews")
  return (
    <div className="relative h-70 w-full overflow-hidden rounded-lg font-[Minecraft]">
      <img
        src="/assets/backgrounds/minecraft_dirt.webp"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="relative z-10 flex h-full w-full flex-col items-center justify-center gap-4 px-8 text-center">
        <span className="leading-[1em] text-white/50 [text-shadow:2px_2px_0px_#212121]">
          {t("Kick.Content.connection")}
        </span>
        {children}

        <div className="border border-black">
          <div className="border bg-[#858585] px-6 py-0.5 text-white shadow-[inset_-2px_-4px_0px_1px_rgba(0,0,0,0.1)] [text-shadow:2px_2px_0px_#505050]">
            {t("Kick.Content.back")}
          </div>
        </div>
      </div>
    </div>
  )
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
}
