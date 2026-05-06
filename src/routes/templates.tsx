import { createFileRoute } from "@tanstack/react-router"
import { useMemo, useState } from "react"
import { Download, X } from "lucide-react"
import PageHeader from "../components/PageHeader"
import { fmtPct, FUNNELS, getTemplates, type ReviewStatus, type Template } from "../data/mock"

const REVIEW_OPTIONS: ReviewStatus[] = ["approved", "review", "rejected", "suspended", "expired"]
const CATEGORY_OPTIONS = ["예상결과", "환급안내", "신고납부", "리마인드", "안내"] as const

interface TemplatesSearch {
  funnel?: string
  category?: string
  review?: ReviewStatus
}

export const Route = createFileRoute("/templates")({
  component: TemplatesPage,
  validateSearch: (s: Record<string, unknown>): TemplatesSearch => ({
    funnel: typeof s.funnel === "string" ? s.funnel : undefined,
    category: typeof s.category === "string" ? s.category : undefined,
    review: REVIEW_OPTIONS.includes(s.review as ReviewStatus) ? (s.review as ReviewStatus) : undefined,
  }),
})

const REVIEW_LABEL: Record<ReviewStatus, { label: string; cls: string }> = {
  approved:  { label: "승인",   cls: "badge-ok" },
  review:    { label: "검수중", cls: "badge-info" },
  rejected:  { label: "반려",   cls: "badge-error" },
  suspended: { label: "일시중지", cls: "badge-warn" },
  expired:   { label: "만료",   cls: "badge-muted" },
}

function TemplatesPage() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const funnel: string = search.funnel ?? ""
  const category: string = search.category ?? ""
  const review: "" | ReviewStatus = search.review ?? ""
  const setFunnel = (v: string) => navigate({ search: prev => ({ ...prev, funnel: v || undefined }), replace: true })
  const setCategory = (v: string) =>
    navigate({ search: prev => ({ ...prev, category: v || undefined }), replace: true })
  const setReview = (v: "" | ReviewStatus) =>
    navigate({ search: prev => ({ ...prev, review: v || undefined }), replace: true })
  const [drawer, setDrawer] = useState<Template | null>(null)

  const all = useMemo(() => getTemplates(), [])
  const rows = all.filter(t => {
    if (funnel && t.funnelId !== funnel) return false
    if (category && t.category !== category) return false
    if (review && t.reviewStatus !== review) return false
    return true
  })

  const blocked = all.filter(t => t.reviewStatus === "rejected" || t.reviewStatus === "suspended").length

  return (
    <>
      <PageHeader
        title="템플릿 할당 현황"
        subtitle={`퍼널 ↔ 템플릿 매핑 + 카카오 검수 상태. 발송이 즉시 중단된 템플릿(반려·일시중지) ${blocked}건. 등록·수정은 Solapi 콘솔에서 진행.`}
        right={
          <button className="btn" onClick={() => downloadCsv(rows)}>
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
        }
      />
      <div className="px-6 py-5">
        <div className="mb-4 grid grid-cols-1 gap-2 md:grid-cols-4 text-xs">
          <select className="rounded-md border border-slate-300 bg-white px-2 py-1.5" value={funnel} onChange={e => setFunnel(e.target.value)}>
            <option value="">전체 퍼널</option>
            {FUNNELS.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
          <select className="rounded-md border border-slate-300 bg-white px-2 py-1.5" value={category} onChange={e => setCategory(e.target.value)}>
            <option value="">전체 카테고리</option>
            {["예상결과", "환급안내", "신고납부", "리마인드", "안내"].map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="rounded-md border border-slate-300 bg-white px-2 py-1.5" value={review} onChange={e => setReview(e.target.value as "" | ReviewStatus)}>
            <option value="">전체 검수 상태</option>
            <option value="approved">승인</option>
            <option value="review">검수중</option>
            <option value="rejected">반려</option>
            <option value="suspended">일시중지</option>
            <option value="expired">만료</option>
          </select>
          <div className="text-right text-slate-500 self-center">매칭 {rows.length}건</div>
        </div>

        <section className="kpi-card overflow-hidden p-0">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">퍼널</th>
                <th className="px-4 py-2.5">템플릿 코드</th>
                <th className="px-4 py-2.5">카테고리</th>
                <th className="px-4 py-2.5">검수 상태</th>
                <th className="px-4 py-2.5">반려 / 일시중지 사유</th>
                <th className="px-4 py-2.5">최근 사용</th>
                <th className="px-4 py-2.5 text-right">7일 성공률</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700">
              {rows.map(t => {
                const f = FUNNELS.find(x => x.id === t.funnelId)!
                const review = REVIEW_LABEL[t.reviewStatus]
                const blocked = t.reviewStatus === "rejected" || t.reviewStatus === "suspended"
                return (
                  <tr
                    key={t.code}
                    onClick={() => setDrawer(t)}
                    className={`cursor-pointer hover:bg-slate-100 ${blocked ? "bg-rose-50" : ""}`}
                  >
                    <td className="px-4 py-2.5">{f.name}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-800">{t.code}</td>
                    <td className="px-4 py-2.5"><span className="badge badge-info">{t.category}</span></td>
                    <td className="px-4 py-2.5"><span className={`badge ${review.cls}`}>{review.label}</span></td>
                    <td className={`px-4 py-2.5 ${blocked ? "text-rose-700" : "text-slate-500"}`}>
                      {t.rejectReason ?? "—"}
                    </td>
                    <td className="px-4 py-2.5 tabular-nums text-slate-500">{t.lastUsedAt}</td>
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
      <div className="absolute right-0 top-0 flex h-full w-[520px] max-w-[95vw] flex-col bg-white border-l border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900">템플릿 상세 · {template.code}</h2>
          <button className="btn" onClick={onClose}><X className="h-3.5 w-3.5" /> 닫기</button>
        </div>
        <div className="flex-1 overflow-auto p-5 text-sm">
          <div className="text-slate-700">{template.name}</div>
          <div className="mt-1 text-xs text-slate-500">카테고리 · {template.category}</div>
          <div className="mt-4 text-[11px] uppercase text-slate-500">메시지 미리보기</div>
          <pre className="mt-1 whitespace-pre-wrap rounded-md border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800">{template.preview}</pre>
          <div className="mt-4 text-[11px] uppercase text-slate-500">변수</div>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {template.variables.map(v => <span key={v} className="rounded bg-slate-200 px-2 py-0.5 text-xs font-mono text-slate-800">{`#{${v}}`}</span>)}
          </div>
        </div>
      </div>
    </div>
  )
}

function downloadCsv(rows: Template[]) {
  const head = ["funnelId","code","name","category","reviewStatus","rejectReason","reviewedAt","lastUsedAt","successRate7d"]
  const csv = [
    head.join(","),
    ...rows.map(r => [r.funnelId, r.code, r.name, r.category, r.reviewStatus, `"${(r.rejectReason ?? "").replaceAll("\"", "\"\"")}"`, r.reviewedAt, r.lastUsedAt, r.successRate7d].join(",")),
  ].join("\n")
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }))
  const a = document.createElement("a"); a.href = url; a.download = "templates.csv"; a.click(); URL.revokeObjectURL(url)
}
