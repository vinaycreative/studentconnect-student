import type { InstituteBranding } from "@/features/institutes/types"

const HEX_COLOR_PATTERN = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

const MANAGED_BRANDING_VARS = [
  "--primary",
  "--primary-foreground",
  "--primary-soft",
  "--primary-soft-foreground",
  "--brand-accent",
  "--ring",
] as const

export function normalizeHexColor(value?: string | null): string | null {
  if (!value) {
    return null
  }
  const trimmed = value.trim()
  if (!HEX_COLOR_PATTERN.test(trimmed)) {
    return null
  }
  if (trimmed.length === 4) {
    const [, r, g, b] = trimmed
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase()
  }
  return trimmed.toLowerCase()
}

function getRelativeLuminance(hex: string): number {
  const clean = hex.slice(1)
  const channels = [0, 2, 4].map((index) => {
    const value = Number.parseInt(clean.slice(index, index + 2), 16) / 255
    return value <= 0.03928
      ? value / 12.92
      : Math.pow((value + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
}

function getAccessibleForeground(backgroundHex: string): string {
  const luminance = getRelativeLuminance(backgroundHex)
  return luminance > 0.45 ? "#0f172a" : "#ffffff"
}

function getAccessibleSoftForeground(primaryHex: string): string {
  const isDark =
    typeof document !== "undefined" &&
    document.documentElement.classList.contains("dark")
  const luminance = getRelativeLuminance(primaryHex)

  if (isDark && luminance < 0.2) {
    return `color-mix(in srgb, ${primaryHex} 45%, #f8fafc)`
  }
  if (!isDark && luminance > 0.65) {
    return `color-mix(in srgb, ${primaryHex} 50%, #0f172a)`
  }
  return primaryHex
}

export function applyInstituteBranding(branding?: InstituteBranding | null): void {
  if (typeof document === "undefined") {
    return
  }

  resetInstituteBranding()

  if (!branding) {
    return
  }

  const root = document.documentElement
  const isDark = root.classList.contains("dark")
  const primary = normalizeHexColor(branding.primary_color)
  const accent = normalizeHexColor(branding.accent_color)
  const secondary = normalizeHexColor(branding.secondary_color)

  if (primary) {
    root.style.setProperty("--primary", primary)
    root.style.setProperty(
      "--primary-foreground",
      getAccessibleForeground(primary)
    )
    root.style.setProperty("--ring", primary)
    root.style.setProperty(
      "--primary-soft",
      `color-mix(in srgb, ${primary} ${isDark ? "18%" : "12%"}, transparent)`
    )
    root.style.setProperty(
      "--primary-soft-foreground",
      getAccessibleSoftForeground(primary)
    )
  }

  const resolvedAccent = accent ?? secondary
  if (resolvedAccent) {
    root.style.setProperty("--brand-accent", resolvedAccent)
  }
}

export function resetInstituteBranding(): void {
  if (typeof document === "undefined") {
    return
  }
  const root = document.documentElement
  for (const name of MANAGED_BRANDING_VARS) {
    root.style.removeProperty(name)
  }
}
