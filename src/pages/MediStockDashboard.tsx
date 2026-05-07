import { useState, useEffect, useRef, useCallback, type CSSProperties, type FC } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  getAllMedicines,
  getLowStockMedicines,
  getExpiringMedicines,
  type Medicine,
} from "../services/dashboardService";
import RecordSaleDialog from "../components/RecordSaleDialog";
import AddMedicineDialog from "../components/AddMedicineDialog";

type ColorKey = "teal" | "blue" | "amber" | "red" | "green" | "purple" | "muted";
type AlertType = "err" | "warn" | "ok" | "info";
type UrgencyKey = "red" | "amber" | "muted";
type BtnVariant = "primary" | "outline";
type FilterKey = "All" | "Low" | "Expiring" | "InStock" | "Expired";
type SortKey = "none" | "name" | "category" | "quantity";

interface Medicine {
  id: string;
  name: string;
  brand?: string;
  category?: string;
  quantity: number;
  expiryDate?: string;
}

interface UserLocation {
  city: string;
  state: string;
  country: string;
  display: string;
  lat: number;
  lon: number;
}
type LocationStatus = "idle" | "detecting" | "done" | "denied" | "error";

interface AIPrediction {
  diseaseAlert: string;
  diseaseDesc: string;
  affectedMedicines: string[];
  demandLevel: "Critical" | "High" | "Moderate";
  source: string;
  restockCount: number;
  location?: string;
}

interface StatItem {
  id: number; icon: string; label: string;
  value: string; change: string; up: boolean; color: ColorKey;
  aiData?: AIPrediction | null; aiLoading?: boolean;
}
interface AlertItem { id: number; type: AlertType; icon: string; title: string; desc: string; time: string; }
interface NavItem { icon: string; label: string; badge: number | null; }
interface StatCardProps {
  icon: string; label: string; value: string; change: string;
  up: boolean; color: ColorKey; delay: number;
  aiData?: AIPrediction | null; aiLoading?: boolean;
}
interface StockBarProps { pct: number }
interface NavGroupProps { label: string; items: NavItem[]; activeNav: string; setActiveNav: (l: string) => void; }

const NAV_MAIN: NavItem[] = [{ icon: "📊", label: "Dashboard", badge: null }, { icon: "📦", label: "Inventory", badge: null }];
const NAV_SALES: NavItem[] = [{ icon: "🛒", label: "Record Sale", badge: null }, { icon: "📈", label: "Sales Analytics", badge: null }, { icon: "💡", label: "Insights", badge: null }];
const NAV_USER: NavItem[] = [{ icon: "👤", label: "User Dashboard", badge: null }];

const C = {
  bg: "#0b0f1a", surface: "#111827", surface2: "#1a2235", surface3: "#1f2d47",
  border: "rgba(255,255,255,0.07)", text: "#e8edf5", muted: "#6b7a99",
  accent: "#00d4aa", accent2: "#3b82f6", warning: "#f59e0b", danger: "#ef4444", success: "#10b981",
} as const;

const COLOR_MAP: Record<ColorKey, string> = {
  teal: "#00d4aa", blue: "#3b82f6", amber: "#f59e0b", red: "#ef4444", green: "#10b981", purple: "#8b5cf6", muted: "#6b7a99",
};
const URGENCY_MAP: Record<UrgencyKey, string> = { red: C.danger, amber: C.warning, muted: C.muted };
const getCategoryColor = (cat: string) =>
  (({ "antibiotic": "#3b82f6", "analgesic": "#f59e0b", "antidiabetic": "#8b5cf6", "cardiac": "#10b981", "gi": "#ec4899", "general": "#6b7a99" }[cat?.toLowerCase()]) ?? "#6366f1");

const flexRow = (gap = 0, align = "center", justify = "flex-start"): CSSProperties => ({ display: "flex", alignItems: align, justifyContent: justify, gap });
const cardStyle = (extra: CSSProperties = {}): CSSProperties => ({ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, padding: 22, ...extra });
const btnStyle = (v: BtnVariant = "primary"): CSSProperties => ({
  display: "inline-flex", alignItems: "center", gap: 7, padding: "9px 18px", borderRadius: 10, fontSize: 13,
  fontWeight: 700, cursor: "pointer", border: "none", fontFamily: "inherit", transition: "all .2s",
  ...(v === "primary" ? { background: C.accent, color: "#0b0f1a" } : { background: "transparent", color: C.text, border: `1px solid ${C.border}` }),
});

const injectFonts = () => {
  if (document.getElementById("ms-fonts")) return;
  const l = document.createElement("link");
  l.id = "ms-fonts"; l.rel = "stylesheet";
  l.href = "https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=Syne:wght@400;600;700;800&display=swap";
  document.head.appendChild(l);
  const s = document.createElement("style");
  s.textContent = `
    *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
    body{background:${C.bg};color:${C.text}}
    ::-webkit-scrollbar{width:4px;height:4px}
    ::-webkit-scrollbar-thumb{background:${C.surface3};border-radius:99px}
    @keyframes fadeUp  {from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
    @keyframes spin    {to{transform:rotate(360deg)}}
    @keyframes invPulse{0%,100%{box-shadow:0 0 0 0 rgba(0,212,170,0)}40%{box-shadow:0 0 0 6px rgba(0,212,170,.45)}}
    @keyframes shimmer {0%{background-position:-200% 0}100%{background-position:200% 0}}
    @keyframes aiPulse {0%,100%{opacity:1}50%{opacity:.4}}
    @keyframes scanLine{0%{top:0}100%{top:100%}}
    @keyframes locPing {0%{transform:scale(1);opacity:1}100%{transform:scale(2.5);opacity:0}}
    .ms-nav-item:hover  {background:${C.surface2}!important;color:${C.text}!important}
    .ms-stat-card:hover {transform:translateY(-3px);box-shadow:0 8px 32px rgba(0,0,0,.35)}
    .ms-icon-btn:hover  {background:${C.surface3}!important;color:${C.text}!important}
    .ms-tbl-row:hover td{background:rgba(255,255,255,.02)}
    .ms-btn-primary:hover{background:#00bfa0!important;transform:translateY(-1px);box-shadow:0 4px 16px rgba(0,212,170,.3)}
    .ms-btn-outline:hover{background:${C.surface2}!important}
    input::placeholder{color:${C.muted}}
    input,select{outline:none}
    .ai-shimmer{background:linear-gradient(90deg,${C.surface3} 25%,${C.surface2} 50%,${C.surface3} 75%);background-size:200% 100%;animation:shimmer 1.5s infinite;border-radius:6px}
    .batch-row td{transition:background .15s}
  `;
  document.head.appendChild(s);
};

const reverseGeocode = async (lat: number, lon: number): Promise<UserLocation> => {
  const res = await fetch(
    `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&addressdetails=1&zoom=10`,
    { headers: { "Accept-Language": "en" } }
  );
  const data = await res.json();
  const addr = data.address ?? {};

  // zoom=10 gives city-level granularity. Priority order locks to the right level.
  const city =
    addr.city ??
    addr.town ??
    addr.city_district ??   // catches sub-city areas that Nominatim sometimes returns
    addr.state_district ??  // fallback for rural areas
    addr.county ??
    addr.village ??
    "Unknown City";

  const state = addr.state ?? "";
  const country = addr.country ?? "India";

  return {
    city,
    state,
    country,
    display: state ? `${city}, ${state}` : city,
    lat,
    lon,
  };
};


const fetchAIPrediction = async (
  medicines: Medicine[],
  type: "disease" | "demand",
  location: UserLocation
): Promise<AIPrediction> => {
  const token = localStorage.getItem("token");
  const body = {
    medicines: medicines.map(m => m.name),
    type,
    location: { city: location.city, state: location.state, country: location.country },
  };
  console.log("📡 AI Request →", body);
  const res = await fetch("http://localhost:8080/api/ai/predict", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`AI backend ${res.status}: ${errText}`);
  }
  const data = await res.json() as AIPrediction;
  console.log("🤖 AI Response ←", data);
  return data;
};

const ShimmerLine: FC<{ width?: string; height?: number }> = ({ width = "100%", height = 12 }) => (
  <div className="ai-shimmer" style={{ width, height, borderRadius: 6, marginBottom: 4 }} />
);

const LocationPill: FC<{ location: UserLocation | null; status: LocationStatus }> = ({ location, status }) => {
  if (status === "detecting") return (
    <div style={{ display: "flex", alignItems: "center", gap: 7, padding: "5px 12px", borderRadius: 20, fontSize: 12, background: `${C.accent}12`, border: `1px solid ${C.accent}33`, color: C.muted, animation: "aiPulse 1.5s ease infinite" }}>
      <div style={{ width: 8, height: 8, borderRadius: "50%", border: `2px solid ${C.accent}`, borderTopColor: "transparent", animation: "spin 0.8s linear infinite" }} />
      Detecting location…
    </div>
  );
  if (status === "denied" || status === "error") return (
    <div style={{ display: "flex", alignItems: "center", gap: 7, padding: "5px 12px", borderRadius: 20, fontSize: 12, background: `${C.warning}12`, border: `1px solid ${C.warning}33`, color: C.warning }}>
      <span>⚠</span> Location unavailable
    </div>
  );
  if (!location) return null;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 7, padding: "5px 14px", borderRadius: 20, fontSize: 12, fontWeight: 600, background: `${C.accent}12`, border: `1px solid ${C.accent}33`, color: C.text }}>
      <div style={{ position: "relative", width: 10, height: 10, flexShrink: 0 }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: C.success, animation: "locPing 1.5s ease infinite" }} />
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: C.success }} />
      </div>
      <span>📍</span>
      <span>{location.display}</span>
    </div>
  );
};

const StatCard: FC<StatCardProps> = ({ icon, label, value, change, up, color, delay, aiData, aiLoading }) => {
  const col = COLOR_MAP[color];
  const isAI = aiData !== undefined || aiLoading !== undefined;
  const dc = aiData?.demandLevel === "Critical" ? C.danger : aiData?.demandLevel === "High" ? C.warning : C.accent;
  const [showAllMeds, setShowAllMeds] = useState(false);
  return (
    <div className="ms-stat-card" style={{
      background: C.surface, border: `1px solid ${isAI ? `${col}33` : C.border}`,
      borderRadius: 16, padding: 20, position: "relative", overflow: "hidden",
      cursor: "default", transition: "transform .2s,box-shadow .2s",
      animation: `fadeUp .4s ease ${delay}s both`,
      boxShadow: isAI ? `0 0 0 1px ${col}11,0 4px 24px ${col}11` : "none",
    }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: isAI ? 3 : 2, background: isAI ? `linear-gradient(90deg,${col},${col}88,${C.accent2})` : `linear-gradient(90deg,${col},${col}88)` }} />
      {isAI && aiLoading && (
        <div style={{ position: "absolute", left: 0, right: 0, height: 1, zIndex: 2, background: `linear-gradient(90deg,transparent,${col}99,transparent)`, animation: "scanLine 1.8s linear infinite" }} />
      )}
      <div style={flexRow(0, "flex-start", "space-between")}>
        <div style={{ width: 42, height: 42, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, background: `${col}18`, marginBottom: 14 }}>{icon}</div>
        {isAI ? (
          <div style={{ display: "flex", alignItems: "center", gap: 5, padding: "3px 9px", borderRadius: 20, background: `${col}15`, border: `1px solid ${col}33`, fontSize: 10, fontWeight: 700, color: col, animation: aiLoading ? "aiPulse 1.5s ease infinite" : "none" }}>
            <span style={{ fontSize: 9 }}>●</span>{aiLoading ? "SCANNING…" : "LIVE · LOCAL AI"}
          </div>
        ) : (
          <span style={{ fontSize: 13, fontWeight: 700, color: up ? C.success : C.warning, display: "flex", alignItems: "center", gap: 4 }}>
            {up ? "↑" : "↓"} {change}
          </span>
        )}
      </div>
      <div style={{ fontFamily: "dans,sans-serif", fontSize: 32, fontWeight: 800, letterSpacing: -1, marginBottom: 4 }}>{value}</div>
      <div style={{ fontSize: 13, color: C.muted, marginBottom: isAI ? 14 : 0 }}>{label}</div>
      {isAI && (
        <div style={{ paddingTop: 12, borderTop: `1px solid ${C.border}` }}>
          {aiLoading ? (
            <div>
              <ShimmerLine width="60%" height={10} />
              <ShimmerLine width="85%" height={8} />
              <ShimmerLine width="40%" height={8} />
              <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                <ShimmerLine width="40%" height={22} /><ShimmerLine width="35%" height={22} />
              </div>
            </div>
          ) : aiData ? (
            <div>
              {aiData.location && (
                <div style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 10, color: C.muted, marginBottom: 8, padding: "2px 8px", borderRadius: 20, background: C.surface3, border: `1px solid ${C.border}` }}>
                  📍 {aiData.location}
                </div>
              )}
              <div style={{ fontSize: 13, fontWeight: 800, color: C.text, marginBottom: 4, display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ width: 7, height: 7, borderRadius: "50%", background: dc, boxShadow: `0 0 6px ${dc}`, flexShrink: 0, display: "inline-block" }} />
                {aiData.diseaseAlert}
              </div>
              <div style={{ fontSize: 11, color: C.muted, lineHeight: 1.55, marginBottom: 10 }}>{aiData.diseaseDesc}</div>
              {aiData.affectedMedicines.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 10 }}>
                  {(showAllMeds ? aiData.affectedMedicines : aiData.affectedMedicines.slice(0, 3)).map(m => (
                    <span key={m} style={{ padding: "2px 8px", borderRadius: 20, fontSize: 10, fontWeight: 700, background: `${col}18`, color: col, border: `1px solid ${col}33` }}>📦 {m}</span>
                  ))}
                  {aiData.affectedMedicines.length > 3 && (
                    <span
                      onClick={() => setShowAllMeds(p => !p)}
                      style={{ padding: "2px 8px", borderRadius: 20, fontSize: 10, fontWeight: 700, background: C.surface3, color: C.accent, border: `1px solid ${C.border}`, cursor: "pointer", userSelect: "none", transition: "all .2s" }}
                      onMouseEnter={e => (e.currentTarget.style.color = C.text)}
                      onMouseLeave={e => (e.currentTarget.style.color = C.accent)}
                    >
                      {showAllMeds ? "− less" : `+${aiData.affectedMedicines.length - 3} more`}
                    </span>
                  )}
                </div>
              )}
              <div style={flexRow(8, "center", "space-between")}>
                <span style={{ padding: "3px 10px", borderRadius: 20, fontSize: 10, fontWeight: 800, background: `${dc}18`, color: dc, border: `1px solid ${dc}33` }}>
                  {aiData.demandLevel === "Critical" ? "🔴" : aiData.demandLevel === "High" ? "🟡" : "🟢"} {aiData.demandLevel} Demand
                </span>
                <span style={{ fontSize: 10, color: C.muted, textAlign: "right", lineHeight: 1.3 }}>{aiData.source}</span>
              </div>
            </div>
          ) : (
            <div style={{ fontSize: 11, color: C.muted, fontStyle: "italic" }}>⚠ Could not fetch local data.</div>
          )}
        </div>
      )}
    </div>
  );
};

const StockBar: FC<StockBarProps> = ({ pct }) => {
  const color = pct > 50 ? C.success : pct > 25 ? C.warning : C.danger;
  return (
    <div style={flexRow(10)}>
      <div style={{ flex: 1, height: 5, background: C.surface3, borderRadius: 99, overflow: "hidden", minWidth: 60 }}>
        <div style={{ width: `${pct}%`, height: "100%", borderRadius: 99, background: color }} />
      </div>
      <span style={{ fontSize: 13, color, fontWeight: 700 }}>{pct}%</span>
    </div>
  );
};

