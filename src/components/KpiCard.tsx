import type { LucideIcon } from "lucide-react"

interface Props {
  label: string
  value: React.ReactNode
  hint?: string
  Icon?: LucideIcon
  iconColor?: string
  highlight?: boolean
}

export default function KpiCard({ label, value, hint, Icon, iconColor = "text-slate-500", highlight }: Props) {
  return (
    <div
      className={[
        "kpi-card flex flex-col justify-between min-h-[88px]",
        highlight ? "border-rose-300 bg-rose-50" : "",
      ].join(" ")}
    >
      <div className="flex items-center justify-between text-[11px] text-slate-500">
        <span className="truncate">{label}</span>
        {Icon && <Icon className={`h-4 w-4 ${iconColor}`} />}
      </div>
      <div className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{value}</div>
      {hint && <div className="mt-0.5 text-[10px] text-slate-500">{hint}</div>}
    </div>
  )
}
