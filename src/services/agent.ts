import api from '@/lib/api';

// ─── Types ───────────────────────────────────────────────────────────

export interface AgentAnalytics {
    published: boolean;
    demo_url: string | null;
    public_token: string | null;
    total_views: number;
    unique_viewers: number;
    last_viewed_at: string | null;
    is_active: boolean;
    recent_views: RecentView[];
    access_type: 'public' | 'private' | null;
    allowed_emails: string[];
}

export interface RecentView {
    viewer_email: string;
    viewed_at: string;
    ip_address: string;
}

export interface PublishResponse {
    demo_url: string;
    public_token: string;
    access_type: string;
}

export interface PersonaItem {
    id: string;
    name: string;
    description: string;
    priority: 'High' | 'Medium' | 'Low';
}

export interface AgentVersion {
    id: string;
    version: string;
    created_at: string;
    active: boolean;
    changelog: string;
}

// ─── Service ─────────────────────────────────────────────────────────

export const agentService = {
    /** Publish an agent (public or private) */
    async publishAgent(
        id: string,
        payload: { access_type: 'public' | 'private'; allowed_emails?: string[] }
    ): Promise<PublishResponse> {
        const { data } = await api.post<PublishResponse>(`/agent/${id}/publish`, payload);
        return data;
    },

    /** Get analytics for an agent */
    async getAnalytics(id: string): Promise<AgentAnalytics> {
        const { data } = await api.get<AgentAnalytics>(`/agent/${id}/analytics`);
        return data;
    },

    /** Disable / re-enable the demo link */
    async updateDemoLink(
        id: string,
        payload: { is_active: boolean }
    ): Promise<void> {
        await api.patch(`/agent/${id}/demo-link`, payload);
    },

    /** Update agent details (name, website, etc.) */
    async updateAgent(
        id: string,
        payload: { tool_name?: string; website?: string; additional_info?: string; agentVersion?: string }
    ): Promise<void> {
        await api.patch(`/onboarding/${id}`, payload);
    },

    /** Delete agent */
    async deleteAgent(id: string): Promise<void> {
        await api.delete(`/onboarding/${id}`);
    },

    // ─── Personas ────────────────────────────────────────────────────────

    async getPersonas(id: string): Promise<PersonaItem[]> {
        const { data } = await api.get<PersonaItem[]>(`/onboarding/${id}/personas`);
        return data;
    },

    async createPersona(id: string, payload: Omit<PersonaItem, 'id'>): Promise<PersonaItem> {
        const { data } = await api.post<PersonaItem>(`/onboarding/${id}/personas`, payload);
        return data;
    },

    async updatePersona(id: string, personaId: string, payload: Partial<PersonaItem>): Promise<PersonaItem> {
        const { data } = await api.put<PersonaItem>(`/onboarding/${id}/personas/${personaId}`, payload);
        return data;
    },

    async deletePersona(id: string, personaId: string): Promise<void> {
        await api.delete(`/onboarding/${id}/personas/${personaId}`);
    },

    // ─── Versions ────────────────────────────────────────────────────────

    async getVersions(id: string): Promise<AgentVersion[]> {
        const { data } = await api.get<AgentVersion[]>(`/onboarding/${id}/versions`);
        return data;
    },

    async restoreVersion(id: string, versionId: string): Promise<void> {
        await api.post(`/onboarding/${id}/versions/${versionId}/restore`);
    },
};
