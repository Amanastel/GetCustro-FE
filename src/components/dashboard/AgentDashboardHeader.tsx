import { Button } from "@/components/ui/button";
import { RefreshCw, Plus } from "lucide-react";

interface AgentDashboardHeaderProps {
  isAdmin: boolean;
  onRefresh: () => void;
  onCreateNew: () => void;
}

export function AgentDashboardHeader({ isAdmin, onRefresh, onCreateNew }: AgentDashboardHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-primary mb-1">
          {isAdmin ? "Admin Console" : "Agent Management"}
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
          {isAdmin ? "All Agents" : "Your Agents"}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Create, manage, and deploy your AI demo agents
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onRefresh} className="gap-1.5 text-xs">
          <RefreshCw className="w-3 h-3" /> Refresh
        </Button>
        <Button variant="hero" size="sm" onClick={onCreateNew} className="gap-1.5 text-xs">
          <Plus className="w-3 h-3" /> New Agent
        </Button>
      </div>
    </div>
  );
}
