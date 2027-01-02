const TOKEN_KEY = "syncdoc.token";
const USER_KEY = "syncdoc.user";
export const RECENT_KEY = "syncdoc.recent";

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    
  }
}

function remove(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    
  }
}

export const getToken = () => read(TOKEN_KEY);

export const getUserLabel = () => read(USER_KEY) ?? "";

export function saveSession(token: string, label: string) {
  write(TOKEN_KEY, token);
  write(USER_KEY, label);
}

export function clearSession() {
  remove(TOKEN_KEY);
  remove(USER_KEY);
  remove(RECENT_KEY);
}