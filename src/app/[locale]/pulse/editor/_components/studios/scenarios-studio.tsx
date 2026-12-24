"use client"

import { CheckCircle2, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SERVER_SCENARIOS, SERVER_SCENARIOS_EN } from "../../_lib/default-state"
import { useEditorI18n } from "../../_lib/editor-i18n"
import { useEditorPlatform } from "../../_lib/editor-platform"
import { ModulePageHeader } from "../module-header"

export function BundleScenariosStudio({
  onApplyScenario,
}: {
  onApplyScenario: (id: (typeof SERVER_SCENARIOS)[number]["id"]) => void
}) {
  const { isEn, t } = useEditorI18n()
  const { isHytale } = useEditorPlatform()
  const scenarios = SERVER_SCENARIOS.filter(
    (sc) => !isHytale || sc.id !== "plugin_stack"
  ).map((sc) =>
    isEn && SERVER_SCENARIOS_EN[sc.id]
      ? { ...sc, ...SERVER_SCENARIOS_EN[sc.id] }
      : sc
  )

  return (
    <div className="space-y-5">
      <ModulePageHeader
        title={t("scenariosStudio.quickStartPresets")}
        docsHref="/pulse/docs"
        description={t("scenariosStudio.readyMadeServerProfilesChoose")}
      />
      <div className="grid gap-4 md:grid-cols-2">
        {scenarios.map((sc) => (
          <section
            key={sc.id}
            className="flex flex-col justify-between gap-4 rounded-lg border border-border/70 bg-card/50 p-4"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold text-foreground">
                  {sc.title}
                </h3>
                <span className="shrink-0 rounded-md border border-border/70 bg-muted/50 px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  {sc.badge}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {sc.description}
              </p>
              <div className="space-y-1.5 pt-0.5">
                {sc.effects.map((eff) => (
                  <div key={eff} className="flex items-start gap-2 text-xs text-foreground/90">
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-primary" />
                    <span>{eff}</span>
                  </div>
                ))}
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="w-full"
              onClick={() => onApplyScenario(sc.id)}
            >
              <Sparkles className="size-3.5" />
              {t("scenariosStudio.applyPreset")}
            </Button>
          </section>
        ))}
      </div>
    </div>
  )
}
