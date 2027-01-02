import { Navigate, Outlet } from "react-router-dom";
import { isApiEnabled } from "../services/apiClient";
import { getToken } from "../services/session";

export default function RequireAuth() {
  if (isApiEnabled && !getToken()) {
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
}