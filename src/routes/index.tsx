import { createFileRoute, Link } from "@tanstack/react-router"
import { useMemo, useState } from "react"
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  PauseCircle,
  Send,
  Sparkles,
  Target,
  XCircle,
} from "lucide-react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import PageHeader from "../components/PageHeader"
import KpiCard from "../components/KpiCard"
import StatusBadge from "../components/StatusBadge"
import MessageDrawer from "../components/MessageDrawer"
import {
  aggregateKpi,
  aggregateKpiCompare,
  DEMO_NOW,
  fmtNumber,
  fmtPct,
  FUNNELS,
  generateBuckets,
  getFunnelHealth,
} from "../data/mock"

type RangeKey = "30m" | "1h" | "today"
type BucketKey = 10 | 30 | 60

const RANGES: RangeKey[] = ["30m", "1h", "today"]
const BUCKETS: BucketKey[] = [10, 30, 60]

export const Route = createFileRoute("/")({
  component: TimeMonitorPage,
  validateSearch: (s: Record<string, unknown>): { range?: RangeKey; bucket?: BucketKey } => ({
    range: RANGES.includes(s.range as RangeKey) ? (s.range as RangeKey) : undefined,
    bucket: BUCKETS.includes(Number(s.bucket) as BucketKey) ? (Number(s.bucket) as BucketKey) : undefined,
  }),
})

function rangeToWindow(key: RangeKey): { from: Date; to: Date } {
  const to = DEMO_NOW
  if (key === "30m") return { from: new Date(to.getTime() - 30 * 60 * 1000), to }
  if (key === "1h") return { from: new Date(to.getTime() - 60 * 60 * 1000), to }
  const from = new Date(to)
  from.setHours(0, 0, 0, 0)
  return { from, to }
}

function fmtWindow(from: Date, to: Date) {
  const f = (d: Date) => {
    const p = (n: number) => n.toString().padStart(2, "0")
    return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}. ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
  }
  return `${f(from)} ~ ${f(to)}`
}

