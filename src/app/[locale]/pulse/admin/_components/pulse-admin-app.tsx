"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Image from "next/image"
import { useTranslations } from "next-intl"
import {
  ChevronDown,
  KeyRound,
  Languages,
  LogOut,
  Menu,
  Package,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react"
import { Link, useRouter } from "@/i18n/navigation"
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from "fumadocs-ui/components/ui/popover"
import ThemeToggle from "@/components/shared/theme-toggle"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { toast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"
import {
  type AdminAddon,
  AdminApiError,
  type AdminEditorToken,
  fetchAdminAddons,
  fetchAdminTokens,
  logoutAdmin,
} from "../_lib/admin-client"
import { AdminAddonsSection } from "./admin-addons-section"
import { AdminLoginScreen } from "./admin-login-screen"
import { AdminTokensSection } from "./admin-tokens-section"

type AdminSection = "tokens" | "addons"
type StatusFilter = "all" | "valid" | "invalid"

const LOCALE_OPTIONS = [
  { code: "ru", name: "Русский" },
  { code: "en", name: "English" },
] as const

export default function PulseAdminApp({
  locale,
  initialAuthenticated,
  configured,
  totpRequired,
}: {
  locale: "ru" | "en"
  initialAuthenticated: boolean
  configured: boolean
  totpRequired: boolean
}) {
  const isEn = locale === "en"
  const router = useRouter()
  const t = useTranslations("FlectonePulse.Admin")

  const [authenticated, setAuthenticated] = useState(initialAuthenticated)
  const [section, setSection] = useState<AdminSection>("tokens")
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [loadingData, setLoadingData] = useState(false)
  const [tokens, setTokens] = useState<AdminEditorToken[]>([])
  const [addons, setAddons] = useState<AdminAddon[]>([])
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [createTokenOpen, setCreateTokenOpen] = useState(false)
  const [createAddonOpen, setCreateAddonOpen] = useState(false)

  const handleApiError = useCallback(
    (err: unknown) => {
      if (err instanceof AdminApiError && err.status === 401) {
        setAuthenticated(false)
        toast.add({
          type: "error",
          description: t("sessionExpired"),
        })
        return
      }
      const msg = err instanceof Error ? err.message : t("unknownError")
      toast.add({ type: "error", description: msg })
    },
    [t]
  )

  const loadAllData = useCallback(async () => {
    setLoadingData(true)
    try {
      const [tokRes, addRes] = await Promise.all([
        fetchAdminTokens(),
        fetchAdminAddons(),
      ])
      setTokens(tokRes)
      setAddons(addRes)
    } catch (err) {
      handleApiError(err)
    } finally {
      setLoadingData(false)
    }
  }, [handleApiError])

  useEffect(() => {
    if (!authenticated) return
    let cancelled = false
    Promise.resolve().then(() => {
      if (!cancelled) void loadAllData()
    })
    return () => {
      cancelled = true
    }
  }, [authenticated, loadAllData])

  const switchLocale = (target: "ru" | "en") => {
    if (target === locale) return
    router.replace("/pulse/admin", { locale: target })
  }

  const handleLogout = async () => {
    try {
      await logoutAdmin()
    } catch {}
    setAuthenticated(false)
    setTokens([])
    setAddons([])
  }

  const q = search.trim().toLowerCase()

  const filteredTokens = useMemo(() => {
    return tokens.filter((tok) => {
      if (statusFilter === "valid" && !tok.valid) return false
      if (statusFilter === "invalid" && tok.valid) return false
      if (!q) return true
      return (
        tok.tokenPrefix.toLowerCase().includes(q) ||
        (tok.label ?? "").toLowerCase().includes(q) ||
        (tok.discordUserId ?? "").toLowerCase().includes(q) ||
        tok.boundServers.some((s) => s.toLowerCase().includes(q))
      )
    })
  }, [tokens, statusFilter, q])

  const filteredAddons = useMemo(() => {
    return addons.filter((a) => {
      if (statusFilter === "valid" && !a.valid) return false
      if (statusFilter === "invalid" && a.valid) return false
      if (!q) return true
      return (
        a.name.toLowerCase().includes(q) ||
        (a.author ?? "").toLowerCase().includes(q) ||
        a.descriptionRu.toLowerCase().includes(q) ||
        a.descriptionEn.toLowerCase().includes(q)
      )
    })
  }, [addons, statusFilter, q])

  if (!authenticated) {
    return (
      <AdminLoginScreen
        configured={configured}
        totpRequired={totpRequired}
        onAuthenticated={() => setAuthenticated(true)}
      />
    )
  }

  const navItems: Array<{
    id: AdminSection
    label: string
    count: number
    icon: typeof KeyRound
  }> = [
    {
      id: "tokens",
      label: t("tokens"),
      count: tokens.length,
      icon: KeyRound,
    },
    {
      id: "addons",
      label: t("addons"),
      count: addons.length,
      icon: Package,
    },
  ]

  const renderSidebarNav = (onSelect?: () => void) => (
    <nav className="flex flex-col gap-1">
      {navItems.map((item) => {
        const Icon = item.icon
        const active = section === item.id
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setSection(item.id)
              setSearch("")
              setStatusFilter("all")
              onSelect?.()
            }}
            className={cn(
              "flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors",
              active
                ? "bg-primary/12 font-medium text-primary"
                : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
            )}
          >
            <span className="flex items-center gap-2.5">
              <Icon className="size-4 shrink-0" />
              <span>{item.label}</span>
            </span>
            <span className="text-xs text-muted-foreground">{item.count}</span>
          </button>
        )
      })}
    </nav>
  )

  const renderLocalePopover = () => (
    <Popover>
      <PopoverTrigger
        aria-label={t("chooseLanguage")}
        className="inline-flex w-full cursor-pointer items-center justify-start gap-2 rounded-md border bg-fd-secondary/50 px-2.5 py-2 text-start text-sm font-medium text-fd-muted-foreground transition-colors duration-100 hover:bg-fd-accent hover:text-fd-accent-foreground data-[state=open]:bg-fd-accent"
      >
        <Languages className="size-4" />
        <span>{isEn ? "English" : "Русский"}</span>
        <ChevronDown className="ms-auto size-4" />
      </PopoverTrigger>
      <PopoverContent className="flex flex-col gap-0.5 p-1">
        {LOCALE_OPTIONS.map((item) => (
          <PopoverClose
            key={item.code}
            onClick={() => switchLocale(item.code)}
            className={cn(
              "rounded-lg px-2.5 py-1.5 text-start text-sm transition-colors",
              locale === item.code
                ? "bg-fd-primary/10 text-fd-primary"
                : "text-fd-muted-foreground hover:bg-fd-accent hover:text-fd-accent-foreground"
            )}
          >
            {item.name}
          </PopoverClose>
        ))}
      </PopoverContent>
    </Popover>
  )

  return (
    <div className="flex min-h-dvh w-full bg-background text-foreground">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border/70 bg-fd-card/70 md:flex">
        <div className="p-4 pb-3">
          <Link
            href="/pulse"
            className="inline-flex items-center gap-2 text-[0.9375rem] font-bold tracking-tight"
          >
            <Image
              alt="FlectoneLogo"
              src="/assets/flectone_logo.png"
              width={24}
              height={24}
              className="size-6 shrink-0"
            />
            <span>FlectonePulse</span>
          </Link>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
          {renderSidebarNav()}
        </div>

        <div className="flex flex-col gap-2 p-4 pt-2">
          {renderLocalePopover()}
          <div className="flex items-center justify-between rounded-lg border bg-fd-secondary/50 p-1">
            <ThemeToggle />
            <Button
              size="sm"
              variant="ghost"
              className="h-8 gap-1.5 text-sm text-muted-foreground hover:text-foreground"
              onClick={() => void handleLogout()}
            >
              <LogOut className="size-4" />
              <span>{t("signOut")}</span>
            </Button>
          </div>
        </div>
      </aside>

      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="flex w-64 flex-col p-0">
          <SheetTitle className="sr-only">FlectonePulse</SheetTitle>
          <div className="flex items-center justify-between border-b border-border/60 p-4">
            <Link
              href="/pulse"
              className="inline-flex items-center gap-2 text-[0.9375rem] font-bold tracking-tight"
            >
              <Image
                alt="FlectoneLogo"
                src="/assets/flectone_logo.png"
                width={24}
                height={24}
                className="size-6"
              />
              <span>FlectonePulse</span>
            </Link>
            <Button
              size="icon-xs"
              variant="ghost"
              onClick={() => setMobileMenuOpen(false)}
            >
              <X className="size-4" />
            </Button>
          </div>
          <div className="flex-1 overflow-y-auto px-3 py-3">
            {renderSidebarNav(() => setMobileMenuOpen(false))}
          </div>
          <div className="flex flex-col gap-2 border-t border-border/60 p-4">
            {renderLocalePopover()}
            <div className="flex items-center justify-between rounded-lg border bg-fd-secondary/50 p-1">
              <ThemeToggle />
              <Button
                size="sm"
                variant="ghost"
                className="h-8 gap-1.5 text-sm text-muted-foreground hover:text-foreground"
                onClick={() => void handleLogout()}
              >
                <LogOut className="size-4" />
                <span>{t("signOut")}</span>
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border/70 bg-background/95 px-4 backdrop-blur md:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label={t("menu")}
            className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold"
          >
            <Menu className="size-5" />
            <span>FlectonePulse</span>
          </button>
          <ThemeToggle />
        </header>

        <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-8 sm:py-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-2xl font-bold tracking-tight">
              {section === "tokens" ? t("tokens") : t("addons")}
            </h1>

            <div className="flex items-center gap-2">
              <Button
                size="icon"
                variant="outline"
                disabled={loadingData}
                onClick={() => void loadAllData()}
                aria-label={t("refresh")}
              >
                <RefreshCw
                  className={cn("size-4", loadingData && "animate-spin")}
                />
              </Button>
              {section === "tokens" ? (
                <Button onClick={() => setCreateTokenOpen(true)}>
                  <Plus className="size-4" />
                  <span>{t("createToken")}</span>
                </Button>
              ) : (
                <Button onClick={() => setCreateAddonOpen(true)}>
                  <Plus className="size-4" />
                  <span>{t("addAddon")}</span>
                </Button>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("searchPlaceholder")}
                className="h-10 pl-9 text-sm"
              />
            </div>

            <div className="inline-flex items-center gap-1 self-start rounded-lg border border-border/70 bg-card/50 p-1">
              {(
                [
                  { id: "all" as const, label: t("filterAll") },
                  { id: "valid" as const, label: t("filterValid") },
                  { id: "invalid" as const, label: t("filterInvalid") },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={cn(
                    "cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                    statusFilter === f.id
                      ? "bg-primary/15 text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {section === "tokens" && (
            <AdminTokensSection
              locale={locale}
              tokens={filteredTokens}
              loadingData={loadingData}
              createOpen={createTokenOpen}
              onCreateOpenChange={setCreateTokenOpen}
              onTokensChange={setTokens}
              onApiError={handleApiError}
            />
          )}

          {section === "addons" && (
            <AdminAddonsSection
              isEn={isEn}
              addons={filteredAddons}
              loadingData={loadingData}
              createOpen={createAddonOpen}
              onCreateOpenChange={setCreateAddonOpen}
              onAddonsChange={setAddons}
              onApiError={handleApiError}
            />
          )}
        </main>
      </div>
    </div>
  )
}
