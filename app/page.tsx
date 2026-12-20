import { ThemeModeSwitcher } from "@/components/common/theme-mode-switcher"
import { siteConfig } from "@/config/site"

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 py-16">
      <div className="w-full max-w-md space-y-6 rounded-xl border border-border bg-card p-6 text-center">
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Foundation Ready
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-card-foreground">
            {siteConfig.appName}
          </h1>
          <p className="text-sm text-muted-foreground">
            Stage 2 foundation setup is complete. Design system setup is next.
          </p>
        </div>
        <div className="flex justify-center">
          <ThemeModeSwitcher />
        </div>
      </div>
    </main>
  )
}
