// Solapi 알림톡 mock 데이터 생성기 — 데모 전용. 결정적 시드로 페이지 새로고침 시에도 동일한 데이터.

export type FunnelHealth = "ok" | "warn" | "error"
export type StatusKind = "success" | "pending" | "failure"

export interface Funnel {
  id: string
  name: string
  category: "예상결과" | "환급안내" | "신고납부" | "리마인드" | "안내"
  templateCode: string
  threshold: { failureRate: number; minVolume: number }
  slackChannel: string
  ownerSlackId: string
}

export interface Template {
  code: string
  name: string
  category: Funnel["category"]
  funnelId: string
  active: boolean
  lastUsedAt: string
  successRate7d: number
  preview: string
  variables: string[]
}

export interface Message {
  messageId: string
  groupId: string
  templateCode: string
  funnelId: string
  phoneNumber: string  // already masked
  statusCode: string
  status: StatusKind
  reason: string
  dateCreated: string
  dateProcessed: string
  dateReceived: string
  dateReported: string
  source: "webhook" | "polling"
}

export interface SlackAlertLog {
  id: string
  windowStart: string
  windowEnd: string
  requestCount: number
  failureCount: number
  failureRate: number
  topStatusCode: string
  topReason: string
  sentAt: string
  sentResult: "ok" | "fail" | "skipped"
  preview: string
}

export interface BucketRow {
  startTime: string
  request: number
  success: number
  failure: number
  pending: number
  unsent: number
  successRate: number
  topReason: string
  health: FunnelHealth
}

export const FUNNELS: Funnel[] = [
  { id: "f-jjh-est",  name: "직장인 환급·예상결과 알림",       category: "예상결과", templateCode: "TPL_JJH_EST",  threshold: { failureRate: 10, minVolume: 100 }, slackChannel: "#알림톡-운영", ownerSlackId: "U_OPS01" },
  { id: "f-fr-est",   name: "프리랜서 환급·예상결과 알림",     category: "예상결과", templateCode: "TPL_FR_EST",   threshold: { failureRate: 10, minVolume: 100 }, slackChannel: "#알림톡-운영", ownerSlackId: "U_OPS01" },
  { id: "f-stp-est",  name: "단기 신고 납부·예상결과 알림",     category: "예상결과", templateCode: "TPL_STP_EST",  threshold: { failureRate: 10, minVolume: 100 }, slackChannel: "#알림톡-운영", ownerSlackId: "U_OPS01" },
  { id: "f-sth-est",  name: "단기 신고 환급·예상결과 알림",     category: "예상결과", templateCode: "TPL_STH_EST",  threshold: { failureRate: 10, minVolume: 100 }, slackChannel: "#알림톡-운영", ownerSlackId: "U_OPS01" },
  { id: "f-cl-rmd",   name: "체크리스트 미작성 리마인드",       category: "리마인드", templateCode: "TPL_CL_RMD",   threshold: { failureRate: 15, minVolume: 50  }, slackChannel: "#알림톡-운영", ownerSlackId: "U_OPS02" },
  { id: "f-app-rmd",  name: "신청 미완료 리마인드",            category: "리마인드", templateCode: "TPL_APP_RMD",  threshold: { failureRate: 15, minVolume: 50  }, slackChannel: "#알림톡-운영", ownerSlackId: "U_OPS02" },
  { id: "f-app-done", name: "신청 완료 안내",                  category: "안내",     templateCode: "TPL_APP_DONE", threshold: { failureRate: 10, minVolume: 100 }, slackChannel: "#알림톡-운영", ownerSlackId: "U_OPS02" },
  { id: "f-noref",    name: "미신청 환급 안내",                category: "환급안내", templateCode: "TPL_NOREF",    threshold: { failureRate: 10, minVolume: 100 }, slackChannel: "#알림톡-운영", ownerSlackId: "U_OPS01" },
  { id: "f-nopay",    name: "미신청 납부 안내",                category: "신고납부", templateCode: "TPL_NOPAY",    threshold: { failureRate: 10, minVolume: 100 }, slackChannel: "#알림톡-운영", ownerSlackId: "U_OPS01" },
]

