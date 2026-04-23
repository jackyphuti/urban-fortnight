import { useEffect, useMemo, useRef, useState } from "react";
import { API_BASE_URL } from "../lib/api";

function SendIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M2 21l20-9L2 3v7l13 2-13 2v7Z" />
    </svg>
  );
}

function SparkIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M11 2l1.8 5.2L18 9l-5.2 1.8L11 16l-1.8-5.2L4 9l5.2-1.8L11 2Zm7 10 1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3Z" />
    </svg>
  );
}

function ThemeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 4a8 8 0 1 0 8 8c0-.54-.05-1.07-.14-1.58A6.99 6.99 0 0 1 12 4Z" />
    </svg>
  );
}

const initialMessages = [
  {
    id: 1,
    role: "assistant",
    text: "Welcome to your local AI workspace. Ask me to brainstorm, summarize, debug, or draft anything you need.",
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
  },
];

const themeLabels = {
  liquid: "Liquid Glass",
  dark: "Dark Mode",
  light: "Light Mode",
};

const GUEST_LIMIT = 15;

export function ChatPage({
  user,
  theme,
  onThemeChange,
  onSignOut,
  isGuest = false,
  guestSession = null,
  onGuestSessionChange,
  onUpgrade,
}) {
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [guestCount, setGuestCount] = useState(guestSession?.usedMessages ?? 0);
  const endRef = useRef(null);
  const messageRefs = useRef({});

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, thinking]);

  useEffect(() => {
    const loadHistory = async () => {
      if (isGuest || !user?.token) {
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/chat/history?limit=20`, {
          headers: {
            Authorization: `Bearer ${user.token}`,
          },
        });

        if (!response.ok) {
          return;
        }

        const payload = await response.json();
        if (Array.isArray(payload.messages) && payload.messages.length) {
          setMessages([
            {
              id: "history-start",
              role: "system",
              text: "Recent chat loaded from your account.",
              time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            },
            ...payload.messages.map((message) => ({
              id: message.id,
              role: message.role,
              text: message.text,
              time: new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            })),
          ]);
        }
      } catch {
        return;
      }
    };

    loadHistory();
  }, [isGuest, user?.token]);

  useEffect(() => {
    if (isGuest) {
      setGuestCount(guestSession?.usedMessages ?? 0);
    }
  }, [guestSession?.usedMessages, isGuest]);

  const guestLimitReached = isGuest && guestCount >= GUEST_LIMIT;
  const recentChats = useMemo(() => {
    return messages
      .filter((message) => message.role === "user")
      .slice(-10)
      .reverse();
  }, [messages]);

  const jumpToMessage = (messageId) => {
    const target = messageRefs.current[messageId];
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text || thinking) {
      return;
    }

    if (guestLimitReached) {
      setMessages((current) => [
        ...current,
        {
          id: Date.now(),
          role: "system",
          text: "You have reached the 15 message free demo limit. Create an account to have full access to the model.",
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
      onUpgrade?.();
      return;
    }

    const sentAt = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setMessages((current) => [...current, { id: Date.now(), role: "user", text, time: sentAt }]);
    setInput("");
    setThinking(true);

    try {
      const response = await fetch(`${API_BASE_URL}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(user?.token ? { Authorization: `Bearer ${user.token}` } : {}),
          ...(isGuest && guestSession?.token ? { "X-Guest-Token": guestSession.token } : {}),
        },
        body: JSON.stringify({ prompt: text }),
      });

      if (!response.ok) {
        const errorPayload = await response.json().catch(() => ({}));
        if (response.status === 429 && isGuest) {
          const lockedCount = GUEST_LIMIT;
          setGuestCount(lockedCount);
          onGuestSessionChange?.((current) => (current ? {
            ...current,
            usedMessages: lockedCount,
            remainingMessages: 0,
            limitReached: true,
          } : current));
        }
        throw new Error(errorPayload.detail || "Unable to send message.");
      }

      const payload = await response.json();
      const replyText = payload.response || "Sorry, I couldn't process that right now.";
      const replyAt = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

      setMessages((current) => [
        ...current,
        { id: Date.now() + 1, role: "assistant", text: replyText, time: replyAt },
      ]);

      if (isGuest) {
        const usage = payload.guest;
        const nextCount = typeof usage?.usedMessages === "number" ? usage.usedMessages : guestCount + 1;
        setGuestCount(nextCount);
        onGuestSessionChange?.((current) => (current ? {
          ...current,
          usedMessages: nextCount,
          remainingMessages: typeof usage?.remainingMessages === "number"
            ? usage.remainingMessages
            : Math.max(GUEST_LIMIT - nextCount, 0),
          limitReached: Boolean(usage?.limitReached),
        } : current));
      }
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          id: Date.now() + 1,
          role: "system",
          text: error.message || "Connection error to backend. Make sure the API server is running.",
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } finally {
      setThinking(false);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="chat-page">
      <div className="background-orb background-orb--one" />
      <div className="background-orb background-orb--two" />

      <div className="chat-shell">
        <aside className="sidebar">
          <div className="sidebar__brand">
            <div className="brand-mark brand-mark--small">
              <span className="brand-mark__core">N</span>
              <span className="brand-mark__ring" />
            </div>
            <div>
              <p className="eyebrow eyebrow--soft">Signed in as</p>
              <h3>{user.name}</h3>
              <p className="sidebar__muted">{user.email}</p>
            </div>
          </div>

          <div className="sidebar__panel">
            <div className="sidebar__panel-title">
              <SparkIcon />
              <span>Workspace mode</span>
            </div>
            <p>Your local assistant is online and ready to help with code, writing, and planning.</p>
            {isGuest && (
              <div className="guest-meter">
                <span>{guestCount}/{GUEST_LIMIT} messages used</span>
                <span>{guestLimitReached ? "Limit reached" : "Free demo"}</span>
              </div>
            )}
          </div>

          <div className="sidebar__panel sidebar__panel--compact">
            <div className="sidebar__panel-title">
              <ThemeIcon />
              <span>Theme</span>
            </div>
            <div className="theme-pills">
              {Object.entries(themeLabels).map(([option, label]) => (
                <button
                  key={option}
                  type="button"
                  className={theme === option ? "theme-pill is-active" : "theme-pill"}
                  onClick={() => onThemeChange(option)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="sidebar__panel sidebar__panel--compact recent-panel">
            <div className="sidebar__panel-title">
              <span>Recent chat</span>
            </div>
            {recentChats.length ? (
              <div className="recent-list" role="list">
                {recentChats.map((message) => (
                  <button
                    key={message.id}
                    type="button"
                    className="recent-item"
                    onClick={() => jumpToMessage(message.id)}
                    title={message.text}
                  >
                    {message.text}
                  </button>
                ))}
              </div>
            ) : (
              <p className="sidebar__muted">Your latest prompts will appear here.</p>
            )}
          </div>

          <button type="button" className="secondary-button" onClick={onSignOut}>
            {isGuest ? "Leave demo" : "Sign out"}
          </button>

          {isGuest && guestLimitReached && (
            <div className="guest-upgrade-card">
              <p>You have reached the 15 message demo limit.</p>
              <button type="button" className="primary-button" onClick={onUpgrade}>
                Create an account for full access
              </button>
            </div>
          )}
        </aside>

        <main className="chat-panel">
          <header className="chat-header">
            <div>
              <p className="eyebrow eyebrow--soft">Local AI chat</p>
              <h2>Nexus Agent</h2>
            </div>
            <div className="status-chip">Model online</div>
          </header>

          <section className="messages" aria-live="polite">
            {messages.map((message) => (
              <article
                key={message.id}
                className={`message-row message-row--${message.role}`}
                ref={(element) => {
                  messageRefs.current[message.id] = element;
                }}
              >
                {message.role !== "system" && (
                  <div className={`avatar ${message.role === "user" ? "avatar--user" : "avatar--assistant"}`}>
                    {message.role === "user" ? user.name.slice(0, 1).toUpperCase() : "N"}
                  </div>
                )}
                <div className="message-stack">
                  <div className={`message-bubble message-bubble--${message.role}`}>{message.text}</div>
                  {message.role !== "system" && <span className="message-time">{message.time}</span>}
                </div>
              </article>
            ))}

            {thinking && (
              <article className="message-row">
                <div className="avatar avatar--assistant">N</div>
                <div className="message-stack">
                  <div className="typing-indicator" aria-label="Assistant is typing">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              </article>
            )}
            <div ref={endRef} />
          </section>

          <form
            className="composer"
            onSubmit={(event) => {
              event.preventDefault();
              handleSend();
            }}
          >
            <label className="composer__field">
              <span className="composer__label">Message</span>
              <textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={guestLimitReached ? "Free demo limit reached" : "Ask me anything..."}
                rows={3}
                disabled={guestLimitReached}
              />
            </label>

            <button type="submit" className="primary-button primary-button--chat" disabled={thinking || guestLimitReached}>
              <SendIcon />
              {thinking ? "Sending" : guestLimitReached ? "Create account" : "Send"}
            </button>
          </form>

          {isGuest && guestLimitReached && (
            <div className="demo-lock">
              Your free demo has ended. Create an account to have full access to the model.
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
