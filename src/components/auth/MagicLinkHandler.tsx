import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '@/services/auth';

/**
 * Component to handle magic link authentication redirects
 * Parses URL hash parameters and completes the login flow
 */
export function MagicLinkHandler() {
    const navigate = useNavigate();

    useEffect(() => {
        const handleMagicLink = async () => {
            const hash = window.location.hash;

            // Check if this is a magic link redirect
            if (!hash || !hash.includes('access_token')) {
                return;
            }

            try {
                // Parse hash parameters (remove leading '#')
                const params = new URLSearchParams(hash.substring(1));

                const accessToken = params.get('access_token') || params.get('token'); // Support both naming conventions
                const refreshToken = params.get('refresh_token');
                // Removed strict 'type' check to support recovery flows and other types

                if (!accessToken) {
                    return;
                }

                console.log('✅ Logged in via Magic Link!');

                // 1. Store tokens
                localStorage.setItem('access_token', accessToken);
                if (refreshToken) {
                    localStorage.setItem('refresh_token', refreshToken);
                }

                // 2. Fetch and store user profile
                try {
                    const user = await authService.getCurrentUser();
                    localStorage.setItem('user', JSON.stringify(user));
                    console.log('User fetched:', user);
                } catch (profileError) {
                    console.warn('Failed to fetch user profile immediately:', profileError);
                    // Continue anyway, we have the token
                }

                // 3. Clean URL hash
                window.history.replaceState(null, '', window.location.pathname);

                // 4. Redirect to dashboard
                navigate('/dashboard', { replace: true });
            } catch (error) {
                console.error('Magic link authentication failed:', error);

                // Only logout if something critical failed
                // authService.logout(); 
                // navigate('/auth', { replace: true });
            }
        };

        handleMagicLink();
    }, [navigate]);

    // This component doesn't render anything
    return null;
}