export const STATUS_CODES: Record<string, { kind: StatusKind; label: string }> = {
  "4000": { kind: "success", label: "최종 성공" },
  "2000": { kind: "pending", label: "발송 대기" },
  "3000": { kind: "pending", label: "발송 중" },
  "1042": { kind: "failure", label: "템플릿 불일치" },
  "1061": { kind: "failure", label: "중복 수신번호" },
  "2230": { kind: "failure", label: "080 수신거부" },
  "3010": { kind: "failure", label: "단말 미수신" },
  "3118": { kind: "failure", label: "메시지 서비스사 처리 실패" },
  "9999": { kind: "failure", label: "알 수 없는 오류" },
}

const FAILURE_CODES = ["1042", "1061", "2230", "3010", "3118", "9999"]
const PENDING_CODES = ["2000", "3000"]

// 결정적 PRNG (mulberry32)
function rng(seed: number) {
  let t = seed >>> 0
  return () => {
    t = (t + 0x6d2b79f5) >>> 0
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

function maskPhone(seed: number) {
  const r = rng(seed)
  const last = Math.floor(r() * 10000).toString().padStart(4, "0")
  return `010-****-${last}`
}

function pad(n: number) { return n.toString().padStart(2, "0") }

function fmtTime(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

// 데모 기준 시각 — 항상 "오늘 09:07" 처럼 자연스럽게 보이도록
export const DEMO_NOW = (() => {
  const d = new Date()
  d.setHours(9, 7, 0, 0)
  return d
})()

export interface BucketParams {
  from: Date
  to: Date
  bucketMinutes: number
  funnelId?: string
}

export function generateBuckets({ from, to, bucketMinutes, funnelId }: BucketParams): BucketRow[] {
  const buckets: BucketRow[] = []
  const seedBase = funnelId ? funnelId.charCodeAt(2) * 17 : 31
  const ms = bucketMinutes * 60 * 1000
  for (let t = from.getTime(); t < to.getTime(); t += ms) {
    const start = new Date(t)
    const seed = Math.floor(t / ms) + seedBase
    const r = rng(seed)
    const baseRequest = funnelId ? 8 + Math.floor(r() * 12) : 35 + Math.floor(r() * 30)
    const request = baseRequest
    const failureBias = r()
    const failureRate = failureBias > 0.85 ? 0.1 + r() * 0.1 : failureBias > 0.6 ? 0.03 + r() * 0.05 : r() * 0.03
    const pendingRate = r() * 0.05
    const unsentRate = r() * 0.04
    const failure = Math.round(request * failureRate)
    const pending = Math.round(request * pendingRate)
    const unsent = Math.round(request * unsentRate)
    const success = Math.max(0, request - failure - pending - unsent)
    const successRate = request === 0 ? 0 : (success / request) * 100
    const health: FunnelHealth = successRate < 95 ? "error" : successRate < 98 ? "warn" : "ok"
    const topReason = failure === 0 ? "—" : STATUS_CODES[FAILURE_CODES[Math.floor(r() * FAILURE_CODES.length)]].label
    buckets.push({
      startTime: fmtTime(start).slice(11, 16),
      request,
      success,
      failure,
      pending,
      unsent,
      successRate,
      topReason,
      health,
    })
  }
  return buckets
}

export function aggregateKpi(buckets: BucketRow[]) {
  const sum = buckets.reduce(
    (acc, b) => ({
      request: acc.request + b.request,
      success: acc.success + b.success,
      failure: acc.failure + b.failure,
      pending: acc.pending + b.pending,
      unsent: acc.unsent + b.unsent,
    }),
    { request: 0, success: 0, failure: 0, pending: 0, unsent: 0 },
  )
  const generated = Math.round(sum.request * 0.83)
  const successRate = sum.request === 0 ? 0 : (sum.success / sum.request) * 100
  const avgDelayMin = 1.8 + (buckets.length ? buckets[buckets.length - 1].request % 30 : 0) / 30
  return { ...sum, generated, successRate, avgDelayMin: Number(avgDelayMin.toFixed(1)) }
}

export function generateMessages(opts: {
  from: Date
  to: Date
  count: number
  funnelId?: string
  status?: StatusKind
}): Message[] {
  const out: Message[] = []
  const span = Math.max(1, opts.to.getTime() - opts.from.getTime())
  const r = rng(Math.floor(opts.from.getTime() / 1000) + (opts.funnelId?.length ?? 7))
  for (let i = 0; i < opts.count; i++) {
    const funnel = opts.funnelId ? FUNNELS.find(f => f.id === opts.funnelId)! : FUNNELS[Math.floor(r() * FUNNELS.length)]
    const t = opts.from.getTime() + Math.floor(r() * span)
    const created = new Date(t)
    const processed = new Date(t + 30000 + Math.floor(r() * 60000))
    const received = new Date(processed.getTime() + 60000 + Math.floor(r() * 90000))
    const reported = new Date(received.getTime() + 5000 + Math.floor(r() * 20000))
    const roll = r()
    let statusCode: string
    if (opts.status === "success") statusCode = "4000"
    else if (opts.status === "failure") statusCode = FAILURE_CODES[Math.floor(r() * FAILURE_CODES.length)]
    else if (opts.status === "pending") statusCode = PENDING_CODES[Math.floor(r() * PENDING_CODES.length)]
    else statusCode = roll > 0.92 ? FAILURE_CODES[Math.floor(r() * FAILURE_CODES.length)] : roll > 0.96 ? PENDING_CODES[Math.floor(r() * PENDING_CODES.length)] : "4000"
    const meta = STATUS_CODES[statusCode]
    out.push({
      messageId: `MSG${(t + i).toString(36).toUpperCase().slice(-10)}`,
      groupId: `GRP${Math.floor(t / 100000).toString(36).toUpperCase().slice(-8)}`,
      templateCode: funnel.templateCode,
      funnelId: funnel.id,
      phoneNumber: maskPhone(t + i * 13),
      statusCode,
      status: meta.kind,
      reason: meta.label,
      dateCreated: fmtTime(created),
      dateProcessed: fmtTime(processed),
      dateReceived: fmtTime(received),
      dateReported: fmtTime(reported),
      source: r() > 0.05 ? "webhook" : "polling",
    })
  }
  return out.sort((a, b) => (a.dateCreated < b.dateCreated ? 1 : -1))
}

export function getTemplates(): Template[] {
  return FUNNELS.map((f, i) => ({
    code: f.templateCode,
    name: f.name.replace("·", " · "),
    category: f.category,
    funnelId: f.id,
    active: true,
    lastUsedAt: fmtTime(new Date(DEMO_NOW.getTime() - i * 12 * 60 * 1000)),
    successRate7d: 96 + (i % 4) * 0.7,
    preview: `안녕하세요, ${f.name} 템플릿입니다. 변수 #{userName} 님의 요청이 처리되었습니다.`,
    variables: ["userName", "amount", "deadline"],
  }))
}

export function getFunnelHealth(funnelId: string, buckets: BucketRow[]) {
  const k = aggregateKpi(buckets)
  const health: FunnelHealth = k.successRate < 95 ? "error" : k.successRate < 98 ? "warn" : "ok"
  return { funnelId, successRate: k.successRate, avgDelayMin: k.avgDelayMin, health, request: k.request }
}

export function getRecentSlackAlerts(): SlackAlertLog[] {
  const out: SlackAlertLog[] = []
  for (let i = 0; i < 8; i++) {
    const end = new Date(DEMO_NOW.getTime() - i * 50 * 60 * 1000)
    const start = new Date(end.getTime() - 10 * 60 * 1000)
    const r = rng(end.getTime())
    const requestCount = 110 + Math.floor(r() * 80)
    const failureRate = 0.1 + r() * 0.12
    const failureCount = Math.round(requestCount * failureRate)
    const topCode = FAILURE_CODES[Math.floor(r() * FAILURE_CODES.length)]
    out.push({
      id: `ALERT-${i}`,
      windowStart: fmtTime(start),
      windowEnd: fmtTime(end),
      requestCount,
      failureCount,
      failureRate: failureRate * 100,
      topStatusCode: topCode,
      topReason: STATUS_CODES[topCode].label,
      sentAt: fmtTime(new Date(end.getTime() + 30 * 1000)),
      sentResult: r() > 0.1 ? "ok" : "fail",
      preview: `[NotifyOps] ${fmtTime(start).slice(11, 16)}~${fmtTime(end).slice(11, 16)} 실패율 ${(failureRate * 100).toFixed(1)}% — ${STATUS_CODES[topCode].label}`,
    })
  }
  return out
}

export interface GroupSummary {
  groupId: string
  templateCode: string
  funnelId: string
  funnelName: string
  firstAt: string
  lastAt: string
  count: number
  success: number
  failure: number
  pending: number
  successRate: number
  health: FunnelHealth
  topReason: string
}

export function generateGroups(opts: { from: Date; to: Date; count: number }): GroupSummary[] {
  const messages = generateMessages({ from: opts.from, to: opts.to, count: opts.count * 12 })
  const map = new Map<string, Message[]>()
  for (const m of messages) {
    const arr = map.get(m.groupId) ?? []
    arr.push(m)
    map.set(m.groupId, arr)
  }
  const out: GroupSummary[] = []
  for (const [groupId, arr] of map) {
    const success = arr.filter(m => m.status === "success").length
    const failure = arr.filter(m => m.status === "failure").length
    const pending = arr.filter(m => m.status === "pending").length
    const sorted = [...arr].sort((a, b) => (a.dateCreated < b.dateCreated ? -1 : 1))
    const successRate = arr.length === 0 ? 0 : (success / arr.length) * 100
    const health: FunnelHealth = successRate < 95 ? "error" : successRate < 98 ? "warn" : "ok"
    const failureMsgs = arr.filter(m => m.status === "failure")
    const topReason = failureMsgs.length === 0 ? "—" : failureMsgs[0].reason
    const funnel = FUNNELS.find(f => f.id === arr[0].funnelId)!
    out.push({
      groupId,
      templateCode: arr[0].templateCode,
      funnelId: funnel.id,
      funnelName: funnel.name,
      firstAt: sorted[0].dateCreated,
      lastAt: sorted[sorted.length - 1].dateCreated,
      count: arr.length,
      success,
      failure,
      pending,
      successRate,
      health,
      topReason,
    })
  }
  return out.sort((a, b) => (a.lastAt < b.lastAt ? 1 : -1))
}

export function getFailureAnalysis(opts: { from: Date; to: Date; count: number }) {
  const messages = generateMessages({ from: opts.from, to: opts.to, count: opts.count })
  const failed = messages.filter(m => m.status === "failure")
  const total = messages.length

  const byCode = new Map<string, number>()
  for (const m of failed) byCode.set(m.statusCode, (byCode.get(m.statusCode) ?? 0) + 1)
  const byCodeArr = [...byCode.entries()]
    .map(([code, count]) => ({ code, count, label: STATUS_CODES[code]?.label ?? code, share: failed.length === 0 ? 0 : (count / failed.length) * 100 }))
    .sort((a, b) => b.count - a.count)

  const byTemplate = new Map<string, { code: string; total: number; failed: number }>()
  for (const m of messages) {
    const e = byTemplate.get(m.templateCode) ?? { code: m.templateCode, total: 0, failed: 0 }
    e.total++
    if (m.status === "failure") e.failed++
    byTemplate.set(m.templateCode, e)
  }
  const byTemplateArr = [...byTemplate.values()]
    .map(t => {
      const funnel = FUNNELS.find(f => f.templateCode === t.code)
      return {
        ...t,
        funnelName: funnel?.name ?? t.code,
        rate: t.total === 0 ? 0 : (t.failed / t.total) * 100,
      }
    })
    .sort((a, b) => b.failed - a.failed)

  const buckets = generateBuckets({ from: opts.from, to: opts.to, bucketMinutes: 30 })
  const trend = buckets.map(b => ({ time: b.startTime, failure: b.failure, request: b.request, rate: b.request === 0 ? 0 : (b.failure / b.request) * 100 }))

  return { totalMessages: total, totalFailed: failed.length, byCode: byCodeArr, byTemplate: byTemplateArr, trend }
}

export function fmtNumber(n: number) {
  return n.toLocaleString("ko-KR")
}
export function fmtPct(n: number, digits = 1) {
  return `${n.toFixed(digits)}%`
}
