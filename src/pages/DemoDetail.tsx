import { useEffect, useState, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { onboardingService, type OnboardingEntry, type ProcessingStatusResponse, type PipelineStatus } from "@/services/onboarding";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import {

} from "@/components/ui/collapsible";
import {
  ArrowLeft,
  Video,
  FileText,
  Play,
  Clock,
  CheckCircle2,
  Loader2,
  ExternalLink,
  Globe,
  Info,
  Copy,
  Radio,
  ScanSearch,
  Scissors,
  Brain,
  Tags,
  FileCheck,
  Sparkles,
  ChevronDown,
  Pencil,
  Send,
  MonitorPlay,
  Download,
  Users,
  AudioLines,
  MessageSquareText,
  Camera,
  Eye,
  Save,
  RotateCcw,
} from "lucide-react";
import { ReasoningLoader } from "@/components/ui/reasoning-loader";
import { QuickActionsPanel } from "@/components/detail/QuickActionsPanel";
import { toast } from "@/hooks/use-toast";
import { agentService, type AgentAnalytics } from "@/services/agent";

interface DemoRequest {
  id: string;
  company_name: string;
  website_url: string | null;
  video_url: string | null;
  pdf_url: string | null;
  additional_info: string | null;
  status: string;
  created_at: string;
}

const POLL_INTERVAL = 3000;

// Map real backend pipeline step names to icons
const stepIconMap: Record<string, any> = {
  downloading: Download,
  metadata: Info,
  audio_extraction: AudioLines,
  transcription: MessageSquareText,
  segmentation: Scissors,
  screenshots: Camera,
  ocr: Eye,
  saving: Save,
};

export default function DemoDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user: authUser, loading: authLoading } = useAuth();
  const [demo, setDemo] = useState<DemoRequest | null>(null);
  const [processingStatus, setProcessingStatus] = useState<ProcessingStatusResponse | null>(null);
  const [analytics, setAnalytics] = useState<AgentAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [retrying, setRetrying] = useState(false);

  /** Fetch the onboarding detail and map to DemoRequest shape */
  const fetchDemo = useCallback(async () => {
    if (!id) return;
    try {
      const entry = await onboardingService.get(id);
      const video = entry.product_video_details?.[0];
      setDemo({
        id: entry.id,
        company_name: entry.tool_name,
        website_url: entry.website ?? null,
        video_url: video?.url ?? null,
        pdf_url: null,
        additional_info: null,
        status: video?.video_segments?.length ? "complete" : "pending",
        created_at: entry.created_at,
      });
      setLoading(false);
    } catch {
      navigate("/dashboard");
    }
  }, [id, navigate]);

  /** Fetch real processing status from the backend */
  const fetchProcessingStatus = useCallback(async () => {
    if (!id) return;
    try {
      const status = await onboardingService.getProcessingStatus(id);
      setProcessingStatus(status);

      // If overall status just completed, refresh the demo detail too
      const pipeline = status.video ?? status.pdf;
      if (pipeline?.overall_status === "completed") {
        fetchDemo();
      }
    } catch {
      // Processing status may 404 if never triggered — ignore
    }
  }, [id, fetchDemo]);

  const fetchAnalytics = useCallback(async () => {
    if (!id) return;
    try {
      const data = await agentService.getAnalytics(id);
      setAnalytics(data);
    } catch {
      // Ignore errors if analytics not found
    }
  }, [id]);

  useEffect(() => {
    if (authLoading) return;
    if (!authUser) {
      navigate("/auth");
      return;
    }
    fetchDemo();
    fetchProcessingStatus();
    fetchAnalytics();
  }, [id, authUser, authLoading, navigate, fetchDemo, fetchProcessingStatus, fetchAnalytics]);

  // Poll processing status while not complete
  useEffect(() => {
    if (!demo) return;
    const isLive = demo.status === "complete";

    if (isLive) return;
    const interval = setInterval(fetchProcessingStatus, POLL_INTERVAL);
    return () => clearInterval(interval);
  }, [demo?.status, fetchProcessingStatus]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex items-center justify-center py-32">
          <ReasoningLoader messages={["Accessing agent profile...", "Gathering insights...", "Preparing workspace..."]} />
        </div>
      </div>
    );
  }

  if (!demo) return null;


  const isProcessed = demo.status === "complete";
  const isPublished = !!(analytics?.published || analytics?.is_active);
  const videoPipeline = processingStatus?.video;

  const copyDemoLink = () => {
    if (!analytics?.demo_url) {
      toast({ title: "Link not available", description: "Please publish the agent first.", variant: "destructive" });
      return;
    }
    navigator.clipboard.writeText(analytics.demo_url);
    toast({ title: "Link copied", description: "Demo link copied to clipboard." });
  };

  const handleRetry = async () => {
    if (!demo?.id) return;
    setRetrying(true);
    try {
      await onboardingService.retryProcessing(demo.id);
      toast({ title: "Retry started", description: "Processing will resume shortly." });
      // Force immediate status check
      fetchProcessingStatus();
    } catch (err: any) {
      toast({
        title: "Retry failed",
        description: err?.message || "Could not restart processing.",
        variant: "destructive"
      });
    } finally {
      setRetrying(false);
    }
  };

  const handleQuickPublish = async () => {
    setPublishing(true);
    try {
      // 1. Ensure segments are published first (taking current draft state)
      await onboardingService.publishSegments(demo.id);

      // 2. Publish the agent
      await agentService.publishAgent(demo.id, { access_type: "public" });
      toast({
        title: isPublished ? "Agent updated" : "Agent published",
        description: isPublished
          ? "Latest changes have been deployed to your live agent."
          : "Your agent is now live and accessible."
      });
      fetchDemo();
      fetchAnalytics(); // Refresh analytics to get the new link/status
    } catch (err: any) {
      toast({
        title: "Publish failed",
        description: err?.response?.data?.message || "Could not publish agent.",
        variant: "destructive"
      });
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back nav */}
        <button
          onClick={() => navigate("/dashboard")}
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Agents
        </button>


        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start justify-between gap-4 mb-8">
          <div className="flex items-start gap-3">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${isPublished
              ? "bg-success/10 ring-1 ring-success/20"
              : isProcessed
                ? "bg-primary/5 ring-1 ring-primary/10"
                : "bg-warning/10 ring-1 ring-warning/20"
              }`}>
              {isPublished ? (
                <Radio className="w-5 h-5 text-success" />
              ) : isProcessed ? (
                <CheckCircle2 className="w-5 h-5 text-primary" />
              ) : (
                <Clock className="w-5 h-5 text-warning" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <h1 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight">
                  {demo.company_name}
                </h1>
                <Badge variant="outline" className={`text-[9px] uppercase tracking-wider ${isPublished
                  ? "bg-success/10 text-success border-success/20"
                  : isProcessed
                    ? "bg-muted text-muted-foreground border-border"
                    : "bg-warning/10 text-warning border-warning/20"
                  }`}>
                  {isPublished ? "Live" : isProcessed ? "Draft" : "Processing"}
                </Badge>
              </div>
              {demo.website_url && (
                <a
                  href={demo.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors font-mono"
                >
                  <Globe className="w-3 h-3" />
                  {demo.website_url.replace(/^https?:\/\//, "")}
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              )}
              <p className="text-[10px] text-muted-foreground mt-1">
                Created {new Date(demo.created_at).toLocaleDateString("en-US", {
                  year: "numeric", month: "long", day: "numeric",
                })}
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={copyDemoLink}
            disabled={!isPublished}
            className="gap-1.5 text-xs"
          >
            <Copy className="w-3 h-3" /> Copy Demo Link
          </Button>
        </div>

        {/* ─── Primary Actions (always visible, disabled when processing) ─── */}
        <TooltipProvider>
          <div className="grid sm:grid-cols-3 gap-2 mb-6">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={() => isProcessed && navigate(`/editor/${demo.id}`)}
                  className={`group flex items-center gap-2.5 rounded-lg border px-3.5 py-3 transition-all duration-200 ${isProcessed
                    ? "border-primary/20 bg-primary/5 hover:bg-primary/10 cursor-pointer"
                    : "border-border/30 bg-muted/20 cursor-not-allowed opacity-50"
                    }`}
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isProcessed ? "bg-primary/15" : "bg-muted/30"
                    }`}>
                    <MonitorPlay className={`w-4 h-4 ${isProcessed ? "text-primary" : "text-muted-foreground/50"}`} />
                  </div>
                  <div className="text-left min-w-0">
                    <p className={`text-xs font-semibold ${isProcessed ? "text-foreground" : "text-muted-foreground/60"}`}>Agent Studio</p>
                    <p className="text-[10px] text-muted-foreground leading-tight">Segments & AI config</p>
                  </div>
                </button>
              </TooltipTrigger>
              {!isProcessed && (
                <TooltipContent>
                  <p>Available once processing is complete</p>
                </TooltipContent>
              )}
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  disabled={!isProcessed || publishing}
                  onClick={handleQuickPublish}
                  className={`group flex items-center gap-2.5 rounded-lg border px-3.5 py-3 transition-all duration-200 ${isProcessed && !publishing
                    ? isPublished
                      ? "border-primary/20 bg-primary/5 hover:bg-primary/10 cursor-pointer"
                      : "border-success/20 bg-success/5 hover:bg-success/10 cursor-pointer"
                    : "border-border/30 bg-muted/20 cursor-not-allowed opacity-50"
                    }`}
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isProcessed && !publishing
                    ? isPublished
                      ? "bg-primary/15"
                      : "bg-success/15"
                    : "bg-muted/30"
                    }`}>
                    {publishing ? (
                      <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                    ) : (
                      <Send className={`w-4 h-4 ${isProcessed
                        ? isPublished ? "text-primary" : "text-success"
                        : "text-muted-foreground/50"}`} />
                    )}
                  </div>
                  <div className="text-left min-w-0">
                    <p className={`text-xs font-semibold ${isProcessed && !publishing ? "text-foreground" : "text-muted-foreground/60"}`}>
                      {publishing ? "Publishing..." : isPublished ? "Update Agent" : "Publish Agent"}
                    </p>
                    <p className="text-[10px] text-muted-foreground leading-tight">
                      {isPublished ? "Deploy latest changes" : "Go live publicly"}
                    </p>
                  </div>
                </button>
              </TooltipTrigger>
              {!isProcessed && (
                <TooltipContent>
                  <p>Available once processing is complete</p>
                </TooltipContent>
              )}
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={() => setSettingsOpen(true)}
                  className={`group flex items-center gap-2.5 rounded-lg border px-3.5 py-3 transition-all duration-200 border-border/30 bg-muted/20 hover:bg-muted/40 cursor-pointer`}
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-muted/30`}>
                    <Pencil className={`w-4 h-4 text-muted-foreground`} />
                  </div>
                  <div className="text-left min-w-0">
                    <p className={`text-xs font-semibold text-foreground`}>Edit Details</p>
                    <p className="text-[10px] text-muted-foreground leading-tight">Name, links & metadata</p>
                  </div>
                </button>
              </TooltipTrigger>
              {!isProcessed && (
                <TooltipContent>
                  <p>Available once processing is complete</p>
                </TooltipContent>
              )}
            </Tooltip>
          </div>
        </TooltipProvider>

        {/* Grid layout */}
        <div className="grid lg:grid-cols-3 gap-4">
          {/* Left 2 cols */}
          <div className="lg:col-span-2 space-y-4">
            {/* Simplified Status Display */}
            <div className="rounded-xl border border-border/50 bg-card/60 p-6 flex items-center gap-4">
              <div className="relative">
                {(isProcessed || videoPipeline?.overall_status === 'failed') && (
                  <>
                    <div className={`absolute inset-0 rounded-full ${isProcessed ? 'bg-success/20' : 'bg-primary/20 animate-ping'}`} />
                    <div className={`relative p-3 rounded-full ${isProcessed ? 'bg-success/10' : 'bg-primary/10'}`}>
                      {isProcessed ? (
                        <CheckCircle2 className="w-6 h-6 text-success" />
                      ) : (
                        <Loader2 className="w-6 h-6 text-primary animate-spin" />
                      )}
                    </div>
                  </>
                )}
              </div>
              <div className="flex-1">
                {isProcessed ? (
                  <>
                    <h3 className="text-lg font-semibold text-foreground">Analysis Complete</h3>
                    <p className="text-sm text-muted-foreground">Your agent is ready to be customized.</p>
                  </>
                ) : videoPipeline?.overall_status === 'failed' ? (
                  <>
                    <h3 className="text-lg font-semibold text-foreground">Analysis Failed</h3>
                    <p className="text-sm text-muted-foreground">We encountered an issue processing your video.</p>
                  </>
                ) : (
                  <div className="py-2">
                    <ReasoningLoader
                      className="items-start !flex-row gap-4"
                      messages={[
                        "Understanding content context...",
                        "Synthesizing visual and audio patterns...",
                        "Constructing agent memory...",
                        "Calibrating response behaviors...",
                        "Refining knowledge base...",
                        "Finalizing persona alignment..."
                      ]}
                    />
                  </div>
                )}
              </div>

              {videoPipeline?.overall_status === 'failed' && (
                <Button onClick={handleRetry} variant="destructive" className="gap-2">
                  <RotateCcw className="w-4 h-4" /> Retry
                </Button>
              )}
            </div>

            {/* Assets card */}
            < div className="rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm p-5" >
              <h2 className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground mb-4">
                Uploaded Assets
              </h2>
              <div className="space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Video className="w-3.5 h-3.5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-foreground">Demo Video</p>
                    <p className="text-[10px] text-muted-foreground">{demo.video_url ? "Uploaded" : "Not provided"}</p>
                  </div>
                  {demo.video_url && <CheckCircle2 className="w-3.5 h-3.5 text-success" />}
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-secondary/10 flex items-center justify-center">
                    <FileText className="w-3.5 h-3.5 text-secondary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-foreground">Documentation</p>
                    <p className="text-[10px] text-muted-foreground">{demo.pdf_url ? "Uploaded" : "Not provided"}</p>
                  </div>
                  {demo.pdf_url && <CheckCircle2 className="w-3.5 h-3.5 text-success" />}
                </div>
              </div>
            </div >

            {/* Analytics Card */}
            {
              isPublished && analytics && (
                <div className="rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm p-5">
                  <h2 className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground mb-4">
                    Analytics Overview
                  </h2>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-muted/10 rounded-lg p-3 border border-border/30">
                      <div className="flex items-center gap-2 mb-1">
                        <Eye className="w-3.5 h-3.5 text-primary" />
                        <span className="text-xs text-muted-foreground">Total Views</span>
                      </div>
                      <p className="text-lg font-bold text-foreground">{analytics.total_views}</p>
                    </div>
                    <div className="bg-muted/10 rounded-lg p-3 border border-border/30">
                      <div className="flex items-center gap-2 mb-1">
                        <Users className="w-3.5 h-3.5 text-secondary" />
                        <span className="text-xs text-muted-foreground">Unique Viewers</span>
                      </div>
                      <p className="text-lg font-bold text-foreground">{analytics.unique_viewers}</p>
                    </div>
                  </div>
                  {analytics.access_type && (
                    <div className="mt-4 flex items-center justify-between text-xs border-t border-border/30 pt-3">
                      <span className="text-muted-foreground">Visibility</span>
                      <Badge variant="outline" className={analytics.access_type === "public" ? "text-success border-success/30 bg-success/5" : "text-warning border-warning/30 bg-warning/5"}>
                        {analytics.access_type === "public" ? "Public" : "Private"}
                      </Badge>
                    </div>
                  )}
                </div>
              )
            }

            {/* Additional info */}
            {
              demo.additional_info && (
                <div className="rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm p-5">
                  <div className="flex items-center gap-2 mb-2">
                    <Info className="w-3.5 h-3.5 text-muted-foreground" />
                    <h3 className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">Persona & Context Notes</h3>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{demo.additional_info}</p>
                </div>
              )
            }
          </div >

          {/* Right sidebar */}
          < div className="space-y-4" >
            <QuickActionsPanel
              agentId={demo.id}
              agentName={demo.company_name}
              isLive={isPublished}
              websiteUrl={demo.website_url}
              onStatusChange={() => {
                fetchDemo();
                fetchAnalytics();
              }}
              settingsOpen={settingsOpen}
              onSettingsOpenChange={setSettingsOpen}
            />
          </div >
        </div >
      </div >
    </div >
  );
}
