import { createFileRoute } from "@tanstack/react-router"
import { useMemo, useState } from "react"
import { Download } from "lucide-react"
import PageHeader from "../components/PageHeader"
import StatusBadge from "../components/StatusBadge"
import MessageDrawer from "../components/MessageDrawer"
import { DEMO_NOW, fmtPct, generateGroups, type GroupSummary } from "../data/mock"

type RangeKey = "1h" | "today" | "24h"
type HealthFilter = "all" | "ok" | "warn" | "error"

const RANGES: RangeKey[] = ["1h", "today", "24h"]
const HEALTHS: HealthFilter[] = ["all", "ok", "warn", "error"]

interface Search {
  range?: RangeKey
  health?: HealthFilter
  q?: string
}

export const Route = createFileRoute("/groups")({
  component: GroupsPage,
  validateSearch: (s: Record<string, unknown>): Search => ({
    range: RANGES.includes(s.range as RangeKey) ? (s.range as RangeKey) : undefined,
    health: HEALTHS.includes(s.health as HealthFilter) ? (s.health as HealthFilter) : undefined,
    q: typeof s.q === "string" ? s.q : undefined,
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

function GroupsPage() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const range: RangeKey = search.range ?? "24h"
  const healthFilter: HealthFilter = search.health ?? "all"
  const q: string = search.q ?? ""
  const setRange = (r: RangeKey) => navigate({ search: prev => ({ ...prev, range: r }), replace: true })
  const setHealthFilter = (h: HealthFilter) => navigate({ search: prev => ({ ...prev, health: h }), replace: true })
  const setQ = (v: string) => navigate({ search: prev => ({ ...prev, q: v || undefined }), replace: true })
  const [drawer, setDrawer] = useState<GroupSummary | null>(null)

  const { from, to } = useMemo(() => rangeWindow(range), [range])
  const all = useMemo(() => generateGroups({ from, to, count: 220 }), [from, to])
  const rows = all.filter(g => {
    if (healthFilter !== "all" && g.health !== healthFilter) return false
    if (q && !(g.groupId.includes(q.trim()) || g.templateCode.includes(q.trim()) || g.funnelName.includes(q.trim()))) return false
    return true
  })

  const summary = {
    total: rows.length,
    messages: rows.reduce((s, g) => s + g.count, 0),
    failed: rows.reduce((s, g) => s + g.failure, 0),
    avgRate: rows.length === 0 ? 0 : rows.reduce((s, g) => s + g.successRate, 0) / rows.length,
  }

  return (
    <>
      <PageHeader
        title="발송 그룹"
        subtitle={`groupId 단위로 묶어서 그룹별 발송량·성공률·주요 실패 사유를 한눈에 봅니다. ${summary.total}개 그룹 / ${summary.messages.toLocaleString()}건 메시지.`}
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

      <div className="px-6 py-5">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="그룹 수" value={summary.total.toLocaleString()} />
          <Stat label="총 메시지" value={summary.messages.toLocaleString()} />
          <Stat label="총 실패" value={summary.failed.toLocaleString()} tone={summary.failed > 0 ? "error" : "muted"} />
          <Stat label="평균 그룹 성공률" value={`${summary.avgRate.toFixed(1)}%`} tone={summary.avgRate < 95 ? "error" : summary.avgRate < 98 ? "warn" : "ok"} />
        </div>

        <div className="mt-5 mb-3 grid grid-cols-1 gap-2 md:grid-cols-4 text-xs">
          <input
            className="rounded-md border border-slate-300 bg-white px-2 py-1.5"
            placeholder="groupId / 템플릿 / 퍼널명"
            value={q}
            onChange={e => setQ(e.target.value)}
          />
          <select
            className="rounded-md border border-slate-300 bg-white px-2 py-1.5"
            value={healthFilter}
            onChange={e => setHealthFilter(e.target.value as HealthFilter)}
          >
            <option value="all">전체 상태</option>
            <option value="ok">정상</option>
            <option value="warn">주의</option>
            <option value="error">장애</option>
          </select>
          <div className="text-slate-500 self-center">매칭 {rows.length}건</div>
          <button className="btn justify-self-end" onClick={() => downloadCsv(rows)}>
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
        </div>

        <section className="kpi-card overflow-hidden p-0">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">groupId</th>
                <th className="px-4 py-2.5">퍼널</th>
                <th className="px-4 py-2.5">템플릿</th>
                <th className="px-4 py-2.5">시작 / 끝</th>
                <th className="px-4 py-2.5 text-right">건수</th>
                <th className="px-4 py-2.5 text-right">성공</th>
                <th className="px-4 py-2.5 text-right">실패</th>
                <th className="px-4 py-2.5 text-right">성공률</th>
                <th className="px-4 py-2.5">주요 실패</th>
                <th className="px-4 py-2.5">상태</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700">
              {rows.length === 0 && (
                <tr><td className="px-4 py-6 text-center text-slate-500" colSpan={10}>조건과 일치하는 그룹이 없습니다.</td></tr>
              )}
              {rows.slice(0, 200).map(g => (
                <tr key={g.groupId} onClick={() => setDrawer(g)} className="cursor-pointer hover:bg-slate-100">
                  <td className="px-4 py-2.5 font-mono text-slate-800">{g.groupId}</td>
                  <td className="px-4 py-2.5">{g.funnelName}</td>
                  <td className="px-4 py-2.5 font-mono text-slate-500">{g.templateCode}</td>
                  <td className="px-4 py-2.5 tabular-nums text-slate-500">{g.firstAt.slice(11, 16)} ~ {g.lastAt.slice(11, 16)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{g.count}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-emerald-700">{g.success}</td>
                  <td className={`px-4 py-2.5 text-right tabular-nums ${g.failure > 0 ? "text-rose-700" : "text-slate-500"}`}>{g.failure}</td>
                  <td className={`px-4 py-2.5 text-right tabular-nums ${g.health === "ok" ? "text-emerald-700" : g.health === "warn" ? "text-amber-700" : "text-rose-700"}`}>{fmtPct(g.successRate)}</td>
                  <td className="px-4 py-2.5 text-slate-500">{g.topReason}</td>
                  <td className="px-4 py-2.5"><StatusBadge status={g.health} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length > 200 && (
            <div className="border-t border-slate-200 px-3 py-2 text-[11px] text-slate-500">
              {rows.length - 200}개의 그룹이 더 있습니다 — 필터로 좁혀주세요.
            </div>
          )}
        </section>
      </div>

      <MessageDrawer
        open={!!drawer}
        onClose={() => setDrawer(null)}
        windowStart={drawer ? new Date(drawer.firstAt) : null}
        windowEnd={drawer ? new Date(drawer.lastAt) : null}
        funnelId={drawer?.funnelId}
        title={drawer ? `메시지 상세 · ${drawer.groupId}` : undefined}
      />
    </>
  )
}

function Stat({ label, value, tone = "muted" }: { label: string; value: string; tone?: "ok" | "warn" | "error" | "muted" }) {
  const cls = tone === "ok" ? "text-emerald-700" : tone === "warn" ? "text-amber-700" : tone === "error" ? "text-rose-700" : "text-slate-900"
  return (
    <div className="kpi-card">
      <div className="text-[11px] text-slate-500">{label}</div>
      <div className={`mt-1 text-2xl font-bold tabular-nums ${cls}`}>{value}</div>
    </div>
  )
}

function downloadCsv(rows: GroupSummary[]) {
  const head = ["groupId","funnelId","templateCode","firstAt","lastAt","count","success","failure","pending","successRate","topReason","health"]
  const csv = [head.join(","), ...rows.map(g =>
    [g.groupId, g.funnelId, g.templateCode, g.firstAt, g.lastAt, g.count, g.success, g.failure, g.pending, g.successRate.toFixed(2), g.topReason, g.health].join(",")
  )].join("\n")
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }))
  const a = document.createElement("a"); a.href = url; a.download = "groups.csv"; a.click(); URL.revokeObjectURL(url)
}
