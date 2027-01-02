import { clearSession, getToken } from "./session";

const API_URL = import.meta.env.VITE_API_URL as string | undefined;


export const isApiEnabled = Boolean(API_URL);

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

type Method = "GET" | "POST" | "PUT";

export async function apiRequest<T>(
  method: Method,
  path: string,
  body?: unknown,
  opts: { auth?: boolean } = {}
): Promise<T> {
  if (!API_URL) throw new ApiError("The backend URL is not configured.", 0);

  const auth = opts.auth ?? true;
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;
  if (API_URL.includes("ngrok")) headers["ngrok-skip-browser-warning"] = "true";

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      "Cannot reach the server. Please check that the backend is running.",
      0
    );
  }

  const data = await response.json().catch(() => null);

  if (response.status === 401 && auth) {
    clearSession();
    window.location.href = "/login";
    throw new ApiError("Session expired. Please log in again.", 401);
  }
  if (!response.ok) {
    const message =
      typeof data?.message === "string"
        ? data.message
        : `Request failed (${response.status})`;
    throw new ApiError(message, response.status);
  }
  return data as T;
}