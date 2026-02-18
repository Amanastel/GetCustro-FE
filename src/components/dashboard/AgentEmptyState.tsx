import { Button } from "@/components/ui/button";
import { Bot, Plus } from "lucide-react";

interface AgentEmptyStateProps {
  onCreateNew: () => void;
}

export function AgentEmptyState({ onCreateNew }: AgentEmptyStateProps) {
  return (
    <div className="text-center py-24">
      <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
        <Bot className="w-7 h-7 text-primary" />
      </div>
      <h2 className="text-lg font-semibold text-foreground mb-1.5">No agents yet</h2>
      <p className="text-sm text-muted-foreground mb-6 max-w-xs mx-auto">
        Create your first AI demo agent to start building interactive product experiences.
      </p>
      <Button variant="hero" size="sm" onClick={onCreateNew}>
        <Plus className="w-3.5 h-3.5 mr-1" /> Create Your First Agent
      </Button>
    </div>
  );
}
