import { useState, useCallback, useRef, useEffect } from "react";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  SkipBack,
  SkipForward,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import type { Segment } from "./TimelineEditor";

interface VideoPlayerProps {
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  onPlayPause: () => void;
  onSeek: (time: number) => void;
  activeSegment?: { name: string; type: "macro" | "micro" } | null;
  macroSegments: Segment[];
  microSegments: Segment[];
  selectedSegment: string | null;
  onSelectSegment: (id: string | null) => void;
  onUpdateSegment?: (segment: Segment) => void;
  videoUrl?: string | null;
  onTimeUpdate?: (time: number) => void;
  onDurationDetected?: (duration: number) => void;
}

const DRAG_DAMPING = 0.4;

const MACRO_COLORS = [
  { bg: "bg-primary/30", border: "border-primary/60" },
  { bg: "bg-teal-500/30", border: "border-teal-500/60" },
  { bg: "bg-emerald-500/30", border: "border-emerald-500/60" },
  { bg: "bg-sky-500/30", border: "border-sky-500/60" },
  { bg: "bg-amber-500/30", border: "border-amber-500/60" },
  { bg: "bg-rose-500/30", border: "border-rose-500/60" },
];

const MICRO_COLORS = [
  { bg: "bg-violet-500", bgFaded: "bg-violet-500/25", hover: "hover:bg-violet-500/45", ring: "ring-violet-500" },
  { bg: "bg-cyan-500", bgFaded: "bg-cyan-500/25", hover: "hover:bg-cyan-500/45", ring: "ring-cyan-500" },
  { bg: "bg-pink-500", bgFaded: "bg-pink-500/25", hover: "hover:bg-pink-500/45", ring: "ring-pink-500" },
  { bg: "bg-lime-500", bgFaded: "bg-lime-500/25", hover: "hover:bg-lime-500/45", ring: "ring-lime-500" },
  { bg: "bg-orange-500", bgFaded: "bg-orange-500/25", hover: "hover:bg-orange-500/45", ring: "ring-orange-500" },
  { bg: "bg-indigo-500", bgFaded: "bg-indigo-500/25", hover: "hover:bg-indigo-500/45", ring: "ring-indigo-500" },
  { bg: "bg-emerald-400", bgFaded: "bg-emerald-400/25", hover: "hover:bg-emerald-400/45", ring: "ring-emerald-400" },
  { bg: "bg-fuchsia-500", bgFaded: "bg-fuchsia-500/25", hover: "hover:bg-fuchsia-500/45", ring: "ring-fuchsia-500" },
];

