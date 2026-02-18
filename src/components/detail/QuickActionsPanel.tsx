import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Share2, Users, GitBranch, ChevronRight, Globe, Link2, Copy,
  ExternalLink, Power, PowerOff, Trash2, Plus, Pencil, X, Loader2, Save, RotateCcw,
  Lock, Mail, Check, AlertCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { agentService, PersonaItem, AgentVersion } from "@/services/agent";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { toast } from "@/hooks/use-toast";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

interface QuickActionsPanelProps {
  agentId: string;
  agentName: string;
  isLive: boolean;
  websiteUrl?: string | null;
  onStatusChange?: () => void;
  settingsOpen?: boolean;
  onSettingsOpenChange?: (open: boolean) => void;
}


export function QuickActionsPanel({
  agentId,
  agentName,
  isLive,
  websiteUrl,
  onStatusChange,
  settingsOpen: propSettingsOpen,
  onSettingsOpenChange,
}: QuickActionsPanelProps) {
  const navigate = useNavigate();
  const [internalSettingsOpen, setInternalSettingsOpen] = useState(false);
  const settingsOpen = propSettingsOpen !== undefined ? propSettingsOpen : internalSettingsOpen;
  const setSettingsOpen = onSettingsOpenChange || setInternalSettingsOpen;

  const [personasOpen, setPersonasOpen] = useState(false);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [publishConfirm, setPublishConfirm] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const [personas, setPersonas] = useState<PersonaItem[]>([]);
  const [versions, setVersions] = useState<AgentVersion[]>([]);
  const [loading, setLoading] = useState(false);

  // Share & Access State
  const [accessType, setAccessType] = useState<"public" | "private">("public");
  const [allowedEmails, setAllowedEmails] = useState<string[]>([]);
  const [emailInput, setEmailInput] = useState("");
  const [loadingSettings, setLoadingSettings] = useState(false);

  // Persona State
  const [editingPersona, setEditingPersona] = useState<PersonaItem | null>(null);
  const [newPersonaName, setNewPersonaName] = useState("");
  const [newPersonaDesc, setNewPersonaDesc] = useState("");
  const [newPersonaPriority, setNewPersonaPriority] = useState<"High" | "Medium" | "Low">("Medium");
  const [showAddPersona, setShowAddPersona] = useState(false);

  const [demoUrl, setDemoUrl] = useState<string | null>(null);

  useEffect(() => {
    if (settingsOpen) {
      loadDeploymentSettings();
    }
  }, [settingsOpen]);

  useEffect(() => {
    if (personasOpen) {
      loadPersonas();
    }
  }, [personasOpen]);

  useEffect(() => {
    if (versionsOpen) {
      loadVersions();
    }
  }, [versionsOpen]);

  const loadDeploymentSettings = async () => {
    try {
      setLoadingSettings(true);
      const analytics = await agentService.getAnalytics(agentId);
      if (analytics.access_type) {
        setAccessType(analytics.access_type);
      }
      if (analytics.allowed_emails) {
        setAllowedEmails(analytics.allowed_emails);
      }
      if (analytics.demo_url) {
        setDemoUrl(analytics.demo_url);
      }
    } catch (err) {
      console.error("Failed to load settings:", err);
      // Don't show toast here as it might be annoying on open
    } finally {
      setLoadingSettings(false);
    }
  };

  const loadPersonas = async () => {
    try {
      setLoading(true);
      const data = await agentService.getPersonas(agentId);
      setPersonas(data);
    } catch (err) {
      toast({ title: "Failed to load personas", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const loadVersions = async () => {
    try {
      setLoading(true);
      const data = await agentService.getVersions(agentId);
      setVersions(data);
    } catch (err) {
      // Silent fail or toast
    } finally {
      setLoading(false);
    }
  };

  const copyLink = () => {
    if (!demoUrl) return;
    navigator.clipboard.writeText(demoUrl);
    toast({ title: "Link copied", description: "Demo link copied to clipboard." });
  };

  const handleAddEmail = () => {
    if (!emailInput.trim()) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput)) {
      toast({ title: "Invalid email", description: "Please enter a valid email address.", variant: "destructive" });
      return;
    }
    if (allowedEmails.includes(emailInput)) {
      toast({ title: "Email already added", description: "This email is already in the allowed list." });
      return;
    }
    setAllowedEmails([...allowedEmails, emailInput]);
    setEmailInput("");
  };

  const handleRemoveEmail = (email: string) => {
    setAllowedEmails(allowedEmails.filter(e => e !== email));
  };


  const handleUpdateAccess = async () => {
    setPublishing(true);
    try {
      await agentService.publishAgent(agentId, {
        access_type: accessType,
        allowed_emails: accessType === 'private' ? allowedEmails : undefined
      });
      toast({ title: "Settings updated", description: "Access settings have been saved." });
      onStatusChange?.();
    } catch (err) {
      toast({
        title: "Update failed",
        description: "Could not update access settings.",
        variant: "destructive",
      });
    } finally {
      setPublishing(false);
    }
  };

  const handleTogglePublish = async () => {
    // This is mainly for UNPUBLISHING now, or initial publish from the simple button if needed
    setPublishing(true);
    try {
      if (isLive) {
        // Unpublish
        await agentService.updateDemoLink(agentId, { is_active: false });
        toast({ title: "Agent unpublished", description: "The demo link is no longer active." });
      } else {
        // 1. Publish segments first
        try {
          await (await import("@/services/onboarding")).onboardingService.publishSegments(agentId);
        } catch (e) {
          console.warn("Segment publish optional or failed", e);
        }

        // 2. Publish agent (create/update demo link)
        const response = await agentService.publishAgent(agentId, {
          access_type: accessType,
          allowed_emails: accessType === 'private' ? allowedEmails : undefined
        });

        if (response.demo_url) {
          setDemoUrl(response.demo_url);
        }

        toast({ title: "Agent published", description: "Your agent is now live and accessible." });
      }
      onStatusChange?.();
    } catch (err) {
      toast({
        title: "Action failed",
        description: "Could not update agent status.",
        variant: "destructive",
      });
    } finally {
      setPublishing(false);
      setPublishConfirm(false);
    }
  };


  const handleAddPersona = async () => {
    if (!newPersonaName.trim()) return;
    try {
      setLoading(true);
      const created = await agentService.createPersona(agentId, {
        name: newPersonaName,
        description: newPersonaDesc || "Custom persona",
        priority: newPersonaPriority,
      });
      setPersonas([...personas, created]);
      setNewPersonaName("");
      setNewPersonaDesc("");
      setShowAddPersona(false);
      toast({ title: "Persona added" });
    } catch (err) {
      toast({ title: "Failed to add persona", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePersona = async () => {
    if (!editingPersona) return;
    try {
      setLoading(true);
      const updated = await agentService.updatePersona(agentId, editingPersona.id, {
        name: editingPersona.name,
        description: editingPersona.description,
        priority: editingPersona.priority,
      });
      setPersonas(personas.map(p => p.id === updated.id ? updated : p));
      setEditingPersona(null);
      toast({ title: "Persona updated" });
    } catch (err) {
      toast({ title: "Failed to update persona", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePersona = async (id: string) => {
    try {
      await agentService.deletePersona(agentId, id);
      setPersonas(personas.filter(p => p.id !== id));
      toast({ title: "Persona removed" });
    } catch (err) {
      toast({ title: "Failed to remove persona", variant: "destructive" });
    }
  };

  const handleRestoreVersion = async (versionId: string) => {
    try {
      setLoading(true);
      await agentService.restoreVersion(agentId, versionId);
      toast({ title: "Version restored" });
      setVersionsOpen(false);
    } catch (err) {
      toast({ title: "Restore failed", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm p-5">
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground mb-4">
          Quick Actions
        </h2>
        <div className="space-y-1.5">
          <button
            onClick={() => setSettingsOpen(true)}
            className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-foreground hover:bg-muted/50 transition-colors group"
          >
            <Share2 className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="flex-1 text-left">Share & Access</span>
            <ChevronRight className="w-3 h-3 text-muted-foreground/50 group-hover:text-foreground transition-colors" />
          </button>

          <button
            onClick={() => setPersonasOpen(true)}
            className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-foreground hover:bg-muted/50 transition-colors group"
          >
            <Users className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="flex-1 text-left">Manage Personas</span>
            <ChevronRight className="w-3 h-3 text-muted-foreground/50 group-hover:text-foreground transition-colors" />
          </button>

          <button
            onClick={() => setVersionsOpen(true)}
            className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-foreground hover:bg-muted/50 transition-colors group"
          >
            <GitBranch className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="flex-1 text-left">Version History</span>
            <ChevronRight className="w-3 h-3 text-muted-foreground/50 group-hover:text-foreground transition-colors" />
          </button>
        </div>
      </div>

      {/* ─── Share & Access Sheet ─── */}
      <Sheet open={settingsOpen} onOpenChange={setSettingsOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Share & Access</SheetTitle>
            <SheetDescription>Control how your agent is shared and accessed.</SheetDescription>
          </SheetHeader>
          <div className="space-y-6 py-6">

            {/* Deployment Status */}
            <div className={`rounded-lg border px-4 py-3 ${isLive ? "border-green-500/20 bg-green-500/5" : "border-border/50 bg-muted/20"}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Status</span>
                <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${isLive ? "bg-green-500/10 text-green-600" : "bg-muted text-muted-foreground"}`}>
                  <div className={`w-1.5 h-1.5 rounded-full ${isLive ? "bg-green-500 animate-pulse" : "bg-muted-foreground"}`} />
                  {isLive ? "Live" : "Draft"}
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                {isLive
                  ? "Your agent is currently active and can be accessed via the demo link."
                  : "Your agent is offline. Publish it to make it accessible to others."}
              </p>
            </div>

            {loadingSettings ? (
              <div className="flex justify-center py-8 text-muted-foreground">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : (
              <div className="space-y-6">

                {/* Demo Link (Only if Live) */}
                {isLive && (
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-muted-foreground">Demo Link</label>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 min-w-0 flex items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2 overflow-hidden">
                        <Link2 className="w-3 h-3 shrink-0 text-muted-foreground" />
                        <span className="text-xs font-mono text-muted-foreground truncate block">
                          {demoUrl || "Availability pending..."}
                        </span>
                      </div>
                      <Button variant="outline" size="sm" onClick={copyLink} className="shrink-0 gap-1.5 text-xs">
                        <Copy className="w-3 h-3" />
                      </Button>
                      {demoUrl && (
                        <Button variant="outline" size="sm" asChild className="shrink-0 gap-1.5 text-xs">
                          <a href={demoUrl} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </Button>
                      )}
                    </div>
                  </div>
                )}

                {/* Access Config */}
                <div className="space-y-3">
                  <label className="text-xs font-medium text-muted-foreground">Access Control</label>
                  <RadioGroup value={accessType} onValueChange={(v) => setAccessType(v as "public" | "private")} className="grid grid-cols-2 gap-3">
                    <div>
                      <RadioGroupItem value="public" id="public" className="peer sr-only" />
                      <Label
                        htmlFor="public"
                        className="group flex flex-col items-center justify-between rounded-xl border border-border bg-background p-4 cursor-pointer transition-all duration-200 hover:bg-muted/30 hover:border-primary/50 peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 peer-data-[state=checked]:shadow-sm"
                      >
                        <Globe className="mb-2 h-5 w-5 text-muted-foreground transition-colors group-hover:text-foreground peer-data-[state=checked]:text-primary" />
                        <span className="text-sm font-medium peer-data-[state=checked]:text-primary transition-colors">Public</span>
                        <span className="text-[10px] text-muted-foreground text-center mt-1">Anyone with the link</span>
                      </Label>
                    </div>
                    <div>
                      <RadioGroupItem value="private" id="private" className="peer sr-only" />
                      <Label
                        htmlFor="private"
                        className="group flex flex-col items-center justify-between rounded-xl border border-border bg-background p-4 cursor-pointer transition-all duration-200 hover:bg-muted/30 hover:border-primary/50 peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 peer-data-[state=checked]:shadow-sm"
                      >
                        <Lock className="mb-2 h-5 w-5 text-muted-foreground transition-colors group-hover:text-foreground peer-data-[state=checked]:text-primary" />
                        <span className="text-sm font-medium peer-data-[state=checked]:text-primary transition-colors">Private</span>
                        <span className="text-[10px] text-muted-foreground text-center mt-1">Invited emails only</span>
                      </Label>
                    </div>
                  </RadioGroup>
                </div>

                {/* Allowed Emails (If Private) */}
                {accessType === "private" && (
                  <div className="space-y-3 pt-2">
                    <label className="text-xs font-medium text-muted-foreground flex items-center justify-between">
                      <span>Allowed Emails</span>
                      <span className="text-[10px] bg-muted px-1.5 py-0.5 rounded text-muted-foreground">{allowedEmails.length} added</span>
                    </label>

                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Mail className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                        <Input
                          placeholder="user@example.com"
                          value={emailInput}
                          onChange={(e) => setEmailInput(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleAddEmail()}
                          className="pl-8 text-sm h-9"
                        />
                      </div>
                      <Button size="sm" onClick={handleAddEmail} disabled={!emailInput.trim()} className="shrink-0">
                        Add
                      </Button>
                    </div>

                    <div className="rounded-md border border-border/50 bg-muted/20 min-h-[100px] max-h-[200px] overflow-y-auto p-2 space-y-1">
                      {allowedEmails.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-6 text-muted-foreground/50">
                          <Users className="w-8 h-8 mb-2 opacity-20" />
                          <p className="text-xs">No emails added yet.</p>
                        </div>
                      ) : (
                        allowedEmails.map((email) => (
                          <div key={email} className="flex items-center justify-between bg-card px-2.5 py-2 rounded border border-border/50 text-sm group">
                            <span className="truncate text-xs">{email}</span>
                            <button
                              onClick={() => handleRemoveEmail(email)}
                              className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                <div className="pt-4 space-y-3">
                  <Button
                    onClick={handleUpdateAccess}
                    disabled={publishing}
                    className="w-full gap-2"
                  >
                    {publishing && isLive ? <Loader2 className="w-4 h-4 animate-spin" /> : isLive ? <Save className="w-4 h-4" /> : <Power className="w-4 h-4" />}
                    {isLive ? "Update Settings" : "Publish Agent"}
                  </Button>

                  {isLive && (
                    <Button
                      variant="outline"
                      onClick={() => setPublishConfirm(true)}
                      disabled={publishing}
                      className="w-full gap-2 text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      <PowerOff className="w-4 h-4" /> Unpublish Agent
                    </Button>
                  )}
                </div>

              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Publish/Unpublish Confirmation */}
      <AlertDialog open={publishConfirm} onOpenChange={setPublishConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{isLive ? "Unpublish this agent?" : "Publish this agent?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {isLive
                ? "This will make the agent unavailable to everyone. Existing demo links will stop working."
                : "This will make the agent accessible based on your settings."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={publishing}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleTogglePublish} disabled={publishing} className={isLive ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : ""}>
              {publishing ? "Updating…" : isLive ? "Unpublish" : "Publish"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ─── Personas Sheet ─── */}
      <Sheet open={personasOpen} onOpenChange={setPersonasOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Manage Personas</SheetTitle>
            <SheetDescription>Customize the demo experience for different viewer roles.</SheetDescription>
          </SheetHeader>
          <div className="space-y-3 py-6">
            {loading && personas.length === 0 ? (
              <div className="flex justify-center py-8 text-muted-foreground">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : personas.map((persona) => (
              <div key={persona.id} className="flex items-center justify-between rounded-lg border border-border/50 bg-muted/20 px-4 py-3 gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                    {persona.name[0]}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-foreground truncate">{persona.name}</p>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-medium ${persona.priority === "High"
                        ? "bg-red-500/10 text-red-500"
                        : persona.priority === "Medium"
                          ? "bg-yellow-500/10 text-yellow-500"
                          : "bg-blue-500/10 text-blue-500"
                        }`}>
                        {persona.priority}
                      </span>
                    </div>
                    <p className="text-[10px] text-muted-foreground truncate">{persona.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button variant="ghost" size="sm" className="text-xs h-7 w-7 p-0" onClick={() => setEditingPersona({ ...persona })}>
                    <Pencil className="w-3 h-3" />
                  </Button>
                  <Button variant="ghost" size="sm" className="text-xs h-7 w-7 p-0 text-destructive hover:text-destructive" onClick={() => handleDeletePersona(persona.id)}>
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            ))}

            {showAddPersona ? (
              <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-3">
                <Input
                  placeholder="Persona name (e.g. CTO)"
                  value={newPersonaName}
                  onChange={(e) => setNewPersonaName(e.target.value)}
                  className="text-sm"
                />
                <Input
                  placeholder="Description (e.g. Technical focus)"
                  value={newPersonaDesc}
                  onChange={(e) => setNewPersonaDesc(e.target.value)}
                  className="text-sm"
                />
                <div className="flex gap-2">
                  <select
                    className="h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                    value={newPersonaPriority}
                    onChange={(e) => setNewPersonaPriority(e.target.value as any)}
                  >
                    <option value="High">High Priority</option>
                    <option value="Medium">Medium Priority</option>
                    <option value="Low">Low Priority</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" className="text-xs flex-1" onClick={handleAddPersona} disabled={!newPersonaName.trim() || loading}>
                    {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : "Add Persona"}
                  </Button>
                  <Button variant="ghost" size="sm" className="text-xs" onClick={() => { setShowAddPersona(false); setNewPersonaName(""); setNewPersonaDesc(""); }}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <Button variant="outline" size="sm" className="w-full gap-1.5 text-xs" onClick={() => setShowAddPersona(true)}>
                <Plus className="w-3 h-3" /> Add Persona
              </Button>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Edit Persona Sheet */}
      <Sheet open={!!editingPersona} onOpenChange={(o) => !o && setEditingPersona(null)}>
        <SheetContent side="right" className="w-full sm:max-w-sm overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Edit Persona</SheetTitle>
            <SheetDescription>Update persona details and priorities.</SheetDescription>
          </SheetHeader>
          <div className="space-y-4 py-6">
            {editingPersona && (
              <>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">Name</label>
                  <Input value={editingPersona.name} onChange={(e) => setEditingPersona({ ...editingPersona, name: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">Description</label>
                  <Input value={editingPersona.description} onChange={(e) => setEditingPersona({ ...editingPersona, description: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">Priority</label>
                  <div className="flex gap-2">
                    {(["High", "Medium", "Low"] as const).map((p) => (
                      <button
                        key={p}
                        onClick={() => setEditingPersona({ ...editingPersona, priority: p })}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${editingPersona.priority === p
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted/50 text-muted-foreground hover:bg-muted"
                          }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
          <SheetFooter className="pt-4">
            <Button variant="ghost" size="sm" onClick={() => setEditingPersona(null)}>Cancel</Button>
            <Button size="sm" onClick={handleUpdatePersona} disabled={loading}>
              {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : "Save Changes"}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* ─── Version History Sheet ─── */}
      <Sheet open={versionsOpen} onOpenChange={setVersionsOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Version History</SheetTitle>
            <SheetDescription>View and manage agent versions.</SheetDescription>
          </SheetHeader>
          <div className="space-y-3 py-6">
            {loading && versions.length === 0 ? (
              <div className="flex justify-center py-8 text-muted-foreground">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : versions.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No version history available.</p>
            ) : (
              versions.map((v) => (
                <div key={v.id} className={`flex items-center justify-between rounded-lg border px-4 py-3 ${v.active ? "border-primary/30 bg-primary/5" : "border-border/50 bg-muted/20"
                  }`}>
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <GitBranch className={`w-4 h-4 shrink-0 ${v.active ? "text-primary" : "text-muted-foreground"}`} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">{v.version}</p>
                      <p className="text-[10px] text-muted-foreground truncate">
                        {v.changelog || "No description"} — {new Date(v.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  {v.active ? (
                    <span className="text-[9px] font-semibold uppercase tracking-wider text-primary bg-primary/10 px-2 py-0.5 rounded-full shrink-0">Active</span>
                  ) : (
                    <Button variant="ghost" size="sm" className="text-xs text-muted-foreground shrink-0" onClick={() => handleRestoreVersion(v.id)}>
                      <RotateCcw className="w-3 h-3 mr-1" /> Restore
                    </Button>
                  )}
                </div>
              ))
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
