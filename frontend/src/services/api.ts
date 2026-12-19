export interface Finding {
  category: string;
  name: string;
  severity: "Critical" | "High" | "Medium" | "Low" | "Info";
  status: "pass" | "fail" | "error";
  detail: string;
  remediation: string;
}

export interface AuditResponse {
  target_url: string;
  score: number;
  findings: Finding[];
}

export async function runSecurityAudit(url: string): Promise<AuditResponse> {
  const response = await fetch(
    `/api/scan/audit?url=${encodeURIComponent(url.trim())}`
  );
  if (!response.ok) {
    throw new Error(`Scan failed with status ${response.status}`);
  }
  return response.json();
}