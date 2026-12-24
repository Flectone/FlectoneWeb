"use client"

import React from "react"
import { useTranslations } from "next-intl"
import { Maximize2 } from "lucide-react"
import { ColorList } from "@/components/features/color-list"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Field, FieldContent, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Slider } from "@/components/ui/slider"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { RectLayer } from "../_lib/editor-types"
import { toSingleValue, TransformSection } from "./inspector-shared"

export function RectInspectorTabs({
  layer,
  canvasWidth,
  canvasHeight,
  onChange,
  onAlign,
}: {
  layer: RectLayer
  canvasWidth: number
  canvasHeight: number
  onChange: (patch: Partial<RectLayer>) => void
  onAlign: (
    alignment: "left" | "centerH" | "right" | "top" | "centerV" | "bottom"
  ) => void
}) {
  const t = useTranslations("FlectoneTools.PrefixGenerator")

  return (
    <Tabs defaultValue="main" className="gap-0">
      <div className="border-b px-3 py-2">
        <TabsList className="h-8 w-full">
          <TabsTrigger value="main" className="text-xs">
            {t("Inspector.tabs.style")}
          </TabsTrigger>
          <TabsTrigger value="layer" className="text-xs">
            {t("Inspector.tabs.layer")}
          </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent
        value="main"
        className="flex max-h-[430px] flex-col gap-3 overflow-y-auto p-3 text-xs"
      >
        <Field>
          <FieldLabel className="flex justify-between text-[11px]">
            <span>{t("Inspector.cornerCut")}</span>
            <span className="font-mono">{layer.cornerCut}px</span>
          </FieldLabel>
          <FieldContent>
            <Slider
              value={[layer.cornerCut]}
              min={0}
              max={6}
              step={1}
              onValueChange={(v) => onChange({ cornerCut: toSingleValue(v) })}
            />
          </FieldContent>
        </Field>

        <div className="flex flex-col gap-2 rounded-lg bg-muted-card p-2.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="rect-fill-toggle"
              className="cursor-pointer font-medium"
            >
              {t("Inspector.fill")}
            </label>
            <Switch
              id="rect-fill-toggle"
              size="sm"
              checked={layer.fillEnabled}
              onCheckedChange={(checked) =>
                onChange({ fillEnabled: Boolean(checked) })
              }
            />
          </div>

          {layer.fillEnabled && (
            <div className="flex flex-col gap-2">
              <ColorList
                colors={layer.colors}
                onChange={(colors) => onChange({ colors })}
                label={t("Settings.background")}
                maxColors={5}
              />
              {layer.colors.length > 1 && (
                <Field>
                  <FieldLabel className="flex justify-between text-[11px]">
                    <span>{t("Settings.gradientAngle")}</span>
                    <span className="font-mono">{layer.gradientAngle}°</span>
                  </FieldLabel>
                  <FieldContent>
                    <Slider
                      value={[layer.gradientAngle]}
                      min={0}
                      max={360}
                      step={15}
                      onValueChange={(v) =>
                        onChange({ gradientAngle: toSingleValue(v) })
                      }
                    />
                  </FieldContent>
                </Field>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2 rounded-lg bg-muted-card p-2.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="rect-border-toggle"
              className="cursor-pointer font-medium"
            >
              {t("Settings.stroke")}
            </label>
            <Switch
              id="rect-border-toggle"
              size="sm"
              checked={layer.borderEnabled}
              onCheckedChange={(checked) =>
                onChange({ borderEnabled: Boolean(checked) })
              }
            />
          </div>

          {layer.borderEnabled && (
            <div className="flex flex-col gap-2">
              <ColorList
                colors={layer.borderColors}
                onChange={(borderColors) => onChange({ borderColors })}
                label={t("Settings.strokeColor")}
                maxColors={5}
              />
              {layer.borderColors.length > 1 && (
                <Field>
                  <FieldLabel className="flex justify-between text-[11px]">
                    <span>{t("Settings.gradientAngle")}</span>
                    <span className="font-mono">
                      {layer.borderGradientAngle}°
                    </span>
                  </FieldLabel>
                  <FieldContent>
                    <Slider
                      value={[layer.borderGradientAngle]}
                      min={0}
                      max={360}
                      step={15}
                      onValueChange={(v) =>
                        onChange({ borderGradientAngle: toSingleValue(v) })
                      }
                    />
                  </FieldContent>
                </Field>
              )}

              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="rect-border-same"
                  className="cursor-pointer text-[11px]"
                >
                  {t("Settings.same")}
                </label>
                <Switch
                  id="rect-border-same"
                  size="sm"
                  checked={layer.borderSame}
                  onCheckedChange={(checked) =>
                    onChange({ borderSame: Boolean(checked) })
                  }
                />
              </div>

              {layer.borderSame ? (
                <Field>
                  <FieldLabel className="flex justify-between text-[11px]">
                    <span>{t("Settings.thicknessStroke")}</span>
                    <span className="font-mono">{layer.borderTop}px</span>
                  </FieldLabel>
                  <FieldContent>
                    <Slider
                      value={[layer.borderTop]}
                      min={1}
                      max={8}
                      step={1}
                      onValueChange={(v) => {
                        const val = toSingleValue(v)
                        onChange({
                          borderTop: val,
                          borderRight: val,
                          borderBottom: val,
                          borderLeft: val,
                        })
                      }}
                    />
                  </FieldContent>
                </Field>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ["borderTop", "up"],
                      ["borderRight", "right"],
                      ["borderBottom", "bottom"],
                      ["borderLeft", "left"],
                    ] as const
                  ).map(([key, labelKey]) => (
                    <Field key={key}>
                      <FieldLabel className="flex justify-between text-[11px]">
                        <span>{t(`Settings.${labelKey}`)}</span>
                        <span className="font-mono">{layer[key]}px</span>
                      </FieldLabel>
                      <FieldContent>
                        <Slider
                          value={[layer[key]]}
                          min={0}
                          max={8}
                          step={1}
                          onValueChange={(v) =>
                            onChange({ [key]: toSingleValue(v) })
                          }
                        />
                      </FieldContent>
                    </Field>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </TabsContent>

      <TabsContent
        value="layer"
        className="max-h-[430px] overflow-y-auto p-3 text-xs"
      >
        <TransformSection
          layer={layer}
          onUpdate={onChange}
          onAlign={onAlign}
          extraTop={
            <div className="flex flex-col gap-2">
              <div className="grid grid-cols-2 gap-2">
                <Field>
                  <FieldLabel className="text-[11px]">
                    {t("Canvas.width")}
                  </FieldLabel>
                  <FieldContent>
                    <Input
                      type="number"
                      min={1}
                      max={256}
                      value={layer.width}
                      onChange={(e) =>
                        onChange({
                          width: Math.max(
                            1,
                            Math.round(Number(e.target.value) || 1)
                          ),
                        })
                      }
                      className="h-8 font-mono text-xs"
                    />
                  </FieldContent>
                </Field>
                <Field>
                  <FieldLabel className="text-[11px]">
                    {t("Canvas.height")}
                  </FieldLabel>
                  <FieldContent>
                    <Input
                      type="number"
                      min={1}
                      max={128}
                      value={layer.height}
                      onChange={(e) =>
                        onChange({
                          height: Math.max(
                            1,
                            Math.round(Number(e.target.value) || 1)
                          ),
                        })
                      }
                      className="h-8 font-mono text-xs"
                    />
                  </FieldContent>
                </Field>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="xs"
                onClick={() =>
                  onChange({
                    x: 0,
                    y: 0,
                    width: canvasWidth,
                    height: canvasHeight,
                  })
                }
              >
                <Maximize2 className="size-3.5" />
                {t("Inspector.fitCanvas")}
              </Button>
            </div>
          }
        />
      </TabsContent>
    </Tabs>
  )
}