const DonutChart: FC<{ medicines: Medicine[] }> = ({ medicines }) => {
  const catMap: Record<string, number> = {};
  medicines.forEach(m => { const c = m.category ?? "General"; catMap[c] = (catMap[c] ?? 0) + 1; });
  const total = medicines.length || 1;
  const COLORS = ["#00d4aa", "#3b82f6", "#f59e0b", "#8b5cf6", "#ec4899", "#10b981", "#475569"];
  const segs = Object.entries(catMap).map(([label, count], i) => ({ label, pct: Math.round((count / total) * 100), color: COLORS[i % COLORS.length] }));
  const r = 40, cx = 55, cy = 55, circ = 2 * Math.PI * r; let offset = 0;
  return (
    <div style={flexRow(24, "center")}>
      <svg width={110} height={110} viewBox="0 0 110 110" style={{ flexShrink: 0 }}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={C.surface2} strokeWidth={18} />
        {segs.map((seg, i) => { const dash = (seg.pct / 100) * circ; const el = (<circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={seg.color} strokeWidth={18} strokeDasharray={`${dash} ${circ}`} strokeDashoffset={-offset} transform={`rotate(-90 ${cx} ${cy})`} />); offset += dash; return el; })}
        <text x={cx} y={51} textAnchor="middle" fill={C.text} fontSize={20} fontWeight={800} fontFamily="dans,sans-serif">{medicines.length}</text>
      </svg>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1 }}>
        {segs.length === 0 ? <span style={{ fontSize: 12, color: C.muted }}>No data</span> : segs.map(seg => (
          <div key={seg.label} style={flexRow(10)}>
            <div style={{ width: 10, height: 10, borderRadius: 3, background: seg.color, flexShrink: 0 }} />
            <span style={{ fontSize: 12, color: C.muted, flex: 1 }}>{seg.label}</span>
            <span style={{ fontSize: 13, fontWeight: 800 }}>{seg.pct}%</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const ExpiryTimeline: FC<{ expiring: Medicine[] }> = ({ expiring }) => {
 // const sorted = [...expiring].sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime()).slice(0, 5);
  const sorted = [...expiring].filter(m => !!m.expiryDate).sort((a, b) => new Date(a.expiryDate!).getTime() - new Date(b.expiryDate!).getTime()).slice(0, 5);
  if (!sorted.length) return <div style={{ fontSize: 13, color: C.muted, padding: "12px 0" }}>No expiring medicines.</div>;
  const now = new Date(), sd = new Date(now.getTime() + 7 * 86400000), td = new Date(now.getTime() + 30 * 86400000);
  return (
    <div>{sorted.map((med, i) => {
      const d = new Date(med.expiryDate);
      const urgency: UrgencyKey = d <= sd ? "red" : d <= td ? "amber" : "muted";
      return (
        <div key={med.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 0", borderBottom: i < sorted.length - 1 ? `1px solid ${C.border}` : "none" }}>
          <div style={{ width: 48, flexShrink: 0, textAlign: "center", background: C.surface2, borderRadius: 8, padding: "6px 4px", borderLeft: `3px solid ${URGENCY_MAP[urgency]}` }}>
            <div style={{ fontFamily: "dans,sans-serif", fontWeight: 800, fontSize: 18, color: URGENCY_MAP[urgency], lineHeight: 1 }}>{String(d.getDate()).padStart(2, "0")}</div>
            <div style={{ fontSize: 10, color: C.muted, textTransform: "uppercase", letterSpacing: .5, marginTop: 2 }}>{d.toLocaleString("default", { month: "short" })}</div>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 700 }}>{med.name}</div>
            <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{(med as any).category ?? "General"}</div>
          </div>
          <div style={{ fontSize: 13, fontWeight: 700, textAlign: "right", color: URGENCY_MAP[urgency] }}>{med.quantity} units</div>
        </div>
      );
    })}</div>
  );
};

const ProgressUsage: FC<{ sales: any[] }> = ({ sales }) => {
  const [animated, setAnimated] = useState(false);
  useEffect(() => { const t = setTimeout(() => setAnimated(true), 400); return () => clearTimeout(t); }, []);
  const usageMap: Record<string, { name: string; total: number }> = {};
  sales.forEach((s: any) => { const id = s.medicine?.id, name = s.medicine?.name ?? "Unknown"; if (!id) return; if (!usageMap[id]) usageMap[id] = { name, total: 0 }; usageMap[id].total += s.quantity; });
  const COLORS = ["#00d4aa", "#3b82f6", "#8b5cf6", "#f59e0b", "#ec4899", "#10b981"];
  const topUsage = Object.values(usageMap).sort((a, b) => b.total - a.total).slice(0, 6);
  const maxVal = topUsage[0]?.total || 1;
  const tm = new Date(), ms = sales.filter((s: any) => { const d = new Date(s.saleDate); return d.getMonth() === tm.getMonth() && d.getFullYear() === tm.getFullYear(); });
  const tq = ms.reduce((s: number, x: any) => s + x.quantity, 0), ud = new Set(ms.map((s: any) => new Date(s.saleDate).toDateString())).size || 1;
  const mm = [{ label: "Avg. Daily Sales", value: Math.round(tq / ud).toLocaleString(), sub: "units/day" }, { label: "Orders This Month", value: ms.length.toLocaleString(), sub: "sales records" }];
  return (  //Dispensed
    <div>
      {topUsage.length === 0 ? <div style={{ fontSize: 13, color: C.muted }}>No sales data yet.</div> : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {topUsage.map((item, i) => { const pct = Math.round((item.total / maxVal) * 100); return (
            <div key={item.name}>
              <div style={flexRow(0, "center", "space-between")}>
                <span style={{ fontSize: 13, fontWeight: 500 }}>{item.name}</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: C.muted }}>{item.total} units</span>
              </div>
              <div style={{ marginTop: 6, height: 6, background: C.surface2, borderRadius: 99, overflow: "hidden" }}>
                <div style={{ height: "100%", borderRadius: 99, background: COLORS[i % COLORS.length], width: animated ? `${pct}%` : "0%", transition: "width 1s cubic-bezier(.4,0,.2,1)" }} />
              </div>
            </div>
          ); })}
        </div>
      )}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 18 }}>
        {mm.map(m => (
          <div key={m.label} style={{ background: C.surface2, borderRadius: 12, padding: 14, border: `1px solid ${C.border}` }}>
            <div style={{ fontSize: 11, color: C.muted, marginBottom: 6, fontWeight: 500 }}>{m.label}</div>
            <div style={{ fontFamily: "dans,sans-serif", fontWeight: 800, fontSize: 22, letterSpacing: -0.5 }}>{m.value}</div>
            <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>{m.sub}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

const NavGroup: FC<NavGroupProps> = ({ label, items, activeNav, setActiveNav }) => (
  <div>
    <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.5, textTransform: "uppercase", color: C.muted, padding: "8px 8px 6px", marginTop: 8 }}>{label}</div>
    {items.map(item => { const isActive = activeNav === item.label; return (
      <div key={item.label} className="ms-nav-item" onClick={() => setActiveNav(item.label)}
        style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 10, cursor: "pointer", fontSize: 14, fontWeight: 500, transition: "all .2s", marginBottom: 2, position: "relative", color: isActive ? C.accent : C.text, background: isActive ? `${C.accent}12` : "transparent" }}>
        {isActive && <div style={{ position: "absolute", left: 0, top: "50%", transform: "translateY(-50%)", width: 3, height: "60%", background: C.accent, borderRadius: "0 3px 3px 0" }} />}
        <span style={{ fontSize: 16 }}>{item.icon}</span>
        <span style={{ flex: 1 }}>{item.label}</span>
        {item.badge !== null && <span style={{ background: C.danger, color: "#fff", fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 20 }}>{item.badge}</span>}
      </div>
    ); })}
  </div>
);

