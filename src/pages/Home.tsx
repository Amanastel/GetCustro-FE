import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Bot, Video, FileText, Zap, Users, ArrowRight, Layers, GitBranch, Radio, ScanSearch, Scissors, Brain, Tags, FileCheck, Sparkles, Play, Shield, BarChart3, Globe } from "lucide-react";
import featureStudio from "@/assets/feature-studio.jpg";
import featureDashboard from "@/assets/feature-dashboard.jpg";
import featureProcessing from "@/assets/feature-processing.jpg";

const steps = [
  { num: "01", title: "Create Your Agent", desc: "Upload your product video and docs. Define your target personas and context." },
  { num: "02", title: "AI Processes & Segments", desc: "Our AI analyzes content, generates segments, and structures your demo experience." },
  { num: "03", title: "Refine & Deploy", desc: "Edit segments in Agent Studio, configure personas, then publish your live demo agent." },
];

const showcaseFeatures = [
  {
    tag: "Agent Studio",
    title: "A Studio Built for AI-Driven Demos",
    description: "Edit macro and micro segments with precision. Our side-by-side layout keeps the video preview visible while you refine AI-generated segments, adjust timecodes, and attach collateral — no popup modals, no distractions.",
    image: featureStudio,
    bullets: [
      { icon: Video, text: "Visual timeline with drag-to-adjust segments" },
      { icon: Layers, text: "Macro & micro segment hierarchy" },
      { icon: FileText, text: "Attach docs, summaries & metadata per segment" },
      { icon: Zap, text: "AI auto-generates segments with confidence scores" },
    ],
    reverse: false,
  },
  {
    tag: "Agent Dashboard",
    title: "Manage All Your Agents in One Place",
    description: "Track every agent's lifecycle from creation to deployment. Monitor processing status, view analytics, and access quick actions — all from a clean, unified dashboard designed for speed.",
    image: featureDashboard,
    bullets: [
      { icon: BarChart3, text: "Real-time analytics and engagement metrics" },
      { icon: GitBranch, text: "Version control with rollback capabilities" },
      { icon: Globe, text: "One-click publish with shareable demo links" },
      { icon: Shield, text: "Role-based access and team collaboration" },
    ],
    reverse: true,
  },
  {
    tag: "AI Processing",
    title: "8-Stage Intelligent Pipeline",
    description: "Your content flows through a multi-stage AI pipeline — from OCR and text extraction through video segmentation, contextual analysis, tagging, and document linking — assembling a fully structured demo agent automatically.",
    image: featureProcessing,
    bullets: [
      { icon: ScanSearch, text: "OCR & text extraction from every frame" },
      { icon: Scissors, text: "Smart segmentation into macro & micro clips" },
      { icon: Brain, text: "AI analysis with summaries and explanations" },
      { icon: Tags, text: "Auto-tagging by topic, intent & persona fit" },
    ],
    reverse: false,
  },
];

const capabilities = [
  { icon: Video, title: "Content Ingestion", desc: "Upload demo videos and PDFs. AI auto-segments into macro and micro clips with metadata." },
  { icon: Users, title: "Persona Engine", desc: "Create viewer personas (CTO, PM, Dev) with custom segment prioritization and explanations." },
  { icon: GitBranch, title: "Version Control", desc: "Create, switch, and rollback agent versions with isolated analytics per iteration." },
  { icon: Radio, title: "Deploy & Share", desc: "Publish agents with generated demo links. Control Draft vs Live state with one click." },
  { icon: Sparkles, title: "AI Summaries", desc: "Auto-generated explanations, key takeaways, and collateral for every segment." },
  { icon: Shield, title: "Enterprise Ready", desc: "Role-based access, team workspaces, and audit trails for enterprise-grade control." },
];

export default function Home() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,hsl(var(--primary)/0.08),transparent_60%)]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-20 relative">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider mb-6">
              <Bot className="w-3.5 h-3.5" />
              AI Agent Platform
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground leading-[1.1] tracking-tight">
              Build & Deploy
              <br />
              <span className="text-primary">AI Demo Agents</span>
            </h1>
            <p className="mt-6 text-base sm:text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
              Transform your product videos and docs into intelligent, persona-aware demo experiences — versioned, deployed, and shareable.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button variant="hero" size="xl" onClick={() => navigate("/onboarding")}>
                Create Your First Agent
                <ArrowRight className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="xl" onClick={() => navigate("/auth")}>
                Sign In
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Showcases */}
      <section id="features" className="py-24 border-t border-border/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-primary mb-2">Platform</p>
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">Everything to Build & Ship Agents</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto text-sm leading-relaxed">
              From ingestion to deployment, every tool you need to transform raw content into intelligent, persona-aware demo experiences.
            </p>
          </div>

          <div className="space-y-32">
            {showcaseFeatures.map((feature) => (
              <div
                key={feature.tag}
                className={`flex flex-col ${feature.reverse ? "lg:flex-row-reverse" : "lg:flex-row"} items-center gap-12 lg:gap-16`}
              >
                {/* Image */}
                <div className="flex-1 w-full">
                  <div className="relative rounded-2xl overflow-hidden border border-border/40 bg-card/30 shadow-2xl shadow-primary/5">
                    <div className="absolute inset-0 bg-gradient-to-tr from-primary/5 via-transparent to-transparent" />
                    <img
                      src={feature.image}
                      alt={feature.tag}
                      className="w-full h-auto relative z-10"
                      loading="lazy"
                    />
                  </div>
                </div>

                {/* Text */}
                <div className="flex-1 w-full">
                  <div className="inline-flex items-center gap-1.5 bg-primary/10 text-primary px-3 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider mb-4">
                    {feature.tag}
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-bold text-foreground mb-4 leading-tight">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed mb-6">
                    {feature.description}
                  </p>
                  <div className="space-y-3">
                    {feature.bullets.map((b) => (
                      <div key={b.text} className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          <b.icon className="w-3.5 h-3.5 text-primary" />
                        </div>
                        <span className="text-sm text-foreground">{b.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <section className="py-20 bg-card/30 border-t border-border/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-primary mb-2">Capabilities</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground">Built for Every Step</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {capabilities.map((f) => (
              <div key={f.title} className="border border-border/40 rounded-xl p-5 bg-card/40 hover:border-primary/30 hover:bg-card/60 transition-all duration-200">
                <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center mb-3">
                  <f.icon className="w-4 h-4 text-primary" />
                </div>
                <h3 className="font-semibold text-foreground text-sm mb-1.5">{f.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 border-t border-border/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-primary mb-2">Workflow</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground">Three Steps to Your Agent</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {steps.map((s) => (
              <div key={s.num} className="text-center">
                <div className="text-4xl font-bold text-primary/15 mb-3">{s.num}</div>
                <h3 className="text-base font-semibold text-foreground mb-1.5">{s.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 border-t border-border/30">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-3">Ready to Build Your Agent?</h2>
          <p className="text-sm text-muted-foreground mb-6">Join teams using DemoAI to automate their product demos.</p>
          <Button variant="hero" size="xl" onClick={() => navigate("/onboarding")}>
            Get Started Free <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/30 py-6">
        <div className="max-w-7xl mx-auto px-4 text-center text-xs text-muted-foreground/60">
          © 2026 DemoAI. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
