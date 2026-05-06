import { createFileRoute } from "@tanstack/react-router"
import { useMemo, useState } from "react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import PageHeader from "../components/PageHeader"
import { DEMO_NOW, fmtPct, getFailureAnalysis, STATUS_CODES } from "../data/mock"

type RangeKey = "1h" | "today" | "24h"
const RANGES: RangeKey[] = ["1h", "today", "24h"]

export const Route = createFileRoute("/failures")({
  component: FailuresPage,
  validateSearch: (s: Record<string, unknown>): { range?: RangeKey } => ({
    range: RANGES.includes(s.range as RangeKey) ? (s.range as RangeKey) : undefined,
  }),
})

function rangeWindow(k: RangeKey) {
  const to = DEMO_NOW
  if (k === "1h") return { from: new Date(to.getTime() - 60 * 60 * 1000), to }
  if (k === "24h") return { from: new Date(to.getTime() - 24 * 60 * 60 * 1000), to }
  const from = new Date(to)
  from.setHours(0, 0, 0, 0)
  return { from, to }
}

const CODE_COLORS: Record<string, string> = {
  "1042": "#ef4444",
  "1061": "#f97316",
  "2230": "#eab308",
  "3010": "#0ea5e9",
  "3118": "#a855f7",
  "9999": "#64748b",
}

