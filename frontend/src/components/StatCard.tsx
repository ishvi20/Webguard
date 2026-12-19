import React from "react";

interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
}

export const StatCard: React.FC<StatCardProps> = ({ label, value, subtext }) => {
  return (
    <div style={{ background: "#fff", padding: "16px", borderRadius: "8px", boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
      <div style={{ fontSize: "0.85rem", color: "#6b7280" }}>{label}</div>
      <div style={{ fontSize: "1.6rem", fontWeight: 700, marginTop: "4px" }}>{value}</div>
      {subtext && <div style={{ fontSize: "0.75rem", color: "#9ca3af", marginTop: "4px" }}>{subtext}</div>}
    </div>
  );
};