import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Bot, Mail, Lock, User, ArrowRight, Layers, Sparkles, ArrowLeft } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import type { AuthProviders } from "@/services/auth";
import { GoogleLogin } from '@react-oauth/google';


export default function Auth() {
  const [searchParams] = useSearchParams();
  const [isLogin, setIsLogin] = useState(searchParams.get("tab") !== "signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const [authMode, setAuthMode] = useState<'password' | 'otp'>('password');
  const [otpEmail, setOtpEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const navigate = useNavigate();
  const { user, loading: authLoading, login, signup, sendOTP, verifyOTP, checkProviders, googleLogin: authGoogleLogin } = useAuth();

  const [providers, setProviders] = useState({ google: true, microsoft: false });

  // Redirect if already logged in
  useEffect(() => {
    if (!authLoading && user) {
      navigate("/dashboard");
    }
  }, [user, authLoading, navigate]);

  // Check available auth providers on mount
  useEffect(() => {
    checkProviders()
      .then(setProviders)
      .catch(() => setProviders({ google: true, microsoft: false }));
  }, [checkProviders]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        await login(email, password);
        navigate("/dashboard");
      } else {
        await signup(email, password);
        toast({ title: "Account created!", description: "You're now signed in." });
        navigate("/dashboard");
      }
    } catch (err: any) {
      const message = err.response?.data?.message || err.response?.data?.error || err.message || "Something went wrong";
      toast({
        title: isLogin ? "Login failed" : "Signup failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Google login handler using GoogleLogin component
  const handleGoogleSuccess = async (credentialResponse: any) => {
    try {
      setLoading(true);
      if (credentialResponse.credential) {
        await authGoogleLogin(credentialResponse.credential);
        toast({
          title: "Success!",
          description: "You're now signed in with Google.",
        });
        navigate('/dashboard');
      }
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Please try again';
      toast({
        title: 'Google login failed',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleError = () => {
    toast({
      title: 'Google login failed',
      description: 'Could not authenticate with Google',
      variant: 'destructive',
    });
  };

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await sendOTP(otpEmail);
      setOtpSent(true);
      toast({
        title: "Check your email",
        description: "We sent you a magic link and verification code",
      });
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || "Failed to send OTP";
      toast({
        title: "Failed to send OTP",
        description: message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await verifyOTP(otpEmail, otpCode);
      toast({
        title: "Success!",
        description: "You're now signed in.",
      });
      navigate("/dashboard");
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || "Invalid code";
      toast({
        title: "Verification failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left panel — branding */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/15 via-background to-secondary/10" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,hsl(var(--primary)/0.12),transparent_60%)]" />

        {/* Decorative grid */}
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: `linear-gradient(hsl(var(--foreground)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--foreground)) 1px, transparent 1px)`,
          backgroundSize: '60px 60px',
        }} />

        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/15 flex items-center justify-center">
              <Bot className="w-5 h-5 text-primary" />
            </div>
            <span className="text-xl font-bold text-foreground tracking-tight">DemoAI</span>
          </div>

          <div className="max-w-md">
            <h2 className="text-3xl font-bold text-foreground leading-tight mb-4">
              Build intelligent demo agents from your content
            </h2>
            <p className="text-muted-foreground leading-relaxed mb-8">
              Upload videos and documents. Our AI segments, personalizes, and deploys interactive product demos — ready to share in minutes.
            </p>

            <div className="space-y-4">
              {[
                { icon: Layers, text: "AI-powered video segmentation" },
                { icon: User, text: "Persona-based demo experiences" },
                { icon: Sparkles, text: "Version control & deployment" },
              ].map((item) => (
                <div key={item.text} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <item.icon className="w-4 h-4 text-primary" />
                  </div>
                  <span className="text-sm text-foreground/80">{item.text}</span>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-muted-foreground/60">
            © 2026 DemoAI. All rights reserved.
          </p>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 relative">
        <button
          onClick={() => navigate("/")}
          className="absolute top-6 left-6 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
        </button>
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 rounded-xl bg-primary/15 flex items-center justify-center">
              <Bot className="w-4 h-4 text-primary" />
            </div>
            <span className="text-lg font-bold text-foreground">DemoAI</span>
          </div>

          <div className="mb-8">
            <h1 className="text-2xl font-bold text-foreground tracking-tight">
              {isLogin ? "Welcome back" : "Create your account"}
            </h1>
            <p className="text-sm text-muted-foreground mt-1.5">
              {isLogin ? "Sign in to manage your demo agents" : "Get started with AI-powered demo agents"}
            </p>
          </div>

          {/* OAuth Buttons */}
          {(providers.google || providers.microsoft) && (
            <div className="space-y-3 mb-6">
              {providers.google && (
                <div className="w-full relative flex justify-center">
                  <GoogleLogin
                    onSuccess={handleGoogleSuccess}
                    onError={handleGoogleError}
                    theme="outline"
                    size="large"
                    width="100%"
                    text="continue_with"
                  />
                </div>
              )}
              {providers.microsoft && (
                <Button
                  variant="outline"
                  className="w-full h-11 relative"
                  onClick={() => toast({ title: "Coming Soon", description: "Microsoft login will be available shortly." })}
                  disabled={loading}
                >
                  <svg className="w-5 h-5 absolute left-4" viewBox="0 0 23 23">
                    <path fill="#f3f3f3" d="M0 0h23v23H0z" />
                    <path fill="#f35325" d="M1 1h10v10H1z" />
                    <path fill="#81bc06" d="M12 1h10v10H12z" />
                    <path fill="#05a6f0" d="M1 12h10v10H1z" />
                    <path fill="#ffba08" d="M12 12h10v10H12z" />
                  </svg>
                  Continue with Microsoft
                </Button>
              )}
            </div>
          )}

          {/* Auth Mode Toggle */}
          <div className="flex justify-center gap-2 mb-4">
            <Button
              variant={authMode === 'password' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setAuthMode('password')}
              type="button"
            >
              Email
            </Button>
            <Button
              variant={authMode === 'otp' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => { setAuthMode('otp'); setOtpSent(false); }}
              type="button"
            >
              SSO
            </Button>
          </div>

          {authMode === 'password' ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <div className="space-y-1.5">
                  <Label htmlFor="name" className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Display Name</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input id="name" placeholder="John Doe" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="pl-10 h-11 bg-muted/30 border-border/60 focus:bg-background transition-colors" />
                  </div>
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input id="email" type="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} required className="pl-10 h-11 bg-muted/30 border-border/60 focus:bg-background transition-colors" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input id="password" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} className="pl-10 h-11 bg-muted/30 border-border/60 focus:bg-background transition-colors" />
                </div>
              </div>

              <Button type="submit" className="w-full h-11 mt-2" variant="hero" disabled={loading}>
                {loading ? "Please wait..." : isLogin ? "Sign In" : "Create Account"}
                {!loading && <ArrowRight className="w-4 h-4 ml-1" />}
              </Button>
            </form>
          ) : otpSent ? (
            // OTP Verification Form
            <form onSubmit={handleVerifyOTP} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="otp">Verification Code</Label>
                <Input
                  id="otp"
                  type="text"
                  placeholder="Enter 6-digit code"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                  maxLength={6}
                  className="text-center text-lg tracking-widest h-11"
                />
                <p className="text-xs text-muted-foreground">
                  We sent a code to {otpEmail}
                </p>
              </div>
              <Button type="submit" className="w-full h-11" variant="hero" disabled={loading || otpCode.length !== 6}>
                {loading ? 'Verifying...' : 'Verify Code'}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={() => { setOtpSent(false); setOtpCode(''); }}
              >
                Use different email
              </Button>
            </form>
          ) : (
            // OTP Send Form
            <form onSubmit={handleSendOTP} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="otpEmail">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="otpEmail"
                    type="email"
                    placeholder="you@company.com"
                    value={otpEmail}
                    onChange={(e) => setOtpEmail(e.target.value)}
                    required
                    className="pl-10 h-11 bg-muted/30 border-border/60 focus:bg-background transition-colors"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  We'll send you a magic link and verification code
                </p>
              </div>
              <Button type="submit" className="w-full h-11" variant="hero" disabled={loading}>
                {loading ? 'Sending...' : 'Send Magic Link'}
              </Button>
            </form>
          )}

          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              className="text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              {isLogin ? "Don't have an account? " : "Already have an account? "}
              <span className="text-primary font-medium">{isLogin ? "Sign up" : "Sign in"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