function FailuresPage() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const range: RangeKey = search.range ?? "today"
  const setRange = (r: RangeKey) => navigate({ search: prev => ({ ...prev, range: r }), replace: true })
  const { from, to } = useMemo(() => rangeWindow(range), [range])
  const a = useMemo(() => getFailureAnalysis({ from, to, count: 800 }), [from, to])

  const overallRate = a.totalMessages === 0 ? 0 : (a.totalFailed / a.totalMessages) * 100
  const top = a.byCode[0]

  return (
    <>
      <PageHeader
        title="실패 분석"
        subtitle="statusCode 별 실패 비중 · 시간대별 실패율 추이 · 템플릿별 실패 Top 을 한 화면에서 확인합니다."
        right={
          <div className="flex items-center gap-1 rounded-md border border-slate-300 bg-slate-100 p-0.5">
            {(["1h", "today", "24h"] as RangeKey[]).map(k => (
              <button
                key={k}
                onClick={() => setRange(k)}
                className={`rounded px-2 py-1 text-xs ${range === k ? "bg-blue-600 text-white" : "text-slate-700 hover:bg-slate-200"}`}
              >
                {k === "1h" ? "최근 1시간" : k === "today" ? "오늘" : "최근 24시간"}
              </button>
            ))}
          </div>
        }
      />

      <div className="px-6 py-5 space-y-5">
        {/* 요약 KPI */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="전체 메시지" value={a.totalMessages.toLocaleString()} />
          <Stat label="총 실패" value={a.totalFailed.toLocaleString()} tone={a.totalFailed > 0 ? "error" : "muted"} />
          <Stat label="전체 실패율" value={fmtPct(overallRate)} tone={overallRate >= 5 ? "error" : overallRate >= 2 ? "warn" : "ok"} />
          <Stat label="가장 많은 사유" value={top ? `${top.code}` : "—"} hint={top?.label} tone="error" />
        </div>

        {/* 추이 + 분포 */}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_360px]">
          <section className="kpi-card">
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm font-semibold text-slate-900">시간대별 실패율 추이</h2>
              <span className="text-[11px] text-slate-500">30분 버킷</span>
            </div>
            <div className="mt-3 h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={a.trend} margin={{ top: 8, right: 16, bottom: 0, left: -12 }}>
                  <CartesianGrid stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="time" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} unit="%" />
                  <Tooltip
                    contentStyle={{ background: "#ffffff", border: "1px solid #cbd5e1", fontSize: 12, borderRadius: 6 }}
                    labelStyle={{ color: "#0f172a" }}
                    formatter={(v: number, name: string) => [name === "rate" ? `${v.toFixed(1)}%` : v, name === "rate" ? "실패율" : "실패 건수"]}
                  />
                  <Line type="monotone" dataKey="rate" stroke="#ef4444" strokeWidth={2} dot={false} name="rate" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="kpi-card">
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm font-semibold text-slate-900">사유별 분포</h2>
              <span className="text-[11px] text-slate-500">실패 메시지 기준</span>
            </div>
            <ul className="mt-3 space-y-2.5">
              {a.byCode.map(c => (
                <li key={c.code}>
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ background: CODE_COLORS[c.code] ?? "#64748b" }} />
                      <span className="font-mono text-slate-800">{c.code}</span>
                      <span className="truncate text-slate-500">{c.label}</span>
                    </div>
                    <span className="tabular-nums text-slate-500 shrink-0">{c.count}건 · {c.share.toFixed(1)}%</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${c.share}%`, background: CODE_COLORS[c.code] ?? "#64748b" }}
                    />
                  </div>
                </li>
              ))}
              {a.byCode.length === 0 && <li className="text-xs text-slate-500">실패 메시지가 없습니다.</li>}
            </ul>
          </section>
        </div>

        {/* 템플릿별 실패 Top */}
        <section className="kpi-card">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-semibold text-slate-900">템플릿별 실패 Top</h2>
            <span className="text-[11px] text-slate-500">실패 건수 내림차순</span>
          </div>
          <div className="mt-3 h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={a.byTemplate.slice(0, 9)} layout="vertical" margin={{ top: 8, right: 24, bottom: 0, left: 100 }}>
                <CartesianGrid stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" stroke="#64748b" fontSize={11} />
                <YAxis dataKey="funnelName" type="category" stroke="#64748b" fontSize={11} width={180} />
                <Tooltip
                  contentStyle={{ background: "#ffffff", border: "1px solid #cbd5e1", fontSize: 12, borderRadius: 6 }}
                  labelStyle={{ color: "#0f172a" }}
                  formatter={(v: number) => [v, "실패"]}
                />
                <Bar dataKey="failed" fill="#ef4444" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 overflow-hidden rounded-md border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[10px] uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">퍼널</th>
                  <th className="px-3 py-2">템플릿</th>
                  <th className="px-3 py-2 text-right">전체</th>
                  <th className="px-3 py-2 text-right">실패</th>
                  <th className="px-3 py-2 text-right">실패율</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {a.byTemplate.slice(0, 9).map(t => (
                  <tr key={t.code} className="hover:bg-slate-100">
                    <td className="px-3 py-2">{t.funnelName}</td>
                    <td className="px-3 py-2 font-mono text-slate-500">{t.code}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{t.total}</td>
                    <td className={`px-3 py-2 text-right tabular-nums ${t.failed > 0 ? "text-rose-700" : "text-slate-500"}`}>{t.failed}</td>
                    <td className={`px-3 py-2 text-right tabular-nums ${t.rate >= 5 ? "text-rose-700" : t.rate >= 2 ? "text-amber-700" : "text-slate-700"}`}>{fmtPct(t.rate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 사유 코드 가이드 */}
        <section className="kpi-card">
          <h2 className="text-sm font-semibold text-slate-900">실패 코드 가이드</h2>
          <p className="mt-1 text-xs text-slate-500">Solapi statusCode 표준 + 자주 발생하는 사유</p>
          <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2 text-xs">
            {Object.entries(STATUS_CODES)
              .filter(([_, m]) => m.kind === "failure")
              .map(([code, m]) => (
                <div key={code} className="flex items-start gap-2 rounded-md border border-slate-200 bg-slate-50 p-2.5">
                  <span className="mt-0.5 inline-flex shrink-0 items-center rounded-md bg-rose-100 px-1.5 py-0.5 font-mono text-rose-700">{code}</span>
                  <div className="min-w-0">
                    <div className="text-slate-800 font-medium">{m.label}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">{describeCode(code)}</div>
                  </div>
                </div>
              ))}
          </div>
        </section>
      </div>
    </>
  )
}

function describeCode(code: string) {
  switch (code) {
    case "1042": return "발송 본문이 등록된 템플릿과 일치하지 않을 때 발생. 템플릿 본문 / 변수명 검증 필요."
    case "1061": return "동일 수신번호로 중복 요청. 중복 차단 또는 수신자 리스트 정제 필요."
    case "2230": return "수신자가 080 수신거부. 발송 대상에서 자동 제외 필요."
    case "3010": return "단말기에서 메시지를 수신하지 못함. 일시 미수신·차단·전원 OFF 가능성."
    case "3118": return "메시지 서비스사(통신사·카카오) 처리 실패. 일시 인프라 이슈일 수 있어 재시도 검토."
    case "9999": return "분류되지 않은 오류. statusCode 정의를 검증하고 raw payload 로 원인 추적."
    default: return ""
  }
}

function Stat({ label, value, hint, tone = "muted" }: { label: string; value: string; hint?: string; tone?: "ok" | "warn" | "error" | "muted" }) {
  const cls = tone === "ok" ? "text-emerald-700" : tone === "warn" ? "text-amber-700" : tone === "error" ? "text-rose-700" : "text-slate-900"
  return (
    <div className="kpi-card">
      <div className="text-[11px] text-slate-500">{label}</div>
      <div className={`mt-1 text-2xl font-bold tabular-nums ${cls}`}>{value}</div>
      {hint && <div className="mt-0.5 text-[11px] text-slate-500">{hint}</div>}
    </div>
  )
}
