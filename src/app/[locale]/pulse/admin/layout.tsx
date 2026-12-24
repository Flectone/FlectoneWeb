import { Toaster } from "@/components/ui/toast"

export default function PulseAdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen w-full bg-background text-foreground">
      <style>{`
        html{font-size:102%;scrollbar-gutter:stable;scrollbar-width:thin;scrollbar-color:rgba(148,163,184,.22) transparent}
        @media(min-width:640px){html{font-size:106%}}
      `}</style>
      {children}
      <Toaster />
    </div>
  )
}
