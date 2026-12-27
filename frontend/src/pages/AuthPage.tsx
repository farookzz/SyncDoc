import { useState } from "react";
import type { FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { isApiEnabled } from "../services/apiClient";
import { login, register } from "../services/authApi";
import { getToken, saveSession } from "../services/session";
import "./AuthPage.css";

type Mode = "login" | "register";

export default function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!isApiEnabled || getToken()) {
    return <Navigate to="/documents" replace />;
  }

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    setError("");

    if (!email.trim() || !password || (mode === "register" && !name.trim())) {
      setError("Please fill in all fields.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "register") {
        await register(name.trim(), email.trim(), password);
      }
      const session = await login(email.trim(), password);
      saveSession(session.token, session.label);
      navigate("/documents", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const isRegister = mode === "register";

  return (
    <main className="auth">
      <form className="auth-card" onSubmit={submit} noValidate>
        <div className="auth-brand">
          <span className="brand-mark">S</span>
          SyncDoc
        </div>
        <h1>{isRegister ? "Create your account" : "Welcome back"}</h1>
        <p className="auth-sub">
          {isRegister
            ? "Register to start writing together."
            : "Log in to open your documents."}
        </p>

        {isRegister && (
          <label>
            Name
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={busy}
              autoComplete="name"
            />
          </label>
        )}
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={busy}
            autoComplete="email"
          />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={busy}
            autoComplete={isRegister ? "new-password" : "current-password"}
          />
        </label>

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        <button type="submit" className="auth-btn" disabled={busy}>
          {busy ? "Please wait..." : isRegister ? "Register" : "Log in"}
        </button>

        <button
          type="button"
          className="auth-switch"
          onClick={() => {
            setMode(isRegister ? "login" : "register");
            setError("");
          }}
        >
          {isRegister
            ? "Already have an account? Log in"
            : "New here? Create an account"}
        </button>
      </form>
    </main>
  );
}