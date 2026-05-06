import { createFileRoute } from "@tanstack/react-router"
import { useMemo, useState } from "react"
import { Download, X } from "lucide-react"
import PageHeader from "../components/PageHeader"
import { fmtPct, FUNNELS, getTemplates, type Template } from "../data/mock"

export const Route = createFileRoute("/templates")({ component: TemplatesPage })

function TemplatesPage() {
  const [funnel, setFunnel] = useState("")
  const [category, setCategory] = useState("")
  const [active, setActive] = useState<"" | "true" | "false">("")
  const [drawer, setDrawer] = useState<Template | null>(null)

  const all = useMemo(() => getTemplates(), [])
  const rows = all.filter(t => {
    if (funnel && t.funnelId !== funnel) return false
    if (category && t.category !== category) return false
    if (active === "true" && !t.active) return false
    if (active === "false" && t.active) return false
    return true
  })

  return (
    <>
      <PageHeader
        title="템플릿 할당 현황"
        subtitle="퍼널 ↔ 템플릿 매핑을 조회 전용으로 보여줍니다. 등록·수정·삭제는 Solapi 콘솔에서 진행."
        right={
          <button className="btn" onClick={() => downloadCsv(rows)}>
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
        }
      />
      <div className="px-6 py-5">
        <div className="mb-4 grid grid-cols-1 gap-2 md:grid-cols-4 text-xs">
          <select className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5" value={funnel} onChange={e => setFunnel(e.target.value)}>
            <option value="">전체 퍼널</option>
            {FUNNELS.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
          <select className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5" value={category} onChange={e => setCategory(e.target.value)}>
            <option value="">전체 카테고리</option>
            {["예상결과", "환급안내", "신고납부", "리마인드", "안내"].map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5" value={active} onChange={e => setActive(e.target.value as "" | "true" | "false")}>
            <option value="">전체 상태</option>
            <option value="true">활성</option>
            <option value="false">비활성</option>
          </select>
          <div className="text-right text-slate-500 self-center">매칭 {rows.length}건</div>
        </div>

        <section className="kpi-card overflow-hidden p-0">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/40 text-[10px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">퍼널</th>
                <th className="px-4 py-2.5">템플릿 코드</th>
                <th className="px-4 py-2.5">이름</th>
                <th className="px-4 py-2.5">카테고리</th>
                <th className="px-4 py-2.5">상태</th>
                <th className="px-4 py-2.5">최근 사용</th>
                <th className="px-4 py-2.5 text-right">7일 성공률</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300">
              {rows.map(t => {
                const f = FUNNELS.find(x => x.id === t.funnelId)!
                return (
                  <tr key={t.code} onClick={() => setDrawer(t)} className="cursor-pointer hover:bg-slate-900/60">
                    <td className="px-4 py-2.5">{f.name}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-200">{t.code}</td>
                    <td className="px-4 py-2.5">{t.name}</td>
                    <td className="px-4 py-2.5"><span className="badge badge-info">{t.category}</span></td>
                    <td className="px-4 py-2.5">{t.active ? <span className="badge badge-ok">활성</span> : <span className="badge badge-muted">비활성</span>}</td>
                    <td className="px-4 py-2.5 tabular-nums text-slate-400">{t.lastUsedAt}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{fmtPct(t.successRate7d, 1)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </section>
      </div>

      {drawer && <Drawer template={drawer} onClose={() => setDrawer(null)} />}
    </>
  )
}

function Drawer({ template, onClose }: { template: Template; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-40">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="absolute right-0 top-0 flex h-full w-[520px] max-w-[95vw] flex-col bg-slate-950 border-l border-slate-800">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-white">템플릿 상세 · {template.code}</h2>
          <button className="btn" onClick={onClose}><X className="h-3.5 w-3.5" /> 닫기</button>
        </div>
        <div className="flex-1 overflow-auto p-5 text-sm">
          <div className="text-slate-300">{template.name}</div>
          <div className="mt-1 text-xs text-slate-500">카테고리 · {template.category}</div>
          <div className="mt-4 text-[11px] uppercase text-slate-500">메시지 미리보기</div>
          <pre className="mt-1 whitespace-pre-wrap rounded-md border border-slate-800 bg-slate-900/40 p-3 text-xs text-slate-200">{template.preview}</pre>
          <div className="mt-4 text-[11px] uppercase text-slate-500">변수</div>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {template.variables.map(v => <span key={v} className="rounded bg-slate-800 px-2 py-0.5 text-xs font-mono text-slate-200">{`#{${v}}`}</span>)}
          </div>
        </div>
      </div>
    </div>
  )
}

function downloadCsv(rows: Template[]) {
  const head = ["funnelId","code","name","category","active","lastUsedAt","successRate7d"]
  const csv = [head.join(","), ...rows.map(r => [r.funnelId, r.code, r.name, r.category, r.active, r.lastUsedAt, r.successRate7d].join(","))].join("\n")
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }))
  const a = document.createElement("a"); a.href = url; a.download = "templates.csv"; a.click(); URL.revokeObjectURL(url)
}
