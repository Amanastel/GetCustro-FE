import api from '@/lib/api';

export interface UserProfile {
    id: string;
    role: string;
    displayName: string | null;
    avatarUrl: string | null;
}

export interface UserRoles {
    role: string;
    admin: boolean;
}

export const userService = {
    /** Get current user profile */
    async getProfile(): Promise<UserProfile> {
        const { data } = await api.get<UserProfile>('/user/profile');
        return data;
    },

    /** Get current user roles */
    async getRoles(): Promise<UserRoles> {
        const { data } = await api.get<UserRoles>('/user/roles');
        return data;
    },

    /** Update user profile */
    async updateProfile(payload: { displayName?: string; avatarUrl?: string }): Promise<{ success: boolean; profile: UserProfile }> {
        const { data } = await api.put<{ success: boolean; profile: UserProfile }>('/user/profile', payload);
        return data;
    }
};
