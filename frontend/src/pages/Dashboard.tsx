

import LinkChecker from "../components/LinkChecker";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import {
  ShieldCheck,
  LayoutDashboard,
  Globe,
  ScanLine,
  History,
  FileText,
  Settings,
  LogOut,
  Sun,
  Moon,
  Menu,
  X,
  Bell,
  ChevronDown,
  ChevronRight,
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  Activity,
  ArrowUpRight,
  Clock3,
  CircleHelp,
  LoaderCircle,
  Zap,
  Link2
} from "lucide-react";

import { useAuth } from "../context/authcontext";
import "./dashboard.css";


type Severity = "Critical" | "High" | "Medium" | "Low";

type Vulnerability = {
  id: number;
  title: string;
  severity: Severity;
  description: string;
  url: string;
  recommendation: string;
};

type ScanResult = {
  url: string;
  final_url: string;
  http_status: number;
  https: boolean;
  findings_count: number;
  findings: {
    title: string;
    severity: "Critical" | "High" | "Medium" | "Low";
    description: string;
    recommendation: string;
  }[];
  note: string;
};
type ScanHistoryItem = {
  url: string;
  date: string;
  issues: number;
  status: string;
  score: number;
  criticalIssues: number;
  highIssues: number;
  mediumIssues: number;
  lowIssues: number;
};


const initialVulnerabilities: Vulnerability[] = [
  {
    id: 1,
    title: "Missing Content Security Policy",
    severity: "Critical",
    description:
      "The website does not appear to define a Content-Security-Policy header.",
    url: "https://example.com",
    recommendation:
      "Configure a Content-Security-Policy header to help prevent cross-site scripting attacks."
  },
  {
    id: 2,
    title: "Missing HTTP Strict Transport Security",
    severity: "High",
    description:
      "The Strict-Transport-Security response header was not detected.",
    url: "https://example.com",
    recommendation:
      "Enable HSTS with an appropriate max-age value and review subdomain coverage."
  },
  {
    id: 3,
    title: "Missing X-Content-Type-Options",
    severity: "Medium",
    description:
      "The response does not include the nosniff content-type protection header.",
    url: "https://example.com",
    recommendation:
      "Add X-Content-Type-Options: nosniff to HTTP responses."
  },
  {
    id: 4,
    title: "Server Information Disclosure",
    severity: "Low",
    description:
      "The response may disclose server technology information.",
    url: "https://example.com",
    recommendation:
      "Review server response headers and remove unnecessary version information."
  }
];

const severityClass = (severity: Severity) =>
  `severity-${severity.toLowerCase()}`;

