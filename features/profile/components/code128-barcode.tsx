"use client"

import * as React from "react"
import JsBarcode from "jsbarcode"
import { AlertCircleIcon } from "lucide-react"

import { cn } from "@/lib/utils"

type Code128BarcodeProps = {
  value: string
  className?: string
}

const CODE128_ASCII_PATTERN = /^[\x00-\x7F]+$/

/**
 * Renders a high-contrast Code128 barcode compatible with the CRM reception
 * attendance scanner (`jsbarcode` CODE128 encoding). Always rendered as black
 * bars on a pure white quiet-zone background across Light, Dark, and System themes.
 */
export function Code128Barcode({ value, className }: Code128BarcodeProps) {
  const svgRef = React.useRef<SVGSVGElement | null>(null)
  const canAttemptEncode = CODE128_ASCII_PATTERN.test(value)

  React.useEffect(() => {
    const svg = svgRef.current
    if (!svg) {
      return
    }

    svg.replaceChildren()

    if (!value || !canAttemptEncode) {
      svg.setAttribute("data-error", "true")
      return
    }

    try {
      JsBarcode(svg, value, {
        format: "CODE128",
        displayValue: false,
        margin: 10,
        height: 56,
        width: 1.8,
        background: "#ffffff",
        lineColor: "#000000",
      })
      svg.setAttribute("preserveAspectRatio", "xMidYMid meet")
      svg.removeAttribute("data-error")
    } catch {
      svg.replaceChildren()
      svg.setAttribute("data-error", "true")
    }

    return () => {
      svg.replaceChildren()
    }
  }, [canAttemptEncode, value])

  if (!canAttemptEncode) {
    return (
      <div
        role="alert"
        className={cn(
          "flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border bg-surface-subtle px-3 py-4 text-center",
          className
        )}
      >
        <AlertCircleIcon
          className="size-5 text-warning-soft-foreground"
          aria-hidden="true"
        />
        <p className="text-xs font-semibold text-foreground">
          Barcode preview unavailable
        </p>
        <p className="max-w-xs text-[11px] leading-relaxed text-muted-foreground">
          This issued card identifier cannot be rendered as a Code 128 barcode.
          Contact your institute administration for assistance.
        </p>
      </div>
    )
  }

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-1.5 rounded-xl border border-border/80 bg-white px-3 py-3 text-neutral-900 shadow-2xs dark:border-white/20",
        className
      )}
    >
      <svg
        ref={svgRef}
        role="img"
        aria-label="Code 128 barcode for active student ID card"
        className="mx-auto block h-auto max-h-16 max-w-full data-[error=true]:hidden [&[data-error=true]~[data-barcode-error=true]]:flex"
      />
      <div
        data-barcode-error="true"
        role="alert"
        className="hidden flex-col items-center gap-1 py-2 text-center text-neutral-700"
      >
        <AlertCircleIcon className="size-4 text-amber-600" aria-hidden="true" />
        <p className="text-[11px] font-medium">
          Barcode preview unavailable for this identifier.
        </p>
      </div>
      <p className="max-w-full select-all break-all text-center font-mono text-[11px] font-medium leading-tight tracking-wide text-neutral-700 tabular-nums">
        {value}
      </p>
    </div>
  )
}
