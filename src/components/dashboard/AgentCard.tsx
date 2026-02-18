import { Video, FileText, Clock, Loader2, CheckCircle2, ArrowRight, Eye, MoreHorizontal } from "lucide-react";

interface Agent {
  id: string;
  company_name: string;
  website_url: string | null;
  video_url: string | null;
  pdf_url: string | null;
  status: string;
  created_at: string;
}

interface AgentCardProps {
  agent: Agent;
  onClick: () => void;
}

const statusMap: Record<string, { icon: React.ElementType; label: string; dotClass: string; labelClass: string }> = {
  pending: { icon: Clock, label: "Draft", dotClass: "bg-warning", labelClass: "text-warning" },
  processing: { icon: Loader2, label: "Processing", dotClass: "bg-info", labelClass: "text-info" },
  complete: { icon: CheckCircle2, label: "Live", dotClass: "bg-success", labelClass: "text-success" },
};

export function AgentCard({ agent, onClick }: AgentCardProps) {
  const sc = statusMap[agent.status] || statusMap.pending;

  return (
    <button
      onClick={onClick}
      className="group relative text-left rounded-xl border border-border/50 bg-card/70 backdrop-blur-sm hover:border-primary/40 transition-all duration-300 overflow-hidden hover:-translate-y-0.5 hover:shadow-[0_12px_40px_-12px_hsl(var(--primary)/0.12)]"
    >
      {/* Top accent */}
      <div className="h-0.5 bg-gradient-to-r from-primary/60 via-secondary/40 to-primary/60 opacity-60 group-hover:opacity-100 transition-opacity" />

      <div className="p-5">
        {/* Header: status + actions */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${sc.dotClass}`} />
            <span className={`text-[10px] font-semibold uppercase tracking-wider ${sc.labelClass}`}>
              {sc.label}
            </span>
          </div>
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="w-7 h-7 rounded-lg bg-muted/50 flex items-center justify-center hover:bg-muted transition-colors">
              <Eye className="w-3.5 h-3.5 text-muted-foreground" />
            </div>
            <div className="w-7 h-7 rounded-lg bg-muted/50 flex items-center justify-center hover:bg-muted transition-colors">
              <MoreHorizontal className="w-3.5 h-3.5 text-muted-foreground" />
            </div>
          </div>
        </div>

        {/* Agent name */}
        <h3 className="font-bold text-foreground text-base mb-0.5 truncate group-hover:text-primary transition-colors duration-200">
          {agent.company_name}
        </h3>
        {agent.website_url && (
          <p className="text-[11px] text-muted-foreground truncate font-mono opacity-60 mb-4">
            {agent.website_url.replace(/^https?:\/\//, "")}
          </p>
        )}
        {!agent.website_url && <div className="mb-4" />}

        {/* Divider */}
        <div className="h-px bg-border/50 mb-3" />

        {/* Footer */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {agent.video_url && (
              <span className="inline-flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wider text-primary/70 bg-primary/8 border border-primary/10 rounded-md px-2 py-0.5">
                <Video className="w-2.5 h-2.5" /> Video
              </span>
            )}
            {agent.pdf_url && (
              <span className="inline-flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wider text-secondary/70 bg-secondary/8 border border-secondary/10 rounded-md px-2 py-0.5">
                <FileText className="w-2.5 h-2.5" /> PDF
              </span>
            )}
            {!agent.video_url && !agent.pdf_url && (
              <span className="text-[10px] text-muted-foreground/50 italic">No assets</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] text-muted-foreground tabular-nums">
              {new Date(agent.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-muted-foreground/40 group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
          </div>
        </div>
      </div>
    </button>
  );
}
