
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  Mail,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setSuccess(false);

    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        "/api/auth/forgot-password",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: normalizedEmail,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.detail ||
          data.message ||
          "Unable to process your request. Please try again."
        );
      }

      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-decoration decoration-one" />
      <div className="auth-decoration decoration-two" />

      <div className="auth-container">

        <Link to="/login" className="auth-brand">
          <span className="brand-icon">
            <ShieldCheck size={27} />
          </span>

          <span>
            <strong>WebGuard</strong>
            <small>Website Security Scanner</small>
          </span>
        </Link>

        <section className="auth-card">

          <div className="auth-icon">
            <Mail size={27} />
          </div>

          {!success ? (
            <>
              <div className="auth-heading">
                <h1>Forgot your password?</h1>
                <p>
                  Don't worry. Enter your registered email
                  address and we'll help you reset your password.
                </p>
              </div>

              <form onSubmit={handleSubmit} noValidate>

                <label htmlFor="forgot-email">
                  Email address
                </label>

                <div className="input-wrapper">
                  <Mail size={19} />

                  <input
                    id="forgot-email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>

                {error && (
                  <div className="auth-error" role="alert">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  className="auth-submit"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="button-spinner" />
                      Sending request...
                    </>
                  ) : (
                    <>
                      Send reset link
                      <ArrowRight size={17} />
                    </>
                  )}
                </button>

              </form>
            </>
          ) : (
            <div className="reset-success">
              <CheckCircle2
                size={42}
                className="success-icon"
              />

              <h1>Request submitted</h1>

              <p>
                If an account exists for this email address,
                password reset instructions will be sent to it.
                Please check your inbox.
              </p>

              <button
                type="button"
                className="auth-submit"
                onClick={() => {
                  setSuccess(false);
                  setEmail("");
                }}
              >
                Try another email
              </button>
            </div>
          )}

          <div className="auth-switch">
            <Link to="/login" className="back-to-login">
              <ArrowLeft size={16} />
              Back to login
            </Link>
          </div>

        </section>

        <div className="auth-footer">
          <ShieldCheck size={15} />
          Secure password recovery with WebGuard
        </div>

      </div>
    </main>
  );
}
