import api from '@/lib/api';
import axios from 'axios';

// ─── Types ───────────────────────────────────────────────────────────

export interface OnboardingEntry {
    id: string;
    created_by: string;
    tool_name: string;
    website: string | null;
    product_name: string | null;
    created_at: string;
    persona?: { id?: string; name: string; role: string; note?: string }[];
    product_video_details?: ProductVideo[];
    product_pdfs?: any[];
}

export interface ProductVideo {
    id: string;
    storage_path: string;
    duration_seconds: number;
    url: string;
    video_segments: VideoSegment[];
}

export interface VideoSegment {
    id: string;
    video_id: string;
    topic: string;
    start_sec: number;
    end_sec: number;
    narration_style: string;
    screenshot_url: string | null;
    sequence_order: number;
    beats: VideoBeat[];
    // Extended fields for editor drafts
    title?: string;
    description?: string;
    notes?: string;
    speaker?: string;
    mood?: string;
    tags?: string[];
    attachments?: { name: string; size: string; type: string }[];
    status?: 'draft' | 'published';
}

export interface VideoBeat {
    id: string;
    video_segment_id: string;
    cue: string;
    timestamp: number;
    end_timestamp: number;
    visual_anchor: string;
    confidence: number;
    narration_intent: string;
    sequence_order: number;
    screen_text: string;
    // Extended fields for editor drafts
    title?: string;
    description?: string;
    notes?: string;
    speaker?: string;
    mood?: string;
    tags?: string[];
    attachments?: { name: string; size: string; type: string }[];
    status?: 'draft' | 'published';
}

export interface ProcessingStep {
    name: string;
    label: string;
    status: 'pending' | 'processing' | 'completed' | 'failed';
    started_at: string | null;
    completed_at: string | null;
    error_message: string | null;
}

export interface PipelineStatus {
    id: string;
    product_details_id: string;
    pipeline_type: string;
    overall_status: 'pending' | 'processing' | 'completed' | 'failed';
    current_step: string;
    progress: number;
    steps: ProcessingStep[];
    error_message: string | null;
    error_step: string | null;
    started_at: string | null;
    completed_at: string | null;
}

export interface ProcessingStatusResponse {
    video: PipelineStatus | null;
    pdf: PipelineStatus | null;
}

export interface UploadUrlResponse {
    uploadUrl: string;
    storagePath: string;
}

export interface TriggerProcessResponse {
    success: boolean;
    onboardingId: string;
    type: string;
    message: string;
    statusIds: Record<string, string>;
    hasVideo: boolean;
    hasPdf: boolean;
}

export interface DemoLink {
    id: string;
    agent_id: string;
    link_slug: string;
    visibility: string;
    clicks: number;
    shares: number;
    is_active: boolean;
}

export interface CreateDemoLinkResponse {
    demo_url: string;
    public_token: string;
    is_active: boolean;
    access_type?: string;
    allowed_emails?: string[];
}

export interface DemoView {
    id: string;
    agent_id: string;
    video_loaded: boolean;
    created_at: string;
    viewer_ip?: string;
}

// ─── Service ─────────────────────────────────────────────────────────

