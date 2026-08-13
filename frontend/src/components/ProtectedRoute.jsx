import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Guards a route behind login, and optionally behind a set of roles.
// Usage: <ProtectedRoute roles={["host"]}><HostDashboard /></ProtectedRoute>
function ProtectedRoute({ children, roles }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default ProtectedRoute;
