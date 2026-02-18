import { Upload, Film, Wand2, Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  onUpload: () => void;
}

export function EmptyState({ onUpload }: EmptyStateProps) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 animate-fade-in">
      <div className="max-w-md text-center">
        {/* Icon */}
        <div className="relative mb-8">
          <div className="w-24 h-24 mx-auto rounded-2xl bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center border border-border">
            <Film className="w-10 h-10 text-primary" />
          </div>
          <div className="absolute -right-2 -bottom-2 w-10 h-10 rounded-xl bg-secondary/20 flex items-center justify-center border border-secondary/30 animate-pulse-glow">
            <Sparkles className="w-5 h-5 text-secondary" />
          </div>
        </div>

        {/* Text */}
        <h2 className="text-2xl font-semibold text-foreground mb-3">
          Upload your video to get started
        </h2>
        <p className="text-muted-foreground mb-8 leading-relaxed">
          Our AI will automatically analyze your video, detect scenes, and create
          intelligent macro and micro segments for easy editing.
        </p>

        {/* Upload Button */}
        <Button variant="hero" size="xl" onClick={onUpload} className="mb-8">
          <Upload className="w-5 h-5" />
          Upload Video
          <ArrowRight className="w-4 h-4 ml-1" />
        </Button>

        {/* Features */}
        <div className="grid grid-cols-3 gap-4 text-center">
          {[
            { icon: Wand2, label: "AI Scene Detection" },
            { icon: Sparkles, label: "Auto Segmentation" },
            { icon: Film, label: "Smart Segments" },
          ].map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="p-3 rounded-lg bg-muted/20 border border-border"
            >
              <Icon className="w-5 h-5 mx-auto mb-2 text-primary" />
              <span className="text-xs text-muted-foreground">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