export default function Dashboard() {
  const { user, logout } = useAuth();

  const [darkMode, setDarkMode] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebar, setMobileSidebar] = useState(false);
  const [activePage, setActivePage] = useState("Dashboard");
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [websiteUrl, setWebsiteUrl] = useState("");
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [scanMessage, setScanMessage] = useState("");
  const [scanComplete, setScanComplete] = useState(false);

  const [expandedVulnerability, setExpandedVulnerability] =
    useState<number | null>(null);

  const [severityFilter, setSeverityFilter] = useState("All");

   
  const [vulnerabilities, setVulnerabilities] = useState<Vulnerability[]>(() => {
  try {
    const saved = localStorage.getItem("webguard_vulnerabilities");
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
});
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [scanHistory, setScanHistory] = useState<ScanHistoryItem[]>(() => {
  try {
    const saved = localStorage.getItem("webguard_scan_history");
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
});

useEffect(() => {
  localStorage.setItem(
    "webguard_scan_history",
    JSON.stringify(scanHistory)
  );
}, [scanHistory]);
useEffect(() => {
  localStorage.setItem(
    "webguard_vulnerabilities",
    JSON.stringify(vulnerabilities)
  );
}, [vulnerabilities]);

  const filteredVulnerabilities =
    severityFilter === "All"
      ? vulnerabilities
      : vulnerabilities.filter(
          (item) => item.severity === severityFilter
        );
        // Dashboard statistics
const severityTotals = scanHistory.reduce(
  (totals, scan) => ({
    critical: totals.critical + (scan.criticalIssues || 0),
    high: totals.high + (scan.highIssues || 0),
    medium: totals.medium + (scan.mediumIssues || 0),
    low: totals.low + (scan.lowIssues || 0),
  }),
  { critical: 0, high: 0, medium: 0, low: 0 }
);

const totalFindings =
  severityTotals.critical +
  severityTotals.high +
  severityTotals.medium +
  severityTotals.low;

const recentScores = [...scanHistory]
  .reverse()
  .slice(-7);
const totalScans = scanHistory.length;

const websitesScanned = new Set(
  scanHistory.map((scan) => {
    try {
      return new URL(scan.url).hostname;
    } catch {
      return scan.url;
    }
  })
).size;

const criticalIssues = scanHistory.reduce(
  (total, scan) => total + scan.criticalIssues,
  0
);

const securityScore =
  totalScans === 0
    ? 0
    : Math.round(
        scanHistory.reduce(
          (total, scan) => total + scan.score,
          0
        ) / totalScans
      );

  const firstName =
    user?.name?.trim()?.split(" ")[0] || "User";

  const navigation = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Scan Website", icon: ScanLine },
    { name: "Link Checker", icon: Link2 },
    { name: "Scan History", icon: History },
    { name: "Vulnerabilities", icon: ShieldAlert },
    { name: "Reports", icon: FileText }
  ];

  const bottomNavigation = [
    { name: "Settings", icon: Settings },
    { name: "Help & Support", icon: CircleHelp }
  ];





  async function handleLogout() {
    try {
      await logout();
    } finally {
      window.location.replace("/login");
    }
  }

async function startScan(
 
  event: FormEvent<HTMLFormElement>
) {
  event.preventDefault();

  let normalizedUrl = websiteUrl.trim();

  if (!normalizedUrl) {
    setScanMessage("Please enter a website URL.");
    return;
  }

  if (!/^https?:\/\//i.test(normalizedUrl)) {
    normalizedUrl = `https://${normalizedUrl}`;
  }

  try {
    const parsedUrl = new URL(normalizedUrl);

    if (
      !["http:", "https:"].includes(parsedUrl.protocol) ||
      !parsedUrl.hostname.includes(".") ||
      parsedUrl.username ||
      parsedUrl.password
    ) {
      setScanMessage("Please enter a valid website URL.");
      return;
    }
  } catch {
    setScanMessage("Please enter a valid website URL.");
    return;
  }

  const token =
    localStorage.getItem("access_token") ||
    sessionStorage.getItem("access_token");

  if (!token) {
    setScanMessage("Your session has expired. Please log in again.");
    return;
  }

  setWebsiteUrl(normalizedUrl);
  setScanning(true);
  setProgress(20);
  setScanComplete(false);
  setScanMessage("Connecting to the website...");
  setActivePage("Scan Website");

  try {
    setProgress(50);
    setScanMessage("Checking security configuration...");

    const response = await fetch("/api/scan", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ url: normalizedUrl }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data.detail || data.message || `Scan failed (${response.status}).`
      );
    }

    const result = data as ScanResult;

    const findingsArray = Array.isArray(result.findings) ? result.findings : [];
    const findingsCount = result.findings_count ?? findingsArray.length;
    const targetUrl = result.final_url || result.url || normalizedUrl;
    const isHttps =
      typeof result.https === "boolean"
        ? result.https
        : targetUrl.startsWith("https://");
    const httpStatus = result.http_status ?? 200;

    const score =
      typeof (result as any).score === "number"
        ? (result as any).score
        : Math.max(
            0,
            100 -
              findingsArray.reduce((total, finding) => {
                const deductions: Record<string, number> = {
                  Critical: 25,
                  High: 15,
                  Medium: 8,
                  Low: 3,
                };
                return total + (deductions[finding.severity] ?? 0);
              }, 0)
          );

    const mappedFindings: Vulnerability[] = findingsArray.map(
      (finding, index) => ({
        id: index + 1,
        title: finding.title,
        severity: finding.severity,
        description: finding.description,
        url: targetUrl,
        recommendation: finding.recommendation,
      })
    );

    setProgress(100);
    setScanResult({
      ...result,
      final_url: targetUrl,
      http_status: httpStatus,
      https: isHttps,
      findings_count: findingsCount,
      findings: findingsArray,
    });
    setVulnerabilities(mappedFindings);
    setSeverityFilter("All");
    setExpandedVulnerability(null);

    setScanHistory((previous) => [
      {
        url: targetUrl,
        date: new Date().toLocaleString("en-IN"),
        issues: findingsCount,
        status: "Completed",
        score: score,
        criticalIssues: findingsArray.filter((f) => f.severity === "Critical").length,
        highIssues: findingsArray.filter((f) => f.severity === "High").length,
        mediumIssues: findingsArray.filter((f) => f.severity === "Medium").length,
        lowIssues: findingsArray.filter((f) => f.severity === "Low").length,
      },
      ...previous,
    ]);

    setScanMessage(
      `Scan completed. ${findingsCount} security configuration finding(s) detected.`
    );
    setScanComplete(true);

 
  } catch (error) {
    setScanComplete(false);
    setScanMessage(
      error instanceof Error
        ? error.message
        : "An unexpected error occurred while scanning."
    );
  } finally {
    setScanning(false);
  }
}
  function selectPage(page: string) {
    setActivePage(page);
    setMobileSidebar(false);

    const target = document.getElementById(
      page === "Dashboard"
        ? "dashboard-home"
        : page === "Scan Website"
        ? "website-scanner"
        : page === "Link Checker"
        ? "link-checker"
        : page === "Vulnerabilities"
        ? "vulnerability-section"
        : page === "Scan History"
        ? "scan-history"
        : page === "Reports"
        ? "vulnerability-section"
        : page === "Settings"
        ? "settings-section"
        : page === "Help & Support"
        ? "help-section"
        : "dashboard-home"
    );

    target?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <div className={`wg-dashboard ${darkMode ? "wg-dark" : ""}`}>

      {/* SIDEBAR */}

      <aside
        className={`wg-sidebar ${
          sidebarCollapsed ? "wg-sidebar-collapsed" : ""
        } ${mobileSidebar ? "wg-mobile-open" : ""}`}
      >
        <div className="wg-brand">
          <div className="wg-brand-icon">
            <ShieldCheck size={25} />
          </div>

          {!sidebarCollapsed && (
            <div className="wg-brand-text">
              <strong>WebGuard</strong>
              <span>Security Scanner</span>
            </div>
          )}

          <button
            className="wg-mobile-close"
            onClick={() => setMobileSidebar(false)}
            aria-label="Close sidebar"
          >
            <X size={19} />
          </button>
        </div>

        <div className="wg-sidebar-label">
          {!sidebarCollapsed && "WORKSPACE"}
        </div>

        <nav className="wg-navigation">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`wg-nav-item ${
                  activePage === item.name ? "active" : ""
                }`}
                onClick={() => selectPage(item.name)}
                title={sidebarCollapsed ? item.name : undefined}
              >
                <Icon size={19} />
                {!sidebarCollapsed && <span>{item.name}</span>}
              </button>
            );
          })}
        </nav>

        <div className="wg-sidebar-bottom">
          <div className="wg-sidebar-label">
            {!sidebarCollapsed && "PREFERENCES"}
          </div>

          {bottomNavigation.map((item) => {
  const Icon = item.icon;
  const isSettings = item.name === "Settings";

  return (
    <div key={item.name}>
      <button
        className={`wg-nav-item ${
          isSettings && settingsOpen ? "active" : ""
        }`}
        onClick={() => {
          if (isSettings) {
            setSettingsOpen((prev) => !prev);
          } else {
            selectPage(item.name);
          }
        }}
        title={sidebarCollapsed ? item.name : undefined}
      >
        <Icon size={19} />
        {!sidebarCollapsed && <span>{item.name}</span>}
      </button>

      {isSettings && settingsOpen && !sidebarCollapsed && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "4px",
            padding: "4px 8px 6px 32px",
          }}
        >
          <button
            type="button"
            className="wg-nav-item"
            style={{ minHeight: "34px", fontSize: "12px" }}
            onClick={() => setDarkMode((prev) => !prev)}
          >
            {darkMode ? <Sun size={15} /> : <Moon size={15} />}
            <span>{darkMode ? "Light Mode" : "Dark Mode"}</span>
          </button>

          <button
            type="button"
            className="wg-nav-item"
            style={{ minHeight: "34px", fontSize: "12px" }}
            onClick={() => {
              setScanHistory([]);
              setVulnerabilities([]);
              localStorage.removeItem("webguard_scan_history");
            }}
          >
            <span>Clear Scan History</span>
          </button>
        </div>
      )}
    </div>
  );
})}

          <div className="wg-sidebar-profile">
            <div className="wg-avatar">
              {firstName.charAt(0).toUpperCase()}
            </div>

            {!sidebarCollapsed && (
              <div className="wg-profile-info">
                <strong>{user?.name || "WebGuard User"}</strong>
                <span>{user?.email || "Account"}</span>
              </div>
            )}

            {!sidebarCollapsed && (
              <button
                className="wg-logout-icon"
                onClick={handleLogout}
                title="Sign out"
              >
                <LogOut size={17} />
              </button>
            )}
          </div>
        </div>
      </aside>

      {mobileSidebar && (
        <div
          className="wg-sidebar-overlay"
          onClick={() => setMobileSidebar(false)}
        />
      )}

      {/* MAIN AREA */}

      <main
        className={`wg-main ${
          sidebarCollapsed ? "wg-main-expanded" : ""
        }`}
      >

        {/* TOP HEADER */}

        <header className="wg-topbar">
          <div className="wg-topbar-left">
            <button
              className="wg-icon-button wg-menu-button"
              onClick={() => {
                if (window.innerWidth <= 760) {
                  setMobileSidebar(true);
                } else {
                  setSidebarCollapsed(!sidebarCollapsed);
                }
              }}
              aria-label="Toggle sidebar"
            >
              <Menu size={20} />
            </button>

            <div className="wg-breadcrumb">
              <span>Workspace</span>
              <ChevronRight size={15} />
              <strong>{activePage}</strong>
            </div>
          </div>

          <div className="wg-topbar-actions">
            <button
              className="wg-icon-button"
              onClick={() => setDarkMode(!darkMode)}
              title={darkMode ? "Light mode" : "Dark mode"}
            >
              {darkMode ? <Sun size={19} /> : <Moon size={19} />}
            </button>

            <button className="wg-icon-button" title="Notifications">
              <Bell size={19} />
              <span className="wg-notification-dot" />
            </button>

            <div className="wg-topbar-user">
              <div className="wg-avatar wg-avatar-small">
                {firstName.charAt(0).toUpperCase()}
              </div>
              <span>{firstName}</span>
              <ChevronDown size={15} />
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}

        <div className="wg-content" id="dashboard-home">

          {/* WELCOME */}

          <section className="wg-welcome">
            <div>
              <div className="wg-eyebrow">
                <span className="wg-live-dot" />
                SECURITY WORKSPACE
              </div>

              <h1>
                Welcome back, {firstName} <span>👋</span>
              </h1>

              <p>
                Monitor your website security and identify potential
                vulnerabilities from one place.
              </p>
            </div>

            <div className="wg-date-label">
              <Clock3 size={16} />
              <span>{new Date().toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric"
              })}</span>
            </div>
          </section>

          {/* STATISTICS */}

          <section className="wg-stat-grid">

            <div className="wg-stat-card">
              <div className="wg-stat-top">
                <span>Total scans</span>
                <div className="wg-stat-icon blue">
                  <ScanLine size={20} />
                </div>
              </div>
              <h2>{totalScans}</h2>
              <div className="wg-stat-note">
                <ArrowUpRight size={15} />
                <span>Live scan metrics</span>
              </div>
            </div>

            <div className="wg-stat-card">
              <div className="wg-stat-top">
                <span>Security score</span>
                <div className="wg-stat-icon green">
                  <ShieldCheck size={20} />
                </div>
              </div>
              <h2>
  {totalScans === 0 ? "—" : securityScore}
  <span className="wg-stat-unit">/100</span>
