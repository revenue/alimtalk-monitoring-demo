import { createFileRoute, Link, useNavigate } from "@tanstack/react-router"
import { useMemo, useState } from "react"
import { Bar, BarChart, ResponsiveContainer } from "recharts"
import PageHeader from "../components/PageHeader"
import StatusBadge from "../components/StatusBadge"
import {
  aggregateKpi,
  DEMO_NOW,
  fmtPct,
  FUNNELS,
  generateBuckets,
  getFunnelHealth,
  type Funnel,
} from "../data/mock"

const FUNNEL_CATEGORIES = ["all", "예상결과", "환급안내", "신고납부", "리마인드", "안내"] as const
type CategoryKey = (typeof FUNNEL_CATEGORIES)[number]

export const Route = createFileRoute("/funnels")({
  component: FunnelsPage,
  validateSearch: (s: Record<string, unknown>): { id?: string; category?: CategoryKey } => ({
    id: typeof s.id === "string" ? s.id : undefined,
    category: FUNNEL_CATEGORIES.includes(s.category as CategoryKey)
      ? (s.category as CategoryKey)
      : undefined,
  }),
})

function FunnelsPage() {
  const { id, category: catSearch } = Route.useSearch()
  const navigate = useNavigate()
  const category: "all" | Funnel["category"] = (catSearch ?? "all") as "all" | Funnel["category"]
  const setCategory = (c: "all" | Funnel["category"]) =>
    navigate({ to: "/funnels", search: { id, category: c === "all" ? undefined : c }, replace: true })

  const to = DEMO_NOW
  const from = new Date(to.getTime() - 60 * 60 * 1000)

  const cards = useMemo(() => {
    return FUNNELS.filter(f => category === "all" || f.category === category).map(f => {
      const buckets = generateBuckets({ from, to, bucketMinutes: 10, funnelId: f.id })
      const last24 = generateBuckets({ from: new Date(to.getTime() - 24 * 60 * 60 * 1000), to, bucketMinutes: 60, funnelId: f.id })
      const k = aggregateKpi(buckets)
      const health = getFunnelHealth(f.id, buckets)
      return { funnel: f, k, health, sparkline: last24.map(b => ({ v: b.request })) }
    })
  }, [category, from, to])

  const focused = id ? FUNNELS.find(f => f.id === id) : undefined

  if (focused) {
    const buckets = generateBuckets({ from, to, bucketMinutes: 10, funnelId: focused.id })
    const k = aggregateKpi(buckets)
    return (
      <>
        <PageHeader title={focused.name} subtitle={`퍼널 ID · ${focused.id} · 카테고리 ${focused.category} · 최근 1시간 기준`} />
        <div className="px-6 py-5">
          <Link to="/funnels" className="text-xs text-indigo-600 hover:text-indigo-700">
            ← 퍼널 목록으로
          </Link>
          <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
            <Mini label="요청" value={k.request} />
            <Mini label="성공" value={k.success} tone="ok" />
            <Mini label="실패" value={k.failure} tone="error" />
            <Mini label="성공률" value={`${k.successRate.toFixed(1)}%`} tone={k.successRate < 95 ? "error" : k.successRate < 98 ? "warn" : "ok"} />
          </div>
          <section className="mt-5 kpi-card">
            <h3 className="text-sm font-semibold text-slate-900">10분 버킷 시계열 (최근 1시간)</h3>
            <table className="mt-3 w-full text-left text-xs">
              <thead className="text-[10px] uppercase text-slate-500">
                <tr><th className="py-2">시작</th><th className="text-right">요청</th><th className="text-right">성공</th><th className="text-right">실패</th><th className="text-right">대기</th><th className="text-right">성공률</th><th>상태</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {buckets.map(b => (
                  <tr key={b.startTime}>
                    <td className="py-2 tabular-nums">{b.startTime}</td>
                    <td className="text-right tabular-nums">{b.request}</td>
                    <td className="text-right tabular-nums text-emerald-700">{b.success}</td>
                    <td className="text-right tabular-nums text-rose-700">{b.failure}</td>
                    <td className="text-right tabular-nums text-amber-700">{b.pending}</td>
                    <td className="text-right tabular-nums">{fmtPct(b.successRate)}</td>
                    <td><StatusBadge status={b.health} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="예상결과 퍼널"
        subtitle="SaveTax 도메인 퍼널별 알림톡 발송 헬스. 카드 클릭 시 해당 퍼널 단일 필터로 시간 단위 관제와 동일한 분석을 볼 수 있습니다."
      />
      <div className="px-6 py-5">
        <div className="mb-4 flex items-center gap-1 text-xs">
          <span className="mr-2 text-slate-500">카테고리</span>
          {(["all", "예상결과", "환급안내", "신고납부", "리마인드", "안내"] as const).map(c => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`btn ${category === c ? "btn-active" : ""}`}
            >
              {c === "all" ? "전체" : c}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {cards.map(({ funnel, k, health, sparkline }) => (
            <button
              key={funnel.id}
              onClick={() => navigate({ to: "/funnels", search: { id: funnel.id } })}
              className="kpi-card text-left hover:border-slate-400 hover:bg-slate-100"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] uppercase tracking-wide text-slate-500">{funnel.category}</div>
                  <div className="mt-0.5 text-sm font-semibold text-slate-900">{funnel.name}</div>
                </div>
                <StatusBadge status={health.health} />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                <div><div className="text-slate-500">요청</div><div className="tabular-nums text-slate-900">{k.request}</div></div>
                <div><div className="text-slate-500">성공률</div><div className={`tabular-nums ${health.health === "ok" ? "text-emerald-700" : health.health === "warn" ? "text-amber-700" : "text-rose-700"}`}>{fmtPct(k.successRate)}</div></div>
                <div><div className="text-slate-500">평균 지연</div><div className="tabular-nums text-slate-900">{k.avgDelayMin}분</div></div>
              </div>
              <div className="mt-3 h-12">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sparkline}>
                    <Bar dataKey="v" fill={health.health === "error" ? "#ef4444" : health.health === "warn" ? "#eab308" : "#22c55e"} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 text-[11px] text-slate-500">
                템플릿 {funnel.templateCode} · 임계 실패율 {funnel.threshold.failureRate}%
              </div>
            </button>
          ))}
        </div>
      </div>
    </>
  )
}

function Mini({ label, value, tone = "muted" }: { label: string; value: string | number; tone?: "ok" | "warn" | "error" | "muted" }) {
  const cls = tone === "ok" ? "text-emerald-700" : tone === "warn" ? "text-amber-700" : tone === "error" ? "text-rose-700" : "text-slate-900"
  return (
    <div className="kpi-card">
      <div className="text-[11px] text-slate-500">{label}</div>
      <div className={`mt-1 text-2xl font-bold tabular-nums ${cls}`}>{value}</div>
    </div>
  )
}
