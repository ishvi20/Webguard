
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/authcontext";

export default function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div>Checking your session...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}