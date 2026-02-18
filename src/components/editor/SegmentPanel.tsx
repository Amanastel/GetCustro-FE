import { useState, useMemo } from "react";
import {
  RefreshCw,
  Trash2,
  Lock,
  Unlock,
  Sparkles,
  Sliders,
  Layers,
  Plus,
  ChevronRight,
  ChevronDown,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { Segment } from "./TimelineEditor";

interface SegmentPanelProps {
  macroSegments: Segment[];
  microSegments: Segment[];
  selectedSegment: string | null;
  onSelectSegment: (id: string | null) => void;
  onUpdateSegment: (segment: Segment) => void;
  onAddSegment: (segment: Segment) => void;
  onDeleteSegment: (id: string) => void;
  onRegenerateAI: () => void;
  aiStatus: "idle" | "analyzing" | "complete";
}

interface MacroWithMicros {
  macro: Segment;
  micros: Segment[];
}

export function SegmentPanel({
  macroSegments,
  microSegments,
  selectedSegment,
  onSelectSegment,
  onUpdateSegment,
  onAddSegment,
  onDeleteSegment,
  onRegenerateAI,
  aiStatus,
}: SegmentPanelProps) {
  const [expandedMacros, setExpandedMacros] = useState<Set<string>>(
    () => new Set(macroSegments.map((m) => m.id))
  );
  const [showAddForm, setShowAddForm] = useState(false);
  const [addType, setAddType] = useState<"macro" | "micro">("macro");
  const [newSegmentName, setNewSegmentName] = useState("");
  const [newSegmentStart, setNewSegmentStart] = useState("");
  const [newSegmentEnd, setNewSegmentEnd] = useState("");

  const hierarchy = useMemo<MacroWithMicros[]>(() => {
    const sorted = [...macroSegments].sort((a, b) => a.start - b.start);
    const assignedMicros = new Set<string>();
    return sorted.map((macro) => {
      const micros = microSegments
        .filter(
          (mi) =>
            !assignedMicros.has(mi.id) &&
            mi.start >= macro.start &&
            mi.end <= macro.end
        )
        .sort((a, b) => a.start - b.start);
      micros.forEach((mi) => assignedMicros.add(mi.id));
      return { macro, micros };
    });
  }, [macroSegments, microSegments]);

  const unassignedMicros = useMemo(() => {
    const assignedIds = new Set(
      hierarchy.flatMap((h) => h.micros.map((m) => m.id))
    );
    return microSegments.filter((mi) => !assignedIds.has(mi.id));
  }, [hierarchy, microSegments]);

  const toggleMacro = (id: string) => {
    setExpandedMacros((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const parseTimeInput = (value: string): number | null => {
    const parts = value.split(":");
    if (parts.length === 2) {
      const mins = parseInt(parts[0], 10);
      const secs = parseFloat(parts[1]);
      if (!isNaN(mins) && !isNaN(secs)) return mins * 60 + secs;
    }
    const num = parseFloat(value);
    return isNaN(num) ? null : num;
  };

  const handleAddSegment = () => {
    const start = parseTimeInput(newSegmentStart);
    const end = parseTimeInput(newSegmentEnd);
    if (start === null || end === null || end <= start || !newSegmentName.trim())
      return;
    const newSeg: Segment = {
      id: `${addType === "macro" ? "m" : "mi"}_${Date.now()}`,
      name: newSegmentName.trim(),
      start,
      end,
      type: addType,
    };
    onAddSegment(newSeg);
    setShowAddForm(false);
    setNewSegmentName("");
    setNewSegmentStart("");
    setNewSegmentEnd("");
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const formatDuration = (start: number, end: number) => {
    const duration = end - start;
    return `${duration.toFixed(1)}s`;
  };

  const selected = [...macroSegments, ...microSegments].find(
    (s) => s.id === selectedSegment
  );

  const openAddForm = (type: "macro" | "micro", defaultStart?: string, defaultEnd?: string) => {
    setAddType(type);
    setNewSegmentStart(defaultStart || "");
    setNewSegmentEnd(defaultEnd || "");
    setNewSegmentName("");
    setShowAddForm(true);
  };

  return (
    <div className="w-72 border-l border-border bg-sidebar flex flex-col h-full animate-slide-in-right">
      {/* Header */}
      <div className="p-3 border-b border-border">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Layers className="w-4 h-4 text-primary" />
            Segments
          </h2>
          <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">
            {macroSegments.length + microSegments.length}
          </span>
        </div>

        {/* AI Status */}
        <div
          className={cn(
            "flex items-center gap-2 p-2 rounded-lg border transition-all",
            aiStatus === "analyzing"
              ? "bg-primary/10 border-primary/30"
              : aiStatus === "complete"
              ? "bg-success/10 border-success/30"
              : "bg-muted/30 border-border"
          )}
        >
          <Sparkles
            className={cn(
              "w-3.5 h-3.5",
              aiStatus === "analyzing"
                ? "text-primary ai-pulse"
                : aiStatus === "complete"
                ? "text-success"
                : "text-muted-foreground"
            )}
          />
          <p className="text-[11px] font-medium">
            {aiStatus === "analyzing"
              ? "AI Analyzing..."
              : aiStatus === "complete"
              ? "AI Complete"
              : "Ready"}
          </p>
        </div>
      </div>

      {/* Legend + Add */}
      <div className="px-3 pt-2 pb-1 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
            <div className="w-2 h-2 rounded-sm bg-macro" />
            Macro
          </div>
          <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
            <div className="w-2 h-2 rounded-sm bg-micro" />
            Micro
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          className="h-6 w-6"
          title="Add Segment"
          onClick={() => openAddForm("macro")}
        >
          <Plus className="w-3.5 h-3.5" />
        </Button>
      </div>

      {/* Inline Add Form */}
      {showAddForm && (
        <div className="mx-3 mb-2 p-3 rounded-lg border border-primary/30 bg-primary/5 space-y-2 animate-fade-in">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-foreground">New Segment</span>
            <Button variant="ghost" size="icon-sm" className="h-5 w-5" onClick={() => setShowAddForm(false)}>
              <X className="w-3 h-3" />
            </Button>
          </div>
          <div className="flex gap-1.5">
            <Button
              variant={addType === "macro" ? "default" : "outline"}
              size="sm"
              className="flex-1 text-[10px] h-6 gap-1"
              onClick={() => setAddType("macro")}
            >
              <div className="w-1.5 h-1.5 rounded-full bg-macro" />
              Macro
            </Button>
            <Button
              variant={addType === "micro" ? "default" : "outline"}
              size="sm"
              className="flex-1 text-[10px] h-6 gap-1"
              onClick={() => setAddType("micro")}
            >
              <div className="w-1.5 h-1.5 rounded-full bg-micro" />
              Micro
            </Button>
          </div>
          <Input
            placeholder="Name"
            value={newSegmentName}
            onChange={(e) => setNewSegmentName(e.target.value)}
            className="h-7 text-xs"
          />
          <div className="grid grid-cols-2 gap-1.5">
            <Input
              placeholder="Start (m:ss)"
              value={newSegmentStart}
              onChange={(e) => setNewSegmentStart(e.target.value)}
              className="h-7 text-xs font-mono"
            />
            <Input
              placeholder="End (m:ss)"
              value={newSegmentEnd}
              onChange={(e) => setNewSegmentEnd(e.target.value)}
              className="h-7 text-xs font-mono"
            />
          </div>
          <Button
            size="sm"
            className="w-full h-7 text-xs"
            onClick={handleAddSegment}
            disabled={!newSegmentName.trim() || !newSegmentStart || !newSegmentEnd}
          >
            <Plus className="w-3 h-3 mr-1" />
            Add
          </Button>
        </div>
      )}

      {/* Segment Tree */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-1">
        {hierarchy.map(({ macro, micros }) => {
          const isExpanded = expandedMacros.has(macro.id);
          const isSelected = selectedSegment === macro.id;

          return (
            <div key={macro.id}>
              <div
                className={cn(
                  "flex items-center gap-1.5 p-2 rounded-lg border cursor-pointer transition-all hover:bg-muted/30 group",
                  isSelected
                    ? "border-primary bg-primary/5"
                    : "border-border bg-card/30"
                )}
                onClick={() => onSelectSegment(macro.id)}
              >
                <button
                  className="shrink-0 p-0.5 rounded hover:bg-muted/50 transition-colors"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleMacro(macro.id);
                  }}
                >
                  {isExpanded ? (
                    <ChevronDown className="w-3 h-3 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="w-3 h-3 text-muted-foreground" />
                  )}
                </button>
                <div className="w-2 h-2 rounded-full bg-macro shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-xs text-foreground truncate">
                      {macro.name}
                    </span>
                    <span className="text-[9px] text-muted-foreground bg-muted px-1 py-0.5 rounded shrink-0 ml-1">
                      {micros.length}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-muted-foreground">
                    <span className="font-mono">{formatTime(macro.start)}</span>
                    <span className="text-border">→</span>
                    <span className="font-mono">{formatTime(macro.end)}</span>
                    <span className="ml-auto">{formatDuration(macro.start, macro.end)}</span>
                  </div>
                </div>
              </div>

              {isExpanded && micros.length > 0 && (
                <div className="ml-3 pl-2.5 border-l-2 border-micro/30 space-y-0.5 mt-0.5 mb-0.5">
                  {micros.map((micro) => {
                    const isMicroSelected = selectedSegment === micro.id;
                    return (
                      <div
                        key={micro.id}
                        className={cn(
                          "flex items-center gap-1.5 p-1.5 rounded-md border cursor-pointer transition-all hover:bg-muted/30",
                          isMicroSelected
                            ? "border-secondary bg-secondary/10"
                            : "border-transparent bg-card/20"
                        )}
                        onClick={() => onSelectSegment(micro.id)}
                      >
                        <div className="w-1.5 h-1.5 rounded-full bg-micro shrink-0" />
                        <div className="flex-1 min-w-0">
                          <span className="text-[11px] text-foreground truncate block">
                            {micro.name}
                          </span>
                          <div className="flex items-center gap-1.5 mt-0.5 text-[9px] text-muted-foreground">
                            <span className="font-mono">{formatTime(micro.start)}</span>
                            <span className="text-border">→</span>
                            <span className="font-mono">{formatTime(micro.end)}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <button
                    className="flex items-center gap-1 w-full p-1 rounded-md text-[9px] text-muted-foreground hover:text-foreground hover:bg-muted/30 transition-colors"
                    onClick={() => openAddForm("micro", formatTime(macro.start), formatTime(macro.end))}
                  >
                    <Plus className="w-2.5 h-2.5" />
                    Add micro
                  </button>
                </div>
              )}

              {isExpanded && micros.length === 0 && (
                <div className="ml-3 pl-2.5 border-l-2 border-micro/30 mt-0.5 mb-0.5">
                  <button
                    className="flex items-center gap-1 w-full p-1.5 rounded-md text-[10px] text-muted-foreground hover:text-foreground hover:bg-muted/30 transition-colors"
                    onClick={() => openAddForm("micro", formatTime(macro.start), formatTime(macro.end))}
                  >
                    <Plus className="w-2.5 h-2.5" />
                    Add micro clip
                  </button>
                </div>
              )}
            </div>
          );
        })}

        {unassignedMicros.length > 0 && (
          <div className="mt-2 pt-2 border-t border-border">
            <p className="text-[9px] text-muted-foreground uppercase tracking-wider mb-1 px-1">
              Unassigned
            </p>
            <div className="space-y-0.5">
              {unassignedMicros.map((micro) => (
                <div
                  key={micro.id}
                  className={cn(
                    "flex items-center gap-1.5 p-1.5 rounded-md border cursor-pointer transition-all hover:bg-muted/30",
                    selectedSegment === micro.id
                      ? "border-secondary bg-secondary/10"
                      : "border-border/50 bg-card/20"
                  )}
                  onClick={() => onSelectSegment(micro.id)}
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-micro shrink-0" />
                  <div className="flex-1 min-w-0">
                    <span className="text-[11px] text-foreground truncate block">{micro.name}</span>
                    <div className="flex items-center gap-1.5 mt-0.5 text-[9px] text-muted-foreground">
                      <span className="font-mono">{formatTime(micro.start)}</span>
                      <span className="text-border">→</span>
                      <span className="font-mono">{formatTime(micro.end)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Inline Add Macro button at bottom of tree */}
        <button
          className="flex items-center gap-1.5 w-full p-2 mt-1 rounded-lg border border-dashed border-primary/30 text-[10px] text-muted-foreground hover:text-foreground hover:bg-primary/5 hover:border-primary/50 transition-colors"
          onClick={() => openAddForm("macro")}
        >
          <Plus className="w-3 h-3" />
          Add Macro Segment
        </button>
      </div>

    </div>
  );
}
