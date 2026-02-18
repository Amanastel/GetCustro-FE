import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { EditorHeader } from "@/components/editor/EditorHeader";
import { VideoPlayer } from "@/components/editor/VideoPlayer";
import { SegmentPanel } from "@/components/editor/SegmentPanel";
import { SegmentEditPanel } from "@/components/editor/SegmentEditPanel";
import { EmptyState } from "@/components/editor/EmptyState";
import { toast } from "@/hooks/use-toast";
import { onboardingService, type OnboardingEntry, type VideoSegment, type VideoBeat } from "@/services/onboarding";
import type { Segment } from "@/components/editor/TimelineEditor";
import { Loader2 } from "lucide-react";

// ─── Helpers: map API types ↔ editor Segment type ─────────────────

function segmentToEditorSegment(seg: VideoSegment): Segment {
  return {
    id: seg.id,
    name: seg.topic,
    start: seg.start_sec,
    end: seg.end_sec,
    type: "macro",
    confidence: undefined, // macros don't have confidence
    title: seg.title,
    description: seg.description,
    notes: seg.notes,
    speaker: seg.speaker,
    mood: seg.mood,
    tags: seg.tags,
    attachments: seg.attachments,
  };
}

function beatToEditorSegment(beat: VideoBeat): Segment {
  return {
    id: beat.id,
    name: beat.cue,
    start: beat.timestamp,
    end: beat.end_timestamp,
    type: "micro",
    confidence: beat.confidence,
    title: beat.title,
    description: beat.description,
    notes: beat.notes,
    speaker: beat.speaker,
    mood: beat.mood,
    tags: beat.tags,
    attachments: beat.attachments,
  };
}

