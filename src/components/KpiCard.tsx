import { TrendingDown, TrendingUp, Minus } from "lucide-react"
import type { LucideIcon } from "lucide-react"

interface Props {
  label: string
  value: React.ReactNode
  hint?: string
  Icon?: LucideIcon
  iconColor?: string
  highlight?: boolean
  /** % 변화량 (예: 5.2 → +5.2%, -2.1 → -2.1%). undefined 면 표시 안 함. */
  delta?: number
  /** 단위 표기 (% / pp / null=절대값). 기본 "%". */
  deltaUnit?: "%" | "pp" | null
  /** 양수가 좋은 신호인지 (false 면 음수가 좋음 — 실패율, 지연 등). 기본 true. */
  deltaPositiveIsGood?: boolean
  /** baseline 라벨 (예: "어제 같은 시간"). */
  deltaLabel?: string
}

export default function KpiCard({
  label,
  value,
  hint,
  Icon,
  iconColor = "text-slate-500",
  highlight,
  delta,
  deltaUnit = "%",
  deltaPositiveIsGood = true,
  deltaLabel = "어제 같은 시간",
}: Props) {
  const showDelta = typeof delta === "number" && Number.isFinite(delta)
  const isFlat = showDelta && Math.abs(delta as number) < 0.05
  const goodWhenUp = deltaPositiveIsGood
  const positive = (delta ?? 0) > 0
  const tone = isFlat
    ? "text-slate-500"
    : (positive === goodWhenUp ? "text-emerald-700" : "text-rose-700")
  const TrendIcon = isFlat ? Minus : positive ? TrendingUp : TrendingDown
  const sign = positive ? "+" : ""
  const unitText = deltaUnit === "pp" ? "pp" : deltaUnit === "%" ? "%" : ""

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
      {showDelta ? (
        <div className={`mt-0.5 flex items-center gap-1 text-[11px] tabular-nums ${tone}`}>
          <TrendIcon className="h-3 w-3" />
          <span>
            {sign}{(delta as number).toFixed(1)}{unitText}
          </span>
          <span className="text-slate-500">vs {deltaLabel}</span>
        </div>
      ) : (
        hint && <div className="mt-0.5 text-[10px] text-slate-500">{hint}</div>
      )}
    </div>
  )
}
