import { createFileRoute, Link } from "@tanstack/react-router"
import { Filter } from "lucide-react"
import PageHeader from "../components/PageHeader"

export const Route = createFileRoute("/groups")({ component: GroupsPage })

function GroupsPage() {
  return (
    <>
      <PageHeader title="발송 그룹" subtitle="후속 단계 — v2.x 에서 제공 예정." />
      <div className="px-6 py-10">
        <div className="kpi-card mx-auto flex max-w-xl flex-col items-center gap-3 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-800 text-slate-300">
            <Filter className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-semibold text-white">이 화면은 v2.x 에서 제공됩니다</h2>
          <p className="text-sm text-slate-400">
            `groupId` 기준으로 발송 그룹 단위 성공률 추이와 캠페인 비교를 보여주는 화면입니다.
            지금은 개별 메시지 단위 검색을 [메시지 검색·Slack](/messages) 에서 사용해 주세요.
          </p>
          <div className="mt-2 flex gap-2 text-xs">
            <Link to="/messages" className="btn">메시지 검색으로</Link>
            <Link to="/" className="btn">시간 단위 관제로</Link>
          </div>
        </div>
      </div>
    </>
  )
}
