import { useMemo } from "react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Eye, Video, Users, TrendingUp, Clock } from "lucide-react";

interface DemoView {
  id: string;
  agent_id: string;
  video_loaded: boolean;
  created_at: string;
  viewer_ip?: string;
}

interface Agent {
  id: string;
  company_name: string;
}

interface DashboardAnalyticsProps {
  views: DemoView[];
  agents: Agent[];
}

export function DashboardAnalytics({ views, agents }: DashboardAnalyticsProps) {
  // KPI stats
  const totalViews = views.length;
  const videoLoads = views.filter((v) => v.video_loaded).length;
  const uniqueViewers = new Set(views.map((v) => v.viewer_ip).filter(Boolean)).size;
  const videoLoadRate = totalViews > 0 ? Math.round((videoLoads / totalViews) * 100) : 0;
  const lastViewed = views.length > 0
    ? new Date(Math.max(...views.map((v) => new Date(v.created_at).getTime())))
    : null;

  // Views over time (last 14 days)
  const chartData = useMemo(() => {
    const now = new Date();
    const days: { date: string; views: number; videoLoads: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split("T")[0];
      const dayViews = views.filter((v) => v.created_at.startsWith(key));
      days.push({
        date: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        views: dayViews.length,
        videoLoads: dayViews.filter((v) => v.video_loaded).length,
      });
    }
    return days;
  }, [views]);

  // Top agents by views
  const topAgents = useMemo(() => {
    const counts: Record<string, { views: number; videoLoads: number }> = {};
    views.forEach((v) => {
      if (!counts[v.agent_id]) counts[v.agent_id] = { views: 0, videoLoads: 0 };
      counts[v.agent_id].views++;
      if (v.video_loaded) counts[v.agent_id].videoLoads++;
    });
    return Object.entries(counts)
      .map(([agentId, data]) => ({
        agentId,
        name: agents.find((a) => a.id === agentId)?.company_name ?? "Unknown",
        ...data,
      }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 5);
  }, [views, agents]);

  // Recent activity
  const recentActivity = useMemo(() => {
    return views
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 6)
      .map((v) => ({
        ...v,
        agentName: agents.find((a) => a.id === v.agent_id)?.company_name ?? "Unknown",
        timeAgo: getTimeAgo(new Date(v.created_at)),
      }));
  }, [views, agents]);

  const COLORS = [
    "hsl(var(--primary))",
    "hsl(var(--secondary))",
    "hsl(var(--success))",
    "hsl(142, 71%, 35%)",
    "hsl(var(--warning))",
  ];

  return (
    <div className="space-y-4">
      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Demo Opens", value: totalViews, icon: Eye, color: "text-primary", bg: "bg-primary/10" },
          { label: "Video Loads", value: videoLoads, icon: Video, color: "text-success", bg: "bg-success/10" },
          { label: "Unique Viewers", value: uniqueViewers, icon: Users, color: "text-secondary", bg: "bg-secondary/10" },
          { label: "Load Rate", value: `${videoLoadRate}%`, icon: TrendingUp, color: "text-warning", bg: "bg-warning/10" },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-border/50 bg-card/60 backdrop-blur-sm p-4 flex items-center gap-3">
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

      <div className="grid lg:grid-cols-3 gap-4">
        {/* Views Over Time Chart */}
        <div className="lg:col-span-2 rounded-xl border border-border/50 bg-card/70 backdrop-blur-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-foreground">Views Over Time</h3>
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider">Last 14 days</span>
          </div>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="viewsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="videoGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--success))" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="hsl(var(--success))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                  axisLine={false}
                  tickLine={false}
                  width={24}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                    fontSize: "11px",
                  }}
                  labelStyle={{ color: "hsl(var(--foreground))", fontWeight: 600 }}
                />
                <Area
                  type="monotone"
                  dataKey="views"
                  stroke="hsl(var(--primary))"
                  fill="url(#viewsGrad)"
                  strokeWidth={2}
                  name="Demo Opens"
                />
                <Area
                  type="monotone"
                  dataKey="videoLoads"
                  stroke="hsl(var(--success))"
                  fill="url(#videoGrad)"
                  strokeWidth={2}
                  name="Video Loads"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Agents by Views */}
        <div className="rounded-xl border border-border/50 bg-card/70 backdrop-blur-sm p-5">
          <h3 className="text-sm font-semibold text-foreground mb-4">Top Agents</h3>
          {topAgents.length === 0 ? (
            <p className="text-xs text-muted-foreground py-6 text-center">No views yet</p>
          ) : (
            <div className="space-y-3">
              {topAgents.map((agent, i) => {
                const maxViews = topAgents[0]?.views || 1;
                return (
                  <div key={agent.agentId} className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-foreground font-medium truncate max-w-[140px]">{agent.name}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">{agent.views} views</span>
                    </div>
                    <div className="h-1.5 bg-muted/40 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${(agent.views / maxViews) * 100}%`,
                          background: COLORS[i % COLORS.length],
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="rounded-xl border border-border/50 bg-card/70 backdrop-blur-sm p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-foreground">Recent Activity</h3>
          {lastViewed && (
            <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <Clock className="w-3 h-3" />
              Last view: {getTimeAgo(lastViewed)}
            </div>
          )}
        </div>
        {recentActivity.length === 0 ? (
          <p className="text-xs text-muted-foreground py-4 text-center">No activity yet. Share your agent demo links to start tracking.</p>
        ) : (
          <div className="space-y-2">
            {recentActivity.map((activity) => (
              <div key={activity.id} className="flex items-center gap-3 rounded-lg bg-muted/20 px-3 py-2.5">
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                  activity.video_loaded ? "bg-success/15" : "bg-primary/15"
                }`}>
                  {activity.video_loaded ? (
                    <Video className="w-3.5 h-3.5 text-success" />
                  ) : (
                    <Eye className="w-3.5 h-3.5 text-primary" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-foreground truncate">{activity.agentName}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {activity.video_loaded ? "Video viewed" : "Demo opened"} · {activity.timeAgo}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function getTimeAgo(date: Date): string {
  const now = new Date();
  const diff = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}
