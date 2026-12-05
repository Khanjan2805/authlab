
import React, { useState, useEffect } from "react";

const API_URL = (import.meta.env.VITE_API_URL || (import.meta.env.PROD ? "/api" : "http://localhost:5000/api")).replace(/\/$/, "");

const initialForm = {
  name: "",
  email: "",
  password: ""
};

function Icon({ name, size = 20 }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.8",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true
  };

  const paths = {
    shield: <>
      <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
      <path d="m9 12 2 2 4-4" />
    </>,
    mail: <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </>,
    lock: <>
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </>,
    eye: <>
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </>,
    user: <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </>,
    arrow: <>
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </>,
    check: <path d="m5 12 4 4L19 6" />,
    logOut: <>
      <path d="M10 17l5-5-5-5" />
      <path d="M15 12H3" />
      <path d="M12 3h6a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-6" />
    </>,
    layers: <>
      <path d="m12 3 9 5-9 5-9-5 9-5Z" />
      <path d="m3 12 9 5 9-5" />
      <path d="m3 16 9 5 9-5" />
    </>
  };

  return <svg {...common}>{paths[name] || null}</svg>;
}

function App() {
  const [mode, setMode] = useState("session");
  const [view, setView] = useState("login");
  const [form, setForm] = useState(initialForm);
  const [showPassword, setShowPassword] = useState(false);
  const [user, setUser] = useState(null);
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("success");
  const [loading, setLoading] = useState(false);

  const isRegister = view === "register";

  // CHECK WHETHER USER IS ALREADY LOGGED IN
  useEffect(() => {
    const restoreLogin = async () => {
      // First check JWT authentication
      const token = localStorage.getItem("authlab_token");

      if (token) {
        try {
          const response = await fetch(`${API_URL}/token/me`, {
            headers: {
              Authorization: `Bearer ${token}`
            }
          });

          const data = await response.json();

          if (response.ok) {
            setMode("jwt");
            setUser({
              name: data.user.name,
              email: data.user.email,
              method: "jwt"
            });
            return;
          }

          localStorage.removeItem("authlab_token");
        } catch (error) {
          console.error("JWT verification failed:", error);
        }
      }

      // Then check session authentication
      try {
        const response = await fetch(`${API_URL}/auth/me`, {
          credentials: "include"
        });

        const data = await response.json();

        if (response.ok) {
          setMode("session");
          setUser({
            name: data.user.name,
            email: data.user.email,
            method: "session"
          });
        }
      } catch (error) {
        console.error("Session verification failed:", error);
      }
    };

    restoreLogin();
  }, []);

  // UPDATE FORM FIELDS
  function updateField(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value
    }));
  }

  // SWITCH LOGIN / REGISTER
  function switchView(nextView) {
    setView(nextView);
    setForm(initialForm);
    setNotice("");
    setShowPassword(false);
  }

  // REGISTER AND LOGIN
  async function handleSubmit(event) {
    event.preventDefault();

    setNotice("");
    setLoading(true);

    try {
      if (!form.email.trim() || !form.password) {
        throw new Error("Please enter your email and password.");
      }

      if (isRegister && !form.name.trim()) {
        throw new Error("Please enter your name.");
      }

      if (form.password.length < 6) {
        throw new Error("Password must contain at least 6 characters.");
      }

      // SELECT BACKEND ROUTE
      const endpoint = isRegister
        ? `/${mode === "session" ? "auth" : "token"}/register`
        : `/${mode === "session" ? "auth" : "token"}/login`;

      // SEND REQUEST TO BACKEND
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },

        // Required for session cookies
        credentials: mode === "session" ? "include" : "same-origin",

        body: JSON.stringify(
          isRegister
            ? {
                name: form.name.trim(),
                email: form.email.trim(),
                password: form.password
              }
            : {
                email: form.email.trim(),
                password: form.password
              }
        )
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Authentication failed.");
      }

      // REGISTRATION SUCCESS
      if (isRegister) {
        setNoticeType("success");
        setNotice("Account created successfully. Please sign in.");

        setForm({
          name: "",
          email: form.email,
          password: ""
        });

        setView("login");
        return;
      }

      // JWT LOGIN
      if (mode === "jwt") {
        if (!data.token) {
          throw new Error("JWT token was not returned by the server.");
        }

        localStorage.setItem("authlab_token", data.token);

        // Verify JWT with protected route
        const verifyResponse = await fetch(`${API_URL}/token/me`, {
          headers: {
            Authorization: `Bearer ${data.token}`
          }
        });

        const verifiedData = await verifyResponse.json();

        if (!verifyResponse.ok) {
          localStorage.removeItem("authlab_token");
          throw new Error(verifiedData.message || "Token verification failed.");
        }

        setUser({
          name: verifiedData.user.name,
          email: verifiedData.user.email,
          method: "jwt"
        });
      }

      // SESSION LOGIN
      else {
        // Verify the session through the protected route
        const verifyResponse = await fetch(`${API_URL}/auth/me`, {
          credentials: "include"
        });

        const verifiedData = await verifyResponse.json();

        if (!verifyResponse.ok) {
          throw new Error(
            verifiedData.message || "Session verification failed."
          );
        }

        setUser({
          name: verifiedData.user.name,
          email: verifiedData.user.email,
          method: "session"
        });
      }

      setNoticeType("success");
      setNotice("Login successful.");

    } catch (error) {
      setNoticeType("error");
      setNotice(error.message || "Something went wrong.");

    } finally {
      setLoading(false);
    }
  }

  // LOGOUT
  async function handleLogout() {
    setLoading(true);

    try {
      if (user?.method === "jwt") {
        // JWT logout: remove token from browser
        localStorage.removeItem("authlab_token");
      } else {
        // Session logout: destroy server-side session
        const response = await fetch(`${API_URL}/auth/logout`, {
          method: "POST",
          credentials: "include"
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Session logout failed.");
        }
      }

      setUser(null);
      setForm(initialForm);
      setView("login");
      setNoticeType("success");
      setNotice("You have logged out successfully.");

    } catch (error) {
      setNoticeType("error");
      setNotice(error.message || "Logout failed.");

    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="app-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      <header className="topbar">
        <a
          className="brand"
          href="#"
          onClick={(event) => event.preventDefault()}
        >
          <span className="brand-mark">
            <Icon name="shield" size={21} />
          </span>

          <span>
            auth<span className="brand-accent">lab</span>
          </span>
        </a>

        <div className="topbar-right">
          <span className="status-dot" />
          <span>Frontend connected</span>
        </div>
      </header>

      <section className="main-layout">
        <aside className="intro-panel">
          <div className="eyebrow">
            <span className="eyebrow-line" />
            LEARN AUTHENTICATION BY BUILDING
          </div>

          <h1>
            Identity, access<br />
            and <span>trust.</span>
          </h1>

          <p className="intro-copy">
            A hands-on playground to explore how modern applications
            authenticate users, maintain login state and protect
            private pages.
          </p>

          <div className="feature-list">
            <div className="feature-item">
              <span className="feature-icon">
                <Icon name="layers" />
              </span>

              <div>
                <strong>Two authentication patterns</strong>
                <small>Session-based and token-based login</small>
              </div>
            </div>

            <div className="feature-item">
              <span className="feature-icon">
                <Icon name="lock" />
              </span>

              <div>
                <strong>Protected experience</strong>
                <small>A private dashboard after login</small>
              </div>
            </div>

            <div className="feature-item">
              <span className="feature-icon">
                <Icon name="check" />
              </span>

              <div>
                <strong>Learn each step</strong>
                <small>React frontend connected to Node backend</small>
              </div>
            </div>
          </div>

          <div className="learning-note">
            <span className="note-spark">✳</span>

            <span>
              <strong>Learning mode</strong>
              <br />
              Both JWT and session authentication are connected
              to the backend.
            </span>
          </div>
        </aside>

        <section className="auth-card" aria-label="Authentication interface">
          {!user ? (
            <>
              <div className="card-heading">
                <div className="card-icon">
                  <Icon name="shield" size={22} />
                </div>

                <div>
                  <div className="card-kicker">WELCOME TO AUTHLAB</div>

                  <h2>
                    {isRegister ? "Create your account" : "Welcome back"}
                  </h2>

                  <p>
                    {isRegister
                      ? "Start exploring secure authentication."
                      : "Enter your details to continue."}
                  </p>
                </div>
              </div>

              <div className="view-switch" role="tablist" aria-label="Authentication page">
                <button
                  className={view === "login" ? "view-tab active" : "view-tab"}
                  onClick={() => switchView("login")}
                  role="tab"
                  aria-selected={view === "login"}
                >
                  Sign in
                </button>

                <button
                  className={view === "register" ? "view-tab active" : "view-tab"}
                  onClick={() => switchView("register")}
                  role="tab"
                  aria-selected={view === "register"}
                >
                  Create account
                </button>
              </div>

              <form onSubmit={handleSubmit}>
                {isRegister && (
                  <label className="field">
                    <span>Full name</span>

                    <div className="input-wrap">
                      <Icon name="user" size={18} />

                      <input
                        name="name"
                        value={form.name}
                        onChange={updateField}
                        placeholder="e.g. Rahul Patel"
                        autoComplete="name"
                      />
                    </div>
                  </label>
                )}

                <label className="field">
                  <span>Email address</span>

                  <div className="input-wrap">
                    <Icon name="mail" size={18} />

                    <input
                      name="email"
                      type="email"
                      value={form.email}
                      onChange={updateField}
                      placeholder="you@example.com"
                      autoComplete="email"
                    />
                  </div>
                </label>

                <label className="field">
                  <span>Password</span>

                  <div className="input-wrap">
                    <Icon name="lock" size={18} />

                    <input
                      name="password"
                      type={showPassword ? "text" : "password"}
                      value={form.password}
                      onChange={updateField}
                      placeholder="At least 6 characters"
                      autoComplete={
                        isRegister ? "new-password" : "current-password"
                      }
                    />

                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                    >
                      <Icon name="eye" size={18} />
                    </button>
                  </div>
                </label>

                {!isRegister && (
                  <div className="form-options">
                    <label className="remember">
                      <input type="checkbox" />
                      <span>Remember this device</span>
                    </label>

                    <span className="demo-label">Demo only</span>
                  </div>
                )}

                {notice && (
                  <div className={`notice ${noticeType}`} role="status">
                    {notice}
                  </div>
                )}

                <button
                  className="primary-button"
                  type="submit"
                  disabled={loading}
                >
                  <span>
                    {loading
                      ? "Please wait..."
                      : isRegister
                        ? "Create account"
                        : "Sign in securely"}
                  </span>

                  <Icon name="arrow" size={18} />
                </button>
              </form>

              <div className="divider">
                <span>AUTHENTICATION METHOD</span>
              </div>

              <div className="method-picker">
                <button
                  className={
                    mode === "session"
                      ? "method-option selected"
                      : "method-option"
                  }
                  onClick={() => {
                    setMode("session");
                    setNotice("");
                  }}
                  type="button"
                >
                  <span className="method-radio">
                    {mode === "session" && <span />}
                  </span>

                  <span className="method-copy">
                    <strong>Session-based</strong>
                    <small>Server remembers the login</small>
                  </span>
                </button>

                <button
                  className={
                    mode === "jwt"
                      ? "method-option selected"
                      : "method-option"
                  }
                  onClick={() => {
                    setMode("jwt");
                    setNotice("");
                  }}
                  type="button"
                >
                  <span className="method-radio">
                    {mode === "jwt" && <span />}
                  </span>

                  <span className="method-copy">
                    <strong>Token-based (JWT)</strong>
                    <small>Client presents a signed token</small>
                  </span>
                </button>
              </div>

              <p className="switch-prompt">
                {isRegister
                  ? "Already have an account?"
                  : "New to AuthLab?"}

                <button
                  onClick={() =>
                    switchView(isRegister ? "login" : "register")
                  }
                >
                  {isRegister ? "Sign in" : "Create an account"}
                </button>
              </p>
            </>
          ) : (
            <div className="dashboard">
              <div className="success-mark">
                <Icon name="check" size={30} />
              </div>

              <div className="card-kicker">
                AUTHENTICATION SUCCESSFUL
              </div>

              <h2>You're signed in, {user.name}.</h2>

              <p className="dashboard-copy">
                You have successfully authenticated.
                Your private dashboard is now accessible.
              </p>

              <div className="profile-box">
                <div className="avatar">
                  {user.name.slice(0, 1).toUpperCase()}
                </div>

                <div className="profile-details">
                  <strong>{user.name}</strong>
                  <span>{user.email}</span>
                </div>

                <span className="verified-pill">
                  <Icon name="check" size={13} />
                  Verified
                </span>
              </div>

              <div className="session-details">
                <div>
                  <span>Authentication method</span>

                  <strong>
                    {user.method === "session"
                      ? "Session-based"
                      : "JWT token-based"}
                  </strong>
                </div>

                <div>
                  <span>Frontend state</span>

                  <strong className="state-active">
                    <i />
                    Authenticated
                  </strong>
                </div>

                <div>
                  <span>Protected page</span>
                  <strong>Dashboard</strong>
                </div>
              </div>

              <button
                className="primary-button logout-button"
                onClick={handleLogout}
                disabled={loading}
              >
                <span>{loading ? "Logging out..." : "Log out"}</span>
                <Icon name="logOut" size={18} />
              </button>

              {notice && (
                <div className={`notice ${noticeType}`} role="status">
                  {notice}
                </div>
              )}

              <p className="dashboard-footnote">
                {user.method === "jwt"
                  ? "Logging out removes the JWT token from browser storage."
                  : "Logging out destroys the server-side session."}
              </p>
            </div>
          )}

          <div className="card-footer">
            <span>
              <Icon name="lock" size={13} />
              Built for learning
            </span>

            <span>AUTHLAB · 01</span>
          </div>
        </section>
      </section>

      <footer className="page-footer">
        <span>
          AUTHLAB <span className="footer-separator">/</span>{" "}
          AUTHENTICATION PLAYGROUND
        </span>

        <span>React + Node.js + MongoDB</span>
      </footer>
    </main>
  );
}

export default App;
