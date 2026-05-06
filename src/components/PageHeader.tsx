import { Activity } from "lucide-react"
import { DEMO_NOW } from "../data/mock"

interface Props {
  title: string
  subtitle?: string
  right?: React.ReactNode
}

export default function PageHeader({ title, subtitle, right }: Props) {
  const now = DEMO_NOW
  const stamp = `${now.getMonth() + 1}.${now.getDate().toString().padStart(2, "0")} ${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-800 bg-slate-900/40 px-6 py-4">
      <div className="min-w-0">
        <h1 className="text-lg font-semibold text-white">{title}</h1>
        {subtitle && <p className="mt-1 max-w-3xl text-xs text-slate-400">{subtitle}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-3 text-xs text-slate-400">
        {right}
        <div className="flex items-center gap-1.5 rounded-md border border-slate-700 px-2 py-1">
          <Activity className="h-3.5 w-3.5 text-emerald-400" />
          <span className="tabular-nums">{stamp}</span>
        </div>
        <div className="rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-amber-300">
          Demo Mode
        </div>
      </div>
    </div>
  )
}
