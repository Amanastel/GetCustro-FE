import { Button } from "@/components/ui/button";
import { Plus, Sparkles, Bot, ArrowRight, Video, FileText, BarChart3 } from "lucide-react";

interface DashboardWelcomeProps {
  displayName: string | null;
  onCreateNew: () => void;
}

export function DashboardWelcome({ displayName, onCreateNew }: DashboardWelcomeProps) {
  const greeting = displayName ? `Welcome, ${displayName}` : "Welcome back";

  return (
    <div className="space-y-8">
      {/* Hero welcome */}
      <div className="relative overflow-hidden rounded-2xl border border-border/50 bg-card/70 backdrop-blur-sm p-8 sm:p-10">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-secondary/5" />
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        
        <div className="relative">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Get Started</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight mb-2">
            {greeting}
          </h1>
          <p className="text-muted-foreground text-sm max-w-lg mb-6">
            Create your first AI demo agent to transform videos and documents into interactive, personalized product experiences.
          </p>
          <Button variant="hero" size="sm" onClick={onCreateNew} className="gap-2">
            <Plus className="w-4 h-4" /> Create Your First Agent
          </Button>
        </div>
      </div>

      {/* How it works */}
      <div>
        <h2 className="text-sm font-semibold text-foreground mb-4">How it works</h2>
        <div className="grid sm:grid-cols-3 gap-4">
          {[
            {
              icon: Bot,
              title: "Create an Agent",
              description: "Upload your product videos and PDFs to train your demo agent.",
              step: "01",
            },
            {
              icon: Video,
              title: "AI Processing",
              description: "Our AI segments your content into interactive, role-specific demos.",
              step: "02",
            },
            {
              icon: BarChart3,
              title: "Publish & Track",
              description: "Share demo links and track engagement with built-in analytics.",
              step: "03",
            },
          ].map((item) => (
            <div
              key={item.step}
              className="group rounded-xl border border-border/50 bg-card/50 p-5 hover:border-primary/30 transition-all duration-300"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                  <item.icon className="w-4 h-4 text-primary" />
                </div>
                <span className="text-[10px] font-bold text-muted-foreground/50 tabular-nums">{item.step}</span>
              </div>
              <h3 className="text-sm font-semibold text-foreground mb-1">{item.title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
