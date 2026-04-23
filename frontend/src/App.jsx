import { useEffect, useState } from "react";
import "./App.css";
import { AuthPage } from "./components/AuthPage";
import { ChatPage } from "./components/ChatPage";
import { API_BASE_URL } from "./lib/api";

const SESSION_KEY = "local-ai-agent-session";
const THEME_KEY = "local-ai-agent-theme";
const THEMES = ["liquid", "dark", "light"];

function readSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [user, setUser] = useState(() => readSession());
  const [guestSession, setGuestSession] = useState(() => {
    try {
      const raw = localStorage.getItem("local-ai-agent-guest-session");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [theme, setTheme] = useState(() => {
    try {
      const storedTheme = localStorage.getItem(THEME_KEY);
      return THEMES.includes(storedTheme) ? storedTheme : "liquid";
    } catch {
      return "liquid";
    }
  });
  const sessionToken = user?.token;
  const guestToken = guestSession?.token;
  const guestStartedAt = guestSession?.startedAt;

  useEffect(() => {
    const validateSession = async () => {
      if (!sessionToken) {
        setUser(null);
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/auth/me`, {
          headers: {
            Authorization: `Bearer ${sessionToken}`,
          },
        });

        if (!response.ok) {
          setUser(null);
          return;
        }

        const payload = await response.json();
        setUser({
          name: payload.user.name,
          email: payload.user.email,
          joinedAt: payload.user.createdAt,
          token: payload.token,
        });
      } catch {
        setUser(null);
      }
    };

    validateSession();
  }, [sessionToken]);

  useEffect(() => {
    const validateGuestSession = async () => {
      if (!guestToken || user) {
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/guest/session/status`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ token: guestToken }),
        });

        if (!response.ok) {
          setGuestSession(null);
          return;
        }

        const payload = await response.json();
        setGuestSession({
          mode: "guest",
          token: payload.token,
          usedMessages: payload.usedMessages,
          remainingMessages: payload.remainingMessages,
          limitReached: payload.limitReached,
          startedAt: guestStartedAt,
        });
      } catch {
        setGuestSession(null);
      }
    };

    validateGuestSession();
  }, [guestToken, guestStartedAt, user]);

  useEffect(() => {
    if (user) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
      localStorage.removeItem("local-ai-agent-guest-session");
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  }, [user]);

  useEffect(() => {
    if (guestSession) {
      localStorage.setItem("local-ai-agent-guest-session", JSON.stringify(guestSession));
    } else {
      localStorage.removeItem("local-ai-agent-guest-session");
    }
  }, [guestSession]);

  useEffect(() => {
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  return (
    <div className={`app-root theme-${theme}`}>
      {user ? (
        <ChatPage user={user} theme={theme} onThemeChange={setTheme} onSignOut={() => setUser(null)} />
      ) : guestSession ? (
        <ChatPage
          user={{ name: "Guest", email: "guest@local" }}
          isGuest
          guestSession={guestSession}
          onGuestSessionChange={setGuestSession}
          theme={theme}
          onThemeChange={setTheme}
          onUpgrade={() => {
            setGuestSession(null);
          }}
          onSignOut={() => {
            setGuestSession(null);
          }}
        />
      ) : (
        <AuthPage
          userTheme={theme}
          onThemeChange={setTheme}
          onAuthenticate={setUser}
          onTryDemo={async () => {
            const response = await fetch(`${API_BASE_URL}/guest/session`, {
              method: "POST",
            });

            const payload = await response.json();
            if (!response.ok) {
              throw new Error(payload.detail || "Unable to start demo session.");
            }

            setGuestSession({
              mode: "guest",
              token: payload.token,
              usedMessages: payload.usedMessages,
              remainingMessages: payload.remainingMessages,
              limitReached: false,
              startedAt: new Date().toISOString(),
            });
          }}
        />
      )}
    </div>
  );
}