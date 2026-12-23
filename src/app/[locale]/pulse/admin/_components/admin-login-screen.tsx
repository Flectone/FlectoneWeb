"use client"

import { useState } from "react"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { Eye, EyeOff, Loader2 } from "lucide-react"
import { Link } from "@/i18n/navigation"
import ThemeToggle from "@/components/shared/theme-toggle"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { AdminApiError, loginAdmin } from "../_lib/admin-client"

export function AdminLoginScreen({
  configured,
  totpRequired,
  onAuthenticated,
}: {
  configured: boolean
  totpRequired: boolean
  onAuthenticated: () => void
}) {
  const t = useTranslations("FlectonePulse.Admin.Login")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [totp, setTotp] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!password.trim()) return
    setLoading(true)
    setError(null)
    try {
      await loginAdmin(password, totp)
      setPassword("")
      setTotp("")
      onAuthenticated()
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 429) {
        const waitSec = err.retryAfter ?? 60
        setError(t("tooManyAttempts", { seconds: waitSec }))
      } else if (err instanceof AdminApiError && err.status === 401) {
        setError(
          totpRequired
            ? t("invalidPasswordOrCode")
            : t("invalidPassword")
        )
      } else {
        setError(err instanceof Error ? err.message : t("loginFailed"))
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm rounded-xl border border-border bg-card p-6">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/pulse"
            className="inline-flex items-center gap-2 text-base font-bold tracking-tight"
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
          <ThemeToggle />
        </div>

        {!configured ? (
          <p className="text-sm text-muted-foreground">{t("notConfigured")}</p>
        ) : (
          <form onSubmit={(e) => void handleLogin(e)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="admin-password" className="text-sm">
                {t("password")}
              </Label>
              <div className="relative">
                <Input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  autoFocus
                  required
                  className="h-10 pr-10 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={t("togglePassword")}
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </div>

            {totpRequired && (
              <div className="space-y-2">
                <Label htmlFor="admin-totp" className="text-sm">
                  {t("verificationCode")}
                </Label>
                <Input
                  id="admin-totp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={totp}
                  onChange={(e) =>
                    setTotp(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  required
                  className="h-10 font-mono text-sm tracking-[0.2em]"
                />
              </div>
            )}

            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button
              type="submit"
              className="h-10 w-full text-sm"
              disabled={loading || !password.trim()}
            >
              {loading && <Loader2 className="size-4 animate-spin" />}
              <span>{t("signIn")}</span>
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}
