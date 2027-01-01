
const API_BASE_URL = "http://localhost:5000/api";

export type ApiResponse<T> = {
  status: string;
  message: string;
  data: T;
};

// Get JWT token from browser storage.
export function getToken(): string | null {
  return localStorage.getItem("syncdoc_token");
}

// Save JWT token after login.
export function setToken(token: string): void {
  localStorage.setItem("syncdoc_token", token);
}

// Remove JWT token during logout.
export function clearToken(): void {
  localStorage.removeItem("syncdoc_token");
}

// Handle normal JSON API requests.
export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getToken();

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "API request failed");
  }

  return result as T;
}

// Handle file download requests.
export async function apiDownload(
  endpoint: string
): Promise<Blob> {
  const token = getToken();

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: "GET",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (!response.ok) {
    let message = "Unable to download document.";

    try {
      const result = await response.json();
      message = result.message || message;
    } catch {
      // Keep the default error message.
    }

    throw new Error(message);
  }

  return response.blob();
}
// Save authenticated user's email.
export function setUserEmail(email: string): void {
  localStorage.setItem("syncdoc_user_email", email);
}

// Get authenticated user's email.
export function getUserEmail(): string | null {
  return localStorage.getItem("syncdoc_user_email");
}
