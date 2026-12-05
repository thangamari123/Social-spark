import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import useDocumentTitle from "../../hooks/useDocumentTitle";
import { useAdminAuth } from "../components/AdminAuthContext";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function AdminLogin() {
  useDocumentTitle("Admin Login | Social Spark CMS");
  const { status, isFirebaseConfigured, firebaseInitError, signIn, resetPassword } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = location.state?.from?.pathname || "/admin";

  const [mode, setMode] = useState("login"); // login | reset
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [resetSent, setResetSent] = useState(false);

  useEffect(() => {
    if (status === "authenticated") {
      navigate(redirectTo, { replace: true });
    }
  }, [status, navigate, redirectTo]);

  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");

    if (!EMAIL_PATTERN.test(email.trim())) {
      setError("Please enter a valid administrator email address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setSubmitting(true);
    try {
      await signIn(email, password, remember);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || "Invalid email or password.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (event) => {
    event.preventDefault();
    setError("");
    setResetSent(false);

    if (!EMAIL_PATTERN.test(email.trim())) {
      setError("Please enter the administrator email address to receive a reset link.");
      return;
    }

    setSubmitting(true);
    try {
      await resetPassword(email);
      setResetSent(true);
    } catch (err) {
      setError(err.message || "Could not send password reset email.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-ink px-4 py-10 text-white sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 size-[640px] -translate-x-1/2 rounded-full bg-spark/25 blur-3xl"
      />

      <div className="relative mx-auto w-full max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <img
              src="/logos/social-spark-light.webp"
              alt="Social Spark"
              width={782}
              height={263}
              className="h-9 w-auto object-contain"
            />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 font-sub text-xs font-medium text-white/80 transition-colors hover:border-white/40 hover:text-white"
          >
            <ArrowLeft className="size-3.5" />
            Back to Website
          </Link>
        </div>

        <div className="rounded-3xl border border-white/10 bg-paper p-6 text-body shadow-lift sm:p-8">
          <div className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-spark/10 text-spark">
              {mode === "login" ? <ShieldCheck className="size-5" /> : <KeyRound className="size-5" />}
            </span>
            <div>
              <h1 className="font-display text-xl font-semibold text-ink sm:text-2xl">
                {mode === "login" ? "Admin Sign In" : "Reset Admin Password"}
              </h1>
              <p className="text-xs text-muted sm:text-sm">
                {mode === "login"
                  ? "Authorized Social Spark administrators only."
                  : "We will send a password reset link to your admin email."}
              </p>
            </div>
          </div>

          {!isFirebaseConfigured && (
            <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
              <p className="font-sub font-semibold">Firebase Configuration Required</p>
              <p className="mt-1">
                {firebaseInitError?.message ||
                  "Add VITE_FIREBASE_* environment variables to your .env file before signing in."}
              </p>
            </div>
          )}

          {error && (
            <div role="alert" className="mt-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {resetSent && (
            <div role="status" className="mt-5 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
              <span>
                If an administrator account exists for <strong>{email}</strong>, a password reset link has been sent.
              </span>
            </div>
          )}

          {mode === "login" ? (
            <form onSubmit={handleLogin} noValidate className="mt-6 space-y-4">
              <div>
                <label htmlFor="admin-email" className="mb-1.5 block font-sub text-sm font-semibold text-ink">
                  Email Address
                </label>
                <div className="relative">
                  <Mail aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@mysocialspark.com"
                    className="h-12 w-full rounded-xl border border-line bg-mist/70 pr-4 pl-10 text-sm text-ink placeholder:text-muted/70 focus:border-ink focus:bg-paper focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="admin-password" className="font-sub text-sm font-semibold text-ink">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("reset");
                      setError("");
                      setResetSent(false);
                    }}
                    className="font-sub text-xs font-semibold text-spark hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="h-12 w-full rounded-xl border border-line bg-mist/70 pr-11 pl-10 text-sm text-ink placeholder:text-muted/70 focus:border-ink focus:bg-paper focus:outline-none"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute top-1/2 right-2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-mist hover:text-ink"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 select-none">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="size-4 rounded border-line accent-spark"
                />
                <span className="text-sm text-muted">Keep me signed in on this device</span>
              </label>

              <button
                type="submit"
                disabled={submitting || !isFirebaseConfigured}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-spark px-6 font-sub text-sm font-semibold text-white shadow-soft transition-colors hover:bg-spark-dark disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <LoaderCircle className="size-4 animate-spin" />
                    Signing in…
                  </>
                ) : (
                  "Sign In to Admin Panel"
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleReset} noValidate className="mt-6 space-y-4">
              <div>
                <label htmlFor="reset-email" className="mb-1.5 block font-sub text-sm font-semibold text-ink">
                  Administrator Email
                </label>
                <div className="relative">
                  <Mail aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
                  <input
                    id="reset-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@mysocialspark.com"
                    className="h-12 w-full rounded-xl border border-line bg-mist/70 pr-4 pl-10 text-sm text-ink placeholder:text-muted/70 focus:border-ink focus:bg-paper focus:outline-none"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || !isFirebaseConfigured}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-spark px-6 font-sub text-sm font-semibold text-white shadow-soft transition-colors hover:bg-spark-dark disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <LoaderCircle className="size-4 animate-spin" />
                    Sending reset link…
                  </>
                ) : (
                  "Send Reset Link"
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError("");
                  setResetSent(false);
                }}
                className="inline-flex h-11 w-full items-center justify-center rounded-full border border-line font-sub text-sm font-semibold text-ink transition-colors hover:bg-mist"
              >
                Back to Sign In
              </button>
            </form>
          )}
        </div>

        <p className="mt-5 text-center text-xs text-white/45">
          Protected by Firebase Authentication &amp; Role-Based Security Rules. Public signup is disabled.
        </p>
      </div>
    </div>
  );
}
