import api from '@/lib/api';

export interface AuthUser {
    id: string;
    email: string;
    role?: string;
    displayName?: string;
    display_name?: string;
    avatarUrl?: string | null;
    avatar_url?: string | null;
    created_at?: string;
    updated_at?: string;
}

export interface LoginResponse {
    success: boolean;
    user: AuthUser;
    session: {
        access_token: string;
        refresh_token: string;
        expires_at: number;
    };
}

export interface SignupResponse {
    success: boolean;
    user: {
        id: string;
        email: string;
    };
}

export interface AuthProviders {
    google: boolean;
    microsoft: boolean;
}

export interface TokenVerificationResponse {
    valid: boolean;
    user?: AuthUser;
    profile?: { role: string;[key: string]: any };
}

export interface OTPSendResponse {
    success: boolean;
    message: string;
}

export interface OTPVerifyResponse {
    success: boolean;
    user: AuthUser;
    session: {
        access_token: string;
        refresh_token: string;
        expires_at?: number;
    };
}

export interface CurrentUserResponse {
    success: boolean;
    user: AuthUser;
}

const TOKEN_KEY = 'access_token';
const REFRESH_TOKEN_KEY = 'refresh_token';
const TOKEN_EXPIRES_KEY = 'token_expires_at';
const USER_KEY = 'user';

export const authService = {
    /** Check which OAuth providers are available */
    async checkProviders(): Promise<AuthProviders> {
        const { data } = await api.get<AuthProviders>('/auth/providers');
        return data;
    },

    /** Google OAuth login - exchange ID token for session */
    async googleLogin(idToken: string): Promise<LoginResponse> {
        const { data } = await api.post<LoginResponse>('/auth/google', { idToken });
        this.persistSession(data);
        return data;
    },

    /** Get current user via /auth/me */
    async getCurrentUser(): Promise<AuthUser> {
        const { data } = await api.get<CurrentUserResponse>('/auth/me');
        return data.user;
    },

    /** Verify if a token is still valid */
    async verifyToken(token: string): Promise<TokenVerificationResponse> {
        const { data } = await api.post<TokenVerificationResponse>('/auth/verify', { token });
        return data;
    },

    /** Refresh session using refresh token */
    async refreshSession(refreshToken?: string): Promise<LoginResponse> {
        const token = refreshToken || this.getStoredRefreshToken();
        if (!token) {
            throw new Error('No refresh token available');
        }
        const { data } = await api.post<LoginResponse>('/auth/refresh', { refreshToken: token });
        this.persistSession(data);
        return data;
    },

    /** Send OTP/Magic Link to email */
    async sendOTP(email: string): Promise<OTPSendResponse> {
        const { data } = await api.post<OTPSendResponse>('/auth/otp/send', { email });
        return data;
    },

    /** Verify OTP code */
    async verifyOTP(email: string, token: string, type: 'email' = 'email'): Promise<OTPVerifyResponse> {
        const { data } = await api.post<OTPVerifyResponse>('/auth/otp/verify', { email, token, type });
        this.persistSession(data);
        return data;
    },

    /** Traditional email/password login */
    async login(email: string, password: string): Promise<LoginResponse> {
        const { data } = await api.post<LoginResponse>('/auth/login', { email, password });
        this.persistSession(data);
        return data;
    },

    /** Traditional email/password signup */
    async signup(email: string, password: string): Promise<SignupResponse> {
        const { data } = await api.post<SignupResponse>('/auth/signup', { email, password });
        return data;
    },

    /** Persist session data to localStorage */
    persistSession(response: LoginResponse | OTPVerifyResponse) {
        localStorage.setItem(TOKEN_KEY, response.session.access_token);
        localStorage.setItem(REFRESH_TOKEN_KEY, response.session.refresh_token);
        if (response.session.expires_at) {
            localStorage.setItem(TOKEN_EXPIRES_KEY, response.session.expires_at.toString());
        }
        localStorage.setItem(USER_KEY, JSON.stringify(response.user));
    },

    /** Clear all session data */
    logout() {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(REFRESH_TOKEN_KEY);
        localStorage.removeItem(TOKEN_EXPIRES_KEY);
        localStorage.removeItem(USER_KEY);
    },

    /** Get stored access token */
    getStoredToken(): string | null {
        return localStorage.getItem(TOKEN_KEY);
    },

    /** Get stored refresh token */
    getStoredRefreshToken(): string | null {
        return localStorage.getItem(REFRESH_TOKEN_KEY);
    },

    /** Get token expiration timestamp */
    getTokenExpiration(): number | null {
        const expires = localStorage.getItem(TOKEN_EXPIRES_KEY);
        return expires ? parseInt(expires, 10) : null;
    },

    /** Check if token is expired */
    isTokenExpired(): boolean {
        const expires = this.getTokenExpiration();
        if (!expires) return false;
        return Date.now() / 1000 > expires;
    },

    /** Get stored user data */
    getStoredUser(): AuthUser | null {
        const raw = localStorage.getItem(USER_KEY);
        if (!raw) return null;
        try {
            return JSON.parse(raw) as AuthUser;
        } catch {
            return null;
        }
    },

    /** Check if user is authenticated */
    isAuthenticated(): boolean {
        return !!localStorage.getItem(TOKEN_KEY);
    },
};
