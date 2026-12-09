import { useEffect, useRef, useState } from "react";
import { Authenticated, Unauthenticated, AuthLoading, useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import {
  useSignInWithUsernamePassword,
  useSignUpWithUsernamePassword,
} from "@convex-dev/auth/methods/username-password/react";
import { api } from "../convex/_generated/api";
import { Icon } from "./icons";

type Mode = "signIn" | "signUp";

// mesaje in romana pentru codurile de eroare primite de la Convex Auth
function errorMessage(userError: { error: string; minimumLength?: number; retryAfterMs?: number }) {
  switch (userError.error) {
    case "INVALID_CREDENTIALS":
    case "USER_NOT_FOUND":
      return "Username sau parolă greșită.";
    case "USERNAME_TAKEN":
      return "Username-ul e deja folosit. Alege altul.";
    case "PASSWORD_TOO_SHORT":
      return `Parola trebuie să aibă minim ${userError.minimumLength ?? 10} caractere.`;
    case "PASSWORD_TOO_LONG":
      return "Parola e prea lungă.";
    case "PASSWORD_TOO_COMMON":
      return "Parola e prea des folosită. Alege una mai puțin previzibilă.";
    case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
      return "Parola nu poate începe sau termina cu spațiu.";
    case "USERNAME_HAS_INVALID_CHARACTERS":
      return "Username-ul conține caractere nepermise.";
    case "USERNAME_HAS_SURROUNDING_WHITESPACE":
      return "Username-ul nu poate începe sau termina cu spațiu.";
    case "USERNAME_TOO_SHORT":
    case "USERNAME_TOO_LONG":
      return "Username-ul are o lungime nepermisă.";
    case "RATE_LIMITED":
      return `Prea multe încercări. Mai încearcă în ${Math.ceil((userError.retryAfterMs ?? 60000) / 1000)} secunde.`;
    default:
      return "Ceva n-a mers. Încearcă din nou.";
  }
}

function SignInForm({ onClose }: { onClose: () => void }) {
  const [mode, setMode] = useState<Mode>("signIn");
  const { signIn, pending: signingIn } = useSignInWithUsernamePassword(api.auth);
  const { signUp, pending: signingUp } = useSignUpWithUsernamePassword(api.auth);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const pending = signingIn || signingUp;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const credentials = { username: username.trim(), password };
    const result = mode === "signIn" ? await signIn(credentials) : await signUp(credentials);
    if (result.status !== "complete") setError(errorMessage(result.userError));
  }

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
  }

  return (
    <form className="auth-popover" onSubmit={submit}>
      <div className="auth-popover-head">
        <div className="auth-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={mode === "signIn"} className={mode === "signIn" ? "on" : ""} onClick={() => switchMode("signIn")}>
            Intră în cont
          </button>
          <button type="button" role="tab" aria-selected={mode === "signUp"} className={mode === "signUp" ? "on" : ""} onClick={() => switchMode("signUp")}>
            Cont nou
          </button>
        </div>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Închide">
          <Icon name="close" size={16} />
        </button>
      </div>
      <input
        id="username"
        name="username"
        className="input"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        placeholder="Username"
        autoComplete="username"
        aria-label="Username"
        autoFocus
        required
        disabled={pending}
      />
      <input
        id="password"
        name="password"
        type="password"
        className="input"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder={mode === "signUp" ? "Parolă (minim 10 caractere)" : "Parolă"}
        autoComplete={mode === "signUp" ? "new-password" : "current-password"}
        aria-label="Parolă"
        required
        disabled={pending}
      />
      <button type="submit" className="btn btn-primary btn-block" disabled={pending}>
        {pending ? "Se conectează..." : mode === "signIn" ? "Intră în cont" : "Creează contul"}
      </button>
      {error && <div className="error">{error}</div>}
    </form>
  );
}

function SignInButton() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  // inchid la Escape sau la click in afara ferestrei
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  return (
    <div className="auth-menu" ref={box}>
      <button className="btn btn-primary" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        Intră în cont
      </button>
      {open && <SignInForm onClose={() => setOpen(false)} />}
    </div>
  );
}

function Profile() {
  const me = useQuery(api.users.me);
  const { signOut } = useAuthActions();
  if (!me) return null;
  const name = me.username ?? "utilizator";
  return (
    <div className="profile">
      <span className="avatar">{name.charAt(0).toUpperCase()}</span>
      <span className="profile-name">{name}</span>
      {me.role === "admin" && <span className="badge">admin</span>}
      <button className="btn btn-ghost" onClick={() => void signOut()}>
        Ieșire
      </button>
    </div>
  );
}

export default function AuthPanel() {
  return (
    <div className="auth">
      <AuthLoading>
        <span className="muted">...</span>
      </AuthLoading>
      <Unauthenticated>
        <SignInButton />
      </Unauthenticated>
      <Authenticated>
        <Profile />
      </Authenticated>
    </div>
  );
}
