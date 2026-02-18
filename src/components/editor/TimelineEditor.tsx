import { useRef, useState, useEffect, useCallback, useMemo } from "react";
import {
  ZoomIn,
  ZoomOut,
  Scissors,
  Merge,
  Pencil,
  Play,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export interface Segment {
  id: string;
  name: string;
  start: number;
  end: number;
  type: "macro" | "micro";
  confidence?: number;
  color?: string;
  locked?: boolean;
  title?: string;
  description?: string;
  tags?: string[];
  attachments?: { name: string; size: string; type: string }[];
  notes?: string;
  speaker?: string;
  mood?: string;
}

interface TimelineEditorProps {
  duration: number;
  currentTime: number;
  macroSegments: Segment[];
  microSegments: Segment[];
  selectedSegment: string | null;
  onSelectSegment: (id: string | null) => void;
  onSeek: (time: number) => void;
  onSegmentUpdate: (segment: Segment) => void;
}

interface DragState {
  segmentId: string;
  edge: "start" | "end";
  initialMouseX: number;
  initialValue: number;
  segment: Segment;
}

const MACRO_COLORS = [
  { bg: "bg-primary", border: "border-primary", text: "text-primary" },
  { bg: "bg-teal-500", border: "border-teal-500", text: "text-teal-500" },
  { bg: "bg-emerald-500", border: "border-emerald-500", text: "text-emerald-500" },
  { bg: "bg-sky-500", border: "border-sky-500", text: "text-sky-500" },
  { bg: "bg-amber-500", border: "border-amber-500", text: "text-amber-500" },
  { bg: "bg-rose-500", border: "border-rose-500", text: "text-rose-500" },
];

function getMacroIndex(micro: Segment, macros: Segment[]): number {
  const midpoint = (micro.start + micro.end) / 2;
  const idx = macros.findIndex((m) => midpoint >= m.start && midpoint < m.end);
  return idx === -1 ? 0 : idx;
}

const MIN_SEGMENT_DURATION = 1;
const DRAG_DAMPING = 0.5; // Reduce sensitivity: 0.5 = half speed

// Generate fake thumbnail colors based on time position
function getThumbnailGradient(time: number, duration: number): string {
  const hue = (time / duration) * 360;
  return `hsl(${hue}, 30%, 25%)`;
}

export function TimelineEditor({
  duration,
  currentTime,
  macroSegments,
  microSegments,
  selectedSegment,
  onSelectSegment,
  onSeek,
  onSegmentUpdate,
}: TimelineEditorProps) {
  const [zoom, setZoom] = useState(1);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  const pixelsPerSecond = 12 * zoom;
  const timelineWidth = duration * pixelsPerSecond;

  // Measure container
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const obs = new ResizeObserver(([e]) => setContainerWidth(e.contentRect.width));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

   const formatTime = (seconds: number, showMs = false) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 1000);
    if (showMs) {
      return `${mins}:${secs.toString().padStart(2, "0")}.${ms.toString().padStart(3, "0")}`;
    }
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // Generate time markers — dynamically spaced to avoid overlap
  const timeMarkers = useMemo(() => {
    const minPixelGap = zoom >= 4 ? 70 : 60; // minimum px between labels
    const intervals = [0.5, 1, 2, 5, 10, 15, 30, 60];
    let interval = intervals[intervals.length - 1];
    for (const candidate of intervals) {
      if (candidate * pixelsPerSecond >= minPixelGap) {
        interval = candidate;
        break;
      }
    }

    const markers: number[] = [];
    for (let i = 0; i <= duration; i += interval) {
      markers.push(Math.round(i * 1000) / 1000);
    }
    return markers;
  }, [zoom, duration, pixelsPerSecond]);

  // Generate thumbnail blocks
  const thumbnailBlocks = useMemo(() => {
    const blockWidth = 60; // px per thumbnail
    const count = Math.ceil(timelineWidth / blockWidth);
    return Array.from({ length: count }, (_, i) => {
      const time = (i / count) * duration;
      return { id: i, time, color: getThumbnailGradient(time, duration) };
    });
  }, [timelineWidth, duration]);

  // Scroll to keep playhead centered
  useEffect(() => {
    if (!scrollContainerRef.current || duration <= 0 || dragState) return;
    const playheadX = (currentTime / duration) * timelineWidth;
    const halfView = containerWidth / 2;
    scrollContainerRef.current.scrollTo({
      left: playheadX - halfView,
      behavior: "smooth",
    });
  }, [currentTime, duration, timelineWidth, containerWidth, dragState]);

  // Click on timeline to seek
  const handleTimelineClick = (e: React.MouseEvent) => {
    if (isDragging || dragState) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const scrollLeft = scrollContainerRef.current?.scrollLeft || 0;
    const x = e.clientX - rect.left + scrollLeft;
    const time = x / pixelsPerSecond;
    onSeek(Math.max(0, Math.min(duration, time)));
  };

  // Drag resize handlers
  const handleDragStart = useCallback((e: React.MouseEvent, segment: Segment, edge: "start" | "end") => {
    e.stopPropagation();
    e.preventDefault();
    setDragState({
      segmentId: segment.id,
      edge,
      initialMouseX: e.clientX,
      initialValue: edge === "start" ? segment.start : segment.end,
      segment,
    });
    setIsDragging(true);
  }, []);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!dragState) return;
    const deltaX = (e.clientX - dragState.initialMouseX) * DRAG_DAMPING;
    const deltaTime = deltaX / pixelsPerSecond;
    let newValue = Math.round((dragState.initialValue + deltaTime) * 2) / 2;
    const segment = dragState.segment;
    let newStart = segment.start;
    let newEnd = segment.end;
    if (dragState.edge === "start") {
      newStart = Math.max(0, Math.min(segment.end - MIN_SEGMENT_DURATION, newValue));
    } else {
      newEnd = Math.min(duration, Math.max(segment.start + MIN_SEGMENT_DURATION, newValue));
    }
    onSegmentUpdate({ ...segment, start: newStart, end: newEnd });
  }, [dragState, pixelsPerSecond, duration, onSegmentUpdate]);

  const handleMouseUp = useCallback(() => {
    setDragState(null);
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (dragState) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "ew-resize";
      document.body.style.userSelect = "none";
    }
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [dragState, handleMouseMove, handleMouseUp]);

  const getSegmentStyle = (segment: Segment) => ({
    left: `${(segment.start / duration) * timelineWidth}px`,
    width: `${((segment.end - segment.start) / duration) * timelineWidth}px`,
  });

  const playheadX = (currentTime / duration) * timelineWidth;

  return (
    <div className="flex flex-col h-full bg-timeline-bg border-t border-border animate-fade-in">
      {/* Toolbar */}
      <div className="h-10 px-4 flex items-center justify-between border-b border-border bg-card/50 shrink-0">
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider mr-2">
            Timeline
          </span>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-foreground h-7 w-7">
                <Scissors className="w-3.5 h-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Split (S)</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-foreground h-7 w-7">
                <Merge className="w-3.5 h-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Merge (M)</TooltipContent>
          </Tooltip>
        </div>

        {/* Current time */}
        <div className="font-mono text-xs text-foreground bg-muted/50 px-2 py-0.5 rounded">
          {formatTime(currentTime)} / {formatTime(duration)}
        </div>

        {/* Zoom controls */}
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" onClick={() => setZoom(Math.max(0.5, zoom - 0.25))} className="text-muted-foreground hover:text-foreground h-7 w-7">
            <ZoomOut className="w-3.5 h-3.5" />
          </Button>
          <span className="text-[10px] text-muted-foreground w-10 text-center font-mono">
            {Math.round(zoom * 100)}%
          </span>
          <Button variant="ghost" size="icon-sm" onClick={() => setZoom(Math.min(8, zoom + 0.25))} className="text-muted-foreground hover:text-foreground h-7 w-7">
            <ZoomIn className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* Scrollable timeline area with center playhead */}
      <div className="flex-1 relative overflow-hidden">
        {/* Fixed center playhead */}
        <div
          className="absolute top-0 bottom-0 z-30 pointer-events-none"
          style={{ left: "50%" }}
        >
          <div className="absolute left-1/2 -translate-x-1/2 top-0 w-0.5 h-full bg-playhead" />
          <div className="absolute left-1/2 -translate-x-1/2 -top-0 w-0 h-0 border-l-[5px] border-r-[5px] border-t-[7px] border-transparent border-t-playhead" />
          <div className="absolute left-1/2 -translate-x-1/2 bottom-0 w-0 h-0 border-l-[5px] border-r-[5px] border-b-[7px] border-transparent border-b-playhead" />
        </div>

        {/* Scrollable content */}
        <div
          ref={scrollContainerRef}
          className="h-full overflow-x-auto overflow-y-hidden custom-scrollbar"
        >
          <div
            className="relative"
            style={{ width: `${timelineWidth}px`, minHeight: "100%" }}
            onClick={handleTimelineClick}
          >
             {/* Time ruler */}
            <div className="h-6 relative border-b border-border/30 bg-muted/10 shrink-0">
              {timeMarkers.map((time) => (
                <div
                  key={time}
                  className="absolute top-0 h-full flex flex-col items-center"
                  style={{ left: `${(time / duration) * timelineWidth}px` }}
                >
                  <div className="h-2 w-px bg-timeline-ruler/60" />
                  <span className="text-[9px] text-muted-foreground/70 font-mono mt-0.5">
                    {formatTime(time, zoom >= 4)}
                  </span>
                </div>
              ))}
            </div>

            {/* Thumbnail strip (simulated frames) */}
            <div className="h-14 relative border-b border-border/30 flex shrink-0">
              {thumbnailBlocks.map((block) => (
                <div
                  key={block.id}
                  className="h-full border-r border-border/10 flex-shrink-0"
                  style={{
                    width: `${timelineWidth / thumbnailBlocks.length}px`,
                    backgroundColor: block.color,
                  }}
                >
                  <div className="w-full h-full bg-gradient-to-b from-white/5 to-transparent" />
                </div>
              ))}
            </div>

            {/* Macro segment track */}
            <div className="h-10 relative border-b border-border/20 shrink-0">
              <div className="absolute left-1 top-0.5 text-[8px] uppercase tracking-widest text-muted-foreground/50 font-medium z-10 pointer-events-none">
                Macro
              </div>
              {macroSegments.map((segment, idx) => {
                const colorIdx = idx % MACRO_COLORS.length;
                const colors = MACRO_COLORS[colorIdx];
                return (
                  <Tooltip key={segment.id}>
                    <TooltipTrigger asChild>
                      <div
                        className={cn(
                          "absolute top-1 bottom-1 rounded cursor-pointer transition-all duration-100 flex items-center overflow-hidden group",
                          colors.bg,
                          "bg-opacity-80 hover:bg-opacity-100",
                          selectedSegment === segment.id && "ring-2 ring-white/70 ring-offset-1 ring-offset-transparent",
                          dragState?.segmentId === segment.id && "ring-2 ring-warning"
                        )}
                        style={getSegmentStyle(segment)}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectSegment(segment.id);
                        }}
                      >
                        {/* Left handle */}
                        <div
                          className="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-white/20 z-10 flex items-center justify-center"
                          onMouseDown={(e) => handleDragStart(e, segment, "start")}
                        >
                          <div className="w-0.5 h-3 bg-white/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>

                        <span className="text-[10px] font-semibold text-white truncate px-3 drop-shadow-sm flex items-center gap-1">
                          {segment.name}
                          <Pencil className="w-2.5 h-2.5 text-white/60 shrink-0" />
                        </span>

                        {/* Right handle */}
                        <div
                          className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-white/20 z-10 flex items-center justify-center"
                          onMouseDown={(e) => handleDragStart(e, segment, "end")}
                        >
                          <div className="w-0.5 h-3 bg-white/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="font-mono text-xs">
                      <span>{segment.name} • {formatTime(segment.start)} – {formatTime(segment.end)}</span>
                      <span className="block text-[10px] text-muted-foreground">Click to edit details</span>
                    </TooltipContent>
                  </Tooltip>
                );
              })}
            </div>

            {/* Micro segment track */}
            <div className="h-8 relative shrink-0">
              <div className="absolute left-1 top-0.5 text-[8px] uppercase tracking-widest text-muted-foreground/50 font-medium z-10 pointer-events-none">
                Micro
              </div>
              {microSegments.map((segment) => {
                const macroIdx = getMacroIndex(segment, macroSegments);
                const colors = MACRO_COLORS[macroIdx % MACRO_COLORS.length];
                return (
                  <Tooltip key={segment.id}>
                    <TooltipTrigger asChild>
                      <div
                        className={cn(
                          "absolute top-1 bottom-1 rounded-sm cursor-pointer transition-all duration-100 flex items-center overflow-hidden group",
                          colors.bg,
                          "bg-opacity-40 hover:bg-opacity-60",
                          selectedSegment === segment.id && "ring-2 ring-white/50 ring-offset-1 ring-offset-transparent",
                          dragState?.segmentId === segment.id && "ring-2 ring-warning"
                        )}
                        style={getSegmentStyle(segment)}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectSegment(segment.id);
                        }}
                      >
                        {/* Left handle */}
                        <div
                          className="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-white/20 z-10 flex items-center justify-center"
                          onMouseDown={(e) => handleDragStart(e, segment, "start")}
                        >
                          <div className="w-0.5 h-3 bg-white/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                        <span className="text-[9px] font-medium text-white/90 truncate px-3 drop-shadow-sm flex items-center gap-1">
                          {segment.name}
                          <Pencil className="w-2.5 h-2.5 text-white/50 shrink-0" />
                        </span>
                        {/* Right handle */}
                        <div
                          className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-white/20 z-10 flex items-center justify-center"
                          onMouseDown={(e) => handleDragStart(e, segment, "end")}
                        >
                          <div className="w-0.5 h-3 bg-white/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="font-mono text-xs">
                      <span>{segment.name} • {formatTime(segment.start)} – {formatTime(segment.end)}</span>
                      <span className="block text-[10px] text-muted-foreground">
                        Part of: {macroSegments[macroIdx]?.name || "Unknown"}
                      </span>
                    </TooltipContent>
                  </Tooltip>
                );
              })}

              {/* Vertical boundary lines between macro groups */}
              {macroSegments.slice(1).map((seg, i) => (
                <div
                  key={`boundary-${seg.id}`}
                  className="absolute top-0 bottom-0 w-px border-l border-dashed border-muted-foreground/20"
                  style={{ left: `${(seg.start / duration) * timelineWidth}px` }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom hint */}
      <div className="h-6 px-3 flex items-center justify-center gap-2 bg-card/30 border-t border-border/30 shrink-0">
        <span className="text-[9px] text-muted-foreground">
          <kbd className="px-1 py-0.5 bg-muted rounded text-[8px] mr-1">←→</kbd>Nudge
          <kbd className="px-1 py-0.5 bg-muted rounded text-[8px] ml-3 mr-1">S</kbd>Split
          <kbd className="px-1 py-0.5 bg-muted rounded text-[8px] ml-3 mr-1">+/-</kbd>Zoom
        </span>
        <span className="text-[9px] text-primary/70 ml-2">• Click segments to edit details</span>
      </div>
    </div>
  );
}
