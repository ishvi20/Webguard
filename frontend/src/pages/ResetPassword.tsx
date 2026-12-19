import { useMemo, useState } from "react";
import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import {
  ShieldCheck,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowLeft,
} from "lucide-react";

import { authService } from "../services/auth";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const validPassword = useMemo(() => {
    return (
      password.length >= 12 &&
      /[A-Z]/.test(password) &&
      /[a-z]/.test(password) &&
      /[0-9]/.test(password) &&
      /[^A-Za-z0-9]/.test(password)
    );
  }, [password]);

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");

    if (!token) {
      setError("Invalid or missing reset link.");
      return;
    }

    if (!validPassword) {
      setError("Please create a password satisfying all security requirements.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      await authService.resetPassword(token, password);

      setSuccess(true);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to reset password."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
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

        <div className="auth-card">

          <div className="auth-icon">
            <LockKeyhole size={27} />
          </div>

          <div className="auth-heading">
            <h1>
              {success ? "Password updated" : "Reset password"}
            </h1>

            <p>
              {success
                ? "Your password has been changed successfully."
                : "Create a new secure password for your account."}
            </p>
          </div>

          {success ? (
            <button
              className="auth-submit"
              onClick={() => navigate("/login")}
            >
              Go to login
            </button>
          ) : (
            <form onSubmit={handleSubmit}>

              <label htmlFor="new-password">
                New password
              </label>

              <div className="input-wrapper">
                <LockKeyhole size={19} />

                <input
                  id="new-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a new password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  maxLength={128}
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>

              <p className="password-hint">
                Minimum 12 characters, uppercase, lowercase,
                number and special character.
              </p>

              <label htmlFor="confirm-new-password">
                Confirm new password
              </label>

              <div className="input-wrapper">
                <LockKeyhole size={19} />

                <input
                  id="confirm-new-password"
                  type={showConfirm ? "text" : "password"}
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowConfirm(!showConfirm)}
                  aria-label="Toggle confirmation visibility"
                >
                  {showConfirm ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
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
                {loading ? "Updating..." : "Update password"}
              </button>

            </form>
          )}

          <div className="auth-switch">
            <Link to="/login">
              <ArrowLeft size={15} />
              Back to login
            </Link>
          </div>

        </div>

      </div>
    </div>
  );
}