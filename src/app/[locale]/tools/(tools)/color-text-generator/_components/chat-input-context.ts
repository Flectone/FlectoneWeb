"use client"

import { createContext, useContext } from "react"

export interface ChatInputContextValue {
  setChatInput: (text: string) => void
  appendChatInput: (text: string) => void
}

export const ChatInputContext = createContext<ChatInputContextValue | null>(
  null
)

export function useChatInput() {
  return useContext(ChatInputContext)
}
