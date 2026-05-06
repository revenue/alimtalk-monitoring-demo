import { createFileRoute } from "@tanstack/react-router"
import PageHeader from "../components/PageHeader"
import { FUNNELS } from "../data/mock"

export const Route = createFileRoute("/funnel-settings")({ component: FunnelSettingsPage })

function FunnelSettingsPage() {
  return (
    <>
      <PageHeader
        title="퍼널 알림톡 세팅"
        subtitle="퍼널별 임계값 / 알림 채널 / 담당자. 조회 전용 — 수정은 운영 배치 코드에서 관리합니다 (Notion MVP 10절 정책)."
      />
      <div className="px-6 py-5">
        <section className="kpi-card overflow-hidden p-0">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/40 text-[10px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">퍼널</th>
                <th className="px-4 py-2.5">카테고리</th>
                <th className="px-4 py-2.5">템플릿</th>
                <th className="px-4 py-2.5 text-right">실패율 임계</th>
                <th className="px-4 py-2.5 text-right">최소 발송량</th>
                <th className="px-4 py-2.5">알림 채널</th>
                <th className="px-4 py-2.5">담당자</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300">
              {FUNNELS.map(f => (
                <tr key={f.id} className="hover:bg-slate-900/60">
                  <td className="px-4 py-2.5">{f.name}</td>
                  <td className="px-4 py-2.5"><span className="badge badge-info">{f.category}</span></td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">{f.templateCode}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-rose-300">≥ {f.threshold.failureRate}%</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">≥ {f.threshold.minVolume}건</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">{f.slackChannel}</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">{f.ownerSlackId}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="kpi-card mt-5">
          <h2 className="text-sm font-semibold text-white">왜 이 화면은 조회 전용인가요?</h2>
          <p className="mt-2 text-xs text-slate-400">
            화면에서 슬랙 룰을 직접 추가·수정하면 무분별한 알림 채널 분산이 일어나기 쉽고, 동일 퍼널에 여러 룰이 중복으로 매핑되는 상황이 자주 발생합니다.
            그래서 NotifyOps v2 는 룰을 운영 배치 코드(`alert-rules.ts`) 한 곳에서만 관리하고, 화면은 현재 적용된 정책을 투명하게 보여주는 역할만 합니다.
            v2.x 후속에서 PR 기반의 정책 변경 흐름을 별도 화면으로 도입할 예정입니다.
          </p>
        </section>
      </div>
    </>
  )
}
