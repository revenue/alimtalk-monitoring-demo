import { createFileRoute } from "@tanstack/react-router"
import { useMemo, useState } from "react"
import { Download } from "lucide-react"
import PageHeader from "../components/PageHeader"
import {
  DEMO_NOW,
  generateMessages,
  getRecentSlackAlerts,
  STATUS_CODES,
  type Message,
  type StatusKind,
} from "../data/mock"

type Tab = "messages" | "slack"
const TABS: Tab[] = ["messages", "slack"]
const STATUS_KINDS = ["success", "failure", "pending"] as const

interface MessagesSearch {
  tab?: Tab
  status?: StatusKind
  code?: string
  q?: string
  phone?: string
}

export const Route = createFileRoute("/messages")({
  component: MessagesPage,
  validateSearch: (s: Record<string, unknown>): MessagesSearch => ({
    tab: TABS.includes(s.tab as Tab) ? (s.tab as Tab) : undefined,
    status: STATUS_KINDS.includes(s.status as (typeof STATUS_KINDS)[number])
      ? (s.status as StatusKind)
      : undefined,
    code: typeof s.code === "string" ? s.code : undefined,
    q: typeof s.q === "string" ? s.q : undefined,
    phone: typeof s.phone === "string" ? s.phone : undefined,
  }),
})

