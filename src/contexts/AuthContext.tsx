import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService, type AuthUser, type AuthProviders } from '@/services/auth';
import { userService } from '@/services/user';

interface AuthContextType {
    user: AuthUser | null;
    token: string | null;
    loading: boolean;
    login: (email: string, password: string) => Promise<void>;
    signup: (email: string, password: string) => Promise<void>;
    logout: () => void;
    googleLogin: (idToken: string) => Promise<void>;
    sendOTP: (email: string) => Promise<void>;
    verifyOTP: (email: string, token: string) => Promise<void>;
    checkProviders: () => Promise<AuthProviders>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const navigate = useNavigate();
    const [user, setUser] = useState<AuthUser | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    /** Fetch profile and merge displayName / avatarUrl into user state */
    const enrichProfile = useCallback(async (baseUser: AuthUser) => {
        try {
            const profile = await userService.getProfile();
            setUser({
                ...baseUser,
                displayName: profile.displayName,
                avatarUrl: profile.avatarUrl,
                role: profile.role,
            });
        } catch {
            // Profile endpoint may fail — keep base user
            setUser(baseUser);
        }
    }, []);

    // Restore session from localStorage on mount
    useEffect(() => {
        const storedToken = authService.getStoredToken();
        const storedUser = authService.getStoredUser();
        if (storedToken && storedUser) {
            setToken(storedToken);
            setUser(storedUser);
            enrichProfile(storedUser);
        }
        setLoading(false);
    }, [enrichProfile]);

    const login = useCallback(async (email: string, password: string) => {
        const data = await authService.login(email, password);
        setToken(data.session.access_token);
        setUser(data.user);
        enrichProfile(data.user);
    }, [enrichProfile]);

    const signup = useCallback(async (email: string, password: string) => {
        // Signup creates the account, then auto-login
        await authService.signup(email, password);
        const data = await authService.login(email, password);
        setToken(data.session.access_token);
        setUser(data.user);
        enrichProfile(data.user);
    }, [enrichProfile]);

    const googleLogin = useCallback(async (idToken: string) => {
        const data = await authService.googleLogin(idToken);
        setToken(data.session.access_token);
        setUser(data.user);
        enrichProfile(data.user);
    }, [enrichProfile]);

    const sendOTP = useCallback(async (email: string) => {
        await authService.sendOTP(email);
    }, []);

    const verifyOTP = useCallback(async (email: string, token: string) => {
        const data = await authService.verifyOTP(email, token);
        setToken(data.session.access_token);
        setUser(data.user);
        enrichProfile(data.user);
    }, [enrichProfile]);

    const checkProviders = useCallback(async () => {
        return await authService.checkProviders();
    }, []);

    const logout = useCallback(() => {
        authService.logout();
        setToken(null);
        setUser(null);
        navigate('/');
    }, [navigate]);

    return (
        <AuthContext.Provider value={{
            user,
            token,
            loading,
            login,
            signup,
            googleLogin,
            sendOTP,
            verifyOTP,
            checkProviders,
            logout
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
