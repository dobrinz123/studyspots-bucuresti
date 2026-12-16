import { useEffect, useRef, useState } from "react";
import { Authenticated, Unauthenticated, AuthLoading, useMutation, useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import {
  useSignInWithUsernamePassword,
  useSignUpWithUsernamePassword,
} from "@convex-dev/auth/methods/username-password/react";
import { api } from "../convex/_generated/api";
import { Icon } from "./icons";
import { useAutoCheckIn } from "./checkin/useAutoCheckIn";
import { ExtraIcon } from "./place/extraIcons";
import { errorMessage as serverErrorMessage } from "./errors";
import { formatTime } from "./place/format";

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
      return "Username-ul e prea scurt: trebuie să aibă cel puțin 3 caractere.";
    case "USERNAME_TOO_LONG":
      return "Username-ul e prea lung: poate avea cel mult 30 de caractere.";
    case "USERNAME_HAS_INVALID_CHARACTERS":
      return "Username-ul nu e acceptat. Folosește 3–30 de caractere: litere fără diacritice, cifre, punct, „_” sau „-”; nu poate începe cu „test_”.";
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
        aria-describedby={signup ? "username-hint" : undefined}
        autoCapitalize="none"
        spellCheck={false}
        autoFocus
        required
      />
      {signup && (
        <p id="username-hint" className="hint auth-hint">
          3–30 de caractere: litere fără diacritice, cifre, <code>.</code> <code>_</code> <code>-</code>. Nu poate începe cu „test_”.
        </p>
      )}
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
      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}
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
      <button className="btn btn-primary auth-signin" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="dialog">
        <ExtraIcon name="user" size={16} />
        <span className="auth-signin-text">
          Intră<span className="auth-wide"> în cont</span>
        </span>
      </button>
      {open && <AuthForm onClose={() => setOpen(false)} />}
    </div>
  );
}

// Montat doar pentru utilizatorul cu check-in automat activ; raporteaza ultima eroare catre meniul contului.
function AutoCheckInRunner({ onError }: { onError: (message: string | null) => void }) {
  const error = useAutoCheckIn(true);
  useEffect(() => {
    onError(error);
    return () => onError(null);
  }, [error, onError]);
  return null;
}

function Profile() {
  const me = useQuery(api.users.me);
  const mine = useQuery(api.checkins.mine);
  const setAuto = useMutation(api.users.setAutoCheckIn);
  const checkOut = useMutation(api.checkins.checkOut);
  const { signOut } = useAuthActions();
  const [open, setOpen] = useState(false);
  const [autoError, setAutoError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);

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

  if (!me) return null;
  const name = me.username ?? "utilizator";
  const active = mine?.active ?? null;

  async function run(action: () => Promise<unknown>) {
    setActionError(null);
    try {
      await action();
    } catch (e) {
      setActionError(serverErrorMessage(e));
    }
  }

  return (
    <div className="profile">
      {me.autoCheckIn && <AutoCheckInRunner onError={setAutoError} />}
      {active && (
        <div className="checkin-badge" title={`Check-in activ: ${active.placeName}`}>
          <ExtraIcon name="check" size={14} />
          <span className="checkin-badge-text">
            Aici: {active.placeName}
            {active.auto && <span className="checkin-badge-auto"> · automat</span>}
          </span>
          <span className="visually-hidden">
            Ai check-in activ la {active.placeName}, până la {formatTime(active.expiresAt)}
          </span>
          <button
            type="button"
            className="checkin-badge-out"
            onClick={() => void run(() => checkOut({}))}
            aria-label={`Check-out de la ${active.placeName}`}
            title="Check-out"
          >
            <Icon name="close" size={12} />
          </button>
        </div>
      )}
      <div className="auth-menu" ref={box}>
        <button
          type="button"
          className="profile-button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-haspopup="true"
          aria-label={`Contul meu: ${name}`}
        >
          <span className="avatar">{name.charAt(0).toUpperCase()}</span>
          <span className="profile-name">{name}</span>
          {me.role === "admin" && <span className="badge profile-badge">admin</span>}
          <ExtraIcon name="chevronDown" size={14} className="profile-chevron" />
        </button>
        {open && (
          <div className="auth-popover account-menu">
            <div className="auth-popover-head">
              <h3>
                {name} {me.role === "admin" && <span className="badge">admin</span>}
              </h3>
              <button type="button" className="icon-button" onClick={() => setOpen(false)} aria-label="Închide meniul">
                <Icon name="close" size={16} />
              </button>
            </div>

            {active && (
              <div className="account-checkin">
                <span>
                  Check-in la <strong>{active.placeName}</strong> până la {formatTime(active.expiresAt)}
                  {active.auto && " (automat)"}
                </span>
                <button type="button" className="btn btn-ghost btn-small" onClick={() => void run(() => checkOut({}))}>
                  Check-out
                </button>
              </div>
            )}

            <div className="switch-row">
              <div>
                <span id="auto-checkin-label" className="switch-label">
                  Check-in automat
                </span>
                <p id="auto-checkin-help" className="hint">
                  Când ești câteva minute lângă un loc, facem check-in în locul tău; când pleci, facem check-out. Poziția ta
                  rămâne în browser; serverul verifică doar distanța și nu o salvează.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                className="switch"
                aria-checked={me.autoCheckIn}
                aria-labelledby="auto-checkin-label"
                aria-describedby="auto-checkin-help"
                onClick={() => void run(() => setAuto({ enabled: !me.autoCheckIn }))}
              >
                <span className="switch-thumb" />
              </button>
            </div>
            {me.autoCheckIn && autoError && (
              <div className="error" role="alert">
                {autoError}
              </div>
            )}
            {actionError && (
              <div className="error" role="alert">
                {actionError}
              </div>
            )}

            <button type="button" className="btn btn-ghost btn-block" onClick={() => void signOut()}>
              <ExtraIcon name="logout" size={16} /> Ieșire
            </button>
          </div>
        )}
      </div>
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
