
import { useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  User,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  Circle,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "../context/authcontext";

export default function Signup() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Password requirements
  const requirements = useMemo(
    () => [
      {
        label: "At least 12 characters",
        met: password.length >= 12,
      },
      {
        label: "Uppercase letter",
        met: /[A-Z]/.test(password),
      },
      {
        label: "Lowercase letter",
        met: /[a-z]/.test(password),
      },
      {
        label: "At least one number",
        met: /\d/.test(password),
      },
      {
        label: "Special character",
        met: /[^A-Za-z0-9]/.test(password),
      },
    ],
    [password]
  );

  const strengthScore = requirements.filter(
    (item) => item.met
  ).length;

  const strengthLabel =
    strengthScore <= 2
      ? "Weak"
      : strengthScore <= 4
      ? "Medium"
      : "Strong";

  const passwordsMatch =
    confirmPassword.length > 0 &&
    password === confirmPassword;

  const isPasswordValid = strengthScore === 5;

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setError("");

    const trimmedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (trimmedName.length < 2) {
      setError("Please enter your full name.");
      return;
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    ) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!isPasswordValid) {
      setError(
        "Please fulfil all password requirements before continuing."
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await register({
        name: trimmedName,
        email: normalizedEmail,
        password,
      });

      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="signup-page">

      <div className="signup-background signup-glow-one" />
      <div className="signup-background signup-glow-two" />

      <div className="signup-container">

        {/* BRAND HEADER */}

        <Link to="/login" className="signup-brand">
          <div className="signup-brand-icon">
            <ShieldCheck size={27} strokeWidth={2.2} />
          </div>

          <div className="signup-brand-text">
            <h2>WebGuard</h2>
            <p>Website Security Scanner</p>
          </div>
        </Link>

        {/* SIGNUP CARD */}

        <section className="signup-card">

          {/* CARD HEADING */}

          <div className="signup-heading">
            <div className="signup-heading-icon">
              <User size={24} />
            </div>

            <h1>Create your account</h1>

            <p>
              Join WebGuard and start identifying potential
              website security vulnerabilities.
            </p>
          </div>

          {/* SIGNUP FORM */}

          <form onSubmit={handleSubmit} noValidate>

            {/* FULL NAME */}

            <div className="signup-field">
              <label htmlFor="signup-name">
                Full name
              </label>

              <div className="signup-input-wrapper">
                <User size={19} />

                <input
                  id="signup-name"
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    setError("");
                  }}
                  autoComplete="name"
                  required
                />
              </div>
            </div>

            {/* EMAIL */}

            <div className="signup-field">
              <label htmlFor="signup-email">
                Email address
              </label>

              <div className="signup-input-wrapper">
                <Mail size={19} />

                <input
                  id="signup-email"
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

            <div className="signup-field">
              <label htmlFor="signup-password">
                Password
              </label>

              <div className="signup-input-wrapper">
                <LockKeyhole size={19} />

                <input
                  id="signup-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a strong password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError("");
                  }}
                  autoComplete="new-password"
                  required
                />

                <button
                  type="button"
                  className="signup-eye-button"
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
                  }
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>

              {/* PASSWORD STRENGTH:
                  Only appears after the user starts typing. */}

              {password.length > 0 && (
                <div className="signup-strength">

                  <div className="signup-strength-top">
                    <span>Password strength</span>

                    <strong
                      className={`strength-${strengthLabel.toLowerCase()}`}
                    >
                      {strengthLabel}
                    </strong>
                  </div>

                  <div className="signup-strength-bars">
                    {[1, 2, 3, 4, 5].map((level) => (
                      <div
                        key={level}
                        className={
                          level <= strengthScore
                            ? `strength-bar-filled strength-${strengthLabel.toLowerCase()}`
                            : "strength-bar-empty"
                        }
                      />
                    ))}
                  </div>

                  <div className="signup-requirements">
                    {requirements.map((item) => (
                      <div
                        key={item.label}
                        className={
                          item.met
                            ? "signup-requirement requirement-met"
                            : "signup-requirement"
                        }
                      >
                        {item.met ? (
                          <CheckCircle2 size={14} />
                        ) : (
                          <Circle size={14} />
                        )}

                        <span>{item.label}</span>
                      </div>
                    ))}
                  </div>

                </div>
              )}
            </div>

            {/* CONFIRM PASSWORD */}

            <div className="signup-field">
              <label htmlFor="signup-confirm-password">
                Confirm password
              </label>

              <div className="signup-input-wrapper">
                <LockKeyhole size={19} />

                <input
                  id="signup-confirm-password"
                  type={
                    showConfirmPassword ? "text" : "password"
                  }
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value);
                    setError("");
                  }}
                  autoComplete="new-password"
                  required
                />

                <button
                  type="button"
                  className="signup-eye-button"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>

              {confirmPassword.length > 0 && (
                <div
                  className={
                    passwordsMatch
                      ? "signup-match signup-match-success"
                      : "signup-match signup-match-error"
                  }
                >
                  {passwordsMatch ? (
                    <CheckCircle2 size={15} />
                  ) : (
                    <AlertCircle size={15} />
                  )}

                  <span>
                    {passwordsMatch
                      ? "Passwords match"
                      : "Passwords do not match"}
                  </span>
                </div>
              )}
            </div>

            {/* ERROR MESSAGE */}

            {error && (
              <div className="signup-error" role="alert">
                <AlertCircle size={17} />
                <span>{error}</span>
              </div>
            )}

            {/* CREATE ACCOUNT BUTTON */}

            <button
              type="submit"
              className="signup-submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="signup-spinner" />
                  Creating account...
                </>
              ) : (
                <>
                  Create account
                  <ArrowRight size={18} />
                </>
              )}
            </button>

          </form>

          {/* LOGIN LINK */}

          <div className="signup-login-link">
            <span>Already have an account?</span>

            <Link to="/login">
              Sign in
            </Link>
          </div>

        </section>

        {/* SECURITY FOOTER */}

        <div className="signup-footer">
          <ShieldCheck size={16} />
          <span>Your account is protected by WebGuard security.</span>
        </div>

      </div>
    </main>
  );
}
