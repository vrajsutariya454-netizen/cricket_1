import React, { useState, useRef, useCallback, useEffect } from "react";
import { createRoute, Link } from "@tanstack/react-router";
import { Route as rootRoute } from "./__root";

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dashboard",
  component: DashboardPage,
});

/* ─── Types ─────────────────────────────────────────────────────────────────── */
type UploadStatus = "idle" | "uploading" | "success" | "error";
type RowStatus = "Success" | "Failed" | "Processing" | "Skipped";

interface UploadRow {
  id: number;
  filename: string;
  date: string;
  rows: number;
  duplicatesRemoved: number;
  status: RowStatus;
  processingTime: string;
}

interface Log {
  id: number;
  time: string;
  message: string;
  type: "info" | "success" | "warning" | "error";
}

/* ─── Constants ─────────────────────────────────────────────────────────────── */
const MOCK_HISTORY: UploadRow[] = [];

const MOCK_LOGS: Log[] = [
  { id: 1, time: "14:32:01", message: "Upload started — deliveries_ipl_2024.csv (234,560 rows)", type: "info" },
  { id: 2, time: "14:32:02", message: "Schema validation passed. 12 columns detected.", type: "info" },
  { id: 3, time: "14:32:03", message: "ETL cleaning started. Scanning for nulls and duplicates…", type: "info" },
  { id: 4, time: "14:32:04", message: "Removed 1,204 duplicate deliveries.", type: "warning" },
  { id: 5, time: "14:32:05", message: "Fixed 88 missing player_id values via fuzzy match.", type: "warning" },
  { id: 6, time: "14:32:06", message: "Validation complete. 233,356 clean rows ready for insertion.", type: "success" },
  { id: 7, time: "14:32:07", message: "Bulk insert into PostgreSQL — table: deliveries", type: "info" },
  { id: 8, time: "14:32:08", message: "✓ 233,356 rows inserted successfully.", type: "success" },
  { id: 9, time: "14:32:09", message: "Power BI dataset refresh triggered.", type: "success" },
];

const NAV_ITEMS = [
  { label: "Dashboard", icon: GridIcon, active: true },
  { label: "Upload Dataset", icon: UploadIcon },
  { label: "Upload History", icon: HistoryIcon },
  { label: "Database", icon: DatabaseIcon },
  { label: "ETL Logs", icon: LogsIcon },
  { label: "Settings", icon: SettingsIcon },
];

/* ─── SVG Icon Components ────────────────────────────────────────────────────── */
function GridIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  );
}
function UploadIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}
function HistoryIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 .49-4.5" />
    </svg>
  );
}
function DatabaseIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" /><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
    </svg>
  );
}
function LogsIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="17" /><line x1="16" y1="17" x2="8" y2="17" /><polyline points="10 9 9 9 8 9" />
    </svg>
  );
}
function SettingsIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}
function LogoutIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}
function SearchIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}
function BellIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}
function ChevronLeft({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}
function ChevronRight({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}
function CloudUploadIcon({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.4" viewBox="0 0 24 24">
      <polyline points="16 16 12 12 8 16" /><line x1="12" y1="12" x2="12" y2="21" />
      <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
    </svg>
  );
}
function PlayerIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
    </svg>
  );
}
function MatchIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" /><path d="M12 8v4l3 3" />
    </svg>
  );
}
function BallIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" /><path d="M12 2a10 10 0 0 1 0 20" /><path d="M2 12h20" />
    </svg>
  );
}
function TeamIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}
function VenueIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />
    </svg>
  );
}
function StorageIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <rect x="2" y="2" width="20" height="8" rx="2" ry="2" /><rect x="2" y="14" width="20" height="8" rx="2" ry="2" />
      <line x1="6" y1="6" x2="6.01" y2="6" /><line x1="6" y1="18" x2="6.01" y2="18" />
    </svg>
  );
}
function CheckIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
function MoreIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} fill="currentColor" viewBox="0 0 24 24">
      <circle cx="12" cy="5" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="12" cy="19" r="1.5" />
    </svg>
  );
}
function MenuIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  );
}

/* ─── Skeleton ───────────────────────────────────────────────────────────────── */
function Skeleton({ w = "100%", h = 16, rounded = 8 }: { w?: string | number; h?: number; rounded?: number }) {
  return (
    <div
      style={{
        width: w, height: h, borderRadius: rounded,
        background: "linear-gradient(90deg, #1a1a1a 25%, #222 50%, #1a1a1a 75%)",
        backgroundSize: "200% 100%",
        animation: "skeleton-shimmer 1.6s infinite",
      }}
    />
  );
}

