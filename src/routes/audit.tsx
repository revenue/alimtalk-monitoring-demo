import { createFileRoute } from "@tanstack/react-router"
import { useMemo, useState } from "react"
import { Download, ShieldCheck } from "lucide-react"
import PageHeader from "../components/PageHeader"
import {
  actionLabel,
  generateAuditLogs,
  type AuditLog,
} from "../data/mock"

const AUDIT_ACTIONS_LIST = [
  "search.message",
  "view.message",
  "view.full_phone",
  "export.csv",
  "view.template",
] as const satisfies readonly AuditLog["action"][]

interface AuditSearch {
  actor?: string
  action?: AuditLog["action"]
  q?: string
}

export const Route = createFileRoute("/audit")({
  component: AuditPage,
  validateSearch: (s: Record<string, unknown>): AuditSearch => ({
    actor: typeof s.actor === "string" ? s.actor : undefined,
    action: AUDIT_ACTIONS_LIST.includes(s.action as AuditLog["action"])
      ? (s.action as AuditLog["action"])
      : undefined,
    q: typeof s.q === "string" ? s.q : undefined,
  }),
})

function AuditPage() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const actor: string = search.actor ?? ""
  const action: "" | AuditLog["action"] = search.action ?? ""
  const q: string = search.q ?? ""
  const setActor = (v: string) => navigate({ search: prev => ({ ...prev, actor: v || undefined }), replace: true })
  const setAction = (v: "" | AuditLog["action"]) =>
    navigate({ search: prev => ({ ...prev, action: v || undefined }), replace: true })
  const setQ = (v: string) => navigate({ search: prev => ({ ...prev, q: v || undefined }), replace: true })

  const all = useMemo(() => generateAuditLogs(120), [])
  const rows = all.filter(l => {
    if (actor && l.actor.id !== actor) return false
    if (action && l.action !== action) return false
    if (q && !(l.target.includes(q.trim()) || l.actor.name.includes(q.trim()))) return false
    return true
  })

  const actorOptions = Array.from(new Map(all.map(l => [l.actor.id, l.actor])).values())
  const todayPiiViews = all.filter(
    l => l.action === "view.full_phone" && l.at.startsWith(all[0]?.at.slice(0, 10) ?? ""),
  ).length

  return (
    <>
      <PageHeader
        title="감사 로그"
        subtitle="누가 어떤 메시지를 검색하고 어떤 풀번호를 조회했는지 추적합니다. 마스킹·단일 권한 정책의 보완 장치입니다."
      />
      <div className="px-6 py-5 space-y-5">
        <section className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <Stat label="총 로그" value={all.length.toLocaleString()} />
          <Stat label="고유 사용자" value={String(actorOptions.length)} />
          <Stat
            label="오늘 풀번호 조회"
            value={todayPiiViews.toString()}
            tone={todayPiiViews > 5 ? "warn" : "muted"}
            hint={todayPiiViews > 5 ? "임계 (>5) 초과" : "정상"}
          />
          <div className="kpi-card flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[11px] text-slate-500">정책</div>
              <div className="mt-0.5 text-sm font-semibold text-slate-900">90일 보존 / 풀번호 조회 7일 후 알림</div>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-2 md:grid-cols-4 text-xs">
          <select className="rounded-md border border-slate-300 bg-white px-2 py-1.5" value={actor} onChange={e => setActor(e.target.value)}>
            <option value="">전체 사용자</option>
            {actorOptions.map(a => <option key={a.id} value={a.id}>{a.name} ({a.role})</option>)}
          </select>
          <select className="rounded-md border border-slate-300 bg-white px-2 py-1.5" value={action} onChange={e => setAction(e.target.value as "" | AuditLog["action"])}>
            <option value="">전체 액션</option>
            <option value="search.message">메시지 검색</option>
            <option value="view.message">메시지 상세 조회</option>
            <option value="view.full_phone">수신번호 풀번호 조회</option>
            <option value="export.csv">CSV 다운로드</option>
            <option value="view.template">템플릿 상세 조회</option>
          </select>
          <input
            className="rounded-md border border-slate-300 bg-white px-2 py-1.5"
            placeholder="대상 검색 (messageId, 번호, 이름…)"
            value={q}
            onChange={e => setQ(e.target.value)}
          />
          <button className="btn justify-self-end" onClick={() => downloadCsv(rows)}>
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
        </div>

        <section className="kpi-card overflow-hidden p-0">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">시각</th>
                <th className="px-4 py-2.5">사용자</th>
                <th className="px-4 py-2.5">액션</th>
                <th className="px-4 py-2.5">대상</th>
                <th className="px-4 py-2.5">IP</th>
                <th className="px-4 py-2.5">UA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700">
              {rows.length === 0 && (
                <tr><td className="px-4 py-6 text-center text-slate-500" colSpan={6}>일치하는 로그가 없습니다.</td></tr>
              )}
              {rows.slice(0, 200).map(l => (
                <tr key={l.id} className="hover:bg-slate-100">
                  <td className="px-4 py-2.5 tabular-nums text-slate-500">{l.at}</td>
                  <td className="px-4 py-2.5">
                    <div className="text-slate-800">{l.actor.name}</div>
                    <div className="text-[10px] text-slate-500">{l.actor.role} · {l.actor.id}</div>
                  </td>
                  <td className="px-4 py-2.5">
                    <span className={`badge ${l.action === "view.full_phone" ? "badge-error" : l.action === "export.csv" ? "badge-warn" : "badge-info"}`}>
                      {actionLabel(l.action)}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-800">{l.target}</td>
                  <td className="px-4 py-2.5 font-mono text-slate-500">{l.ip}</td>
                  <td className="px-4 py-2.5 text-slate-500">{l.userAgent}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length > 200 && (
            <div className="border-t border-slate-200 px-3 py-2 text-[11px] text-slate-500">
              {rows.length - 200}개의 로그가 더 있습니다 — 필터로 좁혀주세요.
            </div>
          )}
        </section>
      </div>
    </>
  )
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

function downloadCsv(rows: AuditLog[]) {
  const head = ["at","actorId","actorName","actorRole","action","target","ip","userAgent"]
  const csv = [
    head.join(","),
    ...rows.map(l => [l.at, l.actor.id, l.actor.name, l.actor.role, l.action, `"${l.target.replaceAll("\"", "\"\"")}"`, l.ip, l.userAgent].join(",")),
  ].join("\n")
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }))
  const a = document.createElement("a"); a.href = url; a.download = "audit.csv"; a.click(); URL.revokeObjectURL(url)
}