const MediStockDashboard: FC = () => {
  useEffect(() => { injectFonts(); }, []);
  const navigate = useNavigate();

  const [activeNav, setActiveNav] = useState("Dashboard");
  const [activeFilter, setActiveFilter] = useState<FilterKey>("All");
  const [searchVal, setSearchVal] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("none");
  const [sortOpen, setSortOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editMedicine, setEditMedicine] = useState<Medicine | undefined>(undefined);
  const [showSaleDialog, setShowSaleDialog] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const inventoryRef = useRef<HTMLDivElement>(null);
  const [inventoryHighlight, setInventoryHighlight] = useState(false);

  // ── NEW: expanded batch rows state ──────────────────────────────────────────
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const toggleExpand = (name: string) => {
    setExpandedRows(prev => {
      const next = new Set(prev);
      next.has(name) ? next.delete(name) : next.add(name);
      return next;
    });
  };

  const [loading, setLoading] = useState(false);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [lowStock, setLowStock] = useState<Medicine[]>([]);
  const [expiring, setExpiring] = useState<Medicine[]>([]);
  const [sales, setSales] = useState<any[]>([]);

  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [locationStatus, setLocationStatus] = useState<LocationStatus>("idle");

  const [diseaseAI, setDiseaseAI] = useState<AIPrediction | null>(null);
  const [demandAI, setDemandAI] = useState<AIPrediction | null>(null);
  const [diseaseLoading, setDiseaseLoading] = useState(false);
  const [demandLoading, setDemandLoading] = useState(false);
  const aiLoadedRef = useRef(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [all, low, exp] = await Promise.all([getAllMedicines(), getLowStockMedicines(), getExpiringMedicines()]);
      setMedicines(all); setLowStock(low); setExpiring(exp);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const fetchSales = async () => {
    try {
      const res = await axios.get("http://localhost:8080/api/sales/all", { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } });
      setSales(res.data);
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    if (!navigator.geolocation) { setLocationStatus("error"); return; }
    setLocationStatus("detecting");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const loc = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
          setUserLocation(loc); setLocationStatus("done");
        } catch { setLocationStatus("error"); }
      },
      () => setLocationStatus("denied"),
      { timeout: 10000 }
    );
  }, []);

  const fetchPredictions = useCallback(async () => {
    if (!userLocation || medicines.length === 0) return;
    setDiseaseLoading(true);
    try { setDiseaseAI(await fetchAIPrediction(medicines, "disease", userLocation)); }
    catch { setDiseaseAI(null); }
    finally { setDiseaseLoading(false); }
    setDemandLoading(true);
    try { setDemandAI(await fetchAIPrediction(medicines, "demand", userLocation)); }
    catch { setDemandAI(null); }
    finally { setDemandLoading(false); }
  }, [medicines, userLocation]);

  useEffect(() => { fetchPredictions(); }, [fetchPredictions]);

  const aiTriggeredRef = useRef(false);

  const fetchAIPredictions = useCallback(async () => {
    if (!userLocation || medicines.length === 0) return;
    console.log("🚀 AI predictions for:", userLocation.city, "| medicines:", medicines.length);
    setDiseaseLoading(true);
    try { const result = await fetchAIPrediction(medicines, "disease", userLocation); setDiseaseAI(result); }
    catch (e) { console.error("❌ Disease AI:", e); setDiseaseAI(null); }
    finally { setDiseaseLoading(false); }
    setDemandLoading(true);
    try { const result = await fetchAIPrediction(medicines, "demand", userLocation); setDemandAI(result); }
    catch (e) { console.error("❌ Demand AI:", e); setDemandAI(null); }
    finally { setDemandLoading(false); }
  }, [medicines, userLocation]);

  useEffect(() => {
    if (medicines.length > 0 && userLocation && !aiTriggeredRef.current) {
      aiTriggeredRef.current = true;
      fetchAIPredictions();
    }
  }, [medicines, userLocation, fetchAIPredictions]);

  const handleRefreshAI = () => {
    if (!userLocation || !medicines.length) return;
    aiTriggeredRef.current = false;
    setDiseaseAI(null); setDemandAI(null);
    fetchAIPredictions();
  };

  const handleAddClick = () => { setEditMedicine(undefined); setDialogOpen(true); };
  const handleEditClick = (med: Medicine) => { setEditMedicine(med); setDialogOpen(true); };
  const handleSave = () => { fetchData(); fetchSales(); };
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    localStorage.removeItem("userLocation");
    navigate("/login");
  };
  const handleNavClick = (label: string) => {
    if (label === "Record Sale") { setShowSaleDialog(true); return; }
    if (label === "Sales Analytics") { navigate("/analytics"); return; }
    if (label === "Insights") { navigate("/insights"); return; }
    if (label === "User Dashboard") { navigate("/user-dashboard"); return; }
    if (label === "Inventory") {
      setActiveNav(label);
      setTimeout(() => { inventoryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, 50);
      setInventoryHighlight(true); setTimeout(() => setInventoryHighlight(false), 1500); return;
    }
    setActiveNav(label);
  };

  useEffect(() => {
    if (!sortOpen) return;
    const h = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest("#sort-dropdown-root")) setSortOpen(false); };
    document.addEventListener("mousedown", h); return () => document.removeEventListener("mousedown", h);
  }, [sortOpen]);

  useEffect(() => {
    if (!bellOpen) return;
    const h = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest("#bell-root")) setBellOpen(false); };
    document.addEventListener("mousedown", h); return () => document.removeEventListener("mousedown", h);
  }, [bellOpen]);

  useEffect(() => { fetchData(); fetchSales(); }, []);
  useEffect(() => { setCurrentPage(0); }, [activeFilter, searchVal, rowsPerPage]);

  const STATS: StatItem[] = [
    { id: 1, icon: "💊", label: "Total Medicines", value: medicines.length.toLocaleString(), change: `${medicines.reduce((s, m) => s + (m.quantity ?? 0), 0).toLocaleString()} units`, up: true, color: "teal" },
    { id: 2, icon: "⚠️", label: "Low Stock Alerts", value: lowStock.length.toString(), change: lowStock.length > 0 ? "needs reorder" : "all good", up: lowStock.length === 0, color: "amber" },
    { id: 3, icon: "🦠", label: "Disease Outbreak Alert", value: diseaseAI ? `${diseaseAI.restockCount}` : "—", change: diseaseAI ? "medicines to restock" : "scanning...", up: false, color: "white" as any, aiData: diseaseAI, aiLoading: diseaseLoading },
    { id: 4, icon: "📈", label: "High Demand Restock", value: demandAI ? `${demandAI.restockCount}` : "—", change: demandAI ? "medicines trending" : "scanning...", up: true, color: "yellow" as any, aiData: demandAI, aiLoading: demandLoading },
  ];

  // ── Map raw medicines to display items ──────────────────────────────────────
  //const mappedInventory = medicines.map(med => {
  const mappedInventory = medicines
  .filter((med) => med != null && med.id != null)
  .map((med) => {
    const maxQty = (med as any).maxQuantity ?? 100;
    const stockPct = Math.min(Math.round((med.quantity / maxQty) * 100), 100);
    //const ed = med.expiryDate ? new Date(med.expiryDate) : null, now = new Date();
    //const isLowStock = lowStock.some(l => l.id === med.id);
    const now = new Date();
    const ed = med.expiryDate && !isNaN(new Date(med.expiryDate).getTime())? new Date(med.expiryDate): null;
    const LOW_STOCK_THRESHOLD = 20;
    const isLowStock = med.quantity > 0 && med.quantity <= LOW_STOCK_THRESHOLD;
    const isExpiring = expiring.some(e => e.id === med.id);
    const isExpired = ed ? ed < now : false;
    const isBoth = isLowStock && isExpiring;

    //const isExpired = ed ? ed < now : false, isBoth = isLowStock && isExpiring;
    const status = isExpired ? "Expired" : med.quantity === 0 ? "Out of Stock" : isBoth ? "Low & Expiring" : isLowStock ? "Low Stock" : isExpiring ? "Expiring" : "In Stock";
    const statusColor = isExpired ? "#f7dddd" : med.quantity === 0 ? "#ef4444" : isBoth ? "#ff6b35" : isLowStock ? "#f59e0b" : isExpiring ? "#48ebf1" : "#10b981";
    return {
      id: med.id, name: med.name, brand: (med as any).brand ?? (med as any).manufacturer ?? "—",
      cat: med.category ?? "General", catColor: getCategoryColor(med.category ?? ""),
      stock: stockPct, qty: med.quantity,
      //expiry: ed ? (isExpired || isExpiring) ? `${med.expiryDate} ⚠` : med.expiryDate : "N/A",
      expiry: ed ? (isExpired || isExpiring) ? `${med.expiryDate} ⚠` : med.expiryDate ?? "N/A" : "N/A",
      status, statusColor, isLowStock, isExpiring, isExpired, isBoth, _original: med,
    };
  });

  // ── Group batches by medicine name ──────────────────────────────────────────
  const groupedInventory = Object.values(
    mappedInventory.reduce((acc, item) => {
      //const key = item.name.trim().toLowerCase();
      //const key = (item.name ?? "unknown").trim().toLowerCase();
      const normalizeKey = (name: string) =>  name.trim().toLowerCase()
          .toLowerCase()
          .replace(/\s+/g, " ")          // collapse multiple spaces → single space
          .replace(/\s*(mg|ml|mcg|g|iu|%)\b/gi, (_, unit) => unit.toLowerCase()); // remove space before units

    const key = normalizeKey(item.name ?? "unknown");
      if (!acc[key]) {
        acc[key] = {
          name: item.name, cat: item.cat, catColor: item.catColor, brand: item.brand,
          totalQty: 0, batches: [] as typeof mappedInventory,
          hasLowStock: false, hasExpiring: false, hasExpired: false, hasOutOfStock: false,
          worstStatus: "In Stock", worstStatusColor: C.success,
        };
      }
      acc[key].totalQty += item.qty;
      acc[key].batches.push(item);
      if (item.isLowStock)  acc[key].hasLowStock  = true;
      if (item.isExpiring)  acc[key].hasExpiring  = true;
      if (item.isExpired)   acc[key].hasExpired   = true;
      if (item.qty === 0)   acc[key].hasOutOfStock = true;
      return acc;
    }, {} as Record<string, any>)
    ).filter((g: any) => g != null && g.name != null)
          .map((g: any) => {
    // Compute worst status colour for the group
    // if (g.totalQty === 0)                          { g.worstStatus = "Out of Stock";       g.worstStatusColor = C.danger;   }
    // else if (g.hasExpired)                         { g.worstStatus = "Has Expired Batch";  g.worstStatusColor = "#ef4444";  }
    // else if (g.hasLowStock && g.hasExpiring)       { g.worstStatus = "Low & Expiring";     g.worstStatusColor = "#ff6b35";  }
    // else if (g.hasLowStock)                        { g.worstStatus = "Low Stock";          g.worstStatusColor = C.warning;  }
    // else if (g.hasExpiring)                        { g.worstStatus = "Expiring Soon";      g.worstStatusColor = "#48ebf1";  }
    // else                                           { g.worstStatus = "In Stock";           g.worstStatusColor = C.success;  }
    // return g;
    const hasHealthyBatch = g.batches.some((b: any) => b.qty > 20);
    const statusBadges: { label: string; color: string }[] = [];
    // if (g.totalQty === 0) {
    //     g.worstStatus = "Out of Stock";
    //     g.worstStatusColor = C.danger;
    //   } else if (g.hasExpired) {
    //     g.worstStatus = "Has Expired Batch";
    //     g.worstStatusColor = "#ef4444";
    //   } else if (g.hasLowStock && g.hasExpiring) {
    //     g.worstStatus = "Low & Expiring";
    //     g.worstStatusColor = "#ff6b35";
    //   } else if (g.hasLowStock) {
    //     // Only show Low Stock if there's no healthy in-stock batch covering demand
    //    // const hasHealthyBatch = g.batches.some((b: any) => b.qty > 20);
    //     g.worstStatus = hasHealthyBatch ? "In Stock" : "Low Stock";
    //     g.worstStatusColor = hasHealthyBatch ? C.success : C.warning;
    //   } else if (g.hasExpiring) {
    //     g.worstStatus = "Expiring Soon";
    //     g.worstStatusColor = "#48ebf1";
    //   } else {
    //     g.worstStatus = "In Stock";
    //     g.worstStatusColor = C.success;
    //   }
    //   return g;
    if (g.totalQty === 0) {
      statusBadges.push({ label: "Out of Stock", color: C.danger });
    } else {
      if (g.hasExpired) {
        statusBadges.push({ label: "Has Expired Batch", color: "#ef4444" });
      }
      if (g.hasLowStock && g.hasExpiring) {
      //   statusBadges.push({ label: "Low & Expiring", color: "#ff6b35" });
      // } else {
        // if (g.hasLowStock) {
        //   const hasHealthyBatch = g.batches.some((b: any) => b.qty > 20);
        //   if (!hasHealthyBatch) {
        //     statusBadges.push({ label: "Low Stock", color: C.warning });
        //   }
        // }
          const hasHealthyBatch = g.batches.some((b: any) => b.qty > 20 && !b.isExpiring);
              if (hasHealthyBatch) {
                statusBadges.push({ label: "Low Stock", color: C.warning });
                statusBadges.push({ label: "Expiring Soon", color: "#48ebf1" });
                statusBadges.push({ label: "In Stock", color: C.success });
              } else {
                statusBadges.push({ label: "Low Stock", color: C.warning });
                statusBadges.push({ label: "Expiring Soon", color: "#48ebf1" });
              }
            } 
            else if (g.hasLowStock) {
                  const hasHealthyBatch = g.batches.some((b: any) => b.qty > 20);
                  if (hasHealthyBatch) {
                    // one batch low, another healthy — show both
                    statusBadges.push({ label: "Low Stock", color: C.warning });
                    statusBadges.push({ label: "In Stock", color: C.success });
                  } else {
                    // all batches are low — just show low stock
                    statusBadges.push({ label: "Low Stock", color: C.warning });
                  }
                }
           // if (g.hasExpiring) {
          //statusBadges.push({ label: "Expiring Soon", color: "#48ebf1" });
          else if (g.hasExpiring) {
              const hasHealthyBatch = g.batches.some((b: any) => !b.isExpiring && b.qty > 0);
              if (hasHealthyBatch) {
                statusBadges.push({ label: "Expiring Soon", color: "#48ebf1" });
                statusBadges.push({ label: "In Stock", color: C.success });
              } else {
                statusBadges.push({ label: "Expiring Soon", color: "#48ebf1" });
              }
            }
        }
        
      
          // Fallback if nothing matched
    if (statusBadges.length === 0) {
      statusBadges.push({ label: "In Stock", color: C.success });
    }

    g.statusBadges = statusBadges;
    // Keep worstStatus for filter logic
    g.worstStatus = statusBadges[0].label;
    g.worstStatusColor = statusBadges[0].color;
    return g;
});

  // ── Filter + sort grouped inventory ─────────────────────────────────────────
  // const filteredGroups = groupedInventory.filter((g: any) => {
  //   const ms = searchVal === "" ||
  //     g.name.toLowerCase().includes(searchVal.toLowerCase()) ||
  //     g.brand.toLowerCase().includes(searchVal.toLowerCase());
  //   const mf = activeFilter === "All"     ? true
  //     : activeFilter === "Low"            ? g.hasLowStock
  //     : activeFilter === "Expiring"       ? g.hasExpiring
  //     : activeFilter === "InStock"        ? g.worstStatus === "In Stock"
  //     : activeFilter === "Expired"        ? g.hasExpired
  //     : true;
  //   return ms && mf;
  // }).sort((a: any, b: any) =>
  //   sortBy === "name"     ? a.name.localeCompare(b.name)
  //   : sortBy === "category" ? a.cat.localeCompare(b.cat)
  //   : sortBy === "quantity" ? b.totalQty - a.totalQty
  //   : 0
  // );


  const filteredGroups = groupedInventory
  .filter((g: any) => g != null && g.name != null)  // ← guard undefined groups
  .filter((g: any) => {
    const ms = searchVal === "" ||
      g.name.toLowerCase().includes(searchVal.toLowerCase()) ||
      g.brand.toLowerCase().includes(searchVal.toLowerCase());
    const mf = activeFilter === "All"      ? true
      : activeFilter === "Low"             ? g.hasLowStock
      : activeFilter === "Expiring"        ? g.hasExpiring
      : activeFilter === "InStock"         ? g.worstStatus === "In Stock"
      : activeFilter === "Expired"         ? g.hasExpired
      : true;
    return ms && mf;
  })
  .sort((a: any, b: any) =>
    sortBy === "name"      ? a.name.localeCompare(b.name)
    : sortBy === "category"  ? a.cat.localeCompare(b.cat)
    : sortBy === "quantity"  ? b.totalQty - a.totalQty
    : 0
    
  );

  const totalPages = Math.ceil(filteredGroups.length / rowsPerPage);
  const pagedGroups = filteredGroups.slice(currentPage * rowsPerPage, (currentPage + 1) * rowsPerPage);

  const FILTERS: FilterKey[] = ["All", "Low", "Expiring", "InStock", "Expired"];
  const SORT_OPTIONS = [
    { key: "none" as SortKey, label: "Default", icon: "↕" },
    { key: "name" as SortKey, label: "Medicine Name", icon: "🔤" },
    { key: "category" as SortKey, label: "Category", icon: "🏷" },
    { key: "quantity" as SortKey, label: "Quantity", icon: "🔢" },
  ];
  const TABLE_HEADERS = ["Medicine / Brand", "Category", "Stock Level", "Qty", "Expiry", "Status", "Action"];

  return (
    <div style={{ fontFamily: "DM Sans,sans-serif", background: C.bg, color: C.text, minHeight: "100vh", display: "flex", fontSize: 14 }}>

      {/* ── Sidebar ── */}
      <aside style={{ width: 250, background: C.surface, borderRight: `1px solid ${C.border}`, display: "flex", flexDirection: "column", position: "fixed", top: 0, left: 0, bottom: 0, zIndex: 100, overflowY: "auto" }}>
        <div style={{ padding: "24px 20px 20px", display: "flex", alignItems: "center", gap: 10, borderBottom: `1px solid ${C.border}` }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, fontSize: 20, background: `linear-gradient(135deg,${C.accent},${C.accent2})`, display: "flex", alignItems: "center", justifyContent: "center" }}>💊</div>
          <div style={{ fontFamily: "dans,sans-serif", fontWeight: 800, fontSize: 20, letterSpacing: -.5 }}>Medi<span style={{ color: C.accent }}>Stock</span></div>
        </div>
        <nav style={{ padding: "16px 12px", flex: 1 }}>
          <NavGroup label="Sales" items={NAV_SALES} activeNav={activeNav} setActiveNav={handleNavClick} />
          <NavGroup label="User" items={NAV_USER} activeNav={activeNav} setActiveNav={handleNavClick} />
        </nav>
        <div style={{ padding: "16px 12px", borderTop: `1px solid ${C.border}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 10, background: C.surface2 }}>
            <div style={{ width: 34, height: 34, borderRadius: "50%", flexShrink: 0, background: "linear-gradient(135deg,#6366f1,#8b5cf6)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 13, color: "#fff" }}>
              {(localStorage.getItem("username") ?? "U").slice(0, 2).toUpperCase()}
            </div>
            <div style={{ flex: 1, overflow: "hidden" }}>
              <div style={{ fontSize: 15, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{localStorage.getItem("username") ?? "User"}</div>
              <div style={{ fontSize: 11, color: userLocation ? C.accent : C.muted, marginTop: 1 }}>{userLocation ? `📍 ${userLocation.city}` : "Pharmacist "}</div>
            </div>
          </div>
          <button onClick={handleLogout} className="ms-btn-outline"
            style={{ ...btnStyle("outline"), width: "100%", marginTop: 10, justifyContent: "center", gap: 8, color: C.text, border: `1px solid ${C.text}22`, background: `${C.text}0d`, fontSize: 20 }}
            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = `${C.danger}22`; (e.currentTarget as HTMLButtonElement).style.borderColor = C.danger; }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = `${C.danger}0d`; (e.currentTarget as HTMLButtonElement).style.borderColor = `${C.danger}22`; }}>
            Logout
          </button>
        </div>
      </aside>

      {/* ── Main content ── */}
      <div style={{ marginLeft: 250, flex: 1, display: "flex", flexDirection: "column", minHeight: "100vh" }}>

        {/* ── Header ── */}
        <header style={{ background: C.surface, borderBottom: `1px solid ${C.border}`, padding: "0 28px", height: 64, display: "flex", alignItems: "center", gap: 12, position: "sticky", top: 0, zIndex: 50 }}>
          <div style={{ fontFamily: "Syne,sans-serif", fontWeight: 700, fontSize: 18, flex: 1 }}>
            Dashboard
            <span style={{ color: C.muted, fontWeight: 400, fontSize: 13, fontFamily: "DM Sans,sans-serif", marginLeft: 8 }}>
              · {new Date().toLocaleString("default", { weekday: "short", day: "numeric", month: "long", year: "numeric" })}
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, background: C.surface2, border: `1px solid ${C.border}`, borderRadius: 10, padding: "8px 14px", width: 230 }}>
            <span style={{ color: C.muted, fontSize: 13 }}>🔍</span>
            <input value={searchVal} onChange={e => setSearchVal(e.target.value)} placeholder="Search medicines…"
              style={{ background: "none", border: "none", color: C.text, fontSize: 13, fontFamily: "DM Sans,sans-serif", width: "100%" }} />
          </div>
          <div style={flexRow(8)}>
            <div style={{ position: "relative" }} id="bell-root">
              <div className="ms-icon-btn" onClick={() => setBellOpen(p => !p)}
                style={{ width: 38, height: 38, borderRadius: 10, background: C.surface2, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: C.muted, fontSize: 16, transition: "all .2s", position: "relative" }}>
                🔔
                {(lowStock.length + expiring.length) > 0 && (
                  <div style={{ position: "absolute", top: 6, right: 6, minWidth: 8, height: 8, borderRadius: "50%", background: C.danger, border: `2px solid ${C.surface}` }} />
                )}
              </div>
              {bellOpen && (
                <div style={{ position: "absolute", top: "calc(100% + 10px)", right: 0, zIndex: 300, width: 320, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, boxShadow: "0 12px 40px rgba(0,0,0,.5)", overflow: "hidden" }}>
                  <div style={{ padding: "14px 16px 10px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <div style={{ fontFamily: "Syne,sans-serif", fontWeight: 700, fontSize: 14 }}>Notifications</div>
                      <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>{lowStock.length + expiring.length} alerts need attention</div>
                    </div>
                    <span style={{ fontSize: 11, color: C.accent, fontWeight: 700, cursor: "pointer" }} onClick={() => setBellOpen(false)}>✕</span>
                  </div>
                  <div style={{ maxHeight: 340, overflowY: "auto" }}>
                    {lowStock.map(med => (
                      <div key={`low-${med.id}`} style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "12px 16px", borderBottom: `1px solid ${C.border}`, cursor: "default" }}
                        onMouseEnter={e => (e.currentTarget.style.background = C.surface2)}
                        onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                        <div style={{ width: 32, height: 32, borderRadius: 8, flexShrink: 0, background: `${C.warning}18`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>⚠️</div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 13, fontWeight: 700 }}>Low Stock — {med.name}</div>
                          <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>Only {med.quantity} units. Reorder soon.</div>
                        </div>
                        <div style={{ fontSize: 10, color: C.muted }}>now</div>
                      </div>
                    ))}
                    {expiring.map(med => (
                      <div key={`exp-${med.id}`} style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "12px 16px", borderBottom: `1px solid ${C.border}`, cursor: "default" }}
                        onMouseEnter={e => (e.currentTarget.style.background = C.surface2)}
                        onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                        <div style={{ width: 32, height: 32, borderRadius: 8, flexShrink: 0, background: `${C.danger}18`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>⏰</div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 13, fontWeight: 700 }}>Expiring — {med.name}</div>
                          <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>Expires {new Date(med.expiryDate).toLocaleDateString()}.</div>
                        </div>
                        <div style={{ fontSize: 10, color: C.muted }}>now</div>
                      </div>
                    ))}
                    {lowStock.length === 0 && expiring.length === 0 && (
                      <div style={{ padding: 24, textAlign: "center", color: C.muted, fontSize: 13 }}>
                        <div style={{ fontSize: 28, marginBottom: 8 }}>✅</div>All medicines are in good shape!
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
            <button className="ms-btn-primary" style={btnStyle("primary")} onClick={handleAddClick}>Add Medicine</button>
          </div>
        </header>

        {/* ── Page body ── */}
        <div style={{ padding: 28, flex: 1 }}>

          {/* Location banners */}
          {locationStatus === "detecting" && (
            <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 18px", borderRadius: 12, marginBottom: 20, background: `${C.accent}0d`, border: `1px solid ${C.accent}22`, fontSize: 13, color: C.muted, animation: "aiPulse 2s ease infinite" }}>
              <div style={{ width: 14, height: 14, borderRadius: "50%", border: `2px solid ${C.accent}`, borderTopColor: "transparent", animation: "spin 0.8s linear infinite", flexShrink: 0 }} />
              <span><strong style={{ color: C.text }}>Detecting your location…</strong> AI predictions will be personalized to your city once GPS is confirmed.</span>
            </div>
          )}
          {locationStatus === "denied" && (
            <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 18px", borderRadius: 12, marginBottom: 20, background: `${C.warning}0d`, border: `1px solid ${C.warning}22`, fontSize: 13, color: C.muted }}>
              <span style={{ fontSize: 18 }}>📍</span>
              <span><strong style={{ color: C.text }}>Location access denied.</strong> Enable location in your browser for city-specific disease and demand alerts.</span>
            </div>
          )}
          {locationStatus === "done" && userLocation && (
            <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 18px", borderRadius: 12, marginBottom: 20, background: `${C.success}0d`, border: `1px solid ${C.success}22`, fontSize: 13, color: C.muted }}>
              <span style={{ fontSize: 18 }}>✅</span>
              <span style={{ fontSize: 16 }}>
                <strong style={{ color: C.text, fontSize: 20 }}>Location confirmed: {userLocation.display}.</strong>{" "}
                AI predictions are now tailored to diseases and demand trends in your area.
              </span>
            </div>
          )}

          {/* Stat cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16, marginBottom: 24, alignItems: "stretch" }}>
            {STATS.map((st, i) => <StatCard key={st.id} {...st} delay={i * 0.06} />)}
          </div>

          {/* ── Inventory table ── */}
          <div ref={inventoryRef} style={{ ...cardStyle(), marginBottom: 20, transition: "border-color .3s,box-shadow .3s", border: inventoryHighlight ? `1.5px solid ${C.accent}` : `1px solid ${C.border}`, boxShadow: inventoryHighlight ? `0 0 0 3px ${C.accent}22` : "none", animation: inventoryHighlight ? "invPulse 1.5s ease" : "none" }}>
            <div style={flexRow(0, "center", "space-between")}>
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontFamily: "Syne,sans-serif", fontWeight: 700, fontSize: 25 }}>Inventory Overview</div>
                <div style={{ fontSize: 13, color: C.muted, marginTop: 2 }}>Real-time stock levels · {filteredGroups.length} medicines</div>
              </div>
              <div style={flexRow(10)}>
                <div style={{ display: "flex", gap: 4, background: C.surface2, padding: 4, borderRadius: 10 }}>
                  {FILTERS.map(f => (
                    <button key={f} onClick={() => setActiveFilter(f)}
                      style={{ padding: "7px 14px", borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: "pointer", border: "none", fontFamily: "DM Sans,sans-serif", transition: "all .2s", background: activeFilter === f ? C.surface : "transparent", color: activeFilter === f ? C.text : C.muted, boxShadow: activeFilter === f ? "0 1px 4px rgba(0,0,0,.3)" : "none" }}>{f}</button>
                  ))}
                </div>
                <div id="sort-dropdown-root" style={{ position: "relative" }}>
                  <button className="ms-btn-outline" onClick={() => setSortOpen(p => !p)} style={{ ...btnStyle("outline"), gap: 8 }}>
                    <span>↕</span>Sort by{sortBy !== "none" ? `: ${SORT_OPTIONS.find(s => s.key === sortBy)?.label}` : ""}
                    <span style={{ fontSize: 10, marginLeft: 2 }}>{sortOpen ? "▲" : "▼"}</span>
                  </button>
                  {sortOpen && (
                    <div style={{ position: "absolute", top: "calc(100% + 8px)", right: 0, zIndex: 200, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: 6, minWidth: 180, boxShadow: "0 8px 32px rgba(0,0,0,.4)" }}>
                      {SORT_OPTIONS.map(opt => (
                        <div key={opt.key} onMouseDown={e => { e.preventDefault(); setSortBy(opt.key); setSortOpen(false); }}
                          style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: sortBy === opt.key ? 700 : 400, color: sortBy === opt.key ? C.accent : C.text, background: sortBy === opt.key ? `${C.accent}12` : "transparent" }}
                          onMouseEnter={e => (e.currentTarget.style.background = C.surface2)}
                          onMouseLeave={e => (e.currentTarget.style.background = sortBy === opt.key ? `${C.accent}12` : "transparent")}>
                          <span>{opt.icon}</span>{opt.label}
                          {sortBy === opt.key && <span style={{ marginLeft: "auto", fontSize: 12 }}>✓</span>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>{TABLE_HEADERS.map(h => (
                    <th key={h} style={{ textAlign: "left", fontSize: 12, fontWeight: 700, letterSpacing: .8, textTransform: "uppercase", color: C.muted, padding: "10px 14px", borderBottom: `1px solid ${C.border}` }}>{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={TABLE_HEADERS.length} style={{ textAlign: "center", padding: 40, color: C.muted }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
                        <div style={{ width: 16, height: 16, borderRadius: "50%", border: `2px solid ${C.accent}`, borderTopColor: "transparent", animation: "spin 0.7s linear infinite" }} />
                        Loading medicines...
                      </div>
                    </td></tr>
                  ) : filteredGroups.length === 0 ? (
                    <tr><td colSpan={TABLE_HEADERS.length} style={{ textAlign: "center", padding: 40, color: C.muted, fontSize: 18 }}>
                      No medicines found{searchVal ? ` for "${searchVal}"` : ""}.
                    </td></tr>
                  ) : pagedGroups.map((group: any, i: number) => {
                    const isExpanded = expandedRows.has(group.name.toLowerCase());
                    const hasBatches = group.batches.length > 1;
                    const borderB = i < pagedGroups.length - 1 ? `1px solid ${C.border}` : "none";
                    const tdBase: CSSProperties = { padding: "13px 14px", borderBottom: borderB };

                    // Total stock % across all batches
                    const totalMaxQty = group.batches.length * 100;
                    const totalStockPct = Math.min(Math.round((group.totalQty / totalMaxQty) * 100), 100);

                    return (
                      <>
                        {/* ── Group / parent row ── */}
                        <tr key={`group-${group.name}`} className="ms-tbl-row"
                          style={{ background: isExpanded ? `${C.accent}08` : undefined }}>
                          <td style={tdBase}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              {/* Expand toggle — only if multiple batches */}
                              {hasBatches && (
                                <span
                                  onClick={() => toggleExpand(group.name.toLowerCase())}
                                  style={{
                                    cursor: "pointer", fontSize: 11, color: C.accent,
                                    width: 20, height: 20, borderRadius: 4, flexShrink: 0,
                                    background: `${C.accent}18`, display: "flex",
                                    alignItems: "center", justifyContent: "center",
                                    userSelect: "none", border: `1px solid ${C.accent}33`,
                                    transition: "all .2s",
                                  }}
                                  title={isExpanded ? "Collapse batches" : "Expand batches"}
                                >
                                  {isExpanded ? "▾" : "▸"}
                                </span>
                              )}
                              <div>
                                <div style={{ fontWeight: 700, fontSize: 14 }}>{group.name}</div>
                                <div style={{ fontSize: 11, color: C.muted }}>{group.brand}</div>
                                {hasBatches && (
                                  <div style={{ fontSize: 10, color: C.accent, marginTop: 2, display: "flex", alignItems: "center", gap: 4 }}>
                                    <span style={{ width: 6, height: 6, borderRadius: "50%", background: C.accent, display: "inline-block" }} />
                                    {group.batches.length} batches · {group.totalQty} units total
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td style={tdBase}>
                            <span style={{ display: "inline-flex", alignItems: "center", padding: "3px 10px", borderRadius: 20, fontSize: 12, fontWeight: 700, background: `${group.catColor}22`, color: group.catColor }}>
                              {group.cat}
                            </span>
                          </td>
                          <td style={tdBase}><StockBar pct={totalStockPct} /></td>
                          <td style={{ ...tdBase, fontWeight: 700, color: group.totalQty === 0 ? C.danger : group.totalQty < 20 ? C.warning : C.text }}>
                            {group.totalQty}
                          </td>
                          <td style={{ ...tdBase, fontSize: 13, color: C.muted }}>
                            {hasBatches
                              ? <span style={{ fontSize: 11, color: C.accent, fontWeight: 600 }}>▸ {group.batches.length} batches</span>
                              //: <span style={{ color: group.batches[0].expiry.includes("⚠") ? C.danger : C.text, fontWeight: group.batches[0].expiry.includes("⚠") ? 700 : 400 }}>{group.batches[0].expiry}</span>
                              : (() => {
                                   const exp = group.batches[0]?.expiry ?? "N/A";
                                    return (
                                      <span style={{
                                        color: exp.includes("⚠") ? C.danger : C.text,
                                        fontWeight: exp.includes("⚠") ? 700 : 400
                                      }}>
                                        {exp}
                                      </span>
                                    );
                                  })()
                            }
                          </td>
                          {/* <td style={tdBase}>
                            <span style={{ display: "inline-flex", alignItems: "center", padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700, background: `${group.worstStatusColor}22`, color: group.worstStatusColor }}>
                              {group.worstStatus}
                            </span>
                          </td> */}
                          <td style={tdBase}>
                              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                                {(group.statusBadges ?? [{ label: group.worstStatus, color: group.worstStatusColor }])
                                  .map((badge: { label: string; color: string }) => (
                                    <span
                                      key={badge.label}
                                      style={{
                                        display: "inline-flex", alignItems: "center",
                                        padding: "3px 10px", borderRadius: 20,
                                        fontSize: 11, fontWeight: 700,
                                        background: `${badge.color}22`,
                                        color: badge.color,
                                        whiteSpace: "nowrap",
                                      }}
                                    >
                                      {badge.label}
                                    </span>
                                  ))
                                }
                              </div>
                            </td>
                          <td style={tdBase}>
                            {/* <button className="ms-btn-outline" onClick={() => handleEditClick(group.batches[0]._original)} style={{ ...btnStyle("outline"), padding: "5px 12px", fontSize: 12 }}>✏️ Edit</button> */}
                            <td style={tdBase}>
                                <button
                                  className="ms-btn-outline"
                                  onClick={() => {
                                    if (group.batches.length === 1) {
                                      // single batch — go straight to edit
                                      handleEditClick(group.batches[0]._original);
                                    } else {
                                      // multiple batches — expand so user can pick which batch to edit
                                      toggleExpand(group.name.toLowerCase());
                                    }
                                  }}
                                  style={{ ...btnStyle("outline"), padding: "5px 12px", fontSize: 12 }}
                                  title={group.batches.length === 1 ? "Edit this medicine" : "Expand to select a batch to edit"}
                                >
                                  {group.batches.length === 1
                                    ? "✏️ Edit"
                                    : isExpanded ? "▾ Close" : "✏️ Edit Batch"}
                                </button>
                              </td>
                          </td>
                        </tr>

                        {/* ── Expanded batch sub-rows ── */}
                        {isExpanded && group.batches.map((batch: any, bi: number) => (
                          <tr key={`${group.name}-batch-${bi}`} className="ms-tbl-row batch-row"
                            style={{
                              background: batch.isExpired ? "rgba(204,188,188,0.06)" : `${C.accent}04`,
                              borderLeft: batch.isExpired ? "3px solid #dc2626" : `3px solid ${C.accent}44`,
                            }}>
                            <td style={{ ...tdBase, paddingLeft: 44 }}>
                              <div style={{ fontSize: 12, color: C.muted, fontWeight: 600, marginBottom: 2 }}>
                                ↳ Batch {bi + 1}
                              </div>
                              {batch.isExpired && (
                                <span style={{ display: "inline-flex", alignItems: "center", padding: "1px 7px", borderRadius: 20, fontSize: 10, fontWeight: 800, background: "rgba(226,235,235,0.96)", color: "#dc2626", letterSpacing: .6, textTransform: "uppercase" }}>
                                  ⛔ Expired
                                </span>
                              )}
                              {batch.qty === 0 && !batch.isExpired && (
                                <span style={{ display: "inline-flex", alignItems: "center", padding: "1px 7px", borderRadius: 20, fontSize: 10, fontWeight: 800, background: `${C.danger}18`, color: C.danger, letterSpacing: .6 }}>
                                  ✗ Sold Out
                                </span>
                              )}
                            </td>
                            <td style={tdBase} />
                            <td style={tdBase}><StockBar pct={batch.stock} /></td>
                            <td style={{ ...tdBase, fontWeight: 700, color: batch.qty === 0 ? C.danger : batch.qty <= 20 ? C.warning : C.text }}>
                              {batch.qty}
                            </td>
                            <td style={{ ...tdBase, fontSize: 13, color: batch.expiry.includes("⚠") ? C.danger : C.text, fontWeight: batch.expiry.includes("⚠") ? 700 : 400 }}>
                              {batch.expiry}
                            </td>
                            <td style={tdBase}>
                              <span style={{ display: "inline-flex", alignItems: "center", padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700, background: `${batch.statusColor}22`, color: batch.statusColor }}>
                                {batch.status}
                              </span>
                            </td>
                            <td style={tdBase}>
                              <button className="ms-btn-outline" onClick={() => handleEditClick(batch._original)} style={{ ...btnStyle("outline"), padding: "5px 12px", fontSize: 12 }}>✏️ Edit</button>
                            </td>
                          </tr>
                        ))}
                      </>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 16, paddingTop: 14, borderTop: `1px solid ${C.border}`, fontSize: 12, color: C.muted, flexWrap: "wrap", gap: 10 }}>
              <div style={flexRow(12)}>
                
                <span>Showing {filteredGroups.length === 0 ? 0 : currentPage * rowsPerPage + 1}–{Math.min((currentPage + 1) * rowsPerPage, filteredGroups.length)} of {filteredGroups.length} medicines</span>
                <div style={flexRow(6)}><span>Rows:</span>
                  {[5, 10, 15].map(n => (
                    <button key={n} onClick={() => setRowsPerPage(n)} style={{ padding: "3px 10px", borderRadius: 6, fontSize: 12, cursor: "pointer", border: `1px solid ${C.border}`, fontFamily: "DM Sans,sans-serif", background: rowsPerPage === n ? C.accent : C.surface2, color: rowsPerPage === n ? "#0b0f1a" : C.muted, fontWeight: rowsPerPage === n ? 700 : 400 }}>{n}</button>
                  ))}
                </div>
              </div>
              <div style={flexRow(4)}>
                <button disabled={currentPage === 0} onClick={() => setCurrentPage(p => p - 1)} style={{ ...btnStyle("outline"), padding: "5px 12px", fontSize: 12, opacity: currentPage === 0 ? 0.35 : 1, cursor: currentPage === 0 ? "not-allowed" : "pointer" }}>← Prev</button>
                {Array.from({ length: totalPages }, (_, idx) => idx).map(idx => (
                  <button key={idx} onClick={() => setCurrentPage(idx)} style={{ ...btnStyle("outline"), padding: "5px 11px", fontSize: 12, background: currentPage === idx ? C.accent : C.surface2, color: currentPage === idx ? "#0b0f1a" : C.muted, fontWeight: currentPage === idx ? 700 : 400, border: currentPage === idx ? "none" : `1px solid ${C.border}` }}>{idx + 1}</button>
                ))}
                <button disabled={currentPage >= totalPages - 1} onClick={() => setCurrentPage(p => p + 1)} style={{ ...btnStyle("outline"), padding: "5px 12px", fontSize: 12, opacity: currentPage >= totalPages - 1 ? 0.35 : 1, cursor: currentPage >= totalPages - 1 ? "not-allowed" : "pointer" }}>Next →</button>
              </div>
            </div>
          </div>

          {/* ── Bottom charts ── */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 20 }}>
            <div style={cardStyle()}>
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontFamily: "dans,sans-serif", fontWeight: 700, fontSize: 20 }}>Stock by Category</div>
                <div style={{ fontSize: 13, color: C.muted, marginTop: 2 }}>Distribution of {medicines.length} SKUs</div>
              </div>
              <DonutChart medicines={medicines} />
            </div>
            <div style={cardStyle()}>
              <div style={flexRow(0, "flex-start", "space-between")}>
                <div style={{ marginBottom: 20 }}>
                  <div style={{ fontFamily: "dans,sans-serif", fontWeight: 700, fontSize: 20 }}>Expiry Timeline</div>
                  <div style={{ fontSize: 13, color: C.muted, marginTop: 2 }}>Upcoming expirations ({expiring.length})</div>
                </div>
                <span style={{ fontSize: 13, color: C.accent, fontWeight: 700, cursor: "pointer" }}>View All</span>
              </div>
              <ExpiryTimeline expiring={expiring} />
            </div>
            <div style={cardStyle()}>
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontFamily: "dans,sans-serif", fontWeight: 700, fontSize: 20 }}>Top Sold This Month</div>
                <div style={{ fontSize: 13, color: C.muted, marginTop: 2 }}>By dispensation volume</div>
              </div>
              <ProgressUsage sales={sales} />
            </div>
          </div>
        </div>
      </div>

      {/* ── Dialogs ── */}
      <AddMedicineDialog open={dialogOpen} onClose={() => setDialogOpen(false)} onSave={handleSave} editMedicine={editMedicine} medicines={medicines} />
      {showSaleDialog && (
        <RecordSaleDialog open={showSaleDialog} medicines={medicines} onSaleRecorded={() => { fetchData(); fetchSales(); }} onClose={() => setShowSaleDialog(false)} />
      )}
    </div>
  );
};

export default MediStockDashboard;
