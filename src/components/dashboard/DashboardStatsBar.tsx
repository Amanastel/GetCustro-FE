import { Users, MessageSquare, Zap, Flame, Clock } from "lucide-react";

export function DashboardStatsBar() {
  // TODO: Replace with real data from API
  const items = [
    { label: "Active Viewers", value: 12, icon: Users, color: "text-blue-500", bg: "bg-blue-500/10" },
    { label: "Engaged Sessions", value: 8, icon: MessageSquare, color: "text-purple-500", bg: "bg-purple-500/10" },
    { label: "High Intent", value: 3, icon: Zap, color: "text-yellow-500", bg: "bg-yellow-500/10" },
    { label: "Hot Leads", value: 5, icon: Flame, color: "text-orange-500", bg: "bg-orange-500/10" },
    { label: "Avg. Duration", value: "2m 14s", icon: Clock, color: "text-green-500", bg: "bg-green-500/10" },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {items.map((s) => (
        <div
          key={s.label}
          className="rounded-xl border border-border/50 bg-card/60 backdrop-blur-sm p-4 flex items-center gap-3"
        >
          <div className={`w-9 h-9 rounded-lg ${s.bg} flex items-center justify-center shrink-0`}>
            <s.icon className={`w-4 h-4 ${s.color}`} />
          </div>
          <div className="min-w-0">
            <p className="text-xl font-bold text-foreground leading-none tabular-nums">{s.value}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5 uppercase tracking-wider truncate">{s.label}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
