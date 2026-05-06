import type { FunnelHealth } from "../data/mock"

const MAP: Record<FunnelHealth, { label: string; cls: string; dot: string }> = {
  ok:    { label: "정상", cls: "badge-ok",    dot: "bg-emerald-400" },
  warn:  { label: "주의", cls: "badge-warn",  dot: "bg-amber-400" },
  error: { label: "장애", cls: "badge-error", dot: "bg-rose-400" },
}

export default function StatusBadge({ status }: { status: FunnelHealth }) {
  const m = MAP[status]
  return (
    <span className={`badge ${m.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${m.dot}`} />
      {m.label}
    </span>
  )
}
