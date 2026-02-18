import api from '@/lib/api';

export interface AnalyticsSummary {
    totalClicks: number;
    totalShares: number;
    totalViews: number;
}

export interface AnalyticsDashboard {
    summary: {
        total_views: number;
        total_shares: number;
        total_clicks: number;
    };
    top_agents: Array<{
        id: string;
        name: string;
        views: number;
        shares?: number;
    }>;
    recent_activity: Array<{
        agent_id: string;
        action: string;
        timestamp: string;
        details: string;
    }>;
}

export const analyticsService = {
    /** Get aggregated analytics summary for the current user */
    async getSummary(): Promise<AnalyticsSummary> {
        const { data } = await api.get<AnalyticsSummary>('/analytics/summary');
        return data;
    },

    /** Get consolidated analytics dashboard (replaces N+1 queries) */
    async getDashboard(): Promise<AnalyticsDashboard> {
        const { data } = await api.get<AnalyticsDashboard>('/analytics/dashboard');
        return data;
    }
};
