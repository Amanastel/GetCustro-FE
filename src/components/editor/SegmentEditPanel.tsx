import { useState, useEffect, useRef } from "react";
import {
  X,
  Paperclip,
  Tag,
  FileText,
  User,
  Smile,
  StickyNote,
  Plus,
  Save,
  Upload,
  File,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { Segment } from "./TimelineEditor";

interface SegmentEditPanelProps {
  segment: Segment;
  onUpdate: (segment: Segment, immediate?: boolean) => void;
  onClose: () => void;
}

const MOOD_OPTIONS = [
  "Neutral",
  "Energetic",
  "Calm",
  "Dramatic",
  "Humorous",
  "Inspirational",
  "Serious",
  "Emotional",
];

export function SegmentEditPanel({
  segment,
  onUpdate,
  onClose,
}: SegmentEditPanelProps) {
  const [newTag, setNewTag] = useState("");
  const [localName, setLocalName] = useState(segment.name);
  const [localTitle, setLocalTitle] = useState(segment.title || "");
  const [localDescription, setLocalDescription] = useState(segment.description || "");
  const [localNotes, setLocalNotes] = useState(segment.notes || "");

  useEffect(() => {
    setLocalName(segment.name);
    setLocalTitle(segment.title || "");
    setLocalDescription(segment.description || "");
    setLocalNotes(segment.notes || "");
  }, [segment.id]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const handleSave = () => {
    onUpdate({
      ...segment,
      name: localName,
      title: localTitle,
      description: localDescription,
      notes: localNotes,
      // speaker, mood etc are handled by individual inputs directly calling onUpdate, 
      // maybe we should consolidate them? 
      // Actually the current implementation updates state immediately for other fields.
      // But for the form fields (Name, Title, Desc, Notes) it uses local state and saves on button click.
    }, true);
  };

  const handleAddTag = () => {
    if (newTag.trim() && !(segment.tags || []).includes(newTag.trim())) {
      onUpdate({
        ...segment,
        tags: [...(segment.tags || []), newTag.trim()],
      });
      setNewTag("");
    }
  };

  const handleRemoveTag = (tag: string) => {
    onUpdate({
      ...segment,
      tags: (segment.tags || []).filter((t) => t !== tag),
    });
  };

  const isMacro = segment.type === "macro";

  return (
    <div className="w-80 border-l border-border bg-sidebar flex flex-col h-full animate-slide-in-right">
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div
            className={cn(
              "w-2.5 h-2.5 rounded-full",
              isMacro ? "bg-macro" : "bg-micro"
            )}
          />
          <h3 className="text-sm font-semibold text-foreground">
            Edit {isMacro ? "Macro" : "Micro"} Segment
          </h3>
        </div>
        <Button variant="ghost" size="icon-sm" className="h-7 w-7" onClick={onClose}>
          <X className="w-4 h-4" />
        </Button>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4">
        {/* Name */}
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Segment Name</Label>
          <Input
            value={localName}
            onChange={(e) => setLocalName(e.target.value)}
            className="h-8 text-sm bg-muted/30"
          />
        </div>

        {/* Time Info */}
        <div className="grid grid-cols-3 gap-2">
          <div className="space-y-1">
            <Label className="text-[10px] text-muted-foreground">Start</Label>
            <div className="h-8 px-2 flex items-center rounded-md bg-muted/20 border border-border font-mono text-xs text-foreground">
              {formatTime(segment.start)}
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-[10px] text-muted-foreground">End</Label>
            <div className="h-8 px-2 flex items-center rounded-md bg-muted/20 border border-border font-mono text-xs text-foreground">
              {formatTime(segment.end)}
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-[10px] text-muted-foreground">Duration</Label>
            <div className="h-8 px-2 flex items-center rounded-md bg-muted/20 border border-border font-mono text-xs text-muted-foreground">
              {(segment.end - segment.start).toFixed(1)}s
            </div>
          </div>
        </div>

        {/* Title */}
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
            <FileText className="w-3 h-3" />
            Title
          </Label>
          <Input
            value={localTitle}
            onChange={(e) => setLocalTitle(e.target.value)}
            placeholder="e.g. Product Introduction"
            className="h-8 text-sm bg-muted/30"
          />
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
            <StickyNote className="w-3 h-3" />
            Description
          </Label>
          <Textarea
            value={localDescription}
            onChange={(e) => setLocalDescription(e.target.value)}
            placeholder="Describe this segment..."
            className="text-sm bg-muted/30 min-h-[60px] resize-none"
            rows={3}
          />
        </div>

        {/* Speaker */}
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
            <User className="w-3 h-3" />
            Speaker
          </Label>
          <Input
            value={segment.speaker || ""}
            onChange={(e) => onUpdate({ ...segment, speaker: e.target.value })}
            placeholder="e.g. John Doe"
            className="h-8 text-sm bg-muted/30"
          />
        </div>

        {/* Mood */}
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Smile className="w-3 h-3" />
            Mood
          </Label>
          <Select
            value={segment.mood || ""}
            onValueChange={(val) => onUpdate({ ...segment, mood: val })}
          >
            <SelectTrigger className="h-8 text-sm bg-muted/30">
              <SelectValue placeholder="Select mood..." />
            </SelectTrigger>
            <SelectContent>
              {MOOD_OPTIONS.map((mood) => (
                <SelectItem key={mood} value={mood}>
                  {mood}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Tags */}
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Tag className="w-3 h-3" />
            Tags
          </Label>
          <div className="flex gap-1.5">
            <Input
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddTag()}
              placeholder="Add tag..."
              className="h-8 text-sm bg-muted/30 flex-1"
            />
            <Button variant="outline" size="icon-sm" onClick={handleAddTag} className="shrink-0 h-8 w-8">
              <Plus className="w-3.5 h-3.5" />
            </Button>
          </div>
          {(segment.tags || []).length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1.5">
              {(segment.tags || []).map((tag) => (
                <Badge
                  key={tag}
                  variant="secondary"
                  className="text-[10px] gap-1 cursor-pointer hover:bg-destructive/20 hover:text-destructive transition-colors"
                  onClick={() => handleRemoveTag(tag)}
                >
                  {tag}
                  <X className="w-2.5 h-2.5" />
                </Badge>
              ))}
            </div>
          )}
        </div>

        {/* Attachments */}
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Paperclip className="w-3 h-3" />
            Attachments
          </Label>
          <button
            type="button"
            onClick={() => {
              // Simulate adding an attachment (demo)
              const demoFiles = [
                { name: "product-brief.pdf", size: "2.4 MB", type: "pdf" },
                { name: "slide-deck.pptx", size: "5.1 MB", type: "pptx" },
                { name: "feature-spec.docx", size: "1.2 MB", type: "docx" },
                { name: "screenshot.png", size: "340 KB", type: "png" },
              ];
              const existing = segment.attachments || [];
              const available = demoFiles.filter(
                (f) => !existing.some((e) => e.name === f.name)
              );
              if (available.length > 0) {
                onUpdate({
                  ...segment,
                  attachments: [...existing, available[0]],
                });
              }
            }}
            className="w-full h-16 border-2 border-dashed border-border/60 rounded-lg flex flex-col items-center justify-center gap-1 text-muted-foreground hover:border-primary/40 hover:text-primary hover:bg-primary/5 transition-all cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span className="text-[10px]">Click to attach files</span>
          </button>
          {(segment.attachments || []).length > 0 && (
            <div className="space-y-1.5 mt-2">
              {(segment.attachments || []).map((att) => (
                <div
                  key={att.name}
                  className="flex items-center gap-2 p-2 rounded-md bg-muted/20 border border-border/40 group"
                >
                  <div className="w-7 h-7 rounded bg-primary/10 flex items-center justify-center shrink-0">
                    <File className="w-3 h-3 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-foreground truncate">{att.name}</p>
                    <p className="text-[10px] text-muted-foreground">{att.size}</p>
                  </div>
                  <button
                    onClick={() =>
                      onUpdate({
                        ...segment,
                        attachments: (segment.attachments || []).filter(
                          (a) => a.name !== att.name
                        ),
                      })
                    }
                    className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Notes */}
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
            <StickyNote className="w-3 h-3" />
            Notes
          </Label>
          <Textarea
            value={localNotes}
            onChange={(e) => setLocalNotes(e.target.value)}
            placeholder="Internal notes..."
            className="text-sm bg-muted/30 min-h-[48px] resize-none"
            rows={2}
          />
        </div>
      </div>

      {/* Save / Cancel */}
      <div className="p-3 border-t border-border flex items-center gap-2">
        <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={onClose}>
          Cancel
        </Button>
        <Button size="sm" className="flex-1 text-xs gap-1.5" onClick={handleSave}>
          <Save className="w-3.5 h-3.5" />
          Save
        </Button>
      </div>
    </div>
  );
}
