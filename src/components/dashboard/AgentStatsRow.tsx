import { Layers, Clock, Loader2, CheckCircle2 } from "lucide-react";

interface AgentStatsRowProps {
  stats: {
    total: number;
    pending: number;
    processing: number;
    complete: number;
  };
}

export function AgentStatsRow({ stats }: AgentStatsRowProps) {
  const items = [
    { label: "Total Agents", value: stats.total, icon: Layers, color: "text-primary", bg: "bg-primary/10" },
    { label: "Draft", value: stats.pending, icon: Clock, color: "text-warning", bg: "bg-warning/10" },
    { label: "Processing", value: stats.processing, icon: Loader2, color: "text-info", bg: "bg-info/10" },
    { label: "Live", value: stats.complete, icon: CheckCircle2, color: "text-success", bg: "bg-success/10" },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {items.map((s) => (
        <div
          key={s.label}
          className="rounded-xl border border-border/50 bg-card/60 backdrop-blur-sm p-4 flex items-center gap-3"
        >
          <div className={`w-9 h-9 rounded-lg ${s.bg} flex items-center justify-center`}>
            <s.icon className={`w-4 h-4 ${s.color}`} />
          </div>
          <div>
            <p className="text-xl font-bold text-foreground leading-none tabular-nums">{s.value}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5 uppercase tracking-wider">{s.label}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
