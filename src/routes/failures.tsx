import { createFileRoute, Link } from "@tanstack/react-router"
import { ShieldAlert } from "lucide-react"
import PageHeader from "../components/PageHeader"

export const Route = createFileRoute("/failures")({ component: FailuresPage })

function FailuresPage() {
  return (
    <>
      <PageHeader title="실패 분석" subtitle="후속 단계 — v2.x 에서 제공 예정." />
      <div className="px-6 py-10">
        <div className="kpi-card mx-auto flex max-w-xl flex-col items-center gap-3 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-800 text-rose-300">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-semibold text-white">이 화면은 v2.x 에서 제공됩니다</h2>
          <p className="text-sm text-slate-400">
            statusCode 별 실패 비중·추이·연관 템플릿을 분석하는 화면입니다.
            지금은 [시간 단위 관제](/) 의 "주요 실패 사유" 컬럼과 [알림/장애](/alerts) 페이지의 Slack 알림 카드를 함께 보시면 유사한 정보를 얻을 수 있습니다.
          </p>
          <div className="mt-2 flex gap-2 text-xs">
            <Link to="/" className="btn">시간 단위 관제로</Link>
            <Link to="/alerts" className="btn">알림/장애로</Link>
          </div>
        </div>
      </div>
    </>
  )
}
