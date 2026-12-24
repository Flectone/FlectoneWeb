"use client"

import { type MouseEvent, useEffect, useState } from "react"
import { Plus } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import Pagination from "@/components/shared/pagination"
import SearchInput from "@/components/shared/search-input"
import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"
import { AddonCard, AddonCardLoading } from "./addon-card"
import AddonConsentDialog from "./addon-consent-dialog"
import AddonSubmitDialog from "./addon-submit-dialog"
import {
  ADDONS_API_URL,
  CONSENT_STORAGE_KEY,
  type PulseAddon,
} from "./addons-config"

const ITEMS_PER_PAGE = 8
const SEARCH_DEBOUNCE_MS = 300

export default function PulseAddons() {
  const [addons, setAddons] = useState<PulseAddon[]>([])
  const [page, setPage] = useState(0)
  const [pageCount, setPageCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [reloadKey, setReloadKey] = useState(0)
  const [pendingLink, setPendingLink] = useState("")
  const [submitOpen, setSubmitOpen] = useState(false)

  const locale = useLocale()
  const t = useTranslations("FlectonePulse.Addons")

  useEffect(() => {
    if (search === debouncedSearch) return

    const timer = setTimeout(() => {
      setLoading(true)
      setError(null)
      setPage(0)
      setDebouncedSearch(search)
    }, SEARCH_DEBOUNCE_MS)

    return () => {
      clearTimeout(timer)
    }
  }, [search, debouncedSearch])

  useEffect(() => {
    const controller = new AbortController()

    async function loadAddons() {
      try {
        const params = new URLSearchParams({
          page: String(page),
          size: String(ITEMS_PER_PAGE),
        })
        const trimmedSearch = debouncedSearch.trim()
        if (trimmedSearch) {
          params.set("search", trimmedSearch)
        }

        const response = await fetch(`${ADDONS_API_URL}?${params.toString()}`, {
          signal: controller.signal,
        })
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`)
        }

        const data = await response.json()
        if (controller.signal.aborted) return

        if (typeof data.totalPages === "number") {
          setAddons(Array.isArray(data.addons) ? data.addons : [])
          setPageCount(data.totalPages)
        } else {
          const all: PulseAddon[] = Array.isArray(data)
            ? data
            : (data.addons ?? [])
          const query = trimmedSearch.toLowerCase()
          const filtered = !query
            ? all
            : all.filter((addon) => {
                const description =
                  locale === "ru" ? addon.description.ru : addon.description.en
                return (
                  addon.name.toLowerCase().includes(query) ||
                  (addon.author?.toLowerCase().includes(query) ?? false) ||
                  description.toLowerCase().includes(query)
                )
              })
          const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE)
          const safePage = Math.min(page, Math.max(0, totalPages - 1))
          setAddons(
            filtered.slice(
              safePage * ITEMS_PER_PAGE,
              safePage * ITEMS_PER_PAGE + ITEMS_PER_PAGE
            )
          )
          setPageCount(totalPages)
        }

        setError(null)
        setLoading(false)
      } catch (err: unknown) {
        if (controller.signal.aborted) return
        const message = err instanceof Error ? err.message : "Error"
        setError(message)
        setLoading(false)
        const toastId = toast.add({
          type: "error",
          description: t("error"),
          actionProps: {
            children: t("retry"),
            className: "border-0 shadow-none",
            onClick: () => {
              toast.close(toastId)
              setLoading(true)
              setError(null)
              setReloadKey((prev) => prev + 1)
            },
          },
        })
      }
    }

    loadAddons()

    return () => {
      controller.abort()
    }
  }, [page, debouncedSearch, reloadKey, locale, t])

  function handlePageChange(nextPage: number) {
    if (nextPage === page) return
    setLoading(true)
    setError(null)
    setPage(nextPage)
  }

  function handleSearchChange(value: string) {
    setSearch(value)
  }

  function handleLinkClick(event: MouseEvent<HTMLAnchorElement>, link: string) {
    try {
      if (localStorage.getItem(CONSENT_STORAGE_KEY) === "true") {
        return
      }
    } catch {}

    event.preventDefault()
    setPendingLink(link)
  }

  const hasSearch = debouncedSearch.trim().length > 0
  const showSkeleton = Boolean(error) || (loading && addons.length === 0)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 max-sm:flex-col max-sm:items-stretch">
          <div className="flex flex-1 items-center gap-2 max-sm:flex-col max-sm:items-stretch">
            <SearchInput value={search} onChange={handleSearchChange} />
            <Button
              variant="secondary"
              className="shrink-0"
              onClick={() => setSubmitOpen(true)}
            >
              <Plus />
              {t("Submit.button")}
            </Button>
          </div>

          {pageCount > 1 && (
            <div className="flex justify-end">
              <Pagination
                pageCount={pageCount}
                page={page}
                setPage={handlePageChange}
              />
            </div>
          )}
        </div>
      </div>

      {showSkeleton && (
        <div className="grid w-full grid-cols-2 content-start gap-6 max-md:grid-cols-1 md:min-h-140">
          {Array.from({ length: ITEMS_PER_PAGE }).map((_, index) => (
            <AddonCardLoading key={index} />
          ))}
        </div>
      )}

      {!showSkeleton && addons.length > 0 && (
        <div
          className={cn(
            "grid w-full grid-cols-2 content-start gap-6 transition-opacity max-md:grid-cols-1 md:min-h-140",
            loading && "pointer-events-none opacity-50"
          )}
        >
          {addons.map((addon, index) => (
            <AddonCard
              key={`${addon.name}-${page}-${index}`}
              addon={addon}
              description={
                locale === "ru" ? addon.description.ru : addon.description.en
              }
              onLinkClick={handleLinkClick}
            />
          ))}
        </div>
      )}

      {!showSkeleton && pageCount > 1 && (
        <div className="flex w-full justify-end 2xl:hidden">
          <Pagination
            pageCount={pageCount}
            page={page}
            setPage={handlePageChange}
          />
        </div>
      )}

      {!loading && !error && addons.length === 0 && (
        <div className="py-8 text-center text-muted-foreground md:min-h-140">
          {hasSearch ? t("notFound") : t("empty")}
        </div>
      )}

      <AddonConsentDialog
        pendingLink={pendingLink}
        onClose={() => setPendingLink("")}
      />

      <AddonSubmitDialog open={submitOpen} onOpenChange={setSubmitOpen} />
    </div>
  )
}
