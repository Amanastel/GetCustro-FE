import { BarChart3, TrendingUp, Eye, Share2, Link2, Globe, Lock, Users } from "lucide-react";

interface DemoLink {
  id: string;
  link_slug: string;
  visibility: string;
  clicks: number;
  shares: number;
  is_active: boolean;
}

interface DashboardAnalyticsSidebarProps {
  demoLinks: DemoLink[];
}

export function DashboardAnalyticsSidebar({ demoLinks }: DashboardAnalyticsSidebarProps) {
  const totalClicks = demoLinks.reduce((s, l) => s + l.clicks, 0);
  const totalShares = demoLinks.reduce((s, l) => s + l.shares, 0);
  const activeLinks = demoLinks.filter((l) => l.is_active).length;

  const publicCount = demoLinks.filter((l) => l.visibility === "public").length;
  const privateCount = demoLinks.filter((l) => l.visibility === "private").length;
  const restrictedCount = demoLinks.filter((l) => l.visibility === "restricted").length;

  const totalVis = publicCount + privateCount + restrictedCount || 1;

  return (
    <div className="space-y-4">
      {/* Link Analytics */}
      <div className="rounded-xl border border-border/50 bg-card/70 backdrop-blur-sm p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-foreground">Link Analytics</h3>
          <BarChart3 className="w-4 h-4 text-muted-foreground" />
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-info/10 flex items-center justify-center">
                <Eye className="w-3.5 h-3.5 text-info" />
              </div>
              <div>
                <p className="text-lg font-bold text-foreground tabular-nums">{totalClicks}</p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Total Clicks</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <Share2 className="w-3.5 h-3.5 text-primary" />
              </div>
              <div>
                <p className="text-lg font-bold text-foreground tabular-nums">{totalShares}</p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Shares</p>
              </div>
            </div>
          </div>

          <div className="h-px bg-border/50" />

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">Active Links</span>
              <span className="text-xs font-semibold text-foreground tabular-nums">{activeLinks}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Total Links</span>
              <span className="text-xs font-semibold text-foreground tabular-nums">{demoLinks.length}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Link Visibility */}
      <div className="rounded-xl border border-border/50 bg-card/70 backdrop-blur-sm p-5">
        <h3 className="text-sm font-semibold text-foreground mb-4">Link Visibility</h3>

        {/* Bar */}
        <div className="flex rounded-full h-2.5 overflow-hidden bg-muted/50 mb-4">
          {publicCount > 0 && (
            <div className="bg-success transition-all" style={{ width: `${(publicCount / totalVis) * 100}%` }} />
          )}
          {privateCount > 0 && (
            <div className="bg-warning transition-all" style={{ width: `${(privateCount / totalVis) * 100}%` }} />
          )}
          {restrictedCount > 0 && (
            <div className="bg-info transition-all" style={{ width: `${(restrictedCount / totalVis) * 100}%` }} />
          )}
        </div>

        <div className="space-y-2.5">
          {[
            { icon: Globe, label: "Public", count: publicCount, color: "text-success", dot: "bg-success" },
            { icon: Lock, label: "Private", count: privateCount, color: "text-warning", dot: "bg-warning" },
            { icon: Users, label: "Restricted", count: restrictedCount, color: "text-info", dot: "bg-info" },
          ].map((item) => (
            <div key={item.label} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${item.dot}`} />
                <span className="text-xs text-muted-foreground">{item.label}</span>
              </div>
              <span className="text-xs font-semibold text-foreground tabular-nums">{item.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
