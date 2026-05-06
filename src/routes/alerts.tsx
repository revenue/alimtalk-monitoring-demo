import { createFileRoute } from "@tanstack/react-router"
import { useMemo } from "react"
import { AlertTriangle, Bell, CheckCircle2, Clock, Radio } from "lucide-react"
import PageHeader from "../components/PageHeader"
import { DEMO_NOW, getRecentSlackAlerts, getSenderProfiles, STATUS_CODES, type SenderProfile } from "../data/mock"

export const Route = createFileRoute("/alerts")({ component: AlertsPage })

function AlertsPage() {
  const alerts = useMemo(() => getRecentSlackAlerts(), [])
  const senders = useMemo(() => getSenderProfiles(), [])
  const senderIssues = senders.filter(s => s.status !== "active").length
  const last = alerts[0]

  const lastBatch = new Date(DEMO_NOW.getTime() - (DEMO_NOW.getMinutes() % 10) * 60 * 1000)
  const lastWebhook = new Date(DEMO_NOW.getTime() - 12 * 1000)
  const lastPolling = new Date(DEMO_NOW.getTime() - 3 * 60 * 1000)

  return (
    <>
      <PageHeader
        title="알림 / 장애 (Slack)"
        subtitle="10분 단위 배치가 직전 10분 실패율을 평가하고, 임계값 초과 시 운영 채널에 알림을 발송합니다. 이 페이지에서 배치 헬스와 알림 이력을 함께 확인합니다."
      />
      <div className="px-6 py-5 space-y-5">
        <section className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
          <Health label="마지막 배치" value={fmt(lastBatch)} hint="10분 주기" Icon={Clock} />
          <Health
            label="직전 10분 실패율"
            value={`${last.failureRate.toFixed(1)}%`}
            hint={last.failureRate >= 10 ? "임계 초과 — 알림 발송됨" : "임계 미만"}
            Icon={AlertTriangle}
            tone={last.failureRate >= 10 ? "warn" : "ok"}
          />
          <Health
            label="Slack 전송"
            value={last.sentResult === "ok" ? "전송 성공" : last.sentResult === "fail" ? "전송 실패" : "미발송"}
            hint={`최근 ${alerts.length}개 알림 발송`}
            Icon={Bell}
            tone={last.sentResult === "ok" ? "ok" : last.sentResult === "fail" ? "error" : "muted"}
          />
          <Health
            label="시스템 헬스"
            value="정상"
            hint={`webhook ${secAgo(lastWebhook)} 전 · polling ${minAgo(lastPolling)} 전`}
            Icon={CheckCircle2}
            tone="ok"
          />
          <Health
            label="발신 프로파일"
            value={senderIssues === 0 ? "전체 정상" : `${senderIssues}건 이슈`}
            hint={senderIssues === 0 ? `${senders.length}개 활성` : "차단·한도 초과·경고"}
            Icon={Radio}
            tone={senderIssues === 0 ? "ok" : "error"}
          />
        </section>

        <section className="kpi-card">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-semibold text-slate-900">발신 프로파일 헬스 (Solapi pfId)</h2>
            <span className="text-[11px] text-slate-500">카카오 측 차단·일일 한도·경고를 즉시 감지</span>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            {senders.map(s => (
              <SenderCard key={s.pfId} sender={s} />
            ))}
          </div>
        </section>

        <section className="kpi-card">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-semibold text-slate-900">임계값 정책</h2>
            <span className="text-[11px] text-slate-500">Notion MVP 10절</span>
          </div>
          <ul className="mt-3 grid grid-cols-1 gap-2 text-xs text-slate-700 md:grid-cols-3">
            <li className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <div className="text-[11px] text-slate-500">배치 실행 주기</div>
              <div className="mt-0.5 text-base font-semibold tabular-nums">10분</div>
            </li>
            <li className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <div className="text-[11px] text-slate-500">실패율 임계</div>
              <div className="mt-0.5 text-base font-semibold tabular-nums text-rose-700">≥ 10%</div>
            </li>
            <li className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <div className="text-[11px] text-slate-500">최소 발송량 (직전 10분)</div>
              <div className="mt-0.5 text-base font-semibold tabular-nums">≥ 100건</div>
            </li>
          </ul>
        </section>

        <section className="kpi-card">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-semibold text-slate-900">최근 Slack 알림</h2>
            <span className="text-[11px] text-slate-500">최신 → 과거</span>
          </div>
          <ul className="mt-3 divide-y divide-slate-200">
            {alerts.map(a => (
              <li key={a.id} className="flex items-start justify-between gap-4 py-3">
                <div className="min-w-0">
                  <div className="text-[11px] text-slate-500 tabular-nums">{a.windowStart.slice(11, 16)} ~ {a.windowEnd.slice(11, 16)}</div>
                  <div className="mt-0.5 text-sm text-slate-900">{a.preview}</div>
                  <div className="mt-1 text-[11px] text-slate-500">
                    실패 {a.failureCount}/{a.requestCount} · 주요 코드 <span className="font-mono text-slate-700">{a.topStatusCode}</span> ({STATUS_CODES[a.topStatusCode].label})
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className={`badge ${a.sentResult === "ok" ? "badge-ok" : "badge-error"}`}>
                    {a.sentResult === "ok" ? "Slack 전송" : "전송 실패"}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500 tabular-nums">{a.sentAt.slice(11, 16)}</div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="kpi-card">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-semibold text-slate-900">장애 이벤트 타임라인</h2>
            <span className="text-[11px] text-slate-500">최근 24시간</span>
          </div>
          <div className="mt-4 relative h-2 rounded-full bg-slate-200">
            {alerts.map(a => {
              const ago = (DEMO_NOW.getTime() - new Date(a.windowEnd).getTime()) / (24 * 60 * 60 * 1000)
              const left = (1 - ago) * 100
              return (
                <div
                  key={a.id}
                  title={`${a.windowEnd.slice(11, 16)} · 실패율 ${a.failureRate.toFixed(1)}%`}
                  className="absolute -top-1 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-white bg-rose-500"
                  style={{ left: `${Math.max(2, Math.min(98, left))}%` }}
                />
              )
            })}
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-slate-500">
            <span>-24h</span><span>-12h</span><span>-6h</span><span>현재</span>
          </div>
        </section>
      </div>
    </>
  )
}

function SenderCard({ sender }: { sender: SenderProfile }) {
  const usagePct = sender.dailyLimit === 0 ? 0 : (sender.todayUsage / sender.dailyLimit) * 100
  const tone =
    sender.status === "blocked" || sender.status === "limit-exceeded"
      ? "error"
      : sender.status === "warning"
      ? "warn"
      : "ok"
  const statusLabel: Record<SenderProfile["status"], string> = {
    "active": "정상",
    "warning": "주의",
    "blocked": "차단",
    "limit-exceeded": "한도 초과",
  }
  const barColor = tone === "ok" ? "bg-emerald-500" : tone === "warn" ? "bg-amber-500" : "bg-rose-500"
  const badgeCls = tone === "ok" ? "badge-ok" : tone === "warn" ? "badge-warn" : "badge-error"
  return (
    <div className="rounded-md border border-slate-200 bg-white p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-slate-900 truncate">{sender.name}</div>
          <div className="mt-0.5 font-mono text-[11px] text-slate-500">{sender.pfId}</div>
        </div>
        <span className={`badge ${badgeCls}`}>{statusLabel[sender.status]}</span>
      </div>
      <div className="mt-3 flex items-baseline justify-between text-[11px] text-slate-500">
        <span>오늘 발송</span>
        <span className="tabular-nums text-slate-700">
          {sender.todayUsage.toLocaleString()} / {sender.dailyLimit.toLocaleString()} ({usagePct.toFixed(0)}%)
        </span>
      </div>
      <div className="mt-1 h-1.5 rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${Math.min(100, usagePct)}%` }} />
      </div>
      {sender.reason ? (
        <div className={`mt-2 text-[11px] ${tone === "error" ? "text-rose-700" : tone === "warn" ? "text-amber-700" : "text-slate-500"}`}>
          {sender.reason}
        </div>
      ) : (
        <div className="mt-2 text-[11px] text-slate-500">최근 발송 {sender.lastSentAt.slice(11, 16)}</div>
      )}
    </div>
  )
}

function Health({ label, value, hint, Icon, tone = "muted" }: { label: string; value: string; hint?: string; Icon: typeof Clock; tone?: "ok" | "warn" | "error" | "muted" }) {
  const cls = tone === "ok" ? "text-emerald-700" : tone === "warn" ? "text-amber-700" : tone === "error" ? "text-rose-700" : "text-slate-800"
  return (
    <div className="kpi-card">
      <div className="flex items-center justify-between text-[11px] text-slate-500"><span>{label}</span><Icon className={`h-4 w-4 ${cls}`} /></div>
      <div className={`mt-1 text-xl font-semibold ${cls}`}>{value}</div>
      {hint && <div className="mt-0.5 text-[11px] text-slate-500">{hint}</div>}
    </div>
  )
}

function fmt(d: Date) {
  const p = (n: number) => n.toString().padStart(2, "0")
  return `${p(d.getHours())}:${p(d.getMinutes())}`
}
function secAgo(d: Date) { return `${Math.round((DEMO_NOW.getTime() - d.getTime()) / 1000)}초` }
function minAgo(d: Date) { return `${Math.round((DEMO_NOW.getTime() - d.getTime()) / 60000)}분` }
