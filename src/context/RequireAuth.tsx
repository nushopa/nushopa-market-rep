import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function RequireAuth() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();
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
  return isAuthenticated && Number(user?.role) === 6000 ? (
    <Outlet />
  ) : (
    <Navigate
      to="/"
      replace
      state={{ from: `${location.pathname}${location.search}${location.hash}` }}
    />
  );
}
