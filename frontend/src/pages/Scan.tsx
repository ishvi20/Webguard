import React, { useState } from "react";
import { runSecurityAudit, type AuditResponse } from "../services/api";
import { StatCard } from "../components/StatCard";
import { VulnerabilityCard } from "../components/VulnerabilityCard";

export const Scan: React.FC = () => {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AuditResponse | null>(null);

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await runSecurityAudit(url);
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to scan website.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReport = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `webguard-report-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
  };

  const passedCount = result?.findings.filter((f) => f.status === "pass").length ?? 0;
  const issueCount = result?.findings.filter((f) => f.status === "fail").length ?? 0;

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto", padding: "24px" }}>
      <h1>Website Security Scanner</h1>
      <p>Check SSL/TLS certificates, security headers (CSP, HSTS), and cookie flags in one scan.</p>

      <form onSubmit={handleScan} style={{ display: "flex", gap: "8px", marginBottom: "20px" }}>
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.com"
          style={{ flex: 1, padding: "10px 12px", borderRadius: "6px", border: "1px solid #d1d5db" }}
        />
        <button
          type="submit"
          disabled={loading}
          style={{
            padding: "10px 20px",
            borderRadius: "6px",
            background: "#2563eb",
            color: "#fff",
            border: "none",
            cursor: "pointer",
          }}
        >
          {loading ? "Scanning..." : "Scan Website"}
        </button>
      </form>

      {error && <div style={{ color: "#dc2626", marginBottom: "16px" }}>{error}</div>}

      {result && (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px", marginBottom: "20px" }}>
            <StatCard label="Security Score" value={`${result.score}/100`} subtext={result.target_url} />
            <StatCard label="Checks Passed" value={passedCount} />
            <StatCard label="Issues Found" value={issueCount} />
          </div>

          <button
            onClick={handleDownloadReport}
            style={{
              marginBottom: "16px",
              padding: "8px 14px",
              borderRadius: "6px",
              border: "1px solid #2563eb",
              background: "#fff",
              color: "#2563eb",
              cursor: "pointer",
            }}
          >
            Download Security Report (JSON)
          </button>

          <h2>Detailed Findings &amp; Recommendations</h2>
          {result.findings.map((finding, idx) => (
            <VulnerabilityCard key={idx} finding={finding} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Scan;