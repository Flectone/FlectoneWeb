"use client"

import { useRef, useState } from "react"
import { Plus, Trash2, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { toast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"
import { MinecraftBackgroundCanvas } from "@/app/[locale]/tools/(tools)/color-text-generator/_components/minecraft-canvas"
import {
  getAtPath,
  sanitizeConfigKey,
  setAtSegments,
} from "../../_lib/bundle-diff"
import type { JsonRecord, PulseConfigBundle } from "../../_lib/bundle-types"
import { isPlainObject } from "../../_lib/config-adapters"
import { useEditorI18n } from "../../_lib/editor-i18n"
import { resolveSessionTexture } from "../../_lib/minimessage-helper"
import { EditorSelect } from "../editor-select"
import { LiveMinecraftSurfacePreview } from "../minecraft-previews"
import {
  ModulePageHeader,
  ModuleWorkspace,
  readPngFileAsDataUri,
  useEditorMedia,
} from "../module-header"
import { PREVIEW_BG } from "../previews/preview-shared"
import {
  CreateEntityDialog,
  EditorCheckbox,
  InlineModulePermission,
  InspectorSection,
  LocaleSwitcher,
  MiniMessageField,
} from "../smart-widgets"

const SAMPLE_HEADS = ["TheFaser", "Notch", "jeb_"] as const

const SAMPLE_SPRITES = [
  "blocks:block/diamond_block",
  "blocks:block/emerald_block",
  "blocks:block/gold_block",
  "blocks:block/redstone_block",
  "items:item/netherite_sword",
  "items:item/golden_apple",
  "items:item/ender_pearl",
  "items:item/totem_of_undying",
] as const

export function BundleObjectStudio({
  bundle,
  fcolors,
  onUpdateBundle,
}: {
  bundle: PulseConfigBundle
  fcolors: Record<string, string>
  onUpdateBundle: (updater: (prev: PulseConfigBundle) => PulseConfigBundle) => void
}) {
  const { defaultConfigLang, t } = useEditorI18n()
  const { mediaRevision, uploadImage } = useEditorMedia()
  const [lang, setLang] = useState<string>(defaultConfigLang)
  const [tab, setTab] = useState<"head" | "sprite" | "texture">("head")
  const [selectedTexKey, setSelectedTexKey] = useState<string>("")
  const [addingTexture, setAddingTexture] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const uploadTargetKeyRef = useRef<string | null>(null)

  void mediaRevision

  const objRaw = getAtPath(bundle.message, "format.object")
  const objCfg: JsonRecord = isPlainObject(objRaw) ? objRaw : {}
  const enabled = Boolean(objCfg.enable ?? true)

  const headCfg: JsonRecord = isPlainObject(objCfg.player_head_tag)
    ? (objCfg.player_head_tag as JsonRecord)
    : {}
  const spriteCfg: JsonRecord = isPlainObject(objCfg.sprite_tag)
    ? (objCfg.sprite_tag as JsonRecord)
    : {}
  const texCfg: JsonRecord = isPlainObject(objCfg.texture_tag)
    ? (objCfg.texture_tag as JsonRecord)
    : {}

  const headEnabled = Boolean(headCfg.enable ?? true)
  const headExtraSpace = Boolean(headCfg.need_extra_space ?? true)
  const hideInvisibleHead = Boolean(headCfg.hide_invisible_player_head ?? false)

  const spriteEnabled = Boolean(spriteCfg.enable ?? true)
  const spriteExtraSpace = Boolean(spriteCfg.need_extra_space ?? true)

  const texEnabled = Boolean(texCfg.enable ?? true)
  const texExtraSpace = Boolean(texCfg.need_extra_space ?? false)
  const mineskinKey = String(texCfg.mineskin_api_key ?? "")

  const texValuesRaw = isPlainObject(texCfg.values)
    ? (texCfg.values as JsonRecord)
    : {}
  const texEntries = Object.entries(texValuesRaw).map(([k, v]) => [
    k,
    String(v ?? ""),
  ] as const)

  const activeTexKey =
    selectedTexKey && selectedTexKey in texValuesRaw
      ? selectedTexKey
      : (texEntries.find(([, file]) => Boolean(resolveSessionTexture(file)))?.[0] ??
          texEntries[0]?.[0] ??
          "")
  const activeTexFile = activeTexKey ? String(texValuesRaw[activeTexKey] ?? "") : ""
  const activeTexResolved = activeTexFile
    ? resolveSessionTexture(activeTexFile)
    : null

  const defaultSymbol = String(
    getAtPath(
      bundle.localizations[lang],
      "message.format.object.default_symbol"
    ) ?? ""
  )

  const updateObj = (segs: string[], val: unknown) => {
    onUpdateBundle((prev) => ({
      ...prev,
      message: setAtSegments(prev.message, ["format", "object", ...segs], val),
    }))
  }

  const openPngPicker = (existingKey?: string) => {
    uploadTargetKeyRef.current = existingKey ?? null
    fileInputRef.current?.click()
  }

  const handleFileChange = (file: File | undefined) => {
    const targetKey = uploadTargetKeyRef.current
    uploadTargetKeyRef.current = null
    if (!file) return

    void readPngFileAsDataUri(file, {
      multipleOf: 8,
      maxWidth: 256,
      maxHeight: 256,
    }).then((loaded) => {
      if (!loaded.ok) {
        toast.add({
          type: "error",
          description:
            loaded.error === "too_large"
              ? t("statusStudio.textureTooLarge")
              : loaded.error === "multiple_of"
                ? t("statusStudio.textureMustBeMultipleOf8")
                : t("statusStudio.pngOnlyError"),
        })
        return
      }

      uploadImage(loaded.fileName, loaded.dataUri)
      const nextKey =
        targetKey ?? sanitizeConfigKey(loaded.fileName.replace(/\.png$/i, ""))
      if (!nextKey) return

      updateObj(["texture_tag", "values", nextKey], loaded.fileName)
      setSelectedTexKey(nextKey)
      setTab("texture")
    })
  }

  const headPreviewText = (() => {
    const sep = headExtraSpace ? " " : ""
    if (!headEnabled) {
      return defaultSymbol ? [defaultSymbol, defaultSymbol, defaultSymbol].join(sep) : " "
    }
    return SAMPLE_HEADS.map((name) => `<white><head:${name}></white>`).join(sep)
  })()

  const spritePreviewText = (() => {
    const sep = spriteExtraSpace ? " " : ""
    if (!spriteEnabled) {
      return defaultSymbol
        ? Array.from({ length: 4 }, () => defaultSymbol).join(sep)
        : " "
    }
    return SAMPLE_SPRITES.map((s) => `<white><sprite:${s}></white>`).join(sep)
  })()

  const previewElement =
    tab === "head" ? (
      <LiveMinecraftSurfacePreview
        rawText={headPreviewText}
        destination={{ type: "CHAT" }}
        fcolors={fcolors}
        bundle={bundle}
        lang={lang}
      />
    ) : tab === "sprite" ? (
      <LiveMinecraftSurfacePreview
        rawText={spritePreviewText}
        destination={{ type: "CHAT" }}
        fcolors={fcolors}
        bundle={bundle}
        lang={lang}
      />
    ) : texEnabled && activeTexKey && activeTexResolved ? (
      <LiveMinecraftSurfacePreview
        rawText={`<texture:${activeTexKey}>`}
        destination={{ type: "CHAT" }}
        fcolors={fcolors}
        bundle={bundle}
        lang={lang}
      />
    ) : (
      <div className="relative flex min-h-[340px] w-full flex-col items-center justify-center overflow-hidden rounded-lg bg-black px-4 py-6 ring-1 ring-foreground/10 select-none sm:min-h-[380px]">
        <MinecraftBackgroundCanvas
          variant="world"
          imageSrc={PREVIEW_BG}
          dimAlpha={0.78}
        />
        <div className="relative z-10 flex flex-col items-center gap-3">
          {texEnabled ? (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => openPngPicker(activeTexKey || undefined)}
            >
              <Upload className="size-4" />
              {t("statusStudio.uploadPng")}
            </Button>
          ) : defaultSymbol ? (
            <div className="rounded bg-black/55 px-3 py-1.5 font-[Minecraft] text-base text-white">
              {defaultSymbol}
            </div>
          ) : null}
        </div>
      </div>
    )

  return (
    <ModuleWorkspace
      header={
        <ModulePageHeader
          title={t("objectStudio.title")}
          docsHref="/pulse/docs/message/format/object"
          description={t("objectStudio.description")}
          enabled={enabled}
          onToggleEnabled={(c) => updateObj(["enable"], c)}
        />
      }
      previewTabs={[
        { id: "head", label: t("smartModuleView.objectHeadTab") },
        { id: "sprite", label: t("smartModuleView.objectSpriteTab") },
        { id: "texture", label: t("smartModuleView.objectTextureTab") },
      ]}
      activePreviewTab={tab}
      onSelectPreviewTab={(id) => setTab(id as "head" | "sprite" | "texture")}
      previewAction={
        <LocaleSwitcher
          value={lang}
          onChange={setLang}
          availableLocales={Object.keys(bundle.localizations)}
        />
      }
      preview={previewElement}
      previewFooter={
        <div className="space-y-3">
          {tab === "texture" && texEntries.length > 1 && (
            <EditorSelect
              ariaLabel={t("objectStudio.selectTexture")}
              value={activeTexKey}
              options={texEntries.map(([k, file]) => ({
                value: k,
                label: file ? `<texture:${k}> (${file})` : `<texture:${k}>`,
              }))}
              onChange={(v) => setSelectedTexKey(v)}
            />
          )}
          <MiniMessageField
            label={t("objectStudio.defaultSymbol")}
            rows={1}
            singleLine
            value={defaultSymbol}
            onChange={(next) =>
              onUpdateBundle((prev) => ({
                ...prev,
                localizations: {
                  ...prev.localizations,
                  [lang]: setAtSegments(
                    prev.localizations[lang],
                    ["message", "format", "object", "default_symbol"],
                    next
                  ),
                },
              }))
            }
          />
        </div>
      }
      inspector={
        <>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ""
              handleFileChange(file)
            }}
          />

          <InspectorSection
            title={t("smartModuleView.objectHeadTab")}
            checked={headEnabled}
            onCheckedChange={(c) => updateObj(["player_head_tag", "enable"], c)}
          >
            <EditorCheckbox
              label={t("objectStudio.extraSpace")}
              checked={headExtraSpace}
              onCheckedChange={(c) =>
                updateObj(["player_head_tag", "need_extra_space"], c)
              }
            />
            <EditorCheckbox
              label={t("objectStudio.hideInvisibleHead")}
              checked={hideInvisibleHead}
              onCheckedChange={(c) =>
                updateObj(["player_head_tag", "hide_invisible_player_head"], c)
              }
            />
          </InspectorSection>

          <InspectorSection
            title={t("smartModuleView.objectSpriteTab")}
            checked={spriteEnabled}
            onCheckedChange={(c) => updateObj(["sprite_tag", "enable"], c)}
          >
            <EditorCheckbox
              label={t("objectStudio.extraSpace")}
              checked={spriteExtraSpace}
              onCheckedChange={(c) =>
                updateObj(["sprite_tag", "need_extra_space"], c)
              }
            />
          </InspectorSection>

          <InspectorSection
            title={t("objectStudio.texturesSection")}
            checked={texEnabled}
            onCheckedChange={(c) => updateObj(["texture_tag", "enable"], c)}
          >
            <EditorCheckbox
              label={t("objectStudio.extraSpace")}
              checked={texExtraSpace}
              onCheckedChange={(c) =>
                updateObj(["texture_tag", "need_extra_space"], c)
              }
            />

            <Field>
              <FieldLabel>MineSkin API Key</FieldLabel>
              <Input
                type="password"
                value={mineskinKey}
                placeholder="ms_..."
                onChange={(e) =>
                  updateObj(["texture_tag", "mineskin_api_key"], e.target.value)
                }
                className="font-mono text-sm"
              />
            </Field>

            {texEntries.length > 0 && (
              <div className="space-y-2.5 pt-1">
                {texEntries.map(([entryKey, fileName]) => {
                  const isActive = tab === "texture" && entryKey === activeTexKey
                  return (
                    <div
                      key={entryKey}
                      className={cn(
                        "space-y-1.5 rounded-md border p-2.5 transition-colors",
                        isActive
                          ? "border-primary/50 bg-primary/[0.04]"
                          : "border-border/60 bg-background/40"
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTexKey(entryKey)
                          setTab("texture")
                        }}
                        className="block max-w-full cursor-pointer truncate font-mono text-xs font-medium text-primary hover:underline"
                      >
                        {`<texture:${entryKey}>`}
                      </button>
                      <div className="flex items-center gap-1.5">
                        <Input
                          value={fileName}
                          placeholder="logo.png"
                          onChange={(e) =>
                            updateObj(
                              ["texture_tag", "values", entryKey],
                              e.target.value
                            )
                          }
                          className="h-8 font-mono text-xs"
                        />
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="outline"
                          className="size-8 shrink-0"
                          aria-label={t("statusStudio.uploadPng")}
                          onClick={() => openPngPicker(entryKey)}
                        >
                          <Upload className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          className="size-8 shrink-0 text-muted-foreground hover:text-destructive"
                          aria-label={t("smartModuleView.remove2", { entryKey })}
                          onClick={() =>
                            updateObj(
                              ["texture_tag", "values", entryKey],
                              undefined
                            )
                          }
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            <div className="flex flex-col gap-2 pt-1">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="w-full"
                onClick={() => openPngPicker()}
              >
                <Upload className="size-4" />
                {t("statusStudio.uploadPng")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="w-full text-muted-foreground hover:text-foreground"
                onClick={() => setAddingTexture(true)}
              >
                <Plus className="size-4" />
                {t("objectStudio.addByFilename")}
              </Button>
            </div>
          </InspectorSection>

          <InspectorSection title={t("common.permissions")}>
            <InlineModulePermission
              bundle={bundle}
              path="message.format.object"
              label={t("common.moduleAccess")}
              onUpdateBundle={onUpdateBundle}
            />
          </InspectorSection>
        </>
      }
    >
      <CreateEntityDialog
        open={addingTexture}
        onOpenChange={setAddingTexture}
        title={t("objectStudio.addTextureTitle")}
        description={t("objectStudio.addTextureDesc")}
        fields={[
          {
            key: "tag",
            label: t("objectStudio.tagNameLabel"),
            placeholder: "logo",
            mono: true,
          },
          {
            key: "file",
            label: t("objectStudio.fileNameLabel"),
            placeholder: "logo.png",
            mono: true,
          },
        ]}
        onSubmit={(vals) => {
          const cleanKey = sanitizeConfigKey(vals.tag ?? "")
          if (!cleanKey) return false
          updateObj(
            ["texture_tag", "values", cleanKey],
            (vals.file ?? "").trim()
          )
          setSelectedTexKey(cleanKey)
          setTab("texture")
          return true
        }}
      />
      {null}
    </ModuleWorkspace>
  )
}
