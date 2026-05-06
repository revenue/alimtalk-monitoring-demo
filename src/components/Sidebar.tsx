import { Link, useRouterState } from "@tanstack/react-router"
import {
  Activity,
  Bell,
  Filter,
  Layers,
  LayoutGrid,
  ScrollText,
  Search,
  Settings,
  ShieldAlert,
} from "lucide-react"

interface Item {
  to: string
  label: string
  Icon: typeof Activity
  core?: boolean
  comingSoon?: boolean
}

const SECTIONS: { title: string; items: Item[] }[] = [
  {
    title: "관제",
    items: [
      { to: "/", label: "시간 단위 관제", Icon: Activity },
      { to: "/funnels", label: "예상결과 퍼널", Icon: Layers, core: true },
    ],
  },
  {
    title: "데이터",
    items: [
      { to: "/templates", label: "템플릿 할당 현황", Icon: LayoutGrid },
      { to: "/messages", label: "메시지 검색·Slack", Icon: Search },
    ],
  },
  {
    title: "알림",
    items: [{ to: "/alerts", label: "알림/장애 (Slack)", Icon: Bell, core: true }],
  },
  {
    title: "설정",
    items: [{ to: "/funnel-settings", label: "퍼널 알림톡 세팅", Icon: Settings }],
  },
  {
    title: "분석",
    items: [
      { to: "/groups", label: "발송 그룹", Icon: Filter },
      { to: "/failures", label: "실패 분석", Icon: ShieldAlert },
    ],
  },
  {
    title: "보안",
    items: [{ to: "/audit", label: "감사 로그", Icon: ScrollText }],
  },
]

export default function Sidebar() {
  const path = useRouterState({ select: s => s.location.pathname })
  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-slate-200 bg-white">
      <div className="flex items-center gap-2 px-4 py-4 border-b border-slate-200">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-indigo-600 text-xs font-bold text-white">
          ST
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-slate-900">SaveTax · NotifyOps</div>
          <div className="truncate text-[11px] text-slate-500">SOLAPI 관제 콘솔</div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-3 text-sm">
        {SECTIONS.map(section => (
          <div key={section.title} className="mb-3">
            <div className="px-2 pb-1 pt-2 text-[11px] uppercase tracking-wide text-slate-500">
              {section.title}
            </div>
            {section.items.map(({ to, label, Icon, core, comingSoon }) => {
              const active = path === to
              return (
                <Link
                  key={to}
                  to={to}
                  className={[
                    "group flex items-center gap-2 rounded-md px-2 py-2 text-slate-700",
                    active ? "bg-slate-200 text-slate-900" : "hover:bg-slate-100",
                    comingSoon ? "opacity-50" : "",
                  ].join(" ")}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="flex-1 truncate">{label}</span>
                  {core && (
                    <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-600">
                      CORE
                    </span>
                  )}
                  {comingSoon && (
                    <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] text-slate-500">
                      예정
                    </span>
                  )}
                </Link>
              )
            })}
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-200 px-4 py-3 text-[11px] text-slate-500">
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> 실시간 수집 중
        </div>
        <div className="mt-1 truncate text-slate-500">Webhook · GET /messages/v4/list 폴링</div>
      </div>
    </aside>
  )
}
