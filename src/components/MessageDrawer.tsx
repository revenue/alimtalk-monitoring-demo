import { useMemo, useState } from "react"
import { X } from "lucide-react"
import { generateMessages, type StatusKind, type Message } from "../data/mock"

interface Props {
  open: boolean
  onClose: () => void
  windowStart: Date | null
  windowEnd: Date | null
  funnelId?: string
  title?: string
}

export default function MessageDrawer({ open, onClose, windowStart, windowEnd, funnelId, title }: Props) {
  const [filterStatus, setFilterStatus] = useState<"" | StatusKind>("")
  const [filterCode, setFilterCode] = useState("")
  const [filterId, setFilterId] = useState("")

  const all: Message[] = useMemo(() => {
    if (!open || !windowStart || !windowEnd) return []
    return generateMessages({ from: windowStart, to: windowEnd, count: 60, funnelId })
  }, [open, windowStart, windowEnd, funnelId])

  const filtered = all.filter(m => {
    if (filterStatus && m.status !== filterStatus) return false
    if (filterCode && !m.statusCode.includes(filterCode.trim())) return false
    if (filterId && !(m.messageId.includes(filterId.trim()) || m.groupId.includes(filterId.trim()))) return false
    return true
  })

  if (!open) return null

  return (
    <div className="fixed inset-0 z-40">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="absolute right-0 top-0 flex h-full w-[820px] max-w-[95vw] flex-col bg-slate-950 border-l border-slate-800 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-white">{title ?? "메시지 상세"}</h2>
            {windowStart && windowEnd && (
              <p className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
                {fmt(windowStart)} ~ {fmt(windowEnd)} · 매칭 {filtered.length}건 / 전체 {all.length}건
              </p>
            )}
          </div>
          <button className="btn" onClick={onClose}>
            <X className="h-3.5 w-3.5" /> 닫기
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2 border-b border-slate-800 px-5 py-3 text-xs">
          <input
            className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5"
            placeholder="messageId / groupId"
            value={filterId}
            onChange={e => setFilterId(e.target.value)}
          />
          <input
            className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5"
            placeholder="statusCode (예: 4000)"
            value={filterCode}
            onChange={e => setFilterCode(e.target.value)}
          />
          <select
            className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5"
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value as "" | StatusKind)}
          >
            <option value="">전체 상태</option>
            <option value="success">성공</option>
            <option value="failure">실패</option>
            <option value="pending">대기</option>
          </select>
          <button
            className="btn"
            onClick={() => downloadCsv(filtered)}
          >
            CSV 다운로드
          </button>
        </div>

        <div className="flex-1 overflow-auto">
          <table className="w-full text-left text-[11px] text-slate-300">
            <thead className="sticky top-0 bg-slate-900/95 text-[10px] uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">messageId</th>
                <th className="px-3 py-2">groupId</th>
                <th className="px-3 py-2">templateCode</th>
                <th className="px-3 py-2">수신번호</th>
                <th className="px-3 py-2">code</th>
                <th className="px-3 py-2">status / reason</th>
                <th className="px-3 py-2">created</th>
                <th className="px-3 py-2">received</th>
                <th className="px-3 py-2">처리(s)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filtered.length === 0 && (
                <tr>
                  <td className="px-3 py-6 text-center text-slate-500" colSpan={9}>
                    조건과 일치하는 메시지가 없습니다.
                  </td>
                </tr>
              )}
              {filtered.map(m => (
                <tr key={m.messageId} className="hover:bg-slate-900/60">
                  <td className="px-3 py-2 font-mono text-slate-200">{m.messageId}</td>
                  <td className="px-3 py-2 font-mono text-slate-400">{m.groupId}</td>
                  <td className="px-3 py-2 text-slate-400">{m.templateCode}</td>
                  <td className="px-3 py-2 tabular-nums">{m.phoneNumber}</td>
                  <td className="px-3 py-2 font-mono">
                    <span
                      className={
                        m.status === "success"
                          ? "text-emerald-300"
                          : m.status === "failure"
                          ? "text-rose-300"
                          : "text-amber-300"
                      }
                    >
                      {m.statusCode}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-slate-300">{m.reason}</td>
                  <td className="px-3 py-2 tabular-nums text-slate-400">{m.dateCreated.slice(11)}</td>
                  <td className="px-3 py-2 tabular-nums text-slate-400">{m.dateReceived.slice(11)}</td>
                  <td className="px-3 py-2 tabular-nums text-slate-400">
                    {((new Date(m.dateReceived).getTime() - new Date(m.dateCreated).getTime()) / 1000).toFixed(0)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function fmt(d: Date) {
  const p = (n: number) => n.toString().padStart(2, "0")
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

function downloadCsv(rows: Message[]) {
  const head = ["messageId","groupId","templateCode","phone","statusCode","status","reason","dateCreated","dateReceived"]
  const csv = [head.join(","), ...rows.map(r =>
    [r.messageId, r.groupId, r.templateCode, r.phoneNumber, r.statusCode, r.status, r.reason, r.dateCreated, r.dateReceived].join(",")
  )].join("\n")
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `messages-${Date.now()}.csv`
  a.click()
  URL.revokeObjectURL(url)
}
