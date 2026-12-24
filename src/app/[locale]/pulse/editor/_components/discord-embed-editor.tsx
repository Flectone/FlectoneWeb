"use client"

import { Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import type { JsonRecord } from "../_lib/bundle-types"
import { isPlainObject } from "../_lib/config-adapters"
import { useEditorI18n } from "../_lib/editor-i18n"
import type { DiscordEmbedConfig } from "../_lib/types"
import {
  EditorCheckbox,
  EditorColorPicker,
  ToggleRow,
} from "./smart-widgets"

export function parseDiscordChannelEmbed(raw: unknown): DiscordEmbedConfig {
  const obj = isPlainObject(raw) ? raw : {}
  const emb = isPlainObject(obj.embed) ? obj.embed : null
  const author = emb && isPlainObject(emb.author) ? emb.author : {}
  const footer = emb && isPlainObject(emb.footer) ? emb.footer : {}
  const rawFields = emb && Array.isArray(emb.fields) ? emb.fields : []

  return {
    content: String(obj.content ?? ""),
    webhookName: String(obj.webhook_name ?? ""),
    webhookAvatar: String(obj.webhook_avatar ?? ""),
    embedEnabled: Boolean(emb),
    color: String(emb?.color ?? "#6BB6FF"),
    title: String(emb?.title ?? ""),
    url: String(emb?.url ?? ""),
    description: String(emb?.description ?? ""),
    authorName: String(author.name ?? ""),
    authorUrl: String(author.url ?? ""),
    authorIconUrl: String(author.icon_url ?? ""),
    thumbnail: String(emb?.thumbnail ?? ""),
    image: String(emb?.image ?? ""),
    footerText: String(footer.text ?? ""),
    footerIconUrl: String(footer.icon_url ?? ""),
    timestamp: Boolean(emb?.timestamp ?? false),
    fields: rawFields.filter(isPlainObject).map((f) => ({
      name: String(f.name ?? ""),
      value: String(f.value ?? ""),
      inline: Boolean(f.inline ?? false),
    })),
  }
}

export function DiscordChannelEmbedEditor({
  value,
  rawObj,
  onUpdateNode,
}: {
  value: DiscordEmbedConfig
  rawObj: JsonRecord
  onUpdateNode: (nextNode: JsonRecord) => void
}) {
  const { t } = useEditorI18n()
  const updateRoot = (key: string, val: unknown) => {
    const next = { ...rawObj }
    if (val === "" || val === undefined) {
      delete next[key]
    } else {
      next[key] = val
    }
    onUpdateNode(next)
  }

  const updateEmbed = (updater: (prevEmbed: JsonRecord) => JsonRecord) => {
    const prevEmbed = isPlainObject(rawObj.embed)
      ? ({ ...rawObj.embed } as JsonRecord)
      : {}
    onUpdateNode({
      ...rawObj,
      embed: updater(prevEmbed),
    })
  }

  const toggleEmbed = (enabled: boolean) => {
    if (enabled) {
      onUpdateNode({
        ...rawObj,
        embed: {
          color: "#6BB6FF",
          title: t("discordEmbedEditor.serverMessage"),
          description: "**<player>**: <message>",
          timestamp: true,
        },
      })
    } else {
      const next = { ...rawObj }
      delete next.embed
      onUpdateNode(next)
    }
  }

  const setEmbedStr = (key: string, val: string) =>
    updateEmbed((prev) => {
      const copy = { ...prev }
      if (!val) delete copy[key]
      else copy[key] = val
      return copy
    })

  const setEmbedSubStr = (section: "author" | "footer", key: string, val: string) =>
    updateEmbed((prev) => {
      const sub = isPlainObject(prev[section]) ? { ...prev[section] } : {}
      if (!val) delete sub[key]
      else sub[key] = val
      const copy = { ...prev }
      if (Object.keys(sub).length === 0) delete copy[section]
      else copy[section] = sub
      return copy
    })

  return (
    <div className="space-y-4">
      <Field>
        <FieldLabel>{t("common.messageText")}</FieldLabel>
        <Textarea
          rows={2}
          value={value.content}
          onChange={(e) => updateRoot("content", e.target.value)}
          placeholder={t("discordEmbedEditor.orLeaveBlankForEmbed")}
          className="font-mono text-sm"
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel>{t("discordEmbedEditor.webhookName")}</FieldLabel>
          <Input
            value={value.webhookName}
            onChange={(e) => updateRoot("webhook_name", e.target.value)}
            placeholder={t("discordEmbedEditor.orFlectonepulse")}
            className="font-mono text-sm"
          />
        </Field>
        <Field>
          <FieldLabel>{t("discordEmbedEditor.webhookAvatar")}</FieldLabel>
          <div className="flex items-center gap-1.5">
            <Input
              value={value.webhookAvatar ?? ""}
              onChange={(e) => updateRoot("webhook_avatar", e.target.value)}
              placeholder={t("discordEmbedEditor.orUrl")}
              className="font-mono text-sm"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => updateRoot("webhook_avatar", "<avatar>")}
            >
              &lt;avatar&gt;
            </Button>
          </div>
        </Field>
      </div>

      <ToggleRow
        label={t("discordEmbedEditor.embedCard")}
        checked={Boolean(value.embedEnabled)}
        onCheckedChange={toggleEmbed}
      >
        <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
          <Field>
            <FieldLabel>{t("common.title")}</FieldLabel>
            <Input
              value={value.title}
              onChange={(e) => setEmbedStr("title", e.target.value)}
              placeholder={t("discordEmbedEditor.embedTitle")}
            />
          </Field>
          <Field>
            <FieldLabel>{t("discordEmbedEditor.accentColor")}</FieldLabel>
            <EditorColorPicker
              ariaLabel={t("discordEmbedEditor.pickEmbedAccentColor")}
              value={value.color.startsWith("#") ? value.color : "#6BB6FF"}
              onChange={(nextHex) => setEmbedStr("color", nextHex)}
            />
          </Field>
        </div>

        <Field>
          <FieldLabel>{t("common.description")}</FieldLabel>
          <Textarea
            rows={3}
            value={value.description}
            onChange={(e) => setEmbedStr("description", e.target.value)}
            placeholder={t("discordEmbedEditor.said")}
            className="font-mono text-sm"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel>{t("discordEmbedEditor.author")}</FieldLabel>
            <Input
              value={value.authorName}
              onChange={(e) => setEmbedSubStr("author", "name", e.target.value)}
              placeholder="<player>"
            />
          </Field>
          <Field>
            <FieldLabel>{t("discordEmbedEditor.authorIcon")}</FieldLabel>
            <Input
              value={value.authorIconUrl ?? ""}
              onChange={(e) =>
                setEmbedSubStr("author", "icon_url", e.target.value)
              }
              placeholder={t("discordEmbedEditor.orUrl")}
              className="font-mono text-sm"
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field>
            <FieldLabel>{t("discordEmbedEditor.titleUrl")}</FieldLabel>
            <Input
              value={value.url ?? ""}
              onChange={(e) => setEmbedStr("url", e.target.value)}
              placeholder="https://flectone.net"
              className="font-mono text-sm"
            />
          </Field>
          <Field>
            <FieldLabel>{t("discordEmbedEditor.thumbnail")}</FieldLabel>
            <Input
              value={value.thumbnail ?? ""}
              onChange={(e) => setEmbedStr("thumbnail", e.target.value)}
              placeholder={t("discordEmbedEditor.orUrl")}
              className="font-mono text-sm"
            />
          </Field>
          <Field>
            <FieldLabel>{t("discordEmbedEditor.image")}</FieldLabel>
            <Input
              value={value.image ?? ""}
              onChange={(e) => setEmbedStr("image", e.target.value)}
              placeholder="https://example.com/image.png"
              className="font-mono text-sm"
            />
          </Field>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <FieldLabel>
              {t("discordEmbedEditor.embedFields", { fieldsCount: value.fields.length })}
            </FieldLabel>
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={() =>
                updateEmbed((prev) => ({
                  ...prev,
                  fields: [
                    ...value.fields,
                    { name: t("discordEmbedEditor.player"), value: "<player>", inline: true },
                  ],
                }))
              }
            >
              <Plus className="size-3.5" />
              {t("discordEmbedEditor.field")}
            </Button>
          </div>
          {value.fields.map((field, idx) => (
            <div
              key={idx}
              className="space-y-2 rounded-lg border border-border/60 p-3"
            >
              <div className="grid gap-2 sm:grid-cols-2">
                <Input
                  value={field.name}
                  placeholder={t("discordEmbedEditor.fieldName")}
                  onChange={(e) => {
                    const copy = [...value.fields]
                    copy[idx] = { ...field, name: e.target.value }
                    updateEmbed((prev) => ({ ...prev, fields: copy }))
                  }}
                />
                <Input
                  value={field.value}
                  placeholder={t("discordEmbedEditor.fieldValue")}
                  onChange={(e) => {
                    const copy = [...value.fields]
                    copy[idx] = { ...field, value: e.target.value }
                    updateEmbed((prev) => ({ ...prev, fields: copy }))
                  }}
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <EditorCheckbox
                  label={t("discordEmbedEditor.inline")}
                  checked={field.inline}
                  onCheckedChange={(c) => {
                    const copy = [...value.fields]
                    copy[idx] = { ...field, inline: c }
                    updateEmbed((prev) => ({ ...prev, fields: copy }))
                  }}
                />
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  aria-label={t("discordEmbedEditor.deleteField")}
                  onClick={() => {
                    const nextFields = value.fields.filter((_, i) => i !== idx)
                    updateEmbed((prev) => {
                      const copy = { ...prev }
                      if (nextFields.length === 0) delete copy.fields
                      else copy.fields = nextFields
                      return copy
                    })
                  }}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel>Footer</FieldLabel>
            <Input
              value={value.footerText}
              onChange={(e) => setEmbedSubStr("footer", "text", e.target.value)}
              placeholder="FlectonePulse"
            />
          </Field>
          <Field>
            <FieldLabel>{t("discordEmbedEditor.footerIcon")}</FieldLabel>
            <Input
              value={value.footerIconUrl ?? ""}
              onChange={(e) =>
                setEmbedSubStr("footer", "icon_url", e.target.value)
              }
              placeholder="https://example.com/icon.png"
              className="font-mono text-sm"
            />
          </Field>
        </div>

        <EditorCheckbox
          label={t("discordEmbedEditor.showTimestamp")}
          checked={value.timestamp}
          onCheckedChange={(c) =>
            updateEmbed((prev) => ({ ...prev, timestamp: c }))
          }
        />
      </ToggleRow>
    </div>
  )
}
