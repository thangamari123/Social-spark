import { Link, Navigate, useLocation } from "react-router-dom";
import { ArrowLeft, LoaderCircle, LogOut, ShieldAlert } from "lucide-react";
import { useAdminAuth } from "./AdminAuthContext";

export default function ProtectedAdminRoute({ children }) {
  const { status, user, signOut } = useAdminAuth();
  const location = useLocation();

  if (status === "loading") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-mist px-4 text-center">
        <div className="grid size-14 place-items-center rounded-2xl bg-ink text-white shadow-lift">
          <LoaderCircle className="size-7 animate-spin text-spark-2" />
        </div>
        <p className="mt-4 font-display text-lg font-semibold text-ink">Verifying Admin Session</p>
        <p className="mt-1 text-sm text-muted">Checking Firebase authentication and administrator claims…</p>
      </div>
    );
  }

  if (status === "unauthorized") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-mist px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-line bg-paper p-7 text-center shadow-lift sm:p-8">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-red-50 text-red-600">
            <ShieldAlert className="size-7" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-semibold text-ink">Unauthorized Access</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            The signed-in account <span className="font-medium text-ink">{user?.email || ""}</span> does not have
            administrator privileges for Social Spark CMS.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={signOut}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-ink px-5 font-sub text-sm font-semibold text-white transition-colors hover:bg-spark"
            >
              <LogOut className="size-4" />
              Switch Account
            </button>
            <Link
              to="/"
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full border border-line px-5 font-sub text-sm font-semibold text-ink transition-colors hover:bg-mist"
            >
              <ArrowLeft className="size-4" />
              Public Site
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (status !== "authenticated") {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }

  return children;
}