function TimeMonitorPage() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const range: RangeKey = search.range ?? "1h"
  const bucket: BucketKey = search.bucket ?? 10
  const setRange = (r: RangeKey) => navigate({ search: prev => ({ ...prev, range: r }), replace: true })
  const setBucket = (b: BucketKey) => navigate({ search: prev => ({ ...prev, bucket: b }), replace: true })
  const [drawerWindow, setDrawerWindow] = useState<{ from: Date; to: Date; title: string } | null>(null)

  const { from, to } = useMemo(() => rangeToWindow(range), [range])
  const buckets = useMemo(() => generateBuckets({ from, to, bucketMinutes: bucket }), [from, to, bucket])
  const yesterdayBuckets = useMemo(() => {
    const yFrom = new Date(from.getTime() - 24 * 60 * 60 * 1000)
    const yTo = new Date(to.getTime() - 24 * 60 * 60 * 1000)
    return generateBuckets({ from: yFrom, to: yTo, bucketMinutes: bucket })
  }, [from, to, bucket])
  const k = useMemo(() => aggregateKpi(buckets), [buckets])
  const cmp = useMemo(() => aggregateKpiCompare(buckets, yesterdayBuckets), [buckets, yesterdayBuckets])

  const peak = buckets.reduce((p, c) => (c.request > p.request ? c : p), buckets[0] ?? { startTime: "—", request: 0 })
  const worst = buckets.reduce((p, c) => (c.successRate < p.successRate ? c : p), buckets[0] ?? { startTime: "—", successRate: 100, failure: 0, unsent: 0 })
  const dangerSum = buckets.reduce((s, c) => s + c.failure + c.unsent, 0)
  const avgRequest = buckets.length === 0 ? 0 : Math.round(buckets.reduce((s, c) => s + c.request, 0) / buckets.length)

  const funnelHealth = useMemo(() => {
    return FUNNELS.map(f => {
      const fb = generateBuckets({ from, to, bucketMinutes: bucket, funnelId: f.id })
      return { funnel: f, ...getFunnelHealth(f.id, fb) }
    })
  }, [from, to, bucket])

  return (
    <>
      <PageHeader
        title="시간 단위 관제"
        subtitle="상단 헤더의 시간 토글(최근 30분 / 최근 1시간 / 오늘)에서 고른 구간 안에서, 알림톡이 정상 발송되고 있는지 분 단위로 확인합니다. 아래 모든 카드와 차트가 같은 구간 기준입니다."
        right={
          <div className="flex items-center gap-1 rounded-md border border-slate-300 bg-slate-100 p-0.5">
            {(["30m", "1h", "today"] as RangeKey[]).map(k => (
              <button
                key={k}
                onClick={() => setRange(k)}
                className={`rounded px-2 py-1 text-xs ${range === k ? "bg-blue-600 text-white" : "text-slate-700 hover:bg-slate-200"}`}
              >
                {k === "30m" ? "최근 30분" : k === "1h" ? "최근 1시간" : "오늘"}
              </button>
            ))}
          </div>
        }
      />

      <div className="px-6 py-5">
        {/* 필터 영역 */}
        <div className="mb-4 flex flex-wrap items-center gap-3 text-xs">
          <span className="rounded-md border border-slate-300 bg-slate-100 px-2.5 py-1 text-slate-700">
            기준 구간 · {range === "30m" ? "최근 30분" : range === "1h" ? "최근 1시간" : "오늘"}
          </span>
          <span className="text-slate-500 tabular-nums">{fmtWindow(from, to)}</span>
          <span className="text-slate-500">·</span>
          <span className="text-slate-500">아래 차트/표는 이 구간을 {bucket}분 간격으로 쪼개서 보여줍니다</span>
          <div className="ml-auto flex items-center gap-1">
            <span className="text-slate-500 mr-2">표시 단위</span>
            {[10, 30, 60].map(b => (
              <button
                key={b}
                onClick={() => setBucket(b as BucketKey)}
                className={`btn ${bucket === b ? "btn-active" : ""}`}
              >
                {b === 60 ? "1시간" : `${b}분`}
              </button>
            ))}
          </div>
        </div>

        {/* KPI */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
          <KpiCard label="예상결과 생성" value={fmtNumber(k.generated)} Icon={Sparkles} iconColor="text-blue-500" delta={cmp.delta.request} />
          <KpiCard label="알림톡 요청" value={fmtNumber(k.request)} Icon={Send} iconColor="text-slate-500" delta={cmp.delta.request} />
          <KpiCard label="최종 성공" value={fmtNumber(k.success)} Icon={CheckCircle2} iconColor="text-emerald-500" delta={cmp.delta.success} />
          <KpiCard label="실패" value={fmtNumber(k.failure)} Icon={XCircle} iconColor="text-rose-500" highlight={k.failure > 0 && k.successRate < 95} delta={cmp.delta.failure} deltaPositiveIsGood={false} />
          <KpiCard label="대기·발송 중" value={fmtNumber(k.pending)} Icon={PauseCircle} iconColor="text-amber-500" delta={cmp.delta.pending} deltaPositiveIsGood={false} />
          <KpiCard label="미발송" value={fmtNumber(k.unsent)} Icon={AlertTriangle} iconColor="text-cyan-500" delta={cmp.delta.unsent} deltaPositiveIsGood={false} />
          <KpiCard label="최종 성공률" value={fmtPct(k.successRate)} Icon={Target} iconColor="text-emerald-500" delta={cmp.delta.successRate} deltaUnit="pp" />
          <KpiCard label="평균 발송 지연" value={`${k.avgDelayMin}분`} Icon={Clock} iconColor="text-slate-500" delta={cmp.delta.avgDelayMin} deltaUnit={null} deltaPositiveIsGood={false} />
        </div>

        {/* 차트 + 퍼널 헬스 */}
        <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[1fr_360px]">
          <section className="kpi-card">
            <div className="flex items-baseline justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">시간대별 발송 현황</h2>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  위 KPI 와 같은 구간을 {bucket}분씩 쪼개서, 어느 시점에 실패·미발송이 몰렸는지 확인
                </p>
              </div>
            </div>
            <div className="mt-3 h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={buckets} margin={{ top: 8, right: 16, bottom: 0, left: -12 }}>
                  <CartesianGrid stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="startTime" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{ background: "#ffffff", border: "1px solid #334155", fontSize: 12, borderRadius: 6 }}
                    labelStyle={{ color: "#0f172a" }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="success" name="성공" stackId="a" fill="#22c55e" />
                  <Bar dataKey="pending" name="대기" stackId="a" fill="#eab308" />
                  <Bar dataKey="failure" name="실패" stackId="a" fill="#ef4444" />
                  <Bar dataKey="unsent" name="미발송" stackId="a" fill="#06b6d4" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4 text-xs sm:grid-cols-4">
              <Stat label="피크 시간대" value={peak.startTime} hint={`요청 ${peak.request}건`} tone="muted" />
              <Stat label="가장 위험한 구간" value={worst.startTime} hint={`실패 ${worst.failure} · 미발송 ${worst.unsent}`} tone="danger" />
              <Stat label="실패+미발송 합계" value={String(dangerSum)} hint={`전체 요청 대비 ${k.request === 0 ? 0 : ((dangerSum / k.request) * 100).toFixed(1)}%`} tone="warn" />
              <Stat label="구간별 평균 요청" value={String(avgRequest)} hint={`총 ${buckets.length}개 구간 기준`} tone="muted" />
            </div>
          </section>

          <section className="kpi-card">
            <div className="flex items-baseline justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">퍼널 헬스</h2>
                <p className="mt-0.5 text-[11px] text-slate-500">선택 시간대 기준</p>
              </div>
            </div>
            <ul className="mt-3 divide-y divide-slate-200 -mx-1">
              {funnelHealth.map(({ funnel, successRate, avgDelayMin, health }) => (
                <li key={funnel.id} className="flex items-start justify-between gap-3 px-1 py-2.5">
                  <div className="min-w-0">
                    <div className="truncate text-[13px] text-slate-900">{funnel.name}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                      성공률 {fmtPct(successRate)} · 평균 지연 {avgDelayMin}분
                    </div>
                  </div>
                  <StatusBadge status={health} />
                </li>
              ))}
            </ul>
            <Link to="/funnels" className="mt-3 inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-700">
              예상결과 퍼널 관제로 이동 →
            </Link>
          </section>
        </div>

        {/* 시간대별 상세 테이블 */}
        <section className="mt-5 kpi-card overflow-hidden p-0">
          <div className="border-b border-slate-200 px-4 py-3">
            <h2 className="text-sm font-semibold text-slate-900">시간대별 상세</h2>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {range === "today" ? "오늘" : range === "30m" ? "최근 30분" : "최근 1시간"} 구간을 {bucket}분씩 쪼갠 {buckets.length}개 행 — 위 차트와 같은 데이터입니다. 행 클릭 시 메시지 상세가 열립니다.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[10px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">시작 시각</th>
                  <th className="px-4 py-2.5 text-right">요청</th>
                  <th className="px-4 py-2.5 text-right">성공</th>
                  <th className="px-4 py-2.5 text-right">실패</th>
                  <th className="px-4 py-2.5 text-right">대기</th>
                  <th className="px-4 py-2.5 text-right">미발송</th>
                  <th className="px-4 py-2.5">주요 실패 사유</th>
                  <th className="px-4 py-2.5 text-right">최종 성공률</th>
                  <th className="px-4 py-2.5">상태</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {buckets.map((b, i) => {
                  const start = new Date(from.getTime() + i * bucket * 60 * 1000)
                  const end = new Date(start.getTime() + bucket * 60 * 1000)
                  return (
                    <tr
                      key={b.startTime}
                      onClick={() =>
                        setDrawerWindow({ from: start, to: end, title: `메시지 상세 · ${b.startTime}` })
                      }
                      className={[
                        "cursor-pointer hover:bg-slate-100",
                        b.health === "error" ? "bg-rose-50" : "",
                      ].join(" ")}
                    >
                      <td className="px-4 py-2 tabular-nums">{b.startTime}</td>
                      <td className="px-4 py-2 text-right tabular-nums">{b.request}</td>
                      <td className="px-4 py-2 text-right tabular-nums text-emerald-700">{b.success}</td>
                      <td className={`px-4 py-2 text-right tabular-nums ${b.failure > 0 ? "text-rose-700" : "text-slate-500"}`}>{b.failure}</td>
                      <td className={`px-4 py-2 text-right tabular-nums ${b.pending > 0 ? "text-amber-700" : "text-slate-500"}`}>{b.pending}</td>
                      <td className={`px-4 py-2 text-right tabular-nums ${b.unsent > 0 ? "text-cyan-700" : "text-slate-500"}`}>{b.unsent}</td>
                      <td className="px-4 py-2 text-slate-500">{b.topReason}</td>
                      <td className={`px-4 py-2 text-right tabular-nums ${b.health === "ok" ? "text-emerald-700" : b.health === "warn" ? "text-amber-700" : "text-rose-700"}`}>{fmtPct(b.successRate)}</td>
                      <td className="px-4 py-2"><StatusBadge status={b.health} /></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <MessageDrawer
        open={!!drawerWindow}
        onClose={() => setDrawerWindow(null)}
        windowStart={drawerWindow?.from ?? null}
        windowEnd={drawerWindow?.to ?? null}
        title={drawerWindow?.title}
      />
    </>
  )
}

function Stat({
  label,
  value,
  hint,
  tone,
}: {
  label: string
  value: string
  hint: string
  tone: "muted" | "warn" | "danger"
}) {
  const cls = tone === "danger" ? "text-rose-700" : tone === "warn" ? "text-amber-700" : "text-slate-800"
  return (
    <div>
      <div className="text-[11px] text-slate-500">{label}</div>
      <div className={`mt-0.5 text-base font-semibold ${cls}`}>{value}</div>
      <div className="mt-0.5 text-[11px] text-slate-500">{hint}</div>
    </div>
  )
}
