import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { onboardingService, type OnboardingEntry } from "@/services/onboarding";
import { agentService, type AgentAnalytics } from "@/services/agent";
import { analyticsService, type AnalyticsDashboard } from "@/services/analytics";
import { Navbar } from "@/components/layout/Navbar";
import { DashboardWelcome } from "@/components/dashboard/DashboardWelcome";
import { DashboardStatsBar } from "@/components/dashboard/DashboardStatsBar";
import { DashboardAnalyticsSidebar } from "@/components/dashboard/DashboardAnalyticsSidebar";
import { DashboardAnalytics } from "@/components/dashboard/DashboardAnalytics";
import { AgentTableRow } from "@/components/dashboard/AgentTableRow";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Plus, RefreshCw, Search, ArrowLeft, LayoutDashboard, BarChart3 } from "lucide-react";
import { ReasoningLoader } from "@/components/ui/reasoning-loader";

interface DemoLink {
  id: string;
  agent_id: string;
  link_slug: string;
  visibility: string;
  clicks: number;
  shares: number;
  is_active: boolean;
}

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
  website_url: string | null;
  video_url: string | null;
  pdf_url: string | null;
  additional_info: string | null;
  status: string;
  created_at: string;
  demo_links?: DemoLink[];
}

/** Map backend onboarding entry to the Agent shape used by UI components */
function toAgent(entry: OnboardingEntry): Agent {
  const video = entry.product_video_details?.[0];
  return {
    id: entry.id,
    company_name: entry.tool_name,
    website_url: entry.website ?? null,
    video_url: video?.url ?? null,
    pdf_url: null, // TODO: map when backend returns PDF URL
    additional_info: null,
    status: video?.video_segments?.length ? "complete" : "pending",
    created_at: entry.created_at,
    demo_links: [], // TODO: populate when demo-links API exists (see MISSING_APIS.md)
  };
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { user: authUser, loading: authLoading } = useAuth();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [demoLinks, setDemoLinks] = useState<DemoLink[]>([]);
  const [demoViews, setDemoViews] = useState<DemoView[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [analyticsDashboard, setAnalyticsDashboard] = useState<AnalyticsDashboard | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalAgents, setTotalAgents] = useState(0);
  const [pageLimit] = useState(10);

  useEffect(() => {
    if (authLoading) return;
    if (!authUser) {
      navigate("/auth");
      return;
    }
    fetchData(currentPage, true);
  }, [authUser, authLoading, navigate]);

  const fetchData = async (page = currentPage, showFullLoader = false) => {
    if (showFullLoader) setLoading(true);
    try {
      // 1. Fetch agents with pagination
      const response = await onboardingService.list(page, pageLimit);
      const mappedAgents = response.data.map(toAgent);

      // Update pagination state
      setAgents(mappedAgents);
      setCurrentPage(response.meta.page);
      setTotalPages(response.meta.total_pages);
      setTotalAgents(response.meta.total);

      if (showFullLoader) setLoading(false);

      // 2. Fetch consolidated analytics dashboard
      fetchConsolidatedAnalytics(mappedAgents);
    } catch (err) {
      console.error("Failed to fetch dashboard data:", err);
      if (showFullLoader) setLoading(false);
    }
  };

  const fetchConsolidatedAnalytics = async (currentAgents: Agent[]) => {
    try {
      // Use consolidated analytics dashboard endpoint (eliminates N+1 problem)
      const dashboard = await analyticsService.getDashboard();
      setAnalyticsDashboard(dashboard);

      // Map recent activity to DemoView format
      const allViews: DemoView[] = dashboard.recent_activity.map((activity, i) => ({
        id: `view-${activity.agent_id}-${i}`,
        agent_id: activity.agent_id,
        video_loaded: activity.action === 'view',
        created_at: activity.timestamp,
        viewer_ip: activity.details,
      }));

      setDemoViews(allViews);

      // Still fetch individual agent analytics for demo links (TODO: include in dashboard API)
      fetchAgentAnalytics(currentAgents);
    } catch (err) {
      console.error("Failed to fetch consolidated analytics:", err);
      // Fallback to individual queries if dashboard endpoint fails
      fetchAgentAnalytics(currentAgents);
    }
  };

  const fetchAgentAnalytics = async (currentAgents: Agent[]) => {
    try {
      const analyticsPromises = currentAgents.map(async (agent) => {
        try {
          const stats = await agentService.getAnalytics(agent.id);
          return { agentId: agent.id, stats };
        } catch {
          return { agentId: agent.id, stats: null };
        }
      });

      const analyticsResults = await Promise.all(analyticsPromises);
      const allLinks: DemoLink[] = [];

      const enrichedAgents = currentAgents.map((agent) => {
        const result = analyticsResults.find((r) => r.agentId === agent.id);
        const stats = result?.stats;

        const link: DemoLink | undefined = stats?.demo_url
          ? {
            id: `link-${agent.id}`,
            agent_id: agent.id,
            link_slug: stats.public_token ?? "default",
            visibility: stats.access_type ?? "private",
            clicks: stats.total_views,
            shares: 0,
            is_active: stats.is_active,
          }
          : undefined;

        if (link) allLinks.push(link);

        return {
          ...agent,
          demo_links: link ? [link] : [],
        };
      });

      setAgents(enrichedAgents);
      setDemoLinks(allLinks);
    } catch (err) {
      console.error("Failed to fetch agent analytics:", err);
    }
  };



  const filteredAgents = agents.filter((a) =>
    a.company_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!authUser) return null;

  const isEmpty = !loading && agents.length === 0;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Back + header */}
        <div className="flex items-center gap-3 mb-6">

          <div className="flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-primary">
              Agent Dashboard
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight">
              Your Agents
            </h1>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => fetchData(currentPage, true)} className="gap-1.5 text-xs">
              <RefreshCw className="w-3 h-3" /> Refresh
            </Button>
            {!isEmpty && (
              <Button variant="hero" size="sm" onClick={() => navigate("/onboarding")} className="gap-1.5 text-xs">
                <Plus className="w-3 h-3" /> New Agent
              </Button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-24">
            <ReasoningLoader messages={["Reviewing agent fleet...", "Gathering performance insights...", "Preparing your command center..."]} />
          </div>
        ) : isEmpty ? (
          <DashboardWelcome displayName={authUser.displayName ?? authUser.email.split("@")[0]} onCreateNew={() => navigate("/onboarding")} />
        ) : (
          <div className="space-y-6">
            {/* Stats */}
            <DashboardStatsBar />

            {/* Tabs: Analytics / Agents */}
            <Tabs defaultValue="analytics" className="space-y-4">
              <TabsList className="bg-muted/30 border border-border/50">
                <TabsTrigger value="analytics" className="gap-1.5 text-xs data-[state=active]:bg-card">
                  <BarChart3 className="w-3.5 h-3.5" /> Analytics
                </TabsTrigger>
                <TabsTrigger value="agents" className="gap-1.5 text-xs data-[state=active]:bg-card">
                  <LayoutDashboard className="w-3.5 h-3.5" /> Agents
                </TabsTrigger>
              </TabsList>

              <TabsContent value="analytics">
                <DashboardAnalytics views={demoViews} agents={agents} />
              </TabsContent>

              <TabsContent value="agents">
                <div className="flex flex-col lg:flex-row gap-6">
                  {/* Agent table */}
                  <div className="flex-1 min-w-0">
                    <div className="rounded-xl border border-border/50 bg-card/70 backdrop-blur-sm overflow-hidden">
                      <div className="flex items-center justify-between px-5 py-4 border-b border-border/30">
                        <h2 className="text-sm font-semibold text-foreground">All Agents</h2>
                        <div className="relative w-52">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                          <Input
                            placeholder="Search agents..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-8 h-8 text-xs bg-muted/30 border-border/50"
                          />
                        </div>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="border-b border-border/30 bg-muted/20">
                              <th className="text-left text-[10px] font-semibold text-muted-foreground uppercase tracking-wider py-2.5 px-4">Agent</th>
                              <th className="text-left text-[10px] font-semibold text-muted-foreground uppercase tracking-wider py-2.5 px-4">Status</th>
                              <th className="text-left text-[10px] font-semibold text-muted-foreground uppercase tracking-wider py-2.5 px-4">Demo Link</th>
                              <th className="text-center text-[10px] font-semibold text-muted-foreground uppercase tracking-wider py-2.5 px-4">Clicks</th>
                              <th className="text-center text-[10px] font-semibold text-muted-foreground uppercase tracking-wider py-2.5 px-4">Shares</th>
                              <th className="text-right text-[10px] font-semibold text-muted-foreground uppercase tracking-wider py-2.5 px-4">Created</th>
                              <th className="w-10 py-2.5 px-4" />
                            </tr>
                          </thead>
                          <tbody>
                            {filteredAgents.map((agent) => (
                              <AgentTableRow
                                key={agent.id}
                                agent={agent}
                                onClick={() => navigate(`/dashboard/${agent.id}`)}
                              />
                            ))}
                          </tbody>
                        </table>

                        {filteredAgents.length === 0 && (
                          <div className="text-center py-12">
                            <p className="text-sm text-muted-foreground">No agents match your search.</p>
                          </div>
                        )}
                      </div>

                      {/* Pagination Controls */}
                      {!searchQuery && totalPages > 1 && (
                        <div className="flex items-center justify-between px-5 py-3 border-t border-border/30 bg-muted/10">
                          <p className="text-xs text-muted-foreground">
                            Showing {((currentPage - 1) * pageLimit) + 1}-{Math.min(currentPage * pageLimit, totalAgents)} of {totalAgents} agents
                          </p>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => fetchData(currentPage - 1)}
                              disabled={currentPage === 1}
                              className="h-8 text-xs"
                            >
                              Previous
                            </Button>
                            <div className="flex items-center gap-1 px-3">
                              <span className="text-xs text-muted-foreground">
                                Page {currentPage} of {totalPages}
                              </span>
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => fetchData(currentPage + 1)}
                              disabled={currentPage === totalPages}
                              className="h-8 text-xs"
                            >
                              Next
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Analytics sidebar */}
                  <div className="w-full lg:w-72 shrink-0">
                    <DashboardAnalyticsSidebar demoLinks={demoLinks} />
                  </div>
                </div>
              </TabsContent>


            </Tabs>
          </div>
        )}
      </div>
    </div>
  );
}