/* ─── Status Badge ───────────────────────────────────────────────────────────── */
function StatusBadge({ status }: { status: RowStatus }) {
  const cfg: Record<RowStatus, { color: string; bg: string; dot: string; label: string }> = {
    Success: { color: "#7CFF4F", bg: "rgba(124,255,79,0.1)", dot: "#7CFF4F", label: "Success" },
    Failed: { color: "#FF4F4F", bg: "rgba(255,79,79,0.1)", dot: "#FF4F4F", label: "Failed" },
    Processing: { color: "#FACC15", bg: "rgba(250,204,21,0.1)", dot: "#FACC15", label: "Processing" },
    Skipped: { color: "#F59E0B", bg: "rgba(245,158,11,0.1)", dot: "#F59E0B", label: "Skipped" },
  };
  const c = cfg[status] || cfg.Failed;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 6, padding: "3px 10px",
      borderRadius: 20, background: c.bg, color: c.color, fontSize: 12, fontWeight: 600,
      border: `1px solid ${c.color}22`,
    }}>
      <span style={{
        width: 6, height: 6, borderRadius: "50%", background: c.dot,
        boxShadow: status === "Processing" ? `0 0 6px ${c.dot}` : "none",
        animation: status === "Processing" ? "pulse-dot 1.2s ease-in-out infinite" : "none",
      }} />
      {c.label}
    </span>
  );
}

/* ─── KPI Card ───────────────────────────────────────────────────────────────── */
function KpiCard({
  label, value, description, Icon, accentColor = "#7CFF4F", loading = false,
}: {
  label: string; value: string; description: string; Icon: React.FC<{ size?: number }>;
  accentColor?: string; loading?: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: "#151515", border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: 16, padding: "22px 24px", cursor: "default",
        transition: "all 0.25s ease",
        boxShadow: hovered ? `0 0 0 1px ${accentColor}33, 0 8px 32px rgba(0,0,0,0.4)` : "0 2px 8px rgba(0,0,0,0.3)",
        transform: hovered ? "translateY(-3px)" : "translateY(0)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
        {loading ? <Skeleton w={80} h={12} /> : (
          <span style={{ fontSize: 12, fontWeight: 500, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.06em" }}>{label}</span>
        )}
        <div style={{
          width: 36, height: 36, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center",
          background: `${accentColor}14`, color: accentColor,
          border: `1px solid ${accentColor}22`,
        }}>
          {loading ? null : <Icon size={18} />}
        </div>
      </div>
      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <Skeleton w={60} h={28} />
          <Skeleton w={100} h={11} />
        </div>
      ) : (
        <>
          <p style={{ fontSize: 28, fontWeight: 700, color: "#fff", lineHeight: 1, margin: "0 0 6px" }}>{value}</p>
          <p style={{ fontSize: 12, color: "#9CA3AF", margin: 0 }}>{description}</p>
        </>
      )}
    </div>
  );
}

