import { useState } from "react";
import {
  X,
  Paperclip,
  Tag,
  FileText,
  User,
  Smile,
  StickyNote,
  Plus,
  ChevronUp,
  ChevronDown,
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

interface MacroDetailPanelProps {
  segment: Segment;
  onUpdate: (segment: Segment) => void;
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

export function MacroDetailPanel({
  segment,
  onUpdate,
  onClose,
}: MacroDetailPanelProps) {
  const [newTag, setNewTag] = useState("");
  const [isExpanded, setIsExpanded] = useState(true);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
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

  const handleFileAttach = () => {
    // Simulate file attachment
    const mockFiles = [
      { name: "script-notes.pdf", size: "2.4 MB", type: "pdf" },
      { name: "reference-image.png", size: "1.1 MB", type: "image" },
      { name: "voiceover-draft.mp3", size: "5.8 MB", type: "audio" },
    ];
    const randomFile = mockFiles[Math.floor(Math.random() * mockFiles.length)];
    onUpdate({
      ...segment,
      attachments: [...(segment.attachments || []), randomFile],
    });
  };

  const handleRemoveAttachment = (index: number) => {
    onUpdate({
      ...segment,
      attachments: (segment.attachments || []).filter((_, i) => i !== index),
    });
  };

  return (
    <div className="border-t-2 border-primary/30 bg-muted/40 backdrop-blur-sm animate-fade-in shadow-[0_-4px_20px_-4px_hsl(var(--primary)/0.1)]">
      {/* Collapse Header */}
      <div
        className="flex items-center justify-between px-4 py-2 cursor-pointer hover:bg-muted/30 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 rounded-full bg-macro" />
          <span className="text-sm font-semibold text-foreground">
            {segment.name}
          </span>
          <span className="text-xs text-muted-foreground font-mono">
            {formatTime(segment.start)} – {formatTime(segment.end)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {isExpanded ? (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronUp className="w-4 h-4 text-muted-foreground" />
          )}
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {isExpanded && (
        <div className="px-4 pb-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Column 1: Title, Description, Notes */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                <FileText className="w-3 h-3" />
                Section Title
              </Label>
              <Input
                value={segment.title || ""}
                onChange={(e) =>
                  onUpdate({ ...segment, title: e.target.value })
                }
                placeholder="e.g. Product Introduction"
                className="h-8 text-sm bg-muted/30"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                <StickyNote className="w-3 h-3" />
                Description
              </Label>
              <Textarea
                value={segment.description || ""}
                onChange={(e) =>
                  onUpdate({ ...segment, description: e.target.value })
                }
                placeholder="Describe what happens in this segment..."
                className="text-sm bg-muted/30 min-h-[60px] resize-none"
                rows={3}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                <StickyNote className="w-3 h-3" />
                Internal Notes
              </Label>
              <Textarea
                value={segment.notes || ""}
                onChange={(e) =>
                  onUpdate({ ...segment, notes: e.target.value })
                }
                placeholder="Add production notes, reminders..."
                className="text-sm bg-muted/30 min-h-[48px] resize-none"
                rows={2}
              />
            </div>
          </div>

          {/* Column 2: Speaker, Mood, Tags */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                <User className="w-3 h-3" />
                Speaker / Presenter
              </Label>
              <Input
                value={segment.speaker || ""}
                onChange={(e) =>
                  onUpdate({ ...segment, speaker: e.target.value })
                }
                placeholder="e.g. John Doe"
                className="h-8 text-sm bg-muted/30"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Smile className="w-3 h-3" />
                Mood / Tone
              </Label>
              <Select
                value={segment.mood || ""}
                onValueChange={(val) =>
                  onUpdate({ ...segment, mood: val })
                }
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
                <Button
                  variant="outline"
                  size="icon-sm"
                  onClick={handleAddTag}
                  className="shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                </Button>
              </div>
              {(segment.tags || []).length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-1.5">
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
          </div>

          {/* Column 3: Attachments */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Paperclip className="w-3 h-3" />
                Attachments
              </Label>
              <Button
                variant="outline"
                size="sm"
                className="w-full gap-2 text-xs h-8"
                onClick={handleFileAttach}
              >
                <Plus className="w-3.5 h-3.5" />
                Attach File
              </Button>
            </div>

            {(segment.attachments || []).length > 0 && (
              <div className="space-y-1.5">
                {(segment.attachments || []).map((file, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 p-2 rounded-md bg-muted/30 border border-border group"
                  >
                    <FileText className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">
                        {file.name}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {file.size}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive"
                      onClick={() => handleRemoveAttachment(idx)}
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {(segment.attachments || []).length === 0 && (
              <div className="flex flex-col items-center justify-center p-4 border border-dashed border-border rounded-lg text-center">
                <Paperclip className="w-5 h-5 text-muted-foreground mb-1.5" />
                <p className="text-[10px] text-muted-foreground">
                  No files attached yet.
                  <br />
                  Add scripts, images, or references.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