export function VideoPlayer({
  currentTime,
  duration,
  isPlaying,
  onPlayPause,
  onSeek,
  activeSegment,
  macroSegments,
  microSegments,
  selectedSegment,
  onSelectSegment,
  onUpdateSegment,
  videoUrl,
  onTimeUpdate,
  onDurationDetected,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [volume, setVolume] = useState(80);
  const [isMuted, setIsMuted] = useState(false);
  const [hoveredTime, setHoveredTime] = useState<number | null>(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [zoomCenter, setZoomCenter] = useState(0.5);
  const progressRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);


  // Drag state for micro segment edges
  const dragRef = useRef<{
    segId: string;
    edge: "start" | "end";
    initialTime: number;
    initialX: number;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [currentDragTime, setCurrentDragTime] = useState(0);

  // Drag state for playhead
  const playheadDragRef = useRef<{
    initialTime: number;
    initialX: number;
  } | null>(null);
  const [isPlayheadDragging, setIsPlayheadDragging] = useState(false);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // Zoom helpers
  const zoomWindow = 1 / zoomLevel;
  const zoomStart = Math.max(0, zoomCenter - zoomWindow / 2);
  const zoomEnd = Math.min(1, zoomStart + zoomWindow);
  const actualZoomStart = zoomEnd === 1 ? 1 - zoomWindow : zoomStart;

  const toZoomedPercent = (fraction: number) => {
    return ((fraction - actualZoomStart) / (zoomEnd - actualZoomStart)) * 100;
  };

  const fromZoomedPercent = (percent: number) => {
    return actualZoomStart + (percent / 100) * (zoomEnd - actualZoomStart);
  };

  const handleZoomIn = () => {
    setZoomLevel((z) => Math.min(z * 1.5, 10));
    if (duration > 0) setZoomCenter(currentTime / duration);
  };

  const handleZoomOut = () => {
    setZoomLevel((z) => {
      const next = z / 1.5;
      if (next <= 1.05) {
        setZoomCenter(0.5);
        return 1;
      }
      return next;
    });
  };

  const handleScrollPan = useCallback(
    (e: React.WheelEvent) => {
      if (zoomLevel <= 1) return;
      e.preventDefault();
      const delta = e.deltaX !== 0 ? e.deltaX : e.deltaY;
      setZoomCenter((c) => {
        const step = 0.03 / zoomLevel;
        return Math.max(0, Math.min(1, c + (delta > 0 ? step : -step)));
      });
    },
    [zoomLevel]
  );

  const panLeft = () => setZoomCenter((c) => Math.max(0, c - 0.1 / zoomLevel));
  const panRight = () => setZoomCenter((c) => Math.min(1, c + 0.1 / zoomLevel));

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  const getSegmentAtTime = (time: number) => {
    const macro = macroSegments.find((s) => time >= s.start && time < s.end);
    const micro = microSegments.find((s) => time >= s.start && time < s.end);
    return { macro, micro };
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isDragging) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    const fraction = fromZoomedPercent(percent * 100);
    onSeek(Math.max(0, Math.min(duration, fraction * duration)));
  };

  const handleProgressHover = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isDragging) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    const fraction = fromZoomedPercent(percent * 100);
    setHoveredTime(Math.max(0, Math.min(duration, fraction * duration)));
  };

  // --- Micro segment drag logic ---
  const handleDragStart = useCallback(
    (e: React.MouseEvent, segId: string, edge: "start" | "end") => {
      e.stopPropagation();
      e.preventDefault();
      const seg = microSegments.find((s) => s.id === segId);
      if (!seg) return;
      dragRef.current = {
        segId,
        edge,
        initialTime: edge === "start" ? seg.start : seg.end,
        initialX: e.clientX,
      };
      setIsDragging(true);
      onSelectSegment(segId);
    },
    [microSegments, onSelectSegment]
  );

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const drag = dragRef.current;
      if (!drag || !progressRef.current) return;
      const rect = progressRef.current.getBoundingClientRect();
      const deltaX = (e.clientX - drag.initialX) * DRAG_DAMPING;
      const deltaTime = (deltaX / rect.width) * duration;
      const newTime = Math.max(0, Math.min(duration, drag.initialTime + deltaTime));

      const seg = microSegments.find((s) => s.id === drag.segId);
      if (!seg || !onUpdateSegment) return;

      if (drag.edge === "start") {
        const clamped = Math.min(newTime, seg.end - 0.5);
        const finalTime = Math.max(0, clamped);
        setCurrentDragTime(finalTime);
        onUpdateSegment({ ...seg, start: finalTime });
      } else {
        const clamped = Math.max(newTime, seg.start + 0.5);
        const finalTime = Math.min(duration, clamped);
        setCurrentDragTime(finalTime);
        onUpdateSegment({ ...seg, end: finalTime });
      }
    };

    const handleMouseUp = () => {
      dragRef.current = null;
      setIsDragging(false);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, microSegments, duration, onUpdateSegment]);

  // Playhead drag logic
  const handlePlayheadDragStart = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      playheadDragRef.current = {
        initialTime: currentTime,
        initialX: e.clientX,
      };
      setIsPlayheadDragging(true);
    },
    [currentTime]
  );

  useEffect(() => {
    if (!isPlayheadDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const drag = playheadDragRef.current;
      if (!drag || !progressRef.current) return;
      const rect = progressRef.current.getBoundingClientRect();
      const deltaX = e.clientX - drag.initialX;
      const deltaTime = (deltaX / rect.width) * duration;
      const newTime = Math.max(0, Math.min(duration, drag.initialTime + deltaTime));
      onSeek(newTime);
    };

    const handleMouseUp = () => {
      playheadDragRef.current = null;
      setIsPlayheadDragging(false);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isPlayheadDragging, duration, onSeek]);

  const currentDragTimeDisplay = isDragging && dragRef.current ? currentDragTime : null;

  // ─── Video sync effects ─────────────────────────────────────────

  // Sync play/pause
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoUrl) return;
    if (isPlaying) {
      video.play().catch(() => { });
    } else {
      video.pause();
    }
  }, [isPlaying, videoUrl]);

  // Sync seek — only jump if the gap is large (avoids feedback loop with timeupdate)
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoUrl) return;
    if (Math.abs(video.currentTime - currentTime) > 0.5) {
      video.currentTime = currentTime;
    }
  }, [currentTime, videoUrl]);

  // Sync volume / mute
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = (isMuted ? 0 : volume) / 100;
    video.muted = isMuted;
  }, [volume, isMuted]);

  return (
    <div className="flex flex-col h-full bg-card rounded-xl border border-border overflow-hidden animate-fade-in">
      {/* Video Display Area */}
      <div className="flex-1 relative bg-black flex items-center justify-center min-h-0 overflow-hidden">
        {videoUrl ? (
          <video
            ref={videoRef}
            src={videoUrl}
            className="w-full h-full object-contain"
            playsInline
            preload="metadata"
            onTimeUpdate={() => {
              if (videoRef.current && onTimeUpdate) {
                onTimeUpdate(videoRef.current.currentTime);
              }
            }}
            onLoadedMetadata={() => {
              if (videoRef.current && onDurationDetected) {
                onDurationDetected(videoRef.current.duration);
              }
            }}
            onEnded={() => {
              if (isPlaying) onPlayPause();
            }}
            onClick={onPlayPause}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-muted/20 to-background flex items-center justify-center">
            <div className="text-center">
              <div className="w-20 h-20 mx-auto mb-3 rounded-2xl bg-muted/30 flex items-center justify-center">
                <Play className="w-8 h-8 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground text-sm">Video Preview</p>
            </div>
          </div>
        )}

        {/* Active Segment Indicator */}
        {activeSegment && (
          <div
            className={cn(
              "absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-medium animate-scale-in",
              activeSegment.type === "macro"
                ? "bg-macro/20 text-macro border border-macro/30"
                : "bg-micro/20 text-micro border border-micro/30"
            )}
          >
            <span className="mr-1">●</span>
            {activeSegment.name}
          </div>
        )}

        {/* Timestamp Overlay */}
        <div className="absolute bottom-[52px] right-3 bg-black/70 backdrop-blur-sm px-2.5 py-1 rounded-lg font-mono text-xs text-foreground z-20">
          {formatTime(currentTime)}
        </div>

        {/* Segmented Progress Bar — overlaid at bottom of video */}
        <div className="absolute bottom-0 left-0 right-0 z-10 bg-black/60 backdrop-blur-sm" onWheel={handleScrollPan}>
          {/* Hover / Drag tooltip */}
          {(hoveredTime !== null || isDragging) && (
            <div
              className="absolute -top-10 z-10 pointer-events-none transform -translate-x-1/2"
              style={{
                left: `${toZoomedPercent((isDragging ? currentDragTime : hoveredTime ?? 0) / duration)}%`,
              }}
            >
              <div className="bg-popover border border-border rounded-md px-2 py-1 text-xs font-mono shadow-lg">
                <span>{formatTime(isDragging ? currentDragTime : hoveredTime ?? 0)}</span>
                {(() => {
                  const t = isDragging ? currentDragTime : hoveredTime ?? 0;
                  const segs = getSegmentAtTime(t);
                  return (
                    <>
                      {segs.macro && <span className="block text-[10px] text-macro">{segs.macro.name}</span>}
                      {segs.micro && <span className="block text-[10px] text-micro">{segs.micro.name}</span>}
                    </>
                  );
                })()}
              </div>
            </div>
          )}

          {/* Pan arrows when zoomed */}
          {zoomLevel > 1 && (
            <>
              <button
                onClick={panLeft}
                className="absolute left-0 top-0 bottom-0 z-20 w-6 flex items-center justify-center bg-gradient-to-r from-card/90 to-transparent hover:from-card transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5 text-muted-foreground" />
              </button>
              <button
                onClick={panRight}
                className="absolute right-0 top-0 bottom-0 z-20 w-6 flex items-center justify-center bg-gradient-to-l from-card/90 to-transparent hover:from-card transition-colors"
              >
                <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
              </button>
            </>
          )}

          {/* Progress track */}
          <div
            ref={progressRef}
            className="relative cursor-pointer group overflow-hidden"
            onClick={handleProgressClick}
            onMouseMove={handleProgressHover}
            onMouseLeave={() => setHoveredTime(null)}
          >
            {/* Macro row */}
            <div className="relative h-8">
              <div className="absolute inset-0 bg-muted/20 rounded-t-md" />
              {macroSegments.map((seg, idx) => {
                const left = toZoomedPercent(seg.start / duration);
                const right = toZoomedPercent(seg.end / duration);
                const width = right - left;
                if (right < 0 || left > 100) return null;
                const isSelected = selectedSegment === seg.id;
                const color = MACRO_COLORS[idx % MACRO_COLORS.length];
                return (
                  <div
                    key={seg.id}
                    className={cn(
                      "absolute top-0.5 bottom-0.5 rounded-md border transition-colors",
                      color.bg,
                      color.border,
                      isSelected && "ring-1 ring-inset ring-white/40"
                    )}
                    style={{ left: `${left}%`, width: `${width}%` }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectSegment(seg.id);
                    }}
                  >
                    {width > 4 && (
                      <span className="absolute top-1 left-2 text-[10px] font-semibold text-foreground/80 truncate max-w-[calc(100%-16px)] leading-none">
                        {seg.name}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Spacer between macro and micro */}
            <div className="h-1.5 bg-card" />

            {/* Micro row */}
            <div className="relative h-6">
              <div className="absolute inset-0 bg-muted/10 rounded-b-md" />
              {microSegments.map((seg, idx) => {
                const left = toZoomedPercent(seg.start / duration);
                const right = toZoomedPercent(seg.end / duration);
                const width = right - left;
                if (right < 0 || left > 100) return null;
                const isSelected = selectedSegment === seg.id;
                const isBeingDragged = isDragging && dragRef.current?.segId === seg.id;
                const color = MICRO_COLORS[idx % MICRO_COLORS.length];
                return (
                  <div
                    key={seg.id}
                    className={cn(
                      "absolute top-0.5 bottom-0.5 rounded-md transition-colors group/micro",
                      isSelected || isBeingDragged
                        ? `${color.bg}/70 ring-1 ${color.ring} z-[5]`
                        : `${color.bgFaded} ${color.hover}`
                    )}
                    style={{ left: `${left}%`, width: `${Math.max(width, 0.8)}%` }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectSegment(seg.id);
                    }}
                  >
                    {width > 3 && (
                      <span className="absolute top-1 left-1.5 text-[9px] font-medium text-foreground/60 truncate max-w-[calc(100%-12px)] leading-none">
                        {seg.name}
                      </span>
                    )}
                    {/* Left drag handle */}
                    <div
                      className="absolute left-0 top-0 bottom-0 w-2.5 cursor-ew-resize z-10 group/handle hover:bg-white/20 rounded-l-md transition-colors"
                      onMouseDown={(e) => handleDragStart(e, seg.id, "start")}
                    >
                      <div className="absolute inset-y-1 left-0.5 w-0.5 rounded-full bg-foreground/0 group-hover/handle:bg-foreground/50 transition-colors" />
                    </div>
                    {/* Right drag handle */}
                    <div
                      className="absolute right-0 top-0 bottom-0 w-2.5 cursor-ew-resize z-10 group/handle hover:bg-white/20 rounded-r-md transition-colors"
                      onMouseDown={(e) => handleDragStart(e, seg.id, "end")}
                    >
                      <div className="absolute inset-y-1 right-0.5 w-0.5 rounded-full bg-foreground/0 group-hover/handle:bg-foreground/50 transition-colors" />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Playhead — draggable */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-playhead z-30 pointer-events-none cursor-grab active:cursor-grabbing"
              style={{ left: `${toZoomedPercent(currentTime / duration)}%` }}
              onMouseDown={handlePlayheadDragStart}
            >
              <div className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-playhead rounded-full shadow-md shadow-playhead/70 pointer-events-auto" />
            </div>

            {/* Hover / Drag line */}
            {(hoveredTime !== null || isDragging) && (
              <div
                className="absolute top-0 bottom-0 w-px bg-foreground/40 pointer-events-none z-10"
                style={{
                  left: `${toZoomedPercent((isDragging ? currentDragTime : hoveredTime ?? 0) / duration)}%`,
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="px-3 py-2 bg-card/80 flex items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" className="h-7 w-7" onClick={() => onSeek(Math.max(0, currentTime - 5))}>
            <SkipBack className="w-3.5 h-3.5" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-primary/20" onClick={onPlayPause}>
            {isPlaying ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4 ml-0.5" />
            )}
          </Button>
          <Button variant="ghost" size="icon-sm" className="h-7 w-7" onClick={() => onSeek(Math.min(duration, currentTime + 5))}>
            <SkipForward className="w-3.5 h-3.5" />
          </Button>
        </div>

        <span className="font-mono text-xs text-muted-foreground">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>

        <div className="flex items-center gap-1.5">
          <Button variant="ghost" size="icon-sm" className="h-7 w-7" onClick={handleZoomOut} disabled={zoomLevel <= 1} title="Zoom out">
            <ZoomOut className="w-3.5 h-3.5" />
          </Button>
          {zoomLevel > 1 && (
            <span className="text-[10px] font-mono text-muted-foreground min-w-[28px] text-center">{zoomLevel.toFixed(1)}x</span>
          )}
          <Button variant="ghost" size="icon-sm" className="h-7 w-7" onClick={handleZoomIn} disabled={zoomLevel >= 10} title="Zoom in">
            <ZoomIn className="w-3.5 h-3.5" />
          </Button>
          <div className="w-px h-4 bg-border mx-0.5" />
          <Button variant="ghost" size="icon-sm" className="h-7 w-7" onClick={() => setIsMuted(!isMuted)}>
            {isMuted || volume === 0 ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
          </Button>
          <div className="w-16 hidden sm:block">
            <Slider
              value={[isMuted ? 0 : volume]}
              max={100}
              step={1}
              onValueChange={(value) => {
                setVolume(value[0]);
                if (value[0] > 0) setIsMuted(false);
              }}
              className="cursor-pointer"
            />
          </div>
          <Button variant="ghost" size="icon-sm" className="h-7 w-7">
            <Maximize className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