export const onboardingService = {
    /**
     * List all onboarding entries for the logged-in user with pagination
     */
    async list(page = 1, limit = 10): Promise<{ data: OnboardingEntry[]; meta: { total: number; page: number; limit: number; total_pages: number } }> {
        const { data } = await api.get<{ data: OnboardingEntry[]; meta: { total: number; page: number; limit: number; total_pages: number } }>('/onboarding', {
            params: { page, limit }
        });
        return data;
    },

    /** Get a single onboarding entry with segments & beats */
    async get(id: string): Promise<OnboardingEntry> {
        const { data } = await api.get<OnboardingEntry>(`/onboarding/${id}`);
        return data;
    },

    /** Create a new onboarding entry */
    async create(payload: {
        toolName: string;
        website?: string;
        agentVersion?: string;
        persona?: { name: string; role: string; note?: string }[];
        additionalInfo?: string;
    }): Promise<OnboardingEntry> {
        const { data } = await api.post<OnboardingEntry>('/onboarding', payload);
        return data;
    },

    /** Add persona to an agent */
    async createPersona(agentId: string, persona: { name: string; role: string; note?: string }): Promise<{ id: string; name: string; role: string; note?: string }> {
        const { data } = await api.post(`/onboarding/${agentId}/personas`, persona);
        return data;
    },

    /** Delete an onboarding entry */
    async delete(id: string): Promise<void> {
        await api.delete(`/onboarding/${id}`);
    },

    /** Get a signed upload URL for video */
    async getVideoUploadUrl(onboardingId: string): Promise<UploadUrlResponse> {
        const { data } = await api.post<UploadUrlResponse>('/onboarding/video/upload-url', {
            onboardingId,
        });
        return data;
    },

    /** Get a signed upload URL for PDF */
    async getPdfUploadUrl(onboardingId: string): Promise<UploadUrlResponse> {
        const { data } = await api.post<UploadUrlResponse>('/onboarding/pdf/upload-url', {
            onboardingId,
        });
        return data;
    },

    /** Upload a file directly to GCS using the signed URL */
    async uploadToGCS(uploadUrl: string, file: File): Promise<void> {
        await axios.put(uploadUrl, file, {
            headers: { 'Content-Type': file.type },
        });
    },

    /** Trigger processing for an onboarding entry */
    async triggerProcessing(id: string): Promise<TriggerProcessResponse> {
        const { data } = await api.post<TriggerProcessResponse>(`/onboarding/${id}/process`, {});
        return data;
    },

    /** Poll processing status */
    async getProcessingStatus(id: string): Promise<ProcessingStatusResponse> {
        const { data } = await api.get<ProcessingStatusResponse>(
            `/onboarding/${id}/processing-status`
        );
        return data;
    },

    /** Retry failed processing */
    async retryProcessing(id: string): Promise<{ message: string; video?: any }> {
        const { data } = await api.post<{ message: string; video?: any }>(`/onboarding/${id}/retry`, {});
        return data;
    },

    // ─── Segment / Beat CRUD ─────────────────────────────────────────

    /** Update a segment (topic, narration_style, etc.) */
    async updateSegment(segmentId: string, payload: Partial<VideoSegment>): Promise<VideoSegment> {
        const { data } = await api.patch<VideoSegment>(`/onboarding/segments/${segmentId}`, payload);
        return data;
    },

    /** Update segment timestamps (with overlap validation) */
    async updateSegmentTimestamps(segmentId: string, start_sec: number, end_sec: number): Promise<VideoSegment> {
        const { data } = await api.patch<VideoSegment>(
            `/onboarding/segments/${segmentId}/timestamps`,
            { start_sec, end_sec }
        );
        return data;
    },

    /** Update a beat (cue, confidence, visual_anchor, etc.) */
    async updateBeat(beatId: string, payload: Partial<VideoBeat>): Promise<VideoBeat> {
        const { data } = await api.patch<VideoBeat>(`/onboarding/beats/${beatId}`, payload);
        return data;
    },

    /** Publish all draft segments for an onboarding entry */
    async publishSegments(onboardingId: string): Promise<{ success: boolean; publishedCount: number }> {
        const { data } = await api.post(`/onboarding/${onboardingId}/segments/publish`);
        return data;
    },

    /** Get draft segments */
    async getDraftSegments(onboardingId: string): Promise<{ segments: VideoSegment[]; draftCount: number }> {
        const { data } = await api.get(`/onboarding/${onboardingId}/segments/draft`);
        return data;
    },

    /** Get published segments */
    async getPublishedSegments(onboardingId: string): Promise<{ segments: VideoSegment[]; publishedCount: number }> {
        const { data } = await api.get(`/onboarding/${onboardingId}/segments/published`);
        return data;
    },

    // ─── Session Drafts (Redis) ──────────────────────────────────────

    /** Save editor session draft */
    async saveSessionDraft(id: string, payload: { macro_segments: VideoSegment[]; micro_segments: VideoSegment[] }): Promise<void> {
        await api.post(`/onboarding/${id}/session-draft`, payload);
    },

    /** Get editor session draft */
    async getSessionDraft(id: string): Promise<{ macro_segments: VideoSegment[]; micro_segments: VideoSegment[] } | {}> {
        const { data } = await api.get(`/onboarding/${id}/session-draft`);
        return data;
    },

    // ─── Demo Links & Views ──────────────────────────────────────────

    /** Get demo links for an agent */
    async getDemoLinks(id: string): Promise<DemoLink[]> {
        const { data } = await api.get<DemoLink[]>(`/onboarding/${id}/demo-links`);
        return data;
    },

    /** Create a demo link (publish agent) */
    async createDemoLink(id: string, payload?: { access_type?: string; allowed_emails?: string[] }): Promise<CreateDemoLinkResponse> {
        const { data } = await api.post<CreateDemoLinkResponse>(`/onboarding/${id}/demo-links`, payload);
        return data;
    },

    /** Delete a demo link */
    async deleteDemoLink(id: string, linkId: string): Promise<void> {
        await api.delete(`/onboarding/${id}/demo-links/${linkId}`);
    },

    /** Get demo views */
    async getDemoViews(id: string): Promise<DemoView[]> {
        const { data } = await api.get<DemoView[]>(`/onboarding/${id}/demo-views`);
        return data;
    },

    /** Update agent status (draft <-> published) */
    async updateStatus(id: string, status: 'draft' | 'published'): Promise<{ success: boolean; status: string }> {
        const { data } = await api.patch<{ success: boolean; status: string }>(`/onboarding/${id}/status`, { status });
        return data;
    },
};