</h2>
              <div className="wg-stat-note positive">
  <CheckCircle2 size={15} />
  <span>
    {totalScans === 0
      ? "No scans yet"
      : securityScore >= 80
      ? "Good security level"
      : securityScore >= 50
      ? "Moderate security level"
      : "Needs immediate attention"}
  </span>
</div>
            </div>

            <div className="wg-stat-card">
              <div className="wg-stat-top">
                <span>Critical issues</span>
                <div className="wg-stat-icon red">
                  <AlertTriangle size={20} />
                </div>
              </div>
              <h2>{criticalIssues.toString().padStart(2, "0")}</h2>
              <div className="wg-stat-note negative">
                <ArrowUpRight size={15} />
                <span>
  {criticalIssues > 0 ? "Requires attention" : "No critical issues"}
</span>
              </div>
            </div>

            <div className="wg-stat-card">
              <div className="wg-stat-top">
                <span>Websites scanned</span>
                <div className="wg-stat-icon purple">
                  <Globe size={20} />
                </div>
              </div>
              <h2>{websitesScanned.toString().padStart(2, "0")}</h2>
              <div className="wg-stat-note">
                <Activity size={15} />
                <span>Completed security scans</span>
              </div>
            </div>

          </section>

          {/* SCANNER */}

          <section className="wg-scanner-card" id="website-scanner">
            <div className="wg-scanner-heading">
              <div className="wg-scanner-title-icon">
                <ShieldCheck size={23} />
              </div>

              <div>
                <h2>Scan your website</h2>
                <p>
                  Enter a website URL to check its security configuration.
                </p>
              </div>

              <span className="wg-scanner-badge">
                <Zap size={13} />
                QUICK SCAN
              </span>
            </div>

            <form className="wg-scanner-form" onSubmit={startScan}>
              <div className="wg-url-input">
                <Globe size={19} />
                <input
                  type="text"
                  placeholder="Enter website URL (e.g. https://example.com)"
                  value={websiteUrl}
                  onChange={(event) => {
                    setWebsiteUrl(event.target.value);
                    setScanMessage("");
                    setScanComplete(false);
                  }}
                  disabled={scanning}
                />
              </div>

              <button
                type="submit"
                className="wg-scan-button"
                disabled={scanning}
              >
                {scanning ? (
                  <>
                    <LoaderCircle className="wg-spinning" size={18} />
                    Scanning...
                  </>
                ) : (
                  <>
                    <ScanLine size={18} />
                    Start scan
                  </>
                )}
              </button>
            </form>

            {scanning && (
              <div className="wg-progress-area">
                <div className="wg-progress-heading">
                  <span>{scanMessage}</span>
                  <strong>{progress}%</strong>
                </div>

                <div className="wg-progress-track">
                  <div
                    className="wg-progress-fill"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}
            {scanComplete && (
  <div className="wg-scan-message success">
    <CheckCircle2 size={17} />
    <span>{scanMessage}</span>

    {scanResult && (
      <span>
        {" "}HTTP {scanResult.http_status} ·{" "}
        {scanResult.https ? "HTTPS enabled" : "HTTP only"}
      </span>
    )}
  </div>
)}



            {scanMessage && !scanning && !scanComplete && (
              <div className="wg-scan-message error">
                <AlertTriangle size={16} />
                {scanMessage}
              </div>
            )}
          </section>
          {/* SUSPICIOUS LINK CHECKER */}
          <div id= "link-checker">
<LinkChecker
  onCheckComplete={(result) => {
    const criticalCount =
      result.risk === "High Risk" ? 1 : 0;

    setScanHistory((previous) => [
      {
        url: result.url,
        date: new Date().toLocaleString("en-IN"),
        issues: result.reasons.length,
        status: "Completed",
        score: Math.max(0, 100 - result.score),
        criticalIssues: criticalCount,
        highIssues:
          result.risk === "High Risk" ||
          result.risk === "Suspicious"
            ? result.reasons.length
            : 0,
        mediumIssues: 0,
        lowIssues:
          result.risk === "Low Risk"
            ? result.reasons.length
            : 0,
      },
      ...previous,
    ]);
  }}
/>
</div>

          {/* ANALYTICS */}

          <section className="wg-analytics-grid">

            <div className="wg-panel wg-chart-panel">
              <div className="wg-panel-heading">
                <div>
                  <h2>Security overview</h2>
                  <p>Illustrative score trend</p>
                </div>

                <button className="wg-period-button">
                  Last 7 days <ChevronDown size={14} />
                </button>
              </div>

              <div className="wg-chart-legend">
                <span><i className="legend-blue" /> Security score</span>
                <span className="wg-chart-muted">Score / 100</span>
              </div>

              <div className="wg-line-chart">
                <div className="wg-chart-y-labels">
                  <span>100</span>
                  <span>75</span>
                  <span>50</span>
                  <span>25</span>
                  <span>0</span>
                </div>

                <svg
                  viewBox="0 0 600 210"
                  preserveAspectRatio="none"
                  role="img"
                  aria-label="Illustrative security score trend"
                >
                  {[10, 55, 100, 145, 190].map((y) => (
                    <line
                      key={y}
                      x1="0"
                      y1={y}
                      x2="600"
                      y2={y}
                      className="wg-grid-line"
                    />
                  ))}

                  <defs>
                    <linearGradient
                      id="wg-chart-gradient"
                      x1="0"
                      x2="0"
                      y1="0"
                      y2="1"
                    >
                      <stop offset="0%" stopColor="#586fe8" stopOpacity=".22" />
                      <stop offset="100%" stopColor="#586fe8" stopOpacity="0" />
                    </linearGradient>
                  </defs>

                  <path
                    d="M 0 110 L 100 90 L 200 100 L 300 65 L 400 75 L 500 45 L 600 30 L 600 190 L 0 190 Z"
                    fill="url(#wg-chart-gradient)"
                  />

                  <path
                    d="M 0 110 L 100 90 L 200 100 L 300 65 L 400 75 L 500 45 L 600 30"
                    className="wg-chart-line"
                  />

                  {[
                    [0,110],[100,90],[200,100],[300,65],
                    [400,75],[500,45],[600,30]
                  ].map(([x,y]) => (
                    <circle
                      key={`${x}-${y}`}
                      cx={x}
                      cy={y}
                      r="4"
                      className="wg-chart-point"
                    />
                  ))}
                </svg>
              </div>

              <div className="wg-chart-x-labels">
                <span>Mon</span>
                <span>Tue</span>
                <span>Wed</span>
                <span>Thu</span>
                <span>Fri</span>
                <span>Sat</span>
                <span>Sun</span>
              </div>
            </div>

            <div className="wg-panel wg-breakdown-panel">
              <div className="wg-panel-heading">
                <div>
                  <h2>Vulnerability breakdown</h2>
                  <p>Illustrative findings by severity</p>
                </div>
              </div>

              <div className="wg-donut-area">
                <div className="wg-donut">
                  <div className="wg-donut-center">
                    <strong>{totalFindings}</strong>
                    <span>Findings</span>
                  </div>
                </div>
              </div>

              <div className="wg-severity-legend">
                <div><i className="dot-critical" /> Critical <strong>{severityTotals.critical}</strong></div>
                <div><i className="dot-high" /> High <strong>{severityTotals.high}</strong></div>
                <div><i className="dot-medium" /> Medium <strong>{severityTotals.medium}</strong></div>
                <div><i className="dot-low" /> Low <strong>{severityTotals.low}</strong></div>
              </div>
            </div>

          </section>

          {/* VULNERABILITIES */}

          <section
            className="wg-panel wg-vulnerability-panel"
            id="vulnerability-section"
          >
            <div className="wg-panel-heading wg-vulnerability-heading">
              <div>
                <h2>Recent vulnerabilities</h2>
                <p>Review findings and recommended actions</p>
              </div>

              <button
                className="wg-view-all"
                onClick={() => setActivePage("Vulnerabilities")}
              >
                View all <ArrowUpRight size={15} />
              </button>
            </div>

            <div className="wg-filter-row">
              {["All", "Critical", "High", "Medium", "Low"].map(
                (filter) => (
                  <button
                    key={filter}
                    className={
                      severityFilter === filter ? "active" : ""
                    }
                    onClick={() => setSeverityFilter(filter)}
                  >
                    {filter}
                  </button>
                )
              )}
            </div>

            <div className="wg-vulnerability-list">
              {filteredVulnerabilities.map((item) => {
                const expanded = expandedVulnerability === item.id;

                return (
                  <div
                    key={item.id}
                    className={`wg-vulnerability-item ${
                      expanded ? "expanded" : ""
                    }`}
                  >
                    <button
                      className="wg-vulnerability-main"
                      onClick={() =>
                        setExpandedVulnerability(
                          expanded ? null : item.id
                        )
                      }
                    >
                      <div className={`wg-vuln-icon ${severityClass(item.severity)}`}>
                        <AlertTriangle size={18} />
                      </div>

                      <div className="wg-vuln-description">
                        <strong>{item.title}</strong>
                        <span>{item.url}</span>
                      </div>

                      <span className={`wg-severity-badge ${severityClass(item.severity)}`}>
                        {item.severity}
                      </span>

                      <ChevronDown
                        size={18}
                        className={`wg-vuln-chevron ${
                          expanded ? "rotated" : ""
                        }`}
                      />
                    </button>

                    {expanded && (
                      <div className="wg-vuln-details">
                        <div>
                          <strong>Description</strong>
                          <p>{item.description}</p>
                        </div>

                        <div>
                          <strong>Recommended action</strong>
                          <p>{item.recommendation}</p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {filteredVulnerabilities.length === 0 && (
                <div className="wg-empty-state">
                  No vulnerabilities found in this category.
                </div>
              )}
            </div>
          </section>

          {/* RECENT SCANS */}

          <section className="wg-panel wg-history-panel" id="scan-history">
            <div className="wg-panel-heading">
              <div>
                <h2>Recent scan history</h2>
                <p>Your latest website security scans</p>
              </div>

              <button
                className="wg-view-all"
                onClick={() => setActivePage("Scan History")}
              >
                View history <ArrowUpRight size={15} />
              </button>
            </div>

            <div className="wg-table-wrapper">
              <table className="wg-scan-table">
                <thead>
                  <tr>
                    <th>Website</th>
                    <th>Scan date</th>
                    <th>Security score</th>
                    <th>Issues</th>
                    <th>Status</th>
                  </tr>
                </thead>


                <tbody>
  {scanHistory.length === 0 ? (
    <tr>
      <td colSpan={5}>
        No scans performed in this session yet.
      </td>
    </tr>
  ) : (
    scanHistory.map((scan, index) => (
      <tr key={`${scan.url}-${index}`}>
        <td>
          <div className="wg-table-website">
            <Globe size={16} />
            {scan.url}
          </div>
        </td>
        <td>{scan.date}</td>
        <td>{scan.score ?? "—"}/100</td>
        <td>{scan.issues}</td>
        <td>
          <span className="wg-status-completed">
            <CheckCircle2 size={13} />
            {scan.status}
          </span>
        </td>
      </tr>
    ))
  )}
</tbody>
</table>


            </div>
          </section>

          {/* FOOTER */}
          

          <footer className="wg-dashboard-footer">
            <span>© 2026 WebGuard. Website Security Scanner.</span>
            <span>Secure your digital presence.</span>
          </footer>

        </div>
      </main>
    </div>
  );
}
