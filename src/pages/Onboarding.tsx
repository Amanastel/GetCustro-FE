import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { onboardingService } from "@/services/onboarding";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import {
  Building2, Link2, Upload, FileText, ArrowRight, ArrowLeft,
  Loader2, Bot, Sparkles, CheckCircle2, Circle,
} from "lucide-react";

const STEPS = [
  { title: "Agent Info", description: "Name and website for your agent" },
  { title: "Content Upload", description: "Upload videos and documents" },
  { title: "Context & Persona", description: "Define audience and goals" },
  { title: "Review & Create", description: "Confirm and launch your agent" },
];

interface FormData {
  toolName: string;
  website: string;
  personas: string[];
  notes: Record<string, string>;
}

export default function Onboarding() {
  const navigate = useNavigate();
  const { user: authUser, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState<FormData>({
    toolName: "",
    website: "",
    personas: [],
    notes: {},
  });

  const [currentPersonaInput, setCurrentPersonaInput] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!authUser) {
      navigate("/auth?redirect=/onboarding");
    }
  }, [authUser, authLoading, navigate]);

  const handleAddPersona = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && currentPersonaInput.trim()) {
      e.preventDefault();
      const newPersona = currentPersonaInput.trim();
      if (!formData.personas.includes(newPersona)) {
        setFormData(prev => ({
          ...prev,
          personas: [...prev.personas, newPersona]
        }));
      }
      setCurrentPersonaInput("");
    }
  };

  const removePersona = (persona: string) => {
    setFormData(prev => ({
      ...prev,
      personas: prev.personas.filter(p => p !== persona),
      notes: Object.fromEntries(Object.entries(prev.notes).filter(([k]) => k !== persona))
    }));
  };

  const handleNoteChange = (persona: string, note: string) => {
    setFormData(prev => ({
      ...prev,
      notes: { ...prev.notes, [persona]: note }
    }));
  };

  const handleSubmit = async () => {
    if (!authUser) return;

    setLoading(true);
    try {
      // 1. Create onboarding entry
      const payload = {
        toolName: formData.toolName,
        website: formData.website,
        agentVersion: "1.0.0",
        persona: formData.personas.map(p => ({
          name: p,
          role: "User",
          note: formData.notes[p] || ""
        })),
        additionalInfo: JSON.stringify(formData.notes) // Fallback
      };

      const entry = await onboardingService.create(payload);

      // 2. Upload video via signed GCS URL
      if (videoFile) {
        const { uploadUrl } = await onboardingService.getVideoUploadUrl(entry.id);
        await onboardingService.uploadToGCS(uploadUrl, videoFile);
      }

      // 3. Upload PDF via signed GCS URL
      if (pdfFile) {
        const { uploadUrl } = await onboardingService.getPdfUploadUrl(entry.id);
        await onboardingService.uploadToGCS(uploadUrl, pdfFile);
      }

      // 4. Trigger processing
      await onboardingService.triggerProcessing(entry.id);

      toast({ title: "Agent created!", description: "Processing will begin shortly." });
      navigate(`/dashboard/${entry.id}`);
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const canProceed = () => {
    if (step === 0) return formData.toolName.trim().length > 0;
    if (step === 2) return formData.personas.length > 0;
    return true;
  };

  const next = () => {
    if (step < STEPS.length - 1) setStep(step + 1);
    else handleSubmit();
  };

  const back = () => {
    if (step > 0) setStep(step - 1);
  };

  const FileDropZone = ({ label, accept, file, onFile, icon: Icon, hint }: any) => (
    <div className="space-y-2">
      <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</Label>
      <label className="flex flex-col items-center justify-center border-2 border-dashed border-border/60 rounded-xl p-8 cursor-pointer hover:border-primary/40 hover:bg-primary/[0.02] transition-all">
        <Icon className="w-8 h-8 text-muted-foreground/40 mb-3" />
        {file ? (
          <span className="text-sm text-foreground font-medium">{file.name}</span>
        ) : (
          <>
            <span className="text-sm text-muted-foreground">
              <span className="text-primary font-medium">Click to upload</span> or drag and drop
            </span>
            <span className="text-xs text-muted-foreground/60 mt-1">{hint}</span>
          </>
        )}
        <input type="file" accept={accept} className="hidden" onChange={(e) => onFile(e.target.files?.[0] || null)} />
      </label>
    </div>
  );

  if (!authUser) return null;

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left Sidebar Stepper */}
      <aside className="hidden md:flex w-80 border-r border-border/50 bg-card/50 flex-col p-8">
        <button
          onClick={() => navigate("/dashboard")}
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors mb-10"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
        </button>

        <div className="flex items-center gap-2.5 mb-10">
          <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
            <Bot className="w-4.5 h-4.5 text-primary" />
          </div>
          <span className="font-bold text-foreground tracking-tight">New Agent</span>
        </div>

        <nav className="flex-1 space-y-0">
          {STEPS.map((s, i) => {
            const isActive = i === step;
            const isCompleted = i < step;
            return (
              <div key={s.title} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all shrink-0 ${isCompleted
                      ? "bg-primary text-primary-foreground"
                      : isActive
                        ? "bg-primary text-primary-foreground ring-4 ring-primary/20"
                        : "bg-muted text-muted-foreground"
                      }`}
                  >
                    {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
                  </div>
                  {i < STEPS.length - 1 && (
                    <div className={`w-px flex-1 min-h-[40px] my-1.5 ${isCompleted ? "bg-primary/40" : "bg-border"}`} />
                  )}
                </div>
                <div className="pb-8">
                  <p className={`text-sm font-semibold ${isActive ? "text-foreground" : "text-muted-foreground"}`}>
                    {s.title}
                  </p>
                  <p className="text-xs text-muted-foreground/70 mt-0.5">{s.description}</p>
                </div>
              </div>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <header className="flex items-center justify-between px-6 py-4 border-b border-border/40">
          <button
            onClick={() => (step > 0 ? back() : navigate("/dashboard"))}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <span className="text-xs text-muted-foreground">
            Step {step + 1}/{STEPS.length}
          </span>
        </header>

        <div className="flex-1 overflow-y-auto">
          <div className="max-w-2xl mx-auto px-6 py-10">
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-foreground tracking-tight">{STEPS[step].title}</h1>
              <p className="text-sm text-muted-foreground mt-1">{STEPS[step].description}</p>
            </div>

            {/* Step 0: Agent Info */}
            {step === 0 && (
              <div className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="company" className="text-sm font-medium text-foreground">Agent Name <span className="text-destructive">*</span></Label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="company"
                      placeholder="e.g. Acme Product Demo"
                      value={formData.toolName}
                      onChange={(e) => setFormData({ ...formData, toolName: e.target.value })}
                      className="pl-10 h-12 bg-background border-border"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="url" className="text-sm font-medium text-foreground">Website URL</Label>
                  <div className="relative">
                    <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="url"
                      placeholder="https://example.com"
                      value={formData.website}
                      onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                      className="pl-10 h-12 bg-background border-border"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 1: Content Upload */}
            {step === 1 && (
              <div className="space-y-6">
                <FileDropZone
                  label="Product Video"
                  accept="video/*"
                  file={videoFile}
                  onFile={setVideoFile}
                  icon={Upload}
                  hint="MP4, MOV up to 500MB"
                />
                <FileDropZone
                  label="Documentation (Optional)"
                  accept="application/pdf"
                  file={pdfFile}
                  onFile={setPdfFile}
                  icon={FileText}
                  hint="PDF up to 50MB"
                />
              </div>
            )}

            {/* Step 2: Context & Personas */}
            {step === 2 && (
              <div className="space-y-8">
                {/* Persona Tag Input */}
                <div className="space-y-3">
                  <Label className="text-sm font-medium text-foreground">Target Personas <span className="text-destructive">*</span></Label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {formData.personas.map((p) => (
                      <div key={p} className="flex items-center gap-1 bg-primary/10 text-primary px-3 py-1 rounded-full text-sm font-medium">
                        {p}
                        <button onClick={() => removePersona(p)} className="hover:text-primary/70"><Circle className="w-3 h-3 fill-current" /></button>
                      </div>
                    ))}
                  </div>
                  <Input
                    placeholder="Type persona (e.g. CTO) and press Enter"
                    value={currentPersonaInput}
                    onChange={(e) => setCurrentPersonaInput(e.target.value)}
                    onKeyDown={handleAddPersona}
                    className="h-11 border-border bg-background"
                  />
                  <p className="text-xs text-muted-foreground">Add multiple personas to tailor the demo for different audiences.</p>
                </div>

                {/* Notes per Persona */}
                {formData.personas.length > 0 && (
                  <div className="space-y-4 pt-4 border-t border-border/40">
                    <Label className="text-sm font-medium text-foreground">Persona-Specific Notes</Label>
                    <div className="grid gap-4">
                      {formData.personas.map((persona) => (
                        <div key={persona} className="space-y-2">
                          <Label className="text-xs font-semibold text-muted-foreground uppercase">{persona}</Label>
                          <Textarea
                            placeholder={`Examples, pain points, or focus areas for ${persona}...`}
                            value={formData.notes[persona] || ""}
                            onChange={(e) => handleNoteChange(persona, e.target.value)}
                            className="min-h-[80px] text-sm bg-background border-border resize-y"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Step 3: Review */}
            {step === 3 && (
              <div className="space-y-6">
                <div className="rounded-xl border border-border/50 bg-card/60 divide-y divide-border/40">
                  <ReviewRow label="Agent Name" value={formData.toolName || "—"} />
                  <ReviewRow label="Website" value={formData.website || "Not provided"} />
                  <ReviewRow label="Version" value="1.0.0 (Auto)" />
                  <ReviewRow label="Demo Video" value={videoFile?.name || "No file uploaded"} />
                  <ReviewRow label="Documentation" value={pdfFile?.name || "No file uploaded"} />
                  <ReviewRow label="Personas" value={formData.personas.join(", ") || "None"} />
                </div>
              </div>
            )}
          </div>
        </div>

        <footer className="border-t border-border/40 px-6 py-4">
          <div className="max-w-2xl mx-auto flex items-center justify-between">
            <Button variant="ghost" onClick={back} disabled={step === 0} className="gap-1.5">
              <ArrowLeft className="w-4 h-4" /> Previous
            </Button>
            <Button
              variant="default"
              onClick={next}
              disabled={!canProceed() || loading}
              className="gap-1.5 min-w-[140px]"
            >
              {loading ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Creating...</>
              ) : step === STEPS.length - 1 ? (
                <>Create Agent <Sparkles className="w-4 h-4" /></>
              ) : (
                <>Next <ArrowRight className="w-4 h-4" /></>
              )}
            </Button>
          </div>
        </footer>
      </main>
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between px-5 py-4">
      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</span>
      <span className="text-sm text-foreground text-right max-w-[60%] break-words">{value}</span>
    </div>
  );
}
