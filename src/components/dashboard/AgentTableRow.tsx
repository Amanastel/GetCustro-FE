import { Clock, CheckCircle2, Loader2, Eye, Link2, Share2, MoreHorizontal, ExternalLink } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface DemoLink {
  id: string;
  link_slug: string;
  visibility: string;
  clicks: number;
  shares: number;
  is_active: boolean;
}

interface Agent {
  id: string;
  company_name: string;
  website_url: string | null;
  video_url: string | null;
  pdf_url: string | null;
  status: string;
  created_at: string;
  demo_links?: DemoLink[];
}

interface AgentTableRowProps {
  agent: Agent;
  onClick: () => void;
}

const statusConfig: Record<string, { label: string; dotClass: string; labelClass: string }> = {
  pending: { label: "Draft", dotClass: "bg-warning", labelClass: "text-warning bg-warning/10" },
  processing: { label: "Processing", dotClass: "bg-info", labelClass: "text-info bg-info/10" },
  complete: { label: "Live", dotClass: "bg-success", labelClass: "text-success bg-success/10" },
};

const visibilityLabels: Record<string, { label: string; class: string }> = {
  public: { label: "Public", class: "text-success bg-success/10" },
  private: { label: "Private", class: "text-warning bg-warning/10" },
  restricted: { label: "Restricted", class: "text-info bg-info/10" },
};

export function AgentTableRow({ agent, onClick }: AgentTableRowProps) {
  const sc = statusConfig[agent.status] || statusConfig.pending;
  const totalClicks = agent.demo_links?.reduce((sum, l) => sum + l.clicks, 0) ?? 0;
  const totalShares = agent.demo_links?.reduce((sum, l) => sum + l.shares, 0) ?? 0;
  const activeLinks = agent.demo_links?.filter((l) => l.is_active).length ?? 0;
  const primaryLink = agent.demo_links?.[0];
  const vis = primaryLink ? visibilityLabels[primaryLink.visibility] || visibilityLabels.public : null;

  return (
    <tr
      onClick={onClick}
      className="group border-b border-border/30 hover:bg-muted/30 cursor-pointer transition-colors"
    >
      {/* Agent name */}
      <td className="py-3.5 px-4">
        <div>
          <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors truncate max-w-[200px]">
            {agent.company_name}
          </p>
          {agent.website_url && (
            <p className="text-[11px] text-muted-foreground font-mono truncate max-w-[200px] opacity-60">
              {agent.website_url.replace(/^https?:\/\//, "")}
            </p>
          )}
        </div>
      </td>

      {/* Status */}
      <td className="py-3.5 px-4">
        <span className={`inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full ${sc.labelClass}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${sc.dotClass}`} />
          {sc.label}
        </span>
      </td>

      {/* Demo Link */}
      <td className="py-3.5 px-4">
        {activeLinks > 0 ? (
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs text-primary font-mono">
              <Link2 className="w-3 h-3" /> {activeLinks} link{activeLinks !== 1 ? "s" : ""}
            </span>
            {vis && (
              <span className={`text-[9px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${vis.class}`}>
                {vis.label}
              </span>
            )}
          </div>
        ) : (
          <span className="text-xs text-muted-foreground/50 italic">No links</span>
        )}
      </td>

      {/* Clicks */}
      <td className="py-3.5 px-4 text-center">
        <div className="flex items-center justify-center gap-1.5">
          <Eye className="w-3 h-3 text-muted-foreground/50" />
          <span className="text-sm font-semibold text-foreground tabular-nums">{totalClicks}</span>
        </div>
      </td>

      {/* Shares */}
      <td className="py-3.5 px-4 text-center">
        <div className="flex items-center justify-center gap-1.5">
          <Share2 className="w-3 h-3 text-muted-foreground/50" />
          <span className="text-sm font-semibold text-foreground tabular-nums">{totalShares}</span>
        </div>
      </td>

      {/* Date */}
      <td className="py-3.5 px-4 text-right">
        <span className="text-xs text-muted-foreground tabular-nums">
          {new Date(agent.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
        </span>
      </td>

      {/* Actions */}
      <td className="py-3.5 px-4 text-right">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              onClick={(e) => e.stopPropagation()}
              className="w-7 h-7 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-muted transition-all"
            >
              <MoreHorizontal className="w-4 h-4 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuItem onClick={onClick} className="gap-2 text-xs cursor-pointer">
              <ExternalLink className="w-3.5 h-3.5" /> Open
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </td>
    </tr>
  );
}
