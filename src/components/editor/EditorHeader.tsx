import { Upload, Sparkles, Wand2, Sun, Moon, Save, Check, ArrowLeft, Send, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useTheme } from "next-themes";

interface EditorHeaderProps {
  onUpload: () => void;
  hasVideo: boolean;
  hasUnsavedChanges?: boolean;
  onSave?: () => void;
  isSaving?: boolean;
  agentName?: string;
  onPublish?: () => void;
  isPublishing?: boolean;
  lastSaved?: Date | null;
  autoSaveEnabled?: boolean;
  onToggleAutoSave?: (enabled: boolean) => void;
  onSaveDraft?: () => void;
}

export function EditorHeader({
  onUpload,
  hasVideo,
  hasUnsavedChanges,
  onSave,
  isSaving,
  agentName,
  onPublish,
  isPublishing,
  lastSaved,
  autoSaveEnabled,
  onToggleAutoSave,
  onSaveDraft,
}: EditorHeaderProps) {
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  return (
    <header className="h-16 border-b border-border bg-card/50 backdrop-blur-sm flex items-center justify-between px-6 animate-fade-in">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="text-muted-foreground hover:text-foreground transition-colors mr-1"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
            <Wand2 className="w-4 h-4 text-primary" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-foreground tracking-tight">
              {agentName || "AI Video Segment Editor"}
            </h1>
          </div>
        </div>
        <span className="hidden md:inline-block text-muted-foreground text-sm border-l border-border pl-3 ml-1">
          {agentName ? "Segment Editor" : "Upload once. Segment intelligently. Edit visually."}
        </span>
      </div>

      <div className="flex items-center gap-3">
        {hasVideo && (
          <div className="hidden sm:flex items-center gap-2 text-sm text-muted-foreground bg-muted/50 px-3 py-1.5 rounded-full">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span>AI Ready</span>
          </div>
        )}

        {hasVideo && onToggleAutoSave && (
          <div className="flex items-center gap-2 mr-2">
            <span className="text-xs text-muted-foreground">Auto-save</span>
            {/* Simple Toggle Switch Implementation */}
            <button
              onClick={() => onToggleAutoSave(!autoSaveEnabled)}
              className={`w-8 h-4 rounded-full transition-colors relative focus:outline-none ${autoSaveEnabled ? "bg-primary" : "bg-muted"
                }`}
            >
              <div
                className={`w-3 h-3 bg-white rounded-full absolute top-0.5 transition-transform ${autoSaveEnabled ? "left-4.5 translate-x-1" : "left-0.5"
                  }`}
              />
            </button>
          </div>
        )}

        {hasVideo && onSaveDraft && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onSaveDraft}
            disabled={isSaving}
            className="text-muted-foreground hover:text-foreground"
          >
            Save Draft
          </Button>
        )}

        {hasVideo && onSave && (
          <Button
            variant={hasUnsavedChanges ? "default" : "outline"}
            size="sm"
            onClick={onSave}
            disabled={isSaving || !hasUnsavedChanges}
            className="gap-2"
          >
            {isSaving ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                Saving…
              </>
            ) : hasUnsavedChanges ? (
              <>
                <Save className="w-3.5 h-3.5" />
                Save All
              </>
            ) : (
              <>
                <Check className="w-3.5 h-3.5" />
                Saved
              </>
            )}
          </Button>
        )}
        {hasVideo && lastSaved && !hasUnsavedChanges && (
          <span className="text-xs text-muted-foreground mr-2 hidden sm:inline-block">
            {lastSaved.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className="text-muted-foreground hover:text-foreground"
        >
          {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </Button>
        {hasVideo && onPublish && (
          <Button
            variant="outline"
            size="sm"
            onClick={onPublish}
            disabled={isPublishing || hasUnsavedChanges}
            className="gap-2"
          >
            {isPublishing ? (
              <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Publishing…</>
            ) : (
              <><Send className="w-3.5 h-3.5" /> Publish Changes</>
            )}
          </Button>
        )}

      </div>
    </header>
  );
}