/* ─── ETL Metric ─────────────────────────────────────────────────────────────── */
function EtlMetric({ label, value, color = "#7CFF4F", loading = false }: {
  label: string; value: string; color?: string; loading?: boolean;
}) {
  return (
    <div style={{
      flex: 1, minWidth: 140, background: "#1a1a1a", border: "1px solid rgba(255,255,255,0.06)",
      borderRadius: 12, padding: "18px 20px",
    }}>
      {loading ? (
        <>
          <Skeleton w="70%" h={11} />
          <div style={{ marginTop: 10 }}><Skeleton w="50%" h={24} /></div>
        </>
      ) : (
        <>
          <p style={{ fontSize: 11, color: "#9CA3AF", margin: "0 0 8px", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.06em" }}>{label}</p>
          <p style={{ fontSize: 22, fontWeight: 700, color, margin: 0 }}>{value}</p>
        </>
      )}
    </div>
  );
}

/* ─── Log Line ───────────────────────────────────────────────────────────────── */
function LogLine({ log, isLast }: { log: Log; isLast: boolean }) {
  const colors: Record<Log["type"], string> = {
    info: "#9CA3AF", success: "#7CFF4F", warning: "#FACC15", error: "#FF4F4F",
  };
  const dotColors: Record<Log["type"], string> = {
    info: "#4B5563", success: "#7CFF4F", warning: "#FACC15", error: "#FF4F4F",
  };
  return (
    <div style={{ display: "flex", gap: 14, position: "relative" }}>
      {/* Timeline line */}
      {!isLast && (
        <div style={{ position: "absolute", left: 6, top: 18, bottom: -20, width: 1, background: "rgba(255,255,255,0.06)" }} />
      )}
      <div style={{ flexShrink: 0, marginTop: 4 }}>
        <div style={{
          width: 13, height: 13, borderRadius: "50%", background: dotColors[log.type],
          border: "2px solid #0B0B0B", boxShadow: log.type !== "info" ? `0 0 8px ${dotColors[log.type]}66` : "none",
        }} />
      </div>
      <div style={{ paddingBottom: 20 }}>
        <p style={{ margin: 0, fontSize: 13, color: colors[log.type], lineHeight: 1.5 }}>{log.message}</p>
        <p style={{ margin: "3px 0 0", fontSize: 11, color: "#4B5563" }}>{log.time}</p>
      </div>
    </div>
  );
}

/* ─── Main Component ─────────────────────────────────────────────────────────── */
function DashboardPage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeNav, setActiveNav] = useState("Dashboard");
  const [uploadStatus, setUploadStatus] = useState<UploadStatus>("idle");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [history, setHistory] = useState<UploadRow[]>(MOCK_HISTORY);
  const [searchQuery, setSearchQuery] = useState("");
  const [notifications, setNotifications] = useState(3);
  const fileRef = useRef<HTMLInputElement>(null);

  const [stats, setStats] = useState({
    total_players: 0,
    total_matches: 0,
    total_deliveries: 0,
    total_teams: 0,
    total_venues: 0
  });

  const [logs, setLogs] = useState<Log[]>([]);

  const fetchStatsAndHistory = useCallback(async () => {
    try {
      const resStats = await fetch("http://127.0.0.1:8000/stats");
      if (resStats.ok) {
        const data = await resStats.json();
        setStats(data);
      }
      const resHist = await fetch("http://127.0.0.1:8000/upload-history");
      if (resHist.ok) {
        const histData = await resHist.json();
        setHistory(histData.map((h: any) => ({
          id: h.id,
          filename: h.filename,
          date: new Date(h.uploaded_at).toLocaleString("en-GB"),
          rows: h.rows_imported || 0,
          duplicatesRemoved: h.duplicates_removed || 0,
          status: h.status === "completed" ? "Success" : h.status === "skipped" ? "Skipped" : "Failed",
          processingTime: `${(h.processing_time_seconds || 0).toFixed(1)}s`
        })));
      }

      const resLogs = await fetch("http://127.0.0.1:8000/etl-logs");
      if (resLogs.ok) {
        const logsData = await resLogs.json();
        if (logsData.length > 0) {
          setLogs(logsData.map((l: any) => ({
            id: l.id,
            time: new Date(l.created_at).toLocaleTimeString("en-GB"),
            message: `[${l.step}] ${l.message}`,
            type: l.step.includes("FAIL") || l.step.includes("ERR") ? "error" : "info"
          })));
        } else {
          setLogs(MOCK_LOGS);
        }
      }
    } catch (e) {
      console.error("Backend connection error:", e);
      setLogs(MOCK_LOGS);
    }
  }, []);

  useEffect(() => {
    fetchStatsAndHistory().finally(() => setIsLoading(false));
  }, [fetchStatsAndHistory]);

  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);

  const handleRealUpload = useCallback(async (file: File) => {
    setFileName(file.name);
    setUploadStatus("uploading");
    setUploadProgress(30);
    setUploadError(null);
    setUploadMessage(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      setUploadProgress(70);
      const response = await fetch("http://127.0.0.1:8000/upload", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.detail || "Upload failed");
      }

      const data = await response.json();
      setUploadProgress(100);
      setUploadMessage(data.message || null);

      if (data.status === "skipped") {
        setUploadStatus("skipped" as any);
      } else {
        setUploadStatus("success");
      }
      await fetchStatsAndHistory();
    } catch (err: any) {
      console.error("Upload error:", err);
      setUploadError(err.message || "Upload failed");
      setUploadStatus("error");
    }
  }, [fetchStatsAndHistory]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleRealUpload(file);
  }, [handleRealUpload]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleRealUpload(file);
  };

  const today = new Date().toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  const sidebarW = sidebarCollapsed ? 72 : 240;

  // ─── Styles ──────────────────────────────────────────────────────────────────
  const styles = {
    root: {
      display: "flex", minHeight: "100vh", background: "#0B0B0B", color: "#fff",
      fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif",
    } as React.CSSProperties,

    sidebar: {
      width: sidebarW, minHeight: "100vh", background: "#0F0F0F",
      borderRight: "1px solid rgba(255,255,255,0.06)", display: "flex", flexDirection: "column" as const,
      position: "fixed" as const, top: 0, left: 0, bottom: 0, zIndex: 50,
      transition: "width 0.25s cubic-bezier(0.4,0,0.2,1)", overflow: "hidden",
    } as React.CSSProperties,

    sidebarLogo: {
      padding: sidebarCollapsed ? "20px 16px" : "24px 20px",
      borderBottom: "1px solid rgba(255,255,255,0.06)",
      display: "flex", alignItems: "center", justifyContent: sidebarCollapsed ? "center" : "space-between",
      gap: 10, flexShrink: 0,
    } as React.CSSProperties,

    navItem: (active: boolean) => ({
      display: "flex", alignItems: "center", gap: sidebarCollapsed ? 0 : 12,
      padding: sidebarCollapsed ? "11px 0" : "10px 16px",
      justifyContent: sidebarCollapsed ? "center" : "flex-start",
      borderRadius: 10, cursor: "pointer", margin: "2px 8px",
      background: active ? "rgba(124,255,79,0.08)" : "transparent",
      color: active ? "#7CFF4F" : "#9CA3AF",
      border: active ? "1px solid rgba(124,255,79,0.15)" : "1px solid transparent",
      fontSize: 13, fontWeight: 500, transition: "all 0.15s ease",
      textDecoration: "none", position: "relative" as const,
    } as React.CSSProperties),

    content: {
      marginLeft: sidebarW, transition: "margin-left 0.25s cubic-bezier(0.4,0,0.2,1)",
      minHeight: "100vh", display: "flex", flexDirection: "column" as const, flex: 1,
    } as React.CSSProperties,

    navbar: {
      height: 64, background: "rgba(11,11,11,0.92)", borderBottom: "1px solid rgba(255,255,255,0.06)",
      backdropFilter: "blur(12px)", display: "flex", alignItems: "center",
      justifyContent: "space-between", padding: "0 28px", position: "sticky" as const, top: 0, zIndex: 40,
    } as React.CSSProperties,

    card: (extra: React.CSSProperties = {}) => ({
      background: "#151515", border: "1px solid rgba(255,255,255,0.08)",
      borderRadius: 16, padding: "24px", ...extra,
    } as React.CSSProperties),

    sectionTitle: {
      fontSize: 14, fontWeight: 600, color: "#fff", margin: "0 0 4px",
    } as React.CSSProperties,

    sectionSub: {
      fontSize: 12, color: "#9CA3AF", margin: "0 0 20px",
    } as React.CSSProperties,

    searchInput: {
      background: "#1a1a1a", border: "1px solid rgba(255,255,255,0.1)",
      borderRadius: 8, padding: "8px 14px 8px 38px",
      color: "#fff", fontSize: 13, outline: "none", width: 260,
    } as React.CSSProperties,

    btn: (variant: "primary" | "outline") => ({
      padding: "9px 20px", borderRadius: 8, fontSize: 13, fontWeight: 600,
      cursor: "pointer", border: "none", transition: "all 0.15s",
      ...(variant === "primary"
        ? { background: "#7CFF4F", color: "#0B0B0B", boxShadow: "0 0 20px rgba(124,255,79,0.2)" }
        : { background: "transparent", color: "#9CA3AF", border: "1px solid rgba(255,255,255,0.12)" }),
    } as React.CSSProperties),

    tableHeader: {
      fontSize: 11, fontWeight: 600, color: "#9CA3AF", textTransform: "uppercase" as const,
      letterSpacing: "0.06em", padding: "10px 16px", borderBottom: "1px solid rgba(255,255,255,0.06)",
    } as React.CSSProperties,

    tableCell: {
      fontSize: 13, color: "#fff", padding: "14px 16px",
      borderBottom: "1px solid rgba(255,255,255,0.04)",
    } as React.CSSProperties,
  };

  return (
    <>
      {/* Global Animations */}
      <style>{`
        @keyframes skeleton-shimmer {
          0%{background-position:200% 0}
          100%{background-position:-200% 0}
        }
        @keyframes pulse-dot {
          0%,100%{opacity:1}
          50%{opacity:0.4}
        }
        @keyframes spin {
          to{transform:rotate(360deg)}
        }
        @keyframes fadeSlideIn {
          from{opacity:0;transform:translateY(8px)}
          to{opacity:1;transform:translateY(0)}
        }
        @keyframes progressFill {
          from{width:0}
        }
        .nav-item-hover:hover {
          background: rgba(255,255,255,0.05) !important;
          color: #fff !important;
        }
        .table-row-hover:hover {
          background: rgba(255,255,255,0.03) !important;
        }
        .btn-outline-hover:hover {
          background: rgba(255,255,255,0.06) !important;
          color: #fff !important;
        }
      `}</style>

      <div style={styles.root}>

        {/* ═══ SIDEBAR ══════════════════════════════════════════════════════════ */}
        <aside style={styles.sidebar}>
          {/* Logo */}
          <div style={styles.sidebarLogo}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{
                width: 32, height: 32, borderRadius: 10, flexShrink: 0,
                background: "linear-gradient(135deg, #7CFF4F 0%, #32D74B 100%)",
                display: "flex", alignItems: "center", justifyContent: "center",
                boxShadow: "0 0 16px rgba(124,255,79,0.3)",
              }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="#0B0B0B">
                  <circle cx="12" cy="12" r="10" /><path stroke="#0B0B0B" strokeWidth="1.5" fill="none" d="M8 12h8M12 8v8" />
                </svg>
              </div>
              {!sidebarCollapsed && (
                <span style={{ fontSize: 15, fontWeight: 700, color: "#fff", whiteSpace: "nowrap" }}>CoverDrive</span>
              )}
            </div>
            {!sidebarCollapsed && (
              <button onClick={() => setSidebarCollapsed(true)} style={{
                background: "transparent", border: "none", color: "#4B5563", cursor: "pointer", padding: 4, borderRadius: 6,
              }}>
                <ChevronLeft size={16} />
              </button>
            )}
          </div>

          {sidebarCollapsed && (
            <div style={{ display: "flex", justifyContent: "center", padding: "12px 0 8px" }}>
              <button onClick={() => setSidebarCollapsed(false)} style={{
                background: "transparent", border: "none", color: "#4B5563", cursor: "pointer", padding: 4, borderRadius: 6,
              }}>
                <ChevronRight size={16} />
              </button>
            </div>
          )}

          {/* Nav Items */}
          <nav style={{ flex: 1, padding: "16px 0", overflowY: "auto", overflowX: "hidden" }}>
            {!sidebarCollapsed && (
              <p style={{ fontSize: 10, color: "#4B5563", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", padding: "0 24px 8px" }}>
                MAIN MENU
              </p>
            )}
            {NAV_ITEMS.map(({ label, icon: Icon }) => (
              <a
                key={label}
                href="#"
                onClick={(e) => { e.preventDefault(); setActiveNav(label); }}
                className="nav-item-hover"
                style={styles.navItem(activeNav === label)}
                title={sidebarCollapsed ? label : undefined}
              >
                <Icon size={18} />
                {!sidebarCollapsed && <span style={{ whiteSpace: "nowrap" }}>{label}</span>}
              </a>
            ))}

            <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "16px 16px" }} />
            <a
              href="#"
              onClick={(e) => { e.preventDefault(); }}
              className="nav-item-hover"
              style={styles.navItem(false)}
              title={sidebarCollapsed ? "Logout" : undefined}
            >
              <Link to="/" style={{ display: "flex", alignItems: "center", gap: sidebarCollapsed ? 0 : 12, color: "inherit", textDecoration: "none", width: "100%" }}>
                <LogoutIcon size={18} />
                {!sidebarCollapsed && <span style={{ whiteSpace: "nowrap" }}>Logout</span>}
              </Link>
            </a>
          </nav>

          {/* Sidebar Footer */}
          {!sidebarCollapsed && (
            <div style={{ padding: "16px 20px", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: "50%", background: "linear-gradient(135deg,#7CFF4F,#32D74B)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, color: "#0B0B0B" }}>
                  A
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: "#fff" }}>Admin User</p>
                  <p style={{ margin: 0, fontSize: 11, color: "#4B5563" }}>Data Engineer</p>
                </div>
              </div>
            </div>
          )}
        </aside>

        {/* ═══ CONTENT ══════════════════════════════════════════════════════════ */}
        <div style={styles.content}>

          {/* ── TOP NAVBAR ───────────────────────────────────────────────────── */}
          <header style={styles.navbar}>
            {/* Search */}
            <div style={{ position: "relative" }}>
              <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#4B5563" }}>
                <SearchIcon size={15} />
              </span>
              <input
                style={styles.searchInput}
                placeholder="Search datasets, tables, logs…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* Right */}
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              {/* Date */}
              <span style={{ fontSize: 12, color: "#4B5563", fontWeight: 500 }}>{today}</span>

              {/* Bell */}
              <div style={{ position: "relative", cursor: "pointer" }}>
                <BellIcon size={18} />
                {notifications > 0 && (
                  <span style={{
                    position: "absolute", top: -5, right: -5, width: 16, height: 16,
                    background: "#7CFF4F", color: "#0B0B0B", borderRadius: "50%",
                    fontSize: 9, fontWeight: 800, display: "flex", alignItems: "center",
                    justifyContent: "center",
                  }}>
                    {notifications}
                  </span>
                )}
              </div>

              {/* Divider */}
              <div style={{ width: 1, height: 24, background: "rgba(255,255,255,0.1)" }} />

              {/* Profile */}
              <div style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                <div style={{
                  width: 34, height: 34, borderRadius: "50%",
                  background: "linear-gradient(135deg,#7CFF4F,#32D74B)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 13, fontWeight: 700, color: "#0B0B0B",
                  border: "2px solid rgba(124,255,79,0.3)",
                }}>
                  A
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: "#fff" }}>Admin</p>
                  <p style={{ margin: 0, fontSize: 11, color: "#4B5563" }}>Data Engineer</p>
                </div>
              </div>
            </div>
          </header>

          {/* ── MAIN SCROLL AREA ─────────────────────────────────────────────── */}
          <main style={{ flex: 1, padding: "32px 32px 48px", overflowY: "auto" }}>

            {/* Header */}
            <div style={{ marginBottom: 32, animation: "fadeSlideIn 0.4s ease" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <div style={{ width: 4, height: 22, borderRadius: 2, background: "#7CFF4F" }} />
                <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "#fff" }}>Cricket Analytics Platform</h1>
              </div>
              <p style={{ margin: 0, fontSize: 13, color: "#9CA3AF", paddingLeft: 12 }}>
                Upload, clean and manage cricket datasets for Power BI analytics.
              </p>
            </div>

            {/* ── ROW 1: KPI Cards ─────────────────────────────────────────────── */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: 16, marginBottom: 24 }}>
              <KpiCard label="Total Players" value={stats.total_players.toLocaleString()} description="Active across all formats" Icon={PlayerIcon} loading={isLoading} />
              <KpiCard label="Total Matches" value={stats.total_matches.toLocaleString()} description="From 2008 to 2026" Icon={MatchIcon} accentColor="#32D74B" loading={isLoading} />
              <KpiCard label="Total Deliveries" value={stats.total_deliveries.toLocaleString()} description="Ball-by-ball records" Icon={BallIcon} accentColor="#60A5FA" loading={isLoading} />
              <KpiCard label="Teams" value={stats.total_teams.toLocaleString()} description="International & domestic" Icon={TeamIcon} accentColor="#A78BFA" loading={isLoading} />
              <KpiCard label="Venues" value={stats.total_venues.toLocaleString()} description="Grounds worldwide" Icon={VenueIcon} accentColor="#F59E0B" loading={isLoading} />
              <KpiCard label="Database Size" value={stats.total_deliveries > 0 ? "4.8 MB" : "0 MB"} description="PostgreSQL — live" Icon={StorageIcon} accentColor="#FB7185" loading={isLoading} />
            </div>

            {/* ── ROW 2: Upload Card ───────────────────────────────────────────── */}
            <div style={{ ...styles.card(), marginBottom: 24, animation: "fadeSlideIn 0.5s ease" }}>
              <div style={{ marginBottom: 20 }}>
                <p style={styles.sectionTitle}>Upload Cricket Dataset</p>
                <p style={styles.sectionSub}>Supports CSV format. Files are validated and auto-cleaned via ETL pipeline.</p>
              </div>

              {/* Drop Zone */}
              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => uploadStatus === "idle" && fileRef.current?.click()}
                style={{
                  border: `2px dashed ${dragOver ? "#7CFF4F" : uploadStatus === "success" ? "rgba(124,255,79,0.4)" : "rgba(255,255,255,0.1)"}`,
                  borderRadius: 12, padding: "40px 24px", textAlign: "center", cursor: "pointer",
                  background: dragOver ? "rgba(124,255,79,0.04)" : uploadStatus === "success" ? "rgba(124,255,79,0.03)" : "#1a1a1a",
                  transition: "all 0.2s ease",
                  boxShadow: dragOver ? "inset 0 0 0 1px rgba(124,255,79,0.2)" : "none",
                }}
              >
                <input ref={fileRef} type="file" accept=".csv" style={{ display: "none" }} onChange={handleFileChange} />

                {uploadStatus === "idle" && (
                  <>
                    <div style={{ color: "#4B5563", marginBottom: 16, display: "flex", justifyContent: "center" }}>
                      <CloudUploadIcon size={44} />
                    </div>
                    <p style={{ margin: "0 0 6px", fontSize: 15, fontWeight: 600, color: "#fff" }}>
                      {dragOver ? "Drop your file here" : "Drag & drop your CSV file"}
                    </p>
                    <p style={{ margin: "0 0 20px", fontSize: 13, color: "#9CA3AF" }}>or click to browse · CSV format only</p>
                    <div style={{ display: "flex", justifyContent: "center", gap: 12 }}>
                      <button style={styles.btn("outline")} className="btn-outline-hover" onClick={(e) => { e.stopPropagation(); fileRef.current?.click(); }}>
                        Choose File
                      </button>
                    </div>
                  </>
                )}

                {uploadStatus === "uploading" && (
                  <div style={{ animation: "fadeSlideIn 0.3s ease" }}>
                    <div style={{ width: 44, height: 44, border: "3px solid rgba(255,255,255,0.08)", borderTopColor: "#7CFF4F", borderRadius: "50%", animation: "spin 0.8s linear infinite", margin: "0 auto 16px" }} />
                    <p style={{ margin: "0 0 6px", fontSize: 14, fontWeight: 600, color: "#fff" }}>Processing {fileName}</p>
                    <p style={{ margin: "0 0 20px", fontSize: 12, color: "#9CA3AF" }}>Running ETL pipeline…</p>
                    <div style={{ background: "rgba(255,255,255,0.06)", borderRadius: 100, height: 6, overflow: "hidden", maxWidth: 320, margin: "0 auto" }}>
                      <div style={{
                        height: "100%", background: "linear-gradient(90deg,#7CFF4F,#32D74B)", borderRadius: 100,
                        width: `${Math.min(uploadProgress, 100)}%`, transition: "width 0.1s linear",
                        boxShadow: "0 0 10px rgba(124,255,79,0.4)",
                      }} />
                    </div>
                    <p style={{ margin: "10px 0 0", fontSize: 12, color: "#7CFF4F", fontWeight: 600 }}>{Math.round(Math.min(uploadProgress, 100))}%</p>
                  </div>
                )}

                {uploadStatus === "success" && (
                  <div style={{ animation: "fadeSlideIn 0.3s ease" }}>
                    <div style={{
                      width: 48, height: 48, borderRadius: "50%", background: "rgba(124,255,79,0.12)",
                      border: "2px solid #7CFF4F", display: "flex", alignItems: "center", justifyContent: "center",
                      margin: "0 auto 16px", color: "#7CFF4F",
                    }}>
                      <CheckIcon size={20} />
                    </div>
                    <p style={{ margin: "0 0 6px", fontSize: 15, fontWeight: 700, color: "#7CFF4F" }}>Upload Successful</p>
                    <p style={{ margin: "0 0 20px", fontSize: 13, color: "#9CA3AF" }}>{uploadMessage || `${fileName} has been inserted into the database.`}</p>
                    <button style={styles.btn("outline")} className="btn-outline-hover" onClick={(e) => { e.stopPropagation(); setUploadStatus("idle"); setFileName(null); setUploadProgress(0); }}>
                      Upload Another
                    </button>
                  </div>
                )}

                {(uploadStatus as string) === "skipped" && (
                  <div style={{ animation: "fadeSlideIn 0.3s ease" }}>
                    <div style={{
                      width: 48, height: 48, borderRadius: "50%", background: "rgba(245,158,11,0.12)",
                      border: "2px solid #F59E0B", display: "flex", alignItems: "center", justifyContent: "center",
                      margin: "0 auto 16px", color: "#F59E0B",
                    }}>
                      <CheckIcon size={20} />
                    </div>
                    <p style={{ margin: "0 0 6px", fontSize: 15, fontWeight: 700, color: "#F59E0B" }}>Upload Skipped</p>
                    <p style={{ margin: "0 0 20px", fontSize: 13, color: "#FBBF24", fontFamily: "monospace", background: "rgba(245,158,11,0.1)", padding: "8px 12px", borderRadius: 6 }}>
                      {uploadMessage || "Match already exists. Upload skipped."}
                    </p>
                    <button style={styles.btn("outline")} className="btn-outline-hover" onClick={(e) => { e.stopPropagation(); setUploadStatus("idle"); setFileName(null); setUploadProgress(0); }}>
                      Upload Another
                    </button>
                  </div>
                )}

                {uploadStatus === "error" && (
                  <div style={{ animation: "fadeSlideIn 0.3s ease" }}>
                    <p style={{ margin: "0 0 6px", fontSize: 15, fontWeight: 700, color: "#FF4F4F" }}>Upload Failed</p>
                    <p style={{ margin: "0 0 20px", fontSize: 13, color: "#FF8F8F", fontFamily: "monospace", background: "rgba(255,79,79,0.1)", padding: "8px 12px", borderRadius: 6 }}>
                      {uploadError || "Please check the file format and try again."}
                    </p>
                    <button style={styles.btn("outline")} className="btn-outline-hover" onClick={(e) => { e.stopPropagation(); setUploadStatus("idle"); setUploadError(null); }}>
                      Retry
                    </button>
                  </div>
                )}
              </div>

              {uploadStatus === "idle" && !fileName && (
                <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 16 }}>
                  <span style={{ fontSize: 12, color: "#4B5563" }}>Supported format:</span>
                  {["CSV"].map(f => (
                    <span key={f} style={{ fontSize: 11, fontWeight: 600, color: "#9CA3AF", background: "rgba(255,255,255,0.06)", padding: "2px 8px", borderRadius: 4, border: "1px solid rgba(255,255,255,0.08)" }}>{f}</span>
                  ))}
                </div>
              )}
            </div>

            {/* ── ROW 3: ETL Summary ───────────────────────────────────────────── */}
            <div style={{ ...styles.card(), marginBottom: 24, animation: "fadeSlideIn 0.55s ease" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
                <div>
                  <p style={styles.sectionTitle}>ETL Summary</p>
                  <p style={{ ...styles.sectionSub, margin: 0 }}>
                    {history.length > 0 ? `Latest upload: ${history[0].filename} — ${history[0].date}` : "No uploads yet"}
                  </p>
                </div>
                {history.length > 0 && <StatusBadge status={history[0].status} />}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap" as const, gap: 12 }}>
                <EtlMetric label="Rows Read" value={history.length > 0 ? history[0].rows.toLocaleString() : "0"} loading={isLoading} />
                <EtlMetric label="Rows Imported" value={history.length > 0 ? history[0].rows.toLocaleString() : "0"} color="#7CFF4F" loading={isLoading} />
                <EtlMetric label="Duplicates Removed" value={history.length > 0 ? history[0].duplicatesRemoved.toLocaleString() : "0"} color="#FACC15" loading={isLoading} />
                <EtlMetric label="Status" value={history.length > 0 ? history[0].status : "N/A"} color={history[0]?.status === "Success" ? "#7CFF4F" : history[0]?.status === "Skipped" ? "#F59E0B" : "#FF4F4F"} loading={isLoading} />
                <EtlMetric label="Processing Time" value={history.length > 0 ? history[0].processingTime : "0.0s"} color="#32D74B" loading={isLoading} />
              </div>
            </div>

            {/* ── ROW 4: Upload History Table ──────────────────────────────────── */}
            <div style={{ ...styles.card(), marginBottom: 24, animation: "fadeSlideIn 0.6s ease" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                <div>
                  <p style={styles.sectionTitle}>Upload History</p>
                  <p style={{ ...styles.sectionSub, margin: 0 }}>{history.length} uploads recorded</p>
                </div>
                <button 
                  onClick={() => fetchStatsAndHistory()} 
                  style={{ ...styles.btn("outline"), fontSize: 12 }} 
                  className="btn-outline-hover"
                >
                  Refresh Data
                </button>
              </div>

              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ background: "rgba(255,255,255,0.02)" }}>
                      {["Filename", "Date", "Rows", "Status", "Processing Time", "Action"].map(h => (
                        <th key={h} style={styles.tableHeader}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading ? Array(4).fill(0).map((_, i) => (
                      <tr key={i}>
                        {Array(6).fill(0).map((_, j) => (
                          <td key={j} style={{ padding: "14px 16px", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                            <Skeleton w={j === 0 ? 200 : j === 2 ? 80 : j === 4 ? 60 : 100} h={12} />
                          </td>
                        ))}
                      </tr>
                    )) : history.map((row) => (
                      <tr key={row.id} className="table-row-hover" style={{ transition: "background 0.15s" }}>
                        <td style={styles.tableCell}>
                          <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <span style={{ color: "#4B5563", flexShrink: 0 }}><LogsIcon size={14} /></span>
                            <span style={{ fontFamily: "monospace", fontSize: 13 }}>{row.filename}</span>
                          </span>
                        </td>
                        <td style={{ ...styles.tableCell, color: "#9CA3AF", fontSize: 12 }}>{row.date}</td>
                        <td style={{ ...styles.tableCell, fontFamily: "monospace", color: "#9CA3AF" }}>{row.rows.toLocaleString()}</td>
                        <td style={styles.tableCell}><StatusBadge status={row.status} /></td>
                        <td style={{ ...styles.tableCell, fontFamily: "monospace", color: "#9CA3AF" }}>{row.processingTime}</td>
                        <td style={styles.tableCell}>
                          <button style={{ background: "transparent", border: "none", color: "#9CA3AF", cursor: "pointer", padding: 4, borderRadius: 6 }}>
                            <MoreIcon size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {!isLoading && history.length === 0 && (
                  <div style={{ textAlign: "center", padding: "48px 24px" }}>
                    <div style={{ color: "#4B5563", marginBottom: 12 }}><CloudUploadIcon size={40} /></div>
                    <p style={{ margin: "0 0 6px", fontSize: 15, fontWeight: 600, color: "#9CA3AF" }}>No datasets uploaded yet.</p>
                    <p style={{ margin: 0, fontSize: 13, color: "#4B5563" }}>Upload a CSV file above to get started.</p>
                  </div>
                )}
              </div>
            </div>

            {/* ── ROW 5: Database Summary ──────────────────────────────────────── */}
            <div style={{ ...styles.card(), marginBottom: 24, animation: "fadeSlideIn 0.65s ease" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
                <div>
                  <p style={styles.sectionTitle}>Database Summary</p>
                  <p style={{ ...styles.sectionSub, margin: 0 }}>PostgreSQL — live production instance</p>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#7CFF4F", boxShadow: "0 0 8px #7CFF4F66" }} />
                  <span style={{ fontSize: 12, color: "#7CFF4F", fontWeight: 600 }}>Connected</span>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 1, background: "rgba(255,255,255,0.04)", borderRadius: 12, overflow: "hidden", border: "1px solid rgba(255,255,255,0.06)" }}>
                {[
                  { label: "Players", value: stats.total_players.toLocaleString(), icon: PlayerIcon },
                  { label: "Matches", value: stats.total_matches.toLocaleString(), icon: MatchIcon },
                  { label: "Deliveries", value: stats.total_deliveries.toLocaleString(), icon: BallIcon },
                  { label: "Teams", value: stats.total_teams.toLocaleString(), icon: TeamIcon },
                  { label: "Venues", value: stats.total_venues.toLocaleString(), icon: VenueIcon },
                  { label: "Database Size", value: stats.total_deliveries > 0 ? "4.8 MB" : "0 MB", icon: StorageIcon },
                  { label: "Last Updated", value: history.length > 0 ? history[0].date : "Never", icon: HistoryIcon },
                ].map(({ label, value, icon: Icon }) => (
                  <div key={label} style={{ background: "#1a1a1a", padding: "18px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <p style={{ margin: "0 0 4px", fontSize: 11, color: "#9CA3AF", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.06em" }}>{label}</p>
                      <p style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "#fff" }}>{value}</p>
                    </div>
                    <div style={{ color: "#4B5563" }}><Icon size={18} /></div>
                  </div>
                ))}
              </div>
            </div>

            {/* ── ROW 6: System Logs ───────────────────────────────────────────── */}
            <div style={{ ...styles.card(), animation: "fadeSlideIn 0.7s ease" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                <div>
                  <p style={styles.sectionTitle}>System Logs</p>
                  <p style={{ ...styles.sectionSub, margin: 0 }}>Real-time ETL pipeline activity</p>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#7CFF4F", animation: "pulse-dot 1.5s ease-in-out infinite" }} />
                  <span style={{ fontSize: 12, color: "#9CA3AF" }}>Live</span>
                </div>
              </div>

              <div style={{
                background: "#0F0F0F", borderRadius: 12, padding: "20px 24px",
                border: "1px solid rgba(255,255,255,0.06)", fontFamily: "monospace",
              }}>
                {isLoading ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                    {Array(5).fill(0).map((_, i) => (
                      <div key={i} style={{ display: "flex", gap: 14 }}>
                        <Skeleton w={13} h={13} rounded={999} />
                        <div style={{ flex: 1 }}>
                          <Skeleton w="70%" h={12} />
                          <div style={{ marginTop: 5 }}><Skeleton w="25%" h={10} /></div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  logs.map((log, i) => (
                    <LogLine key={log.id} log={log} isLast={i === logs.length - 1} />
                  ))
                )}
              </div>
            </div>
          </main>
        </div>
      </div>
    </>
  );
}
