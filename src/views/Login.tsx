import React, { useState, useMemo, useEffect } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import {
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Info,
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import { UnivLabsMark, UnivLabsBrand } from "../components/UnivLabsMark";
import { login, loginWithGoogle, requestForgotPassword } from "../services/api";
import { realtimeClient } from "../services/realtime";

const GoogleIcon: React.FC<{ className?: string }> = ({
  className = "w-5 h-5",
}) => (
  <svg className={className} viewBox="0 0 24 24">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
    />
  </svg>
);

const Login: React.FC = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotSuccess, setForgotSuccess] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState("");

  const navigate = useNavigate();
  const location = useLocation();

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail || !forgotEmail.trim()) {
      setForgotError("Please enter your registered email address.");
      return;
    }
    setForgotLoading(true);
    setForgotError("");
    try {
      await requestForgotPassword(forgotEmail.trim().toLowerCase());
      setForgotSuccess(true);
    } catch (err: any) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.detail ||
        "Failed to dispatch reset link.";
      setForgotError(msg);
    } finally {
      setForgotLoading(false);
    }
  };

  const notice = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const reason = params.get("reason");
    if (reason === "server_restarted") {
      return {
        type: "warning",
        message: "The server restarted. Please sign in again.",
      };
    }
    if (reason === "session_expired") {
      return {
        type: "info",
        message: "Your session has expired. Please sign in again.",
      };
    }
    if (reason === "idle_timeout") {
      return {
        type: "info",
        message: "You were signed out after 15 minutes of inactivity.",
      };
    }
    if (reason === "unauthorized") {
      return {
        type: "warning",
        message: "Access restricted: Your account does not have clinical portal authorization. Contact your administrator.",
      };
    }
    if (reason === "company_only") {
      return {
        type: "warning",
        message: "Subscription Portal is restricted to UnivLabs staff (Superadmin, Subscription Manager, Field Support). Hospital users must sign in via MediaAxis Intralink.",
      };
    }
    return null;
  }, [location.search]);

  const redirectTarget = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const redirect = params.get("redirect");
    return redirect && redirect.startsWith("/") ? redirect : "/dashboard";
  }, [location.search]);

  const handleGoogleCredentialResponse = async (credential: string) => {
    setError("");
    setIsGoogleLoading(true);
    try {
      await loginWithGoogle(credential);
      const user = JSON.parse(localStorage.getItem("portal_user") || "{}");
      if (!["superadmin", "subscription_manager", "field_support"].includes(user.role)) {
        localStorage.removeItem("portal_token");
        localStorage.removeItem("portal_user");
        setError("Access denied: Subscription Portal is restricted to UnivLabs staff. Hospital users must sign in via MediaAxis Intralink.");
        return;
      }
      realtimeClient.connect();
      navigate(redirectTarget);
    } catch (err: any) {
      const status = err.response?.status;
      const reasonCode = err.response?.data?.reason_code;
      const detail = err.response?.data?.message || err.response?.data?.detail;

      if (
        status === 403 &&
        (reasonCode === "ACCOUNT_NOT_REGISTERED" ||
          detail?.includes("not authorized") ||
          detail?.includes("not registered"))
      ) {
        setError(
          "Your Google account is not registered. Please contact your administrator for an invitation.",
        );
      } else {
        setError(detail || "Google sign-in failed. Please try again.");
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId) return;

    const onGoogleCallback = (response: any) => {
      if (response?.credential) {
        handleGoogleCredentialResponse(response.credential);
      }
    };

    const initGIS = () => {
      if (window.google?.accounts?.id) {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: onGoogleCallback,
        });
        const container = document.getElementById("google-login-btn-container");
        if (container) {
          window.google.accounts.id.renderButton(container, {
            theme: "outline",
            size: "large",
            width: Math.min(400, container.offsetWidth || 336),
            text: "signin_with",
            shape: "rectangular",
            logo_alignment: "center",
          });
        }
      }
    };

    if (window.google?.accounts?.id) {
      initGIS();
    } else {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = initGIS;
      document.body.appendChild(script);
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");
    try {
      await login(username, password);
      const user = JSON.parse(localStorage.getItem("portal_user") || "{}");
      if (!["superadmin", "subscription_manager", "field_support"].includes(user.role)) {
        localStorage.removeItem("portal_token");
        localStorage.removeItem("portal_user");
        setError("Access denied: Subscription Portal is restricted to UnivLabs staff. Hospital users must sign in via MediaAxis Intralink.");
        return;
      }
      realtimeClient.connect();
      navigate(redirectTarget);
    } catch (err: any) {
      setError(err.response?.data?.detail || "Invalid username or password.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleManualGoogleClick = () => {
    if (window.google?.accounts?.id) {
      window.google.accounts.id.prompt();
    } else {
      setError(
        "Google sign-in is not available. Please use your username and password.",
      );
    }
  };

  const inputClass =
    "login-input block w-full h-11 px-3.5 rounded-[6px] border border-[#cfd6e0] bg-[#ffffff] text-[#0f172a] text-[14px] placeholder-[#94a3b8] transition-colors hover:border-[#aab6c6] focus:outline-none focus:border-[#1565c0] focus:ring-[3px] focus:ring-[#1565c0]/15";

  return (
    <div className="min-h-screen bg-[#f4f6f9] flex flex-col font-sans text-[#0f172a]">
      <header className="h-14 w-full bg-[#ffffff] border-b border-[#e2e8f0] px-6 flex items-center justify-between shrink-0">
        <Link to="/" aria-label="UnivLabs home" className="flex items-center">
          <UnivLabsBrand />
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#475569] hover:text-[#1565c0] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to home</span>
        </Link>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-[400px]">
          <div className="bg-[#ffffff] border border-[#e2e8f0] border-t-[3px] border-t-[#1565c0] rounded-[8px] shadow-[0_1px_3px_rgba(15,23,42,0.06),0_8px_24px_-12px_rgba(15,23,42,0.12)] px-8 pt-8 pb-7">
            <div className="flex flex-col items-center text-center mb-7">
              <UnivLabsMark className="w-9 h-9 mb-4" />
              <h1 className="text-[20px] leading-7 font-semibold text-[#0f172a] tracking-[-0.01em]">
                Clinical Identity Cockpit
              </h1>
            </div>

            {notice && (
              <div
                className={`mb-5 px-3.5 py-3 rounded-[6px] border flex items-start gap-2.5 text-[13px] leading-5 ${
                  notice.type === "warning"
                    ? "bg-[#fffbeb] border-[#fde68a] text-[#92400e]"
                    : "bg-[#eff6ff] border-[#bfdbfe] text-[#1e40af]"
                }`}
              >
                {notice.type === "warning" ? (
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                ) : (
                  <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
                )}
                <span>{notice.message}</span>
              </div>
            )}

            {error && (
              <div className="mb-5 px-3.5 py-3 rounded-[6px] border bg-[#fef2f2] border-[#fecaca] text-[#b91c1c] text-[13px] leading-5 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="login-username"
                  className="block text-[13px] font-medium text-[#334155] mb-1.5"
                >
                  Email or username
                </label>
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className={inputClass}
                  placeholder="name@hospital.org"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="login-password"
                    className="block text-[13px] font-medium text-[#334155]"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setIsForgotOpen(true);
                      setForgotSuccess(false);
                      setForgotError("");
                    }}
                    className="text-[13px] font-medium text-[#1565c0] hover:text-[#0d47a1] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${inputClass} pr-11`}
                    placeholder="Enter your password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 w-11 flex items-center justify-center text-[#64748b] hover:text-[#0f172a] focus:outline-none cursor-pointer"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-2 w-full h-11 flex items-center justify-center gap-2 rounded-[6px] bg-[#1565c0] hover:bg-[#0f56a8] active:bg-[#0d47a1] text-[#ffffff] text-[14px] font-semibold transition-colors focus:outline-none focus-visible:ring-[3px] focus-visible:ring-[#1565c0]/30 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <span className="w-4 h-4 border-2 border-[#ffffff]/40 border-t-[#ffffff] rounded-full animate-spin" />
                    <span>Signing in…</span>
                  </>
                ) : (
                  <span>Sign in</span>
                )}
              </button>
            </form>

            <div className="flex items-center gap-3 my-5">
              <div className="h-px flex-1 bg-[#e2e8f0]" />
              <span className="text-[12px] text-[#94a3b8]">or</span>
              <div className="h-px flex-1 bg-[#e2e8f0]" />
            </div>

            <div
              id="google-login-btn-container"
              className="w-full flex justify-center"
            >
              <button
                type="button"
                onClick={handleManualGoogleClick}
                disabled={isGoogleLoading}
                className="w-full h-11 flex items-center justify-center gap-2.5 rounded-[6px] border border-[#cfd6e0] bg-[#ffffff] hover:bg-[#f8fafc] text-[#1f2937] text-[14px] font-medium transition-colors disabled:opacity-60 cursor-pointer"
              >
                <GoogleIcon className="w-[18px] h-[18px]" />
                <span>
                  {isGoogleLoading ? "Connecting…" : "Sign in with Google"}
                </span>
              </button>
            </div>
          </div>

          <p className="mt-5 flex items-center justify-center gap-1.5 text-[12px] text-[#64748b]">
            <Lock className="w-3.5 h-3.5" />
            Authorized personnel only. Access is monitored and logged.
          </p>
        </div>
      </main>

      <footer className="py-5 text-center text-[12px] text-[#94a3b8]">
        &copy; {new Date().getFullYear()} UnivLabs. All rights reserved.
      </footer>

      {/* Forgot Password Modal */}
      {isForgotOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-md p-6 rounded-2xl bg-zinc-900 border border-zinc-800 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-400">
                <ShieldCheck className="w-5 h-5" />
                <h3 className="text-base font-bold text-white">
                  Reset password
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsForgotOpen(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
              >
                ✕
              </button>
            </div>

            {forgotSuccess ? (
              <div className="space-y-4 text-center py-2">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-semibold text-white">
                    Reset Link Dispatched
                  </h4>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    If <strong className="text-white">{forgotEmail}</strong> is
                    registered in UnivLabs system, a secure 1-hour password
                    reset link has been dispatched to your email address.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsForgotOpen(false)}
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-white bg-zinc-800 hover:bg-zinc-700 transition-colors"
                >
                  Return to Sign In
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Enter your registered email and we'll send you a link to reset
                  your password.
                </p>

                {forgotError && (
                  <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{forgotError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-1.5">
                    Email
                  </label>
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="doctor@hospital.org"
                    required
                    className="block w-full px-3.5 py-2.5 border border-zinc-700 rounded-xl bg-zinc-950 text-white placeholder-zinc-500 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsForgotOpen(false)}
                    className="flex-1 py-2.5 px-4 rounded-xl text-xs font-medium text-zinc-400 bg-zinc-800 hover:bg-zinc-700 hover:text-white transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="flex-1 py-2.5 px-4 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 transition-colors disabled:opacity-50"
                  >
                    {forgotLoading ? "Dispatching..." : "Send Reset Link"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Login;