function MessagesPage() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const tab: Tab = search.tab ?? "messages"
  const statusKind: "" | StatusKind = search.status ?? ""
  const code: string = search.code ?? ""
  const idQ: string = search.q ?? ""
  const phone: string = search.phone ?? ""

  const setTab = (t: Tab) => navigate({ search: prev => ({ ...prev, tab: t }), replace: true })
  const setStatusKind = (s: "" | StatusKind) =>
    navigate({ search: prev => ({ ...prev, status: s || undefined }), replace: true })
  const setCode = (v: string) => navigate({ search: prev => ({ ...prev, code: v || undefined }), replace: true })
  const setIdQ = (v: string) => navigate({ search: prev => ({ ...prev, q: v || undefined }), replace: true })
  const setPhone = (v: string) => navigate({ search: prev => ({ ...prev, phone: v || undefined }), replace: true })

  const all = useMemo(() => {
    const to = DEMO_NOW
    const from = new Date(to.getTime() - 6 * 60 * 60 * 1000)
    return generateMessages({ from, to, count: 200 })
  }, [])

  const rows = all.filter(m => {
    if (statusKind && m.status !== statusKind) return false
    if (code && !m.statusCode.includes(code.trim())) return false
    if (idQ && !(m.messageId.includes(idQ.trim()) || m.groupId.includes(idQ.trim()) || m.templateCode.includes(idQ.trim()))) return false
    if (phone && !m.phoneNumber.includes(phone.trim())) return false
    return true
  })

  const alerts = getRecentSlackAlerts()

  return (
    <>
      <PageHeader
        title="메시지 검색 · Slack"
        subtitle="messageId / groupId / 템플릿 / 상태 / 수신번호 부분일치로 메시지를 정밀 검색하고, Slack 자동 알림 이력을 함께 확인합니다."
      />
      <div className="px-6 py-5">
        <div className="mb-4 flex items-center gap-1 text-xs">
          <button onClick={() => setTab("messages")} className={`btn ${tab === "messages" ? "btn-active" : ""}`}>메시지 ({rows.length})</button>
          <button onClick={() => setTab("slack")} className={`btn ${tab === "slack" ? "btn-active" : ""}`}>Slack 이력 ({alerts.length})</button>
        </div>

        {tab === "messages" && (
          <>
            <div className="mb-3 grid grid-cols-2 gap-2 md:grid-cols-5 text-xs">
              <input className="rounded-md border border-slate-300 bg-white px-2 py-1.5" placeholder="messageId / groupId / template" value={idQ} onChange={e => setIdQ(e.target.value)} />
              <input className="rounded-md border border-slate-300 bg-white px-2 py-1.5" placeholder="statusCode (예: 4000)" value={code} onChange={e => setCode(e.target.value)} />
              <input className="rounded-md border border-slate-300 bg-white px-2 py-1.5" placeholder="수신번호 끝 4자리" value={phone} onChange={e => setPhone(e.target.value)} />
              <select className="rounded-md border border-slate-300 bg-white px-2 py-1.5" value={statusKind} onChange={e => setStatusKind(e.target.value as "" | StatusKind)}>
                <option value="">전체 상태</option>
                <option value="success">성공</option>
                <option value="failure">실패</option>
                <option value="pending">대기</option>
              </select>
              <button className="btn" onClick={() => downloadCsv(rows)}>
                <Download className="h-3.5 w-3.5" /> CSV
              </button>
            </div>

            <section className="kpi-card overflow-hidden p-0">
              <div className="max-h-[60vh] overflow-auto">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-white text-[10px] uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2">messageId</th>
                      <th className="px-3 py-2">groupId</th>
                      <th className="px-3 py-2">template</th>
                      <th className="px-3 py-2">수신번호</th>
                      <th className="px-3 py-2">code</th>
                      <th className="px-3 py-2">사유</th>
                      <th className="px-3 py-2">created</th>
                      <th className="px-3 py-2">received</th>
                      <th className="px-3 py-2">출처</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-700">
                    {rows.length === 0 && (
                      <tr><td className="px-3 py-6 text-center text-slate-500" colSpan={9}>조건과 일치하는 메시지가 없습니다.</td></tr>
                    )}
                    {rows.slice(0, 200).map(m => (
                      <tr key={m.messageId} className="hover:bg-slate-100">
                        <td className="px-3 py-2 font-mono text-slate-800">{m.messageId}</td>
                        <td className="px-3 py-2 font-mono text-slate-500">{m.groupId}</td>
                        <td className="px-3 py-2 text-slate-500">{m.templateCode}</td>
                        <td className="px-3 py-2 tabular-nums">{m.phoneNumber}</td>
                        <td className={`px-3 py-2 font-mono ${m.status === "success" ? "text-emerald-700" : m.status === "failure" ? "text-rose-700" : "text-amber-700"}`}>{m.statusCode}</td>
                        <td className="px-3 py-2">{m.reason}</td>
                        <td className="px-3 py-2 tabular-nums text-slate-500">{m.dateCreated.slice(11)}</td>
                        <td className="px-3 py-2 tabular-nums text-slate-500">{m.dateReceived.slice(11)}</td>
                        <td className="px-3 py-2 text-[11px] text-slate-500">{m.source}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {rows.length > 200 && <div className="border-t border-slate-200 px-3 py-2 text-[11px] text-slate-500">{rows.length - 200}개의 행이 더 있습니다 — 필터를 좁혀주세요.</div>}
            </section>
          </>
        )}

        {tab === "slack" && (
          <section className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {alerts.map(a => (
              <article key={a.id} className="kpi-card">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span className="tabular-nums">{a.windowStart.slice(11, 16)} ~ {a.windowEnd.slice(11, 16)}</span>
                  {a.sentResult === "ok" ? <span className="badge badge-ok">전송</span> : <span className="badge badge-error">실패</span>}
                </div>
                <div className="mt-1.5 text-sm font-medium text-slate-900">{a.preview}</div>
                <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                  <div><div className="text-slate-500">실패율</div><div className="text-rose-700 tabular-nums">{a.failureRate.toFixed(1)}%</div></div>
                  <div><div className="text-slate-500">실패</div><div className="tabular-nums">{a.failureCount}/{a.requestCount}</div></div>
                  <div><div className="text-slate-500">주요 코드</div><div className="font-mono text-slate-800">{a.topStatusCode}</div></div>
                </div>
                <div className="mt-2 text-[11px] text-slate-500">{STATUS_CODES[a.topStatusCode].label}</div>
              </article>
            ))}
          </section>
        )}
      </div>
    </>
  )
}

function downloadCsv(rows: Message[]) {
  const head = ["messageId","groupId","templateCode","phone","statusCode","status","reason","dateCreated","dateReceived","source"]
  const csv = [head.join(","), ...rows.map(r => [r.messageId, r.groupId, r.templateCode, r.phoneNumber, r.statusCode, r.status, r.reason, r.dateCreated, r.dateReceived, r.source].join(","))].join("\n")
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }))
  const a = document.createElement("a"); a.href = url; a.download = "messages.csv"; a.click(); URL.revokeObjectURL(url)
}
