import { useEffect, useRef, useState } from "react";
import { Authenticated, Unauthenticated, AuthLoading, useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import {
  useSignInWithUsernamePassword,
  useSignUpWithUsernamePassword,
} from "@convex-dev/auth/methods/username-password/react";
import { api } from "../convex/_generated/api";
import { Icon } from "./icons";

const MIN_PASSWORD = 10;

// Mesaje in romana pentru codurile de eroare intoarse de Convex Auth.
function errorMessage(error: string, retryAfterMs?: number): string {
  switch (error) {
    case "INVALID_CREDENTIALS":
    case "USER_NOT_FOUND":
      return "Username sau parolă greșită.";
    case "RATE_LIMITED":
      return `Prea multe încercări. Mai încearcă peste ${Math.ceil((retryAfterMs ?? 60000) / 1000)} secunde.`;
    case "USERNAME_TAKEN":
      return "Username-ul e deja folosit.";
    case "USERNAME_TOO_SHORT":
      return "Username-ul e prea scurt.";
    case "USERNAME_TOO_LONG":
      return "Username-ul e prea lung.";
    case "USERNAME_HAS_INVALID_CHARACTERS":
      return "Username-ul conține caractere nepermise.";
    case "USERNAME_HAS_SURROUNDING_WHITESPACE":
      return "Username-ul nu poate începe sau se termina cu spațiu.";
    case "PASSWORD_TOO_SHORT":
      return `Parola trebuie să aibă cel puțin ${MIN_PASSWORD} caractere.`;
    case "PASSWORD_TOO_LONG":
      return "Parola e prea lungă.";
    case "PASSWORD_TOO_COMMON":
      return "Parola e prea comună, alege alta.";
    case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
      return "Parola nu poate începe sau se termina cu spațiu.";
    default:
      return "Ceva n-a mers. Încearcă din nou.";
  }
}

type Mode = "signin" | "signup";

function AuthForm({ onClose }: { onClose: () => void }) {
  const signInHook = useSignInWithUsernamePassword(api.auth);
  const signUpHook = useSignUpWithUsernamePassword(api.auth);
  const [mode, setMode] = useState<Mode>("signin");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const pending = signInHook.pending || signUpHook.pending;

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (mode === "signup" && password !== confirm) {
      setError("Parolele nu coincid.");
      return;
    }
    const result =
      mode === "signin"
        ? await signInHook.signIn({ username, password })
        : await signUpHook.signUp({ username, password });
    if (result.status !== "complete") {
      const err = result.userError as { error: string; retryAfterMs?: number };
      setError(errorMessage(err.error, err.retryAfterMs));
    }
  }

  const signup = mode === "signup";

  return (
    <form className="auth-popover" onSubmit={submit}>
      <div className="auth-popover-head">
        <h3>{signup ? "Creează cont" : "Intră în cont"}</h3>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Închide">
          <Icon name="close" size={16} />
        </button>
      </div>
      <input
        className="input"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        placeholder="Username"
        autoComplete="username"
        aria-label="Username"
        autoFocus
        required
      />
      <input
        className="input"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder={signup ? `Parolă (minim ${MIN_PASSWORD} caractere)` : "Parolă"}
        autoComplete={signup ? "new-password" : "current-password"}
        aria-label="Parolă"
        required
      />
      {signup && (
        <input
          className="input"
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Repetă parola"
          autoComplete="new-password"
          aria-label="Repetă parola"
          required
        />
      )}
      <button type="submit" className="btn btn-primary btn-block" disabled={pending}>
        {pending ? "Se conectează..." : signup ? "Creează cont" : "Intră"}
      </button>
      {error && <div className="error">{error}</div>}
      <p className="muted">
        {signup ? "Ai deja cont? " : "Nu ai cont? "}
        <button type="button" className="btn btn-ghost" onClick={() => switchMode(signup ? "signin" : "signup")}>
          {signup ? "Intră în cont" : "Creează cont"}
        </button>
      </p>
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
      {open && <AuthForm onClose={() => setOpen(false)} />}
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
