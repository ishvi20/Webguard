
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "../context/authcontext";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);

    try {
      await login({
        email: normalizedEmail,
        password,
        rememberMe,
      });

      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Login failed. Please check your credentials."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <div className="login-background login-glow-one" />
      <div className="login-background login-glow-two" />

      <div className="login-container">

        {/* BRAND HEADER */}

        <Link to="/login" className="login-brand">
          <div className="login-brand-icon">
            <ShieldCheck size={27} strokeWidth={2.2} />
          </div>

          <div className="login-brand-text">
            <h2>WebGuard</h2>
            <p>Website Security Scanner</p>
          </div>
        </Link>

        {/* LOGIN CARD */}

        <section className="login-card">

          {/* HEADING */}

          <div className="login-heading">
            <div className="login-heading-icon">
              <ShieldCheck size={27} />
            </div>

            <h1>Welcome back</h1>

            <p>
              Sign in to your account and continue protecting
              websites with WebGuard.
            </p>
          </div>

          {/* LOGIN FORM */}

          <form onSubmit={handleSubmit} noValidate>

            {/* EMAIL */}

            <div className="login-field">
              <label htmlFor="login-email">
                Email address
              </label>

              <div className="login-input-wrapper">
                <Mail size={19} />

                <input
                  id="login-email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setError("");
                  }}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            {/* PASSWORD */}

            <div className="login-field">
              <div className="login-password-label">
                <label htmlFor="login-password">
                  Password
                </label>

                <Link to="/forgot-password">
                  Forgot password?
                </Link>
              </div>

              <div className="login-input-wrapper">
                <LockKeyhole size={19} />

                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError("");
                  }}
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="login-eye-button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </div>

            {/* REMEMBER ME */}

            <label className="login-remember">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(event) =>
                  setRememberMe(event.target.checked)
                }
              />

              <span>Keep me signed in</span>
            </label>

            {/* ERROR */}

            {error && (
              <div className="login-error" role="alert">
                <AlertCircle size={17} />
                <span>{error}</span>
              </div>
            )}

            {/* SUBMIT */}

            <button
              type="submit"
              className="login-submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="login-spinner" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign in to WebGuard
                  <ArrowRight size={19} />
                </>
              )}
            </button>

          </form>

          {/* SIGNUP LINK */}

          <div className="login-signup-link">
            <span>Don't have an account?</span>

            <Link to="/register">
              Create an account
            </Link>
          </div>

        </section>

        {/* FOOTER */}

        <div className="login-footer">
          <ShieldCheck size={16} />
          <span>Your account is protected by WebGuard security.</span>
        </div>

      </div>
    </main>
  );
}
