import { apiRequest } from "./apiClient";
import type { AuthUserInfo } from "./authTypes";



type AuthResponse = {
  token?: string;
  user?: AuthUserInfo;
  data?: { token?: string; user?: AuthUserInfo };
};

export async function login(email: string, password: string) {
  const res = await apiRequest<AuthResponse>(
    "POST",
    "/auth/login",
    { email, password },
    { auth: false }
  );
  const token = res.data?.token ?? res.token;
  if (!token) throw new Error("The server did not return a login token.");
  const user = res.data?.user ?? res.user;
  return { token, label: user?.name || user?.email || email };
}

export async function register(name: string, email: string, password: string) {
  await apiRequest<unknown>(
    "POST",
    "/auth/register",
    { name, email, password },
    { auth: false }
  );
}