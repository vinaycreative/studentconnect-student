import { cn } from "@/lib/utils"

export function BrandWave({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none overflow-hidden", className)}
    >
      <svg
        viewBox="0 0 400 110"
        preserveAspectRatio="none"
        className="h-full w-full"
      >
        <path
          d="M0,58 C72,18 148,92 238,50 C310,16 360,36 400,26 L400,110 L0,110 Z"
          style={{ fill: "var(--primary-wash)", opacity: 0.48 }}
        />
        <path
          d="M0,78 C95,40 168,100 264,66 C330,42 368,62 400,52 L400,110 L0,110 Z"
          style={{ fill: "var(--primary-soft)", opacity: 0.9 }}
        />
      </svg>
    </div>
  )
}
