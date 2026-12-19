
import { useState } from "react";

type LinkCheckResult = {
  url: string;
  risk: "Low Risk" | "Suspicious" | "High Risk";
  score: number;
  reasons: string[];
  disclaimer: string;
};

type LinkCheckerProps = {
  onCheckComplete: (result: LinkCheckResult) => void;
};

export default function LinkChecker({ onCheckComplete }: LinkCheckerProps) {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<LinkCheckResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleCheck() {
    setError("");
    setResult(null);

    if (!url.trim()) {
      setError("Please enter a URL to check.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/check-link",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ url: url.trim() }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to check this link.");
      }

      const linkResult = data as LinkCheckResult;

setResult(linkResult);
onCheckComplete(linkResult);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not connect to the WebGuard backend."
      );
    } finally {
      setLoading(false);
    }
  }

  const riskColor =
    result?.risk === "High Risk"
      ? "#dc2626"
      : result?.risk === "Suspicious"
      ? "#d97706"
      : "#15803d";

  return (
    <div style={styles.container}>
      <h2>Suspicious Link Checker</h2>

      <p style={styles.description}>
        Check a URL for common phishing indicators and suspicious patterns.
      </p>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void handleCheck();
        }}
      >
        <label htmlFor="url-input" style={styles.label}>
          Website URL
        </label>

        <input
          id="url-input"
          type="text"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder="https://example.com"
          style={styles.input}
          maxLength={2048}
          required
        />

        <button type="submit" disabled={loading} style={styles.button}>
          {loading ? "Checking..." : "Check Link"}
        </button>
      </form>

      {error && (
        <p role="alert" style={styles.error}>
          {error}
        </p>
      )}

      {result && (
        <section aria-live="polite" style={styles.result}>
          <h3>
            Risk Level:{" "}
            <span style={{ color: riskColor }}>{result.risk}</span>
          </h3>

          <p>
            <strong>Risk score:</strong> {result.score}/100
          </p>

          <h4>Findings</h4>
          <ul>
            {result.reasons.map((reason, index) => (
              <li key={index}>{reason}</li>
            ))}
          </ul>

          <p style={styles.disclaimer}>{result.disclaimer}</p>
        </section>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    width: "100%",
    maxWidth: "none",
    boxSizing: "border-box",
    margin: "24px 0",
    padding: "24px",
    border: "1px solid #e5e7eb",
    borderRadius: "12px",
    background: "#ffffff",
    color: "#111827",
  },
 
  description: {
    color: "#6b7280",
    lineHeight: 1.6,
  },
  label: {
    display: "block",
    marginBottom: "8px",
    fontWeight: 600,
  },
  input: {
    boxSizing: "border-box",
    width: "100%",
    padding: "12px",
    border: "1px solid #d1d5db",
    borderRadius: "8px",
    marginBottom: "12px",
    fontSize: "16px",
  },
  button: {
    padding: "12px 20px",
    background: "#5865e8",
    color: "#ffffff",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: 600,
  },
  error: {
    marginTop: "16px",
    color: "#dc2626",
  },
  result: {
    marginTop: "24px",
    padding: "16px",
    border: "1px solid #e5e7eb",
    borderRadius: "8px",
    overflowWrap: "anywhere",
  },
  disclaimer: {
    marginTop: "16px",
    color: "#6b7280",
    fontSize: "13px",
    lineHeight: 1.5,
  },
};
