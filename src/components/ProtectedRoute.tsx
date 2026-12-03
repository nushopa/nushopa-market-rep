import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute() {
  const { isAuthenticated, isLoading, isProfileComplete, user } = useAuth();
  const location = useLocation();
  const from = `${location.pathname}${location.search}${location.hash}`;

  if (isLoading) {
    return (
      <div
        className="flex min-h-screen items-center justify-center"
        role="status"
        aria-label="Checking your session"
      >
        <span className="h-9 w-9 animate-spin rounded-full border-4 border-green-700 border-t-transparent" />
      </div>
    );
  }
  if (!isAuthenticated || Number(user?.role) !== 6000) {
    return <Navigate to="/" replace state={{ from }} />;
  }
  if (!isProfileComplete)
    return <Navigate to="/profile" replace state={{ returnTo: from }} />;
  return <Outlet />;
}