export default function Editor() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // Loading / data state
  const [loading, setLoading] = useState(true);
  const [entry, setEntry] = useState<OnboardingEntry | null>(null);
  const [hasVideo, setHasVideo] = useState(false);
  const [videoDuration, setVideoDuration] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  // Editor state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [selectedSegment, setSelectedSegment] = useState<string | null>(null);
  const [editingSegment, setEditingSegment] = useState<string | null>(null);
  const [macroSegments, setMacroSegments] = useState<Segment[]>([]);
  const [microSegments, setMicroSegments] = useState<Segment[]>([]);
  const [aiStatus, setAiStatus] = useState<"idle" | "analyzing" | "complete">("idle");
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const savedStateRef = useRef<{ macro: Segment[]; micro: Segment[] }>({ macro: [], micro: [] });

  // Track which segments/beats were modified for partial save
  const dirtySegments = useRef<Set<string>>(new Set());
  const dirtyBeats = useRef<Set<string>>(new Set());

  // ─── Fetch data on mount ────────────────────────────────────────

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const data = await onboardingService.get(id);
        setEntry(data);

        const video = data.product_video_details?.[0];
        if (video && video.video_segments?.length) {
          setHasVideo(true);
          setVideoDuration(video.duration_seconds || 0);

          // Use the signed/public URL directly from the API response
          if (video.url) {
            console.log("This is Video URL", video.url)
            setVideoUrl(video.url);
          } else {
            // Fallback: Build authenticated video streaming URL if no direct URL provided
            const token = localStorage.getItem('access_token');
            const baseUrl = import.meta.env.VITE_API_BASE_URL || 'https://backend-service-294584186172.us-central1.run.app/api';
            const streamUrl = `${baseUrl}/onboarding/stream/video/${video.id}${token ? `?token=${token}` : ''}`;
            setVideoUrl(streamUrl);
          }

          const macros = video.video_segments.map(segmentToEditorSegment);
          const micros = video.video_segments.flatMap((seg) =>
            (seg.beats || []).map(beatToEditorSegment)
          );

          setMacroSegments(macros);
          setMicroSegments(micros);
          savedStateRef.current = { macro: macros, micro: micros };
          setAiStatus("complete");
        } else {
          setHasVideo(false);
          setAiStatus("idle");
        }
      } catch {
        toast({ title: "Error", description: "Failed to load agent data.", variant: "destructive" });
        navigate("/dashboard");
      } finally {
        setLoading(false);
      }
    })();
  }, [id, navigate]);

  // ─── Video time callbacks ───────────────────────────────────────

  const handleTimeUpdate = useCallback((time: number) => {
    setCurrentTime(time);
  }, []);

  const handleDurationDetected = useCallback((dur: number) => {
    if (dur && Number.isFinite(dur)) setVideoDuration(dur);
  }, []);

  // ─── Handlers ───────────────────────────────────────────────────

  const handleUpload = useCallback(() => {
    // For now just re-trigger processing
    if (!id) return;
    setAiStatus("analyzing");
    onboardingService.triggerProcessing(id).then(() => {
      toast({ title: "Processing started", description: "We'll re-analyze your video." });
      // Poll processing status...
    }).catch(() => {
      setAiStatus("complete");
      toast({ title: "Error", description: "Failed to start processing.", variant: "destructive" });
    });
  }, [id]);

  const handleSeek = useCallback((time: number) => {
    setCurrentTime(Math.max(0, Math.min(videoDuration, time)));
  }, [videoDuration]);

  const handlePlayPause = useCallback(() => {
    setIsPlaying((prev) => !prev);
  }, []);

  // Map each micro segment to its parent macro
  const microToMacroMap = useMemo(() => {
    const map: Record<string, string> = {};
    microSegments.forEach((mi) => {
      const parent = macroSegments.find(
        (ma) => mi.start >= ma.start - 0.5 && mi.end <= ma.end + 0.5
      );
      if (parent) map[mi.id] = parent.id;
    });
    return map;
  }, [macroSegments, microSegments]);

  const handleUpdateSegment = useCallback((segment: Segment) => {
    if (segment.type === "macro") {
      setMacroSegments((prev) => prev.map((s) => (s.id === segment.id ? segment : s)));
      dirtySegments.current.add(segment.id);
    } else {
      setMicroSegments((prev) => {
        const updated = prev.map((s) => (s.id === segment.id ? segment : s));
        // Recalculate parent macro bounds from child micro segments
        const parentId = microToMacroMap[segment.id];
        if (parentId) {
          setMacroSegments((macros) =>
            macros.map((macro) => {
              if (macro.id !== parentId) return macro;
              const children = updated.filter((mi) => microToMacroMap[mi.id] === parentId);
              if (children.length === 0) return macro;
              return {
                ...macro,
                start: Math.min(...children.map((c) => c.start)),
                end: Math.max(...children.map((c) => c.end)),
              };
            })
          );
          dirtySegments.current.add(parentId);
        }
        return updated;
      });
      dirtyBeats.current.add(segment.id);
    }
    setHasUnsavedChanges(true);
  }, [microToMacroMap]);

  const handleDeleteSegment = useCallback((segId: string) => {
    setMacroSegments((prev) => prev.filter((s) => s.id !== segId));
    setMicroSegments((prev) => prev.filter((s) => s.id !== segId));
    setSelectedSegment(null);
    setEditingSegment(null);
    setHasUnsavedChanges(true);
  }, []);

  const handleAddSegment = useCallback((segment: Segment) => {
    if (segment.type === "macro") {
      setMacroSegments((prev) => [...prev, segment].sort((a, b) => a.start - b.start));
    } else {
      setMicroSegments((prev) => [...prev, segment].sort((a, b) => a.start - b.start));
    }
    setHasUnsavedChanges(true);
  }, []);

  const handleRegenerateAI = useCallback(() => {
    if (!id) return;
    setAiStatus("analyzing");
    onboardingService.triggerProcessing(id).then(() => {
      toast({ title: "Re-analysis started", description: "AI is processing your video again." });
    }).catch(() => {
      setAiStatus("complete");
      toast({ title: "Error", description: "Failed to start re-analysis.", variant: "destructive" });
    });
  }, [id]);

  const handleSaveAll = useCallback(async () => {
    setIsSaving(true);
    try {
      // Save dirty segments
      const segmentPromises = Array.from(dirtySegments.current).map((segId) => {
        const seg = macroSegments.find((s) => s.id === segId);
        if (!seg) return Promise.resolve();
        return Promise.all([
          onboardingService.updateSegment(segId, {
            topic: seg.name,
            title: seg.title,
            description: seg.description,
            notes: seg.notes,
            speaker: seg.speaker,
            mood: seg.mood,
            tags: seg.tags,
            attachments: seg.attachments,
            status: 'draft',
          }),
          onboardingService.updateSegmentTimestamps(segId, seg.start, seg.end),
        ]);
      });

      // Save dirty beats
      const beatPromises = Array.from(dirtyBeats.current).map((beatId) => {
        const beat = microSegments.find((s) => s.id === beatId);
        if (!beat) return Promise.resolve();
        return onboardingService.updateBeat(beatId, {
          cue: beat.name,
          confidence: beat.confidence,
          visual_anchor: undefined, // TODO: Add visual anchor support in editor
          narration_intent: undefined, // TODO: Add narration intent support in editor
          title: beat.title,
          description: beat.description,
          notes: beat.notes,
          speaker: beat.speaker,
          mood: beat.mood,
          tags: beat.tags,
          attachments: beat.attachments,
          status: 'draft',
        });
      });

      await Promise.all([...segmentPromises, ...beatPromises]);

      savedStateRef.current = { macro: macroSegments, micro: microSegments };
      dirtySegments.current.clear();
      dirtyBeats.current.clear();
      setHasUnsavedChanges(false);
      toast({
        title: "Segments saved",
        description: `${macroSegments.length} macro and ${microSegments.length} micro segments saved.`,
      });
    } catch (err: any) {
      toast({
        title: "Save failed",
        description: err?.response?.data?.message || err.message,
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  }, [macroSegments, microSegments]);

  const handlePublish = useCallback(async () => {
    if (!id) return;
    setIsPublishing(true);
    try {
      const result = await onboardingService.publishSegments(id);
      toast({
        title: "Segments Published",
        description: `${result.publishedCount} segments have been updated on your live agent.`,
      });
    } catch (err: any) {
      toast({
        title: "Publish failed",
        description: err?.response?.data?.message || err.message,
        variant: "destructive",
      });
    } finally {
      setIsPublishing(false);
    }
  }, [id]);

  const handleSelectSegment = useCallback((segId: string | null) => {
    setSelectedSegment(segId);
    if (segId) setEditingSegment(segId);
  }, []);

  const activeSegment = [...macroSegments, ...microSegments].find(
    (s) => currentTime >= s.start && currentTime < s.end
  );

  const editSegment = useMemo(
    () => [...macroSegments, ...microSegments].find((s) => s.id === editingSegment),
    [macroSegments, microSegments, editingSegment]
  );

  // ─── Render ─────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-5 h-5 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      <EditorHeader
        onUpload={handleUpload}
        hasVideo={hasVideo}
        hasUnsavedChanges={hasUnsavedChanges}
        onSave={handleSaveAll}
        isSaving={isSaving}
        agentName={entry?.tool_name}
        onPublish={handlePublish}
        isPublishing={isPublishing}
      />

      {!hasVideo ? (
        <EmptyState onUpload={handleUpload} />
      ) : (
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {/* Video Player — fills available space */}
          <div className="flex-1 p-4 flex flex-col min-w-0">
            <div className="w-full flex-1 flex flex-col">
              <VideoPlayer
                currentTime={currentTime}
                duration={videoDuration}
                isPlaying={isPlaying}
                onPlayPause={handlePlayPause}
                onSeek={handleSeek}
                activeSegment={activeSegment ? { name: activeSegment.name, type: activeSegment.type } : null}
                macroSegments={macroSegments}
                microSegments={microSegments}
                selectedSegment={selectedSegment}
                onSelectSegment={handleSelectSegment}
                onUpdateSegment={handleUpdateSegment}
                videoUrl={videoUrl}
                onTimeUpdate={handleTimeUpdate}
                onDurationDetected={handleDurationDetected}
              />
            </div>
          </div>

          {/* Segment List Sidebar */}
          <SegmentPanel
            macroSegments={macroSegments}
            microSegments={microSegments}
            selectedSegment={selectedSegment}
            onSelectSegment={handleSelectSegment}
            onUpdateSegment={handleUpdateSegment}
            onAddSegment={handleAddSegment}
            onDeleteSegment={handleDeleteSegment}
            onRegenerateAI={handleRegenerateAI}
            aiStatus={aiStatus}
          />

          {/* Slide-in Edit Panel */}
          {editSegment && (
            <SegmentEditPanel
              segment={editSegment}
              onUpdate={(updatedSeg, immediate) => {
                handleUpdateSegment(updatedSeg);
                if (immediate) {
                  // Trigger a slightly delayed save to ensure state update propagates (not ideal but practical for this refactor)
                  const savePromise = updatedSeg.type === "macro"
                    ? Promise.all([
                      onboardingService.updateSegment(updatedSeg.id, {
                        topic: updatedSeg.name,
                        title: updatedSeg.title,
                        description: updatedSeg.description,
                        notes: updatedSeg.notes,
                        speaker: updatedSeg.speaker,
                        mood: updatedSeg.mood,
                        tags: updatedSeg.tags,
                        attachments: updatedSeg.attachments,
                        status: 'draft',
                      }),
                      onboardingService.updateSegmentTimestamps(updatedSeg.id, updatedSeg.start, updatedSeg.end)
                    ])
                    : onboardingService.updateBeat(updatedSeg.id, {
                      cue: updatedSeg.name,
                      confidence: updatedSeg.confidence,
                      title: updatedSeg.title,
                      description: updatedSeg.description,
                      notes: updatedSeg.notes,
                      speaker: updatedSeg.speaker,
                      mood: updatedSeg.mood,
                      tags: updatedSeg.tags,
                      attachments: updatedSeg.attachments,
                      status: 'draft',
                    });

                  savePromise.then(() => {
                    toast({ title: "Segment saved", description: "Changes saved to draft." });
                    // Clear dirty flag for this specific segment since we just saved it
                    if (updatedSeg.type === "macro") {
                      dirtySegments.current.delete(updatedSeg.id);
                    } else {
                      dirtyBeats.current.delete(updatedSeg.id);
                    }
                    if (dirtySegments.current.size === 0 && dirtyBeats.current.size === 0) {
                      setHasUnsavedChanges(false);
                    }
                  }).catch(() => {
                    toast({ title: "Save failed", description: "Could not save changes.", variant: "destructive" });
                  });
                }
              }}
              onClose={() => setEditingSegment(null)}
            />
          )}
        </div>
      )}
    </div>
  );
}
