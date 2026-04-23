import { useMemo, useState } from "react";
import { API_BASE_URL } from "../lib/api";

const THEME_LABELS = {
  liquid: "Liquid Glass",
  dark: "Dark Mode",
  light: "Light Mode",
};

function ShieldIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M8 2L3 4.5V8c0 2.5 2.2 4.8 5 5.5C10.8 12.8 13 10.5 13 8V4.5L8 2z"
        fill="currentColor"
      />
    </svg>
  );
}

function BoltIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M9 2L4 9h5l-2 5 7-8H9l1-4z" fill="currentColor" />
    </svg>
  );
}

function TuneIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M2 4h12M4 8h8M6 12h4" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.4" />
    </svg>
  );
}

export function AuthPage({ userTheme, onThemeChange, onAuthenticate, onTryDemo }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const title = useMemo(() => {
    return mode === "login" ? "Welcome back" : "Create your account";
  }, [mode]);

  const subtitle =
    mode === "login"
      ? "Log in to pick up where you left off and keep your chat history local."
      : "Sign up to unlock the full local AI workspace and save your session in this browser.";

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const email = form.email.trim().toLowerCase();
    const name = form.name.trim();
    const password = form.password.trim();

    const run = async () => {
      if (mode === "signup") {
        if (!name || !email || !password || !form.confirmPassword.trim()) {
          throw new Error("Fill in all fields to create your account.");
        }

        if (password !== form.confirmPassword.trim()) {
          throw new Error("Passwords do not match.");
        }

        const response = await fetch(`${API_BASE_URL}/auth/signup`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name,
            email,
            password,
          }),
        });

        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload.detail || "Unable to create account.");
        }

        onAuthenticate({
          name: payload.user.name,
          email: payload.user.email,
          joinedAt: payload.user.createdAt,
          token: payload.user.token,
        });
        return;
      }

      if (!email || !password) {
        throw new Error("Enter your email and password to continue.");
      }

      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.detail || "Unable to log in.");
      }

      onAuthenticate({
        name: payload.user.name,
        email: payload.user.email,
        joinedAt: payload.user.createdAt,
        token: payload.user.token,
      });
    };

    run().catch((submitError) => {
      setError(submitError.message);
    }).finally(() => {
      setIsSubmitting(false);
    });
  };

  const handleTryDemo = async () => {
    setError("");
    setIsSubmitting(true);
    try {
      await onTryDemo();
    } catch (demoError) {
      setError(demoError.message || "Unable to start demo session.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page auth-page--landing">
      <div className="orb orb-a" />
      <div className="orb orb-b" />
      <div className="orb orb-c" />

      <div className="auth-shell auth-shell--landing">
        <section className="auth-hero auth-hero--landing">
          <div className="brand-row">
            <div className="brand-mark brand-mark--landing">N</div>
            <div>
              <div className="brand-text-name">Nexus</div>
              <div className="brand-text-sub">Local AI Workspace</div>
            </div>
          </div>

          <div className="eyebrow eyebrow--landing">Intelligent · Private · Fast</div>
          <h1 className="hero-h1">
            Chat that feels
            <span className="grad"> futuristic,</span>
            <br />
            not generic.
          </h1>
          <p className="hero-body">
            A sleek local assistant interface with account pages, a polished dashboard, and a clean chat flow - all running locally in your browser.
          </p>

          <div className="feat-row">
            <article className="feat-card">
              <div className="feat-icon-wrap">
                <ShieldIcon />
              </div>
              <div className="feat-tag">Private</div>
              <div className="feat-desc">Session stays local to your browser only.</div>
            </article>

            <article className="feat-card">
              <div className="feat-icon-wrap">
                <BoltIcon />
              </div>
              <div className="feat-tag">Fast</div>
              <div className="feat-desc">Jump between views without any friction.</div>
            </article>

            <article className="feat-card">
              <div className="feat-icon-wrap">
                <TuneIcon />
              </div>
              <div className="feat-tag">Flexible</div>
              <div className="feat-desc">Switch modes and themes instantly.</div>
            </article>
          </div>
        </section>

        <section className="pg-right">
          <div className="glass-card">
            <div className="card-shimmer" />

            <div className="card-head">
              <div className="card-eyebrow">Account access</div>
              <div className="card-title">{title}</div>
              <div className="card-sub">{subtitle}</div>

              <div className="mode-strip">
                {Object.entries(THEME_LABELS).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    className={userTheme === value ? "mode-pill on" : "mode-pill"}
                    onClick={() => onThemeChange(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="tab-row">
                <button
                  type="button"
                  className={mode === "login" ? "tab-btn on" : "tab-btn"}
                  onClick={() => {
                    setMode("login");
                    setError("");
                  }}
                >
                  Log in
                </button>
                <button
                  type="button"
                  className={mode === "signup" ? "tab-btn on" : "tab-btn"}
                  onClick={() => {
                    setMode("signup");
                    setError("");
                  }}
                >
                  Sign up
                </button>
              </div>
            </div>

            <form className="card-body" onSubmit={handleSubmit}>
              {mode === "signup" && (
                <label>
                  <div className="f-label">Full name</div>
                  <input
                    className="g-input"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    type="text"
                    placeholder="Your name"
                    autoComplete="name"
                  />
                </label>
              )}

              <label>
                <div className="f-label">Email</div>
                <input
                  className="g-input"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </label>

              <label>
                <div className="f-label">Password</div>
                <input
                  className="g-input"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  type="password"
                  placeholder="••••••••"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                />
              </label>

              {mode === "signup" && (
                <label>
                  <div className="f-label">Confirm password</div>
                  <input
                    className="g-input"
                    name="confirmPassword"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    type="password"
                    placeholder="Repeat password"
                    autoComplete="new-password"
                  />
                </label>
              )}

              {error && <div className="form-alert">{error}</div>}

              <button type="submit" className="btn-main" disabled={isSubmitting}>
                {isSubmitting ? "Please wait..." : mode === "login" ? "Enter workspace" : "Create account"}
              </button>

              <div className="or-row">
                <div className="or-line" />
                <span className="or-txt">or</span>
                <div className="or-line" />
              </div>

              <button type="button" className="btn-ghost" onClick={handleTryDemo} disabled={isSubmitting}>
                Try free - 15 messages, no account
              </button>

              <div className="foot-note">
                {mode === "login" ? (
                  <>
                    New here? <button type="button" className="foot-link" onClick={() => setMode("signup")}>Create an account</button>
                    {' '}·{' '}
                    <button type="button" className="foot-link" onClick={() => setMode("signup")}>Forgot password?</button>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <button type="button" className="foot-link" onClick={() => setMode("login")}>Log in</button>
                  </>
                )}
              </div>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
