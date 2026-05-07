import { useState, useEffect, useRef, type CSSProperties, type FC } from "react";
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

// ─── TYPES ────────────────────────────────────────────────────────────────────

type ColorKey = "teal" | "blue" | "amber" | "red" | "green" | "purple" | "muted";
type AlertType = "err" | "warn" | "ok" | "info";
type UrgencyKey = "red" | "amber" | "muted";
type BtnVariant = "primary" | "outline";
type FilterKey = "All" | "Low" | "Expiring" | "InStock" | "Expired";
type SortKey = "none" | "name" | "category" | "quantity";

interface StatItem {
  id: number;
  icon: string;
  label: string;
  value: string;
  change: string;
  up: boolean;
  color: ColorKey;
}

interface AlertItem {
  id: number;
  type: AlertType;
  icon: string;
  title: string;
  desc: string;
  time: string;
}

interface DonutSegment {
  label: string;
  pct: number;
  color: string;
}

interface ExpiryItem {
  day: string;
  mon: string;
  name: string;
  detail: string;
  qty: string;
  urgency: UrgencyKey;
}

interface UsageItem {
  name: string;
  pct: number;
  color: string;
}

interface NavItem {
  icon: string;
  label: string;
  badge: number | null;
}

interface StatCardProps {
  icon: string;
  label: string;
  value: string;
  change: string;
  up: boolean;
  color: ColorKey;
  delay: number;
}

interface AlertItemProps {
  type: AlertType;
  icon: string;
  title: string;
  desc: string;
  time: string;
}

interface StockBarProps {
  pct: number;
}

interface NavGroupProps {
  label: string;
  items: NavItem[];
  activeNav: string;
  setActiveNav: (label: string) => void;
}

// ─── DATA ─────────────────────────────────────────────────────────────────────

// STATS are now computed dynamically from backend data inside the component

const ALERTS: AlertItem[] = [
  { id:1, type:"err",  icon:"⚠️", title:"Amoxicillin 500mg — Critical Low",        desc:"Only 12 strips remaining. Reorder point breached.",          time:"2 min ago"  },
  { id:2, type:"warn", icon:"⏰", title:"Ceftriaxone Batch #B2204 — Expiring Soon", desc:"Expires in 14 days. Qty: 340 vials. Take action.",           time:"18 min ago" },
  { id:3, type:"ok",   icon:"✅", title:"PO-2024-0089 Received",                    desc:"150 items from MedSupply Co. verified & stocked.",            time:"1 hr ago"   },
  { id:4, type:"info", icon:"🚚", title:"Purchase Order PO-2024-0092 Shipped",      desc:"ETA: March 23, 2026. 8 line items en route.",                time:"3 hr ago"   },
];

const DONUT_SEGMENTS: DonutSegment[] = [
  { label:"Antibiotics", pct:28, color:"#00d4aa" },
  { label:"Cardiac",     pct:19, color:"#3b82f6" },
  { label:"Analgesic",   pct:16, color:"#f59e0b" },
  { label:"GI Tract",    pct:14, color:"#8b5cf6" },
  { label:"Others",      pct:23, color:"#475569" },
];

const EXPIRY_ITEMS: ExpiryItem[] = [
  { day:"23", mon:"Mar", name:"Ceftriaxone 1g",   detail:"Batch B-2204 · Lupin",        qty:"340 vials", urgency:"red"   },
  { day:"05", mon:"Apr", name:"Metformin 500mg",  detail:"Batch B-2291 · Dr Reddy's",   qty:"384 tabs",  urgency:"amber" },
  { day:"18", mon:"Apr", name:"Insulin Glargine", detail:"Batch B-1882 · Novo Nordisk", qty:"28 pens",   urgency:"amber" },
  { day:"12", mon:"May", name:"Amlodipine 5mg",   detail:"Batch B-1940 · Pfizer",       qty:"620 tabs",  urgency:"muted" },
];

const TOP_USAGE: UsageItem[] = [
  { name:"Paracetamol 650mg",  pct:94, color:"#00d4aa" },
  { name:"Amoxicillin 500mg",  pct:78, color:"#3b82f6" },
  { name:"Metformin 500mg",    pct:65, color:"#8b5cf6" },
  { name:"Atorvastatin 10mg",  pct:52, color:"#f59e0b" },
  { name:"Pantoprazole 40mg",  pct:41, color:"#ec4899" },
  { name:"Amlodipine 5mg",     pct:34, color:"#10b981" },
];

// ─── NAV ITEMS ────────────────────────────────────────────────────────────────
const NAV_MAIN: NavItem[] = [
  // { icon:"📊", label:"Dashboard", badge:null },
  { icon:"📦", label:"Inventory", badge:null },
];
const NAV_SALES: NavItem[] = [
  { icon:"🛒", label:"Record Sale",     badge:null },
  { icon:"📈", label:"Sales Analytics", badge:null },
  { icon:"💡", label:"Insights",        badge:null },
];
const NAV_USER: NavItem[] = [
  { icon:"👤", label:"User Dashboard", badge:null },
];

// ─── THEME ────────────────────────────────────────────────────────────────────

const C = {
  bg:       "#0b0f1a",
  surface:  "#111827",
  surface2: "#1a2235",
  surface3: "#1f2d47",
  border:   "rgba(255,255,255,0.07)",
  text:     "#e8edf5",
  muted:    "#6b7a99",
  accent:   "#00d4aa",
  accent2:  "#3b82f6",
  warning:  "#f59e0b",
  danger:   "#ef4444",
  success:  "#10b981",
} as const;

const COLOR_MAP: Record<ColorKey, string> = {
  teal:   "#00d4aa",
  blue:   "#3b82f6",
  amber:  "#f59e0b",
  red:    "#ef4444",
  green:  "#10b981",
  purple: "#8b5cf6",
  muted:  "#6b7a99",
};

const URGENCY_MAP: Record<UrgencyKey, string> = {
  red:   C.danger,
  amber: C.warning,
  muted: C.muted,
};

// ─── CATEGORY COLOR MAP ───────────────────────────────────────────────────────

const getCategoryColor = (category: string): string => {
  const map: Record<string, string> = {
    antibiotic:   "#3b82f6",
    analgesic:    "#f59e0b",
    antidiabetic: "#8b5cf6",
    cardiac:      "#10b981",
    gi:           "#ec4899",
    general:      "#6b7a99",
  };
  return map[category?.toLowerCase()] ?? "#6366f1";
};

// ─── STYLE HELPERS ─────────────────────────────────────────────────────────────

const flexRow = (gap = 0, align = "center", justify = "flex-start"): CSSProperties => ({
  display: "flex", alignItems: align, justifyContent: justify, gap,
});

const cardStyle = (extra: CSSProperties = {}): CSSProperties => ({
  background: C.surface,
  border: `1px solid ${C.border}`,
  borderRadius: 16,
  padding: 22,
  ...extra,
});

// ✅ Fixed: accepts both ColorKey and hex string
const pillStyle = (color: string): CSSProperties => {
  const resolvedColor = COLOR_MAP[color as ColorKey] ?? color;
  return {
    display: "inline-flex", alignItems: "center", gap: 4,
    padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700,
    background: `${resolvedColor}22`, color: resolvedColor,
  };
};

const btnStyle = (variant: BtnVariant = "primary"): CSSProperties => ({
  display: "inline-flex", alignItems: "center", gap: 7,
  padding: "9px 18px", borderRadius: 10, fontSize: 13, fontWeight: 700,
  cursor: "pointer", border: "none", fontFamily: "inherit", transition: "all .2s",
  ...(variant === "primary"
    ? { background: C.accent, color: "#0b0f1a" }
    : { background: "transparent", color: C.text, border: `1px solid ${C.border}` }),
});

// ─── FONT INJECTION ───────────────────────────────────────────────────────────

const injectFonts = (): void => {
  if (document.getElementById("ms-fonts")) return;
  const link = document.createElement("link");
  link.id   = "ms-fonts";
  link.rel  = "stylesheet";
  link.href = "https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=Syne:wght@400;600;700;800&display=swap";
  document.head.appendChild(link);

  const style = document.createElement("style");
  style.textContent = `
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: ${C.bg}; color: ${C.text}; }
    ::-webkit-scrollbar { width: 4px; height: 4px; }
    ::-webkit-scrollbar-thumb { background: ${C.surface3}; border-radius: 99px; }
    @keyframes fadeUp  { from { opacity:0; transform:translateY(14px) } to { opacity:1; transform:translateY(0) } }
    @keyframes pulse   { 0%  { box-shadow: 0 0 0 0 rgba(16,185,129,.6) } 70% { box-shadow: 0 0 0 8px rgba(16,185,129,0) } 100% { box-shadow: 0 0 0 0 rgba(16,185,129,0) } }
    @keyframes spin    { to { transform: rotate(360deg) } }
    @keyframes invPulse { 0%,100% { box-shadow: 0 0 0 0 rgba(0,212,170,0) } 40% { box-shadow: 0 0 0 6px rgba(0,212,170,0.45) } }
    .ms-nav-item:hover   { background: ${C.surface2} !important; color: ${C.text} !important; }
    .ms-stat-card:hover  { transform: translateY(-3px); box-shadow: 0 8px 32px rgba(0,0,0,.35); }
    .ms-icon-btn:hover   { background: ${C.surface3} !important; color: ${C.text} !important; }
    .ms-tbl-row:hover td { background: rgba(255,255,255,.02); }
    .ms-btn-primary:hover{ background: #00bfa0 !important; transform: translateY(-1px); box-shadow: 0 4px 16px rgba(0,212,170,.3); }
    .ms-btn-outline:hover{ background: ${C.surface2} !important; }
    .ms-chart-bar:hover  { opacity: .7; }
    input::placeholder   { color: ${C.muted}; }
    input, select        { outline: none; }
  `;
  document.head.appendChild(style);
};

// ─── SUB-COMPONENTS ──────────────────────────────────────────────────────────

const StatCard: FC<StatCardProps> = ({ icon, label, value, change, up, color, delay }) => {
  const col = COLOR_MAP[color];
  return (
    <div className="ms-stat-card" style={{
      background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16,
      padding: 20, position: "relative", overflow: "hidden", cursor: "default",
      transition: "transform .2s, box-shadow .2s",
      animation: `fadeUp .4s ease ${delay}s both`,
    }}>
      <div style={{ position:"absolute", top:0, left:0, right:0, height:2,
        background:`linear-gradient(90deg,${col},${col}88)` }}/>
      <div style={flexRow(0, "flex-start", "space-between")}>
        <div style={{ width:42, height:42, borderRadius:12, display:"flex",
          alignItems:"center", justifyContent:"center", fontSize:20,
          background:`${col}18`, marginBottom:14 }}>{icon}</div>
        <span style={{ fontSize:15, fontWeight:700, color: up ? C.success : C.warning,
          display:"flex", alignItems:"center", gap:4 }}>
          {up ? "↑" : "↓"} {change}
        </span>
      </div>
      <div style={{ fontFamily:"dans,sans-serif", fontSize:30, fontWeight:800,
        letterSpacing:-1, marginBottom:4 }}>{value}</div>
      <div style={{ fontSize:15, color:C.muted }}>{label}</div>
    </div>
  );
};

const AlertCard: FC<AlertItemProps> = ({ type, icon, title, desc, time }) => {
  const bgMap: Record<AlertType, string> = {
    err:  `${C.danger}18`, warn: `${C.warning}18`,
    ok:   `${C.success}18`, info: `${C.accent2}18`,
  };
  const fgMap: Record<AlertType, string> = {
    err: C.danger, warn: C.warning, ok: C.success, info: C.accent2,
  };
  return (
    <div style={{ display:"flex", alignItems:"flex-start", gap:12, padding:14,
      borderRadius:12, background:C.surface2, border:`1px solid ${C.border}` }}>
      <div style={{ width:34, height:34, borderRadius:9, flexShrink:0,
        display:"flex", alignItems:"center", justifyContent:"center",
        fontSize:14, background:bgMap[type], color:fgMap[type] }}>{icon}</div>
      <div style={{ flex:1 }}>
        <div style={{ fontSize:13, fontWeight:700, marginBottom:2 }}>{title}</div>
        <div style={{ fontSize:12, color:C.muted, lineHeight:1.5 }}>{desc}</div>
        <div style={{ fontSize:11, color:C.muted, marginTop:4 }}>{time}</div>
      </div>
    </div>
  );
};

const StockBar: FC<StockBarProps> = ({ pct }) => {
  const color = pct > 50 ? C.success : pct > 25 ? C.warning : C.danger;
  return (
    <div style={flexRow(10)}>
      <div style={{ flex:1, height:5, background:C.surface3, borderRadius:99,
        overflow:"hidden", minWidth:60 }}>
        <div style={{ width:`${pct}%`, height:"100%", borderRadius:99, background:color }}/>
      </div>
      <span style={{ fontSize:15, color, fontWeight:700 }}>{pct}%</span>
    </div>
  );
};

interface DonutChartProps { medicines: Medicine[] }
const DonutChart: FC<DonutChartProps> = ({ medicines }) => {
  // Build category distribution from real medicines data
  const catMap: Record<string, number> = {};
  medicines.forEach(m => {
    const cat = m.category ?? "General";
    catMap[cat] = (catMap[cat] ?? 0) + 1;
  });
  const total = medicines.length || 1;
  const COLORS = ["#00d4aa","#3b82f6","#f59e0b","#8b5cf6","#ec4899","#10b981","#475569"];
  const segments = Object.entries(catMap).map(([label, count], i) => ({
    label,
    pct: Math.round((count / total) * 100),
    color: COLORS[i % COLORS.length],
    count,
  }));

  const r = 40, cx = 55, cy = 55;
  const circ = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div style={flexRow(24, "center")}>
      <svg width={110} height={110} viewBox="0 0 110 110" style={{ flexShrink:0 }}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={C.surface2} strokeWidth={18}/>
        {segments.map((seg, i) => {
          const dash = (seg.pct / 100) * circ;
          const el = (
            <circle key={i} cx={cx} cy={cy} r={r} fill="none"
              stroke={seg.color} strokeWidth={18}
              strokeDasharray={`${dash} ${circ}`}
              strokeDashoffset={-offset}
              transform={`rotate(-90 ${cx} ${cy})`}/>
          );
          offset += dash;
          return el;
        })}
        <text x={cx} y={51} textAnchor="middle" fill={C.text}
          fontSize={18} fontWeight={800} fontFamily="dans,sans-serif">{medicines.length}</text>
        {/* <text x={cx} y={64} textAnchor="middle" fill={C.muted} fontSize={11}>SKUs</text> */}
      </svg>
      <div style={{ display:"flex", flexDirection:"column", gap:10, flex:1 }}>
        {segments.length === 0
          ? <span style={{ fontSize:12, color:C.muted }}>No data</span>
          : segments.map((seg) => (
          <div key={seg.label} style={flexRow(10)}>
            <div style={{ width:10, height:10, borderRadius:3, background:seg.color, flexShrink:0 }}/>
            <span style={{ fontSize:12, color:C.muted, flex:1 }}>{seg.label}</span>
            <span style={{ fontSize:13, fontWeight:800 }}>{seg.pct}%</span>
          </div>
        ))}
      </div>
    </div>
  );
};

interface ExpiryTimelineProps { expiring: Medicine[] }
const ExpiryTimeline: FC<ExpiryTimelineProps> = ({ expiring }) => {
  // Sort by nearest expiry first
  const sorted = [...expiring].sort((a, b) =>
    new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime()
  ).slice(0, 5); // show max 5

  if (sorted.length === 0) return (
    <div style={{ fontSize:13, color:C.muted, padding:"12px 0" }}>No expiring medicines.</div>
  );

  const now = new Date();
  const sevenDays = new Date(now.getTime() + 7  * 24 * 60 * 60 * 1000);
  const thirtyDays= new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  return (
    <div>
      {sorted.map((med, i) => {
        const d = new Date(med.expiryDate);
        const urgency: UrgencyKey = d <= sevenDays ? "red" : d <= thirtyDays ? "amber" : "muted";
        const day = String(d.getDate()).padStart(2,"0");
        const mon = d.toLocaleString("default",{ month:"short" });
        return (
          <div key={med.id} style={{ display:"flex", alignItems:"center", gap:14,
            padding:"12px 0",
            borderBottom: i < sorted.length - 1 ? `1px solid ${C.border}` : "none" }}>
            <div style={{ width:48, flexShrink:0, textAlign:"center",
              background:C.surface2, borderRadius:8, padding:"6px 4px",
              borderLeft:`3px solid ${URGENCY_MAP[urgency]}` }}>
              <div style={{ fontFamily:"dans,sans-serif", fontWeight:800, fontSize:18,
                color:URGENCY_MAP[urgency], lineHeight:1 }}>{day}</div>
              <div style={{ fontSize:10, color:C.muted, textTransform:"uppercase",
                letterSpacing:.5, marginTop:2 }}>{mon}</div>
            </div>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:13, fontWeight:700 }}>{med.name}</div>
              <div style={{ fontSize:12, color:C.muted, marginTop:2 }}>
                {(med as any).category ?? "General"}
              </div>
            </div>
            <div style={{ fontSize:13, fontWeight:700, textAlign:"right",
              color:URGENCY_MAP[urgency] }}>{med.quantity} units</div>
          </div>
        );
      })}
    </div>
  );
};

interface ProgressUsageProps { sales: any[] }
const ProgressUsage: FC<ProgressUsageProps> = ({ sales }) => {
  const [animated, setAnimated] = useState<boolean>(false);
  useEffect(() => {
    const t = setTimeout(() => setAnimated(true), 400);
    return () => clearTimeout(t);
  }, []);

  // Group sales by medicine — same logic as your groupedSales
  const usageMap: Record<string, { name: string; total: number }> = {};
  sales.forEach((s: any) => {
    const id   = s.medicine?.id;
    const name = s.medicine?.name ?? "Unknown";
    if (!id) return;
    if (!usageMap[id]) usageMap[id] = { name, total: 0 };
    usageMap[id].total += s.quantity;
  });

  const COLORS = ["#00d4aa","#3b82f6","#8b5cf6","#f59e0b","#ec4899","#10b981"];
  const topUsage = Object.values(usageMap)
    .sort((a, b) => b.total - a.total)
    .slice(0, 6);
  const maxVal = topUsage[0]?.total || 1;

  // Mini metrics from real sales
  const thisMonth = new Date();
  const monthSales = sales.filter((s: any) => {
    const d = new Date(s.saleDate);
    return d.getMonth() === thisMonth.getMonth() &&
           d.getFullYear() === thisMonth.getFullYear();
  });
  const totalMonthQty = monthSales.reduce((sum: number, s: any) => sum + s.quantity, 0);
  const uniqueDays = new Set(monthSales.map((s: any) =>
    new Date(s.saleDate).toDateString()
  )).size || 1;
  const avgDaily = Math.round(totalMonthQty / uniqueDays);

  const miniMetrics = [
    { label:"Avg. Daily Dispensed", value: avgDaily.toLocaleString(),   sub:"units/day"    },
    { label:"Orders This Month",    value: monthSales.length.toLocaleString(), sub:"sales records" },
  ];

  return (
    <div>
      {topUsage.length === 0
        ? <div style={{ fontSize:13, color:C.muted }}>No sales data yet.</div>
        : (
        <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
          {topUsage.map((item, i) => {
            const pct = Math.round((item.total / maxVal) * 100);
            return (
              <div key={item.name}>
                <div style={flexRow(0, "center", "space-between")}>
                  <span style={{ fontSize:13, fontWeight:500 }}>{item.name}</span>
                  <span style={{ fontSize:13, fontWeight:700, color:C.muted }}>{item.total} units</span>
                </div>
                <div style={{ marginTop:6, height:6, background:C.surface2, borderRadius:99, overflow:"hidden" }}>
                  <div style={{
                    height:"100%", borderRadius:99, background:COLORS[i % COLORS.length],
                    width: animated ? `${pct}%` : "0%",
                    transition: "width 1s cubic-bezier(.4,0,.2,1)",
                  }}/>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginTop:18 }}>
        {miniMetrics.map((m) => (
          <div key={m.label} style={{ background:C.surface2, borderRadius:12, padding:14,
            border:`1px solid ${C.border}` }}>
            <div style={{ fontSize:11, color:C.muted, marginBottom:6, fontWeight:500 }}>{m.label}</div>
            <div style={{ fontFamily:"dans,sans-serif", fontWeight:800, fontSize:22, letterSpacing:-0.5 }}>{m.value}</div>
            <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>{m.sub}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

const NavGroup: FC<NavGroupProps> = ({ label, items, activeNav, setActiveNav }) => (
  <div>
    <div style={{ fontSize:12, fontWeight:700, letterSpacing:1.5, textTransform:"uppercase",
      color:C.muted, padding:"8px 8px 6px", marginTop:8 }}>{label}</div>
    {items.map((item) => {
      const isActive = activeNav === item.label;
      return (
        <div key={item.label} className="ms-nav-item"
          onClick={() => setActiveNav(item.label)}
          style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 12px",
            borderRadius:10, cursor:"pointer", fontSize:14, fontWeight:500,
            transition:"all .2s", marginBottom:2, position:"relative",
            color: isActive ? C.accent : C.text,
            background: isActive ? `${C.accent}12` : "transparent",
          }}>
          {isActive && (
            <div style={{ position:"absolute", left:0, top:"50%", transform:"translateY(-50%)",
              width:3, height:"60%", background:C.accent, borderRadius:"0 3px 3px 0" }}/>
          )}
          <span style={{ fontSize:16 }}>{item.icon}</span>
          <span style={{ flex:1 }}>{item.label}</span>
          {item.badge !== null && (
            <span style={{ background:C.danger, color:"#fff", fontSize:10, fontWeight:700,
              padding:"2px 7px", borderRadius:20 }}>{item.badge}</span>
          )}
        </div>
      );
    })}
  </div>
);

// ─── MAIN COMPONENT ────────────────────────────────────────────────────────────

const MediStockDashboard: FC = () => {

  // ✅ ALL hooks are inside the component — this was the bug fix
  useEffect(() => { injectFonts(); }, []);

  const navigate = useNavigate();

  const [activeNav,    setActiveNav]    = useState<string>("Dashboard");
  const [activeFilter, setActiveFilter] = useState<FilterKey>("All");
  const [searchVal,    setSearchVal]    = useState<string>("");

  // ✅ Backend data states — moved inside component
  const [loading,          setLoading]          = useState<boolean>(false);
  const [medicines,        setMedicines]        = useState<Medicine[]>([]);
  const [lowStock,         setLowStock]         = useState<Medicine[]>([]);
  const [expiring,         setExpiring]         = useState<Medicine[]>([]);
  const [sales,        setSales]        = useState<any[]>([]);
  const [sortBy,       setSortBy]       = useState<SortKey>("none");
  const [sortOpen,     setSortOpen]     = useState<boolean>(false);
  const [dialogOpen,    setDialogOpen]    = useState<boolean>(false);
  const [editMedicine,  setEditMedicine]  = useState<Medicine | undefined>(undefined);
  const [showSaleDialog,setShowSaleDialog]= useState<boolean>(false);
  const [bellOpen,      setBellOpen]      = useState<boolean>(false);

  // ✅ Pagination state
  const [currentPage,        setCurrentPage]        = useState<number>(0);
  const [rowsPerPage,        setRowsPerPage]        = useState<number>(5);

  // ✅ Inventory highlight ref
  const inventoryRef        = useRef<HTMLDivElement>(null);
  const [inventoryHighlight, setInventoryHighlight] = useState<boolean>(false);

  // ✅ fetchData inside component
  const fetchData = async () => {
    setLoading(true);
    try {
      const all = await getAllMedicines();
      setMedicines(all);
      const low = await getLowStockMedicines();
      setLowStock(low);
      const exp = await getExpiringMedicines();
      setExpiring(exp);
    } catch (err) {
      console.error("Failed to fetch medicine data", err);
    } finally {
      setLoading(false);
    }
  };

  // ✅ fetchSales inside component
  const fetchSales = async () => {
    try {
      const res = await axios.get("http://localhost:8080/api/sales/my", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      setSales(res.data);
    } catch (err) {
      console.error("Failed to fetch sales", err);
    }
  };

  // ✅ Dialog handlers
  const handleAddClick = () => {
    setEditMedicine(undefined);
    setDialogOpen(true);
  };

  const handleEditClick = (med: Medicine) => {
    setEditMedicine(med);
    setDialogOpen(true);
  };

  const handleSave = (_med: Medicine) => {
    fetchData();
    fetchSales();
  };

  // ✅ Logout handler
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    navigate("/login");
  };

  // ✅ Sidebar nav click handler
  const handleNavClick = (label: string) => {
    if (label === "Record Sale") {
      setShowSaleDialog(true);
      return;
    }
    if (label === "Sales Analytics") { navigate("/analytics");      return; }
    if (label === "Insights")         { navigate("/insights");       return; }
    if (label === "User Dashboard")   { navigate("/user-dashboard"); return; }
    if (label === "Inventory") {
      setActiveNav(label);
      // Scroll to inventory table smoothly
      setTimeout(() => {
        inventoryRef.current?.scrollIntoView({ behavior:"smooth", block:"start" });
      }, 50);
      // Flash highlight for 1.5s
      setInventoryHighlight(true);
      setTimeout(() => setInventoryHighlight(false), 1500);
      return;
    }
    setActiveNav(label);
  };

 

  // Close sort dropdown when clicking outside the dropdown container
  useEffect(() => {
    if (!sortOpen) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest("#sort-dropdown-root")) setSortOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [sortOpen]);

  // Close bell dropdown when clicking outside
  useEffect(() => {
    if (!bellOpen) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest("#bell-root")) setBellOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [bellOpen]);

  // ✅ useEffect inside component
  useEffect(() => {
    fetchData();
    fetchSales();
  }, []);

  const FILTERS: FilterKey[] = ["All", "Low", "Expiring", "InStock","Expired"];

  const STATS: StatItem[] = [
    {
      id: 1, icon: "💊", label: "Total Medicines",
      value: medicines.length.toLocaleString(),
      change: `${medicines.reduce((s, m) => s + (m.quantity ?? 0), 0).toLocaleString()} units`,
      up: true, color: "teal",
    },
    {
      id: 2, icon: "⚠️", label: "Low Stock",
      value: lowStock.length.toString(),
      change: lowStock.length > 0 ? "needs reorder" : "all good",
      up: lowStock.length === 0, color: "amber",
    },
    {
      id: 3, icon: "📅", label: "Expiring Soon",
      value: expiring.length.toString(),
      change: expiring.length > 0 ? "take action" : "none",
      up: expiring.length === 0, color: "red",
    },
    
  ];

  // ✅ Map backend Medicine[] to table display format
  const mappedInventory = medicines.map((med) => {
    const maxQty    = (med as any).maxQuantity ?? 100;
    const stockPct  = Math.min(Math.round((med.quantity / maxQty) * 100), 100);
    const expiryDate = med.expiryDate ? new Date(med.expiryDate) : null;
    const now        = new Date();

    const isLowStock = lowStock.some(l => l.id === med.id);
    const isExpiring = expiring.some(e => e.id === med.id);
    const isExpired  = expiryDate ? expiryDate < now : false;
    // ✅ FIX 1: track when BOTH conditions are true simultaneously
    const isBoth     = isLowStock && isExpiring;

    const expiryLabel = expiryDate
      ? (isExpired || isExpiring) ? `${med.expiryDate} ⚠` : med.expiryDate
      : "N/A";

    // Priority: Out of Stock > Both > Low Stock > Expiring > In Stock
    const status =
      isExpired          ? "Expired"   :
      med.quantity === 0 ? "Out of Stock"    :
      isBoth             ? "Low & Expiring"  :
      isLowStock         ? "Low Stock"       :
      isExpiring         ? "Expiring"        :
                           "In Stock";

    const statusColor =
      isExpired          ? "#dc2626" :  //#dc2626"
      med.quantity === 0 ? "#ef4444" :
      isBoth             ? "#ff6b35" :   // distinct orange-red for dual
      isLowStock         ? "#f59e0b" :
      isExpiring         ? "#a855f7" :   // purple for expiring-only
                           "#10b981";

    return {
      id:          med.id,
      name:        med.name,
      brand:       (med as any).brand ?? (med as any).manufacturer ?? "—",
      cat:         med.category ?? "General",
      catColor:    getCategoryColor(med.category ?? ""),
      stock:       stockPct,
      qty:         med.quantity,
      expiry:      expiryLabel,
      status,
      statusColor,
      isLowStock,
      isExpiring,
      isExpired,  
      isBoth,
      _original:   med,
    };
  });

  const filteredInventory = mappedInventory
    .filter((item) => {
      const matchesSearch =
        searchVal === "" ||
        item.name.toLowerCase().includes(searchVal.toLowerCase()) ||
        item.brand.toLowerCase().includes(searchVal.toLowerCase());

      const matchesFilter =
        activeFilter === "All"      ? true :
        activeFilter === "Low"      ? (item.isLowStock) :
        activeFilter === "Expiring" ? (item.isExpiring) :
        activeFilter === "InStock"  ? item.status === "In Stock" :
        activeFilter === "Expired"  ? item.isExpired :
        true;

      return matchesSearch && matchesFilter;
    })
    .sort((a, b) => {
      if (sortBy === "name")     return a.name.localeCompare(b.name);
      if (sortBy === "category") return a.cat.localeCompare(b.cat);
      if (sortBy === "quantity") return b.qty - a.qty;
      return 0;
    });

  const totalPages   = Math.ceil(filteredInventory.length / rowsPerPage);
  const pagedInventory = filteredInventory.slice(
    currentPage * rowsPerPage,
    currentPage * rowsPerPage + rowsPerPage
  );

  useEffect(() => { setCurrentPage(0); }, [activeFilter, searchVal, rowsPerPage]);

  const SORT_OPTIONS: { key: SortKey; label: string; icon: string }[] = [
    { key: "none",     label: "Default",       icon: "↕" },
    { key: "name",     label: "Medicine Name", icon: "🔤" },
    { key: "category", label: "Category",      icon: "🏷" },
    { key: "quantity", label: "Quantity",      icon: "🔢" },
  ];

  const TABLE_HEADERS = [
    "Medicine / Brand", "Category",
    "Stock Level", "Qty", "Expiry", "Status", "Action",
  ];

  //Ai diseases mapping
  const DISEASE_MEDICINE_MAP: Record<string, string[]> = {
    flu: ["Paracetamol", "Cough", "Azithromycin"],
    dengue: ["Paracetamol", "ORS"],
    diabetes: ["Metformin", "Insulin"],
    cardiac: ["Amlodipine", "Atorvastatin"],
    fever: ["Paracetamol"],
    cold: ["Cough", "Cetirizine"],
  };

  
  const getSeasonalDiseases = (): string[] => {
  const month = new Date().getMonth() + 1;

    if ([6,7,8,9].includes(month)) return ["dengue", "fever"];
    if ([11,12,1,2].includes(month)) return ["flu", "cold"];
    if ([3,4,5].includes(month)) return ["fever"];

    return [];
  };

  const [aiSuggestions, setAiSuggestions] = useState<any[]>([]);

  const generateAISuggestions = (medicines: Medicine[]) => {
  const diseases = getSeasonalDiseases();

      return diseases.flatMap((disease) => {
        const meds = DISEASE_MEDICINE_MAP[disease] || [];

        return meds.map((medName) => {
          const med = medicines.find((m) =>
            m.name.toLowerCase().includes(medName.toLowerCase())
          );

          const stock = med?.quantity ?? 0;
          return {
            disease,
            medicine: medName,
            stock,
            recommendation:
              stock === 0
                ? "Out of Stock"
                : stock < 50
                ? "Increase Stock"
                : "Stock OK",
          };
        });
      });
    };

    useEffect(() => {
      if (!medicines.length) return;

      const result = generateAISuggestions(medicines);
      setAiSuggestions(result);
    }, [medicines]);


  return (
    <div style={{ fontFamily:"DM Sans,sans-serif", background:C.bg, color:C.text,
      minHeight:"100vh", display:"flex", fontSize:14 }}>

     
      <aside style={{ width:250, background:C.surface, borderRight:`1px solid ${C.border}`,
        display:"flex", flexDirection:"column", position:"fixed",
        top:0, left:0, bottom:0, zIndex:100, overflowY:"auto" }}>

       
        <div style={{ padding:"24px 20px 20px", display:"flex", alignItems:"center", gap:10,
          borderBottom:`1px solid ${C.border}` }}>
          <div style={{ width:38, height:38, borderRadius:10, fontSize:20,
            background:`linear-gradient(135deg,${C.accent},${C.accent2})`,
            display:"flex", alignItems:"center", justifyContent:"center" }}>💊</div>
          <div style={{ fontFamily:"Syne,sans-serif", fontWeight:800, fontSize:20, letterSpacing:-.5 }}>
            Medi<span style={{ color:C.accent }}>Stock</span>
          </div>
        </div>

     
        <nav style={{ padding:"16px 12px", flex:1 }}>
          <NavGroup label="Main"  items={NAV_MAIN}  activeNav={activeNav} setActiveNav={handleNavClick}/>
          <NavGroup label="Sales" items={NAV_SALES} activeNav={activeNav} setActiveNav={handleNavClick}/>
          <NavGroup label="User"  items={NAV_USER}  activeNav={activeNav} setActiveNav={handleNavClick}/>
        </nav>

       
        <div style={{ padding:"16px 12px", borderTop:`1px solid ${C.border}` }}>
          <div style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 12px",
            borderRadius:10, background:C.surface2, cursor:"pointer" }}>
            <div style={{ width:34, height:34, borderRadius:"50%", flexShrink:0,
              background:"linear-gradient(135deg,#6366f1,#8b5cf6)",
              display:"flex", alignItems:"center", justifyContent:"center",
              fontWeight:700, fontSize:13, color:"#fff" }}>
              {(localStorage.getItem("username") ?? "U").slice(0,2).toUpperCase()}
            </div>
            <div style={{ flex:1, overflow:"hidden" }}>
              <div style={{ fontSize:15, fontWeight:700, whiteSpace:"nowrap",
                overflow:"hidden", textOverflow:"ellipsis" }}>
                {localStorage.getItem("username") ?? "User"}
              </div>
              <div style={{ fontSize:13, color:C.success }}>Pharmacist </div>          
            </div>
          </div>

       
          <button
            onClick={handleLogout}
            className="ms-btn-outline"
            style={{
              ...btnStyle("outline"),
              width:"100%", marginTop:10,
              justifyContent:"center", gap:8,
              color: C.warning,
              border: `1px solid ${C.danger}22`,
              background: `${C.danger}0d`,
              fontSize:18,
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLButtonElement).style.background = `${C.danger}22`;
              (e.currentTarget as HTMLButtonElement).style.borderColor = C.danger;
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLButtonElement).style.background = `${C.danger}0d`;
              (e.currentTarget as HTMLButtonElement).style.borderColor = `${C.danger}22`;
            }}
          >
             Logout
          </button>
        </div>
      </aside>

     
      <div style={{ marginLeft:250, flex:1, display:"flex", flexDirection:"column", minHeight:"100vh" }}>

        <header style={{ background:C.surface, borderBottom:`1px solid ${C.border}`,
          padding:"0 28px", height:64, display:"flex", alignItems:"center", gap:16,
          position:"sticky", top:0, zIndex:50 }}>

          <div style={{ fontFamily:"Syne,sans-serif", fontWeight:700, fontSize:18, flex:1 }}>
            Dashboard
            <span style={{ color:C.muted, fontWeight:400, fontSize:14,
              fontFamily:"DM Sans,sans-serif", marginLeft:8 }}>
                 · {new Date().toLocaleString("default", { weekday:"short", day:"numeric", month:"long", year:"numeric" })}
            </span>
          </div>

          <div style={{ display:"flex", alignItems:"center", gap:8, background:C.surface2,
            border:`1px solid ${C.border}`, borderRadius:10, padding:"8px 14px", width:260 }}>
            <span style={{ color:C.muted, fontSize:13 }}>🔍</span>
            <input
              value={searchVal}
              onChange={(e) => setSearchVal(e.target.value)}
              placeholder="Search medicines, batches…"
              style={{ background:"none", border:"none", color:C.text,
                fontSize:13, fontFamily:"DM Sans,sans-serif", width:"100%" }}
            />
          </div>

      
          <div style={flexRow(8)}>
            {/* 🔔 */}
            <div style={{ position:"relative" }} id="bell-root">
              <div className="ms-icon-btn"
                onClick={() => setBellOpen(p => !p)}
                style={{ width:38, height:38, borderRadius:10, background:C.surface2,
                  border:`1px solid ${C.border}`, display:"flex", alignItems:"center",
                  justifyContent:"center", cursor:"pointer", color:C.muted, fontSize:16,
                  transition:"all .2s", position:"relative" }}>
                🔔
                
                {(lowStock.length + expiring.length) > 0 && (
                  <div style={{ position:"absolute", top:6, right:6, minWidth:8, height:8,
                    borderRadius:"50%", background:C.danger,
                    border:`2px solid ${C.surface}` }}/>
                )}
              </div>

              
              {bellOpen && (
                <div style={{
                  position:"absolute", top:"calc(100% + 10px)", right:0, zIndex:300,
                  width:320, background:C.surface,
                  border:`1px solid ${C.border}`, borderRadius:14,
                  boxShadow:"0 12px 40px rgba(0,0,0,.5)", overflow:"hidden",
                }}>
                  
                  <div style={{ padding:"14px 16px 10px", borderBottom:`1px solid ${C.border}`,
                    display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                    <div>
                      <div style={{ fontFamily:"Syne,sans-serif", fontWeight:700, fontSize:14 }}>
                        Notifications
                      </div>
                      <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>
                        {lowStock.length + expiring.length} alerts need attention
                      </div>
                    </div>
                    <span style={{ fontSize:11, color:C.accent, fontWeight:700, cursor:"pointer" }}
                      onClick={() => setBellOpen(false)}>
                      ✕
                    </span>
                  </div>

                  
                  <div style={{ maxHeight:340, overflowY:"auto" }}>

                
                    {lowStock.map((med) => (
                      <div key={`low-${med.id}`} style={{
                        display:"flex", alignItems:"flex-start", gap:10,
                        padding:"12px 16px", borderBottom:`1px solid ${C.border}`,
                        cursor:"default",
                      }}
                        onMouseEnter={e => (e.currentTarget.style.background = C.surface2)}
                        onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                      >
                        <div style={{ width:32, height:32, borderRadius:8, flexShrink:0,
                          background:`${C.warning}18`, display:"flex", alignItems:"center",
                          justifyContent:"center", fontSize:14 }}>⚠️</div>
                        <div style={{ flex:1 }}>
                          <div style={{ fontSize:13, fontWeight:700, color:C.text }}>
                            Low Stock — {med.name}
                          </div>
                          <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>
                            Only {med.quantity} units remaining. Reorder soon.
                          </div>
                        </div>
                        <div style={{ fontSize:10, color:C.muted, flexShrink:0 }}>now</div>
                      </div>
                    ))}
                    {expiring.map((med) => (
                      <div key={`exp-${med.id}`} style={{
                        display:"flex", alignItems:"flex-start", gap:10,
                        padding:"12px 16px", borderBottom:`1px solid ${C.border}`,
                        cursor:"default",
                      }}
                        onMouseEnter={e => (e.currentTarget.style.background = C.surface2)}
                        onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                      >
                        <div style={{ width:32, height:32, borderRadius:8, flexShrink:0,
                          background:`${C.danger}18`, display:"flex", alignItems:"center",
                          justifyContent:"center", fontSize:14 }}>⏰</div>
                        <div style={{ flex:1 }}>
                          <div style={{ fontSize:13, fontWeight:700, color:C.text }}>
                            Expiring Soon — {med.name}
                          </div>
                          <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>
                            Expires {new Date(med.expiryDate).toLocaleDateString()}. Take action.
                          </div>
                        </div>
                        <div style={{ fontSize:10, color:C.muted, flexShrink:0 }}>now</div>
                      </div>
                    ))}

                   
                    {lowStock.length === 0 && expiring.length === 0 && (
                      <div style={{ padding:24, textAlign:"center", color:C.muted, fontSize:13 }}>
                        <div style={{ fontSize:28, marginBottom:8 }}>✅</div>
                        All medicines are in good shape!
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
             
            {/* <div className="ms-icon-btn"
              onClick={fetchData}
              style={{ width:38, height:38, borderRadius:10, background:C.surface2,
                border:`1px solid ${C.border}`, display:"flex", alignItems:"center",
                justifyContent:"center", cursor:"pointer", color:C.muted, fontSize:16,
                transition:"all .2s" }}>
              🔄
            </div> */}
             
            <button className="ms-btn-primary" style={btnStyle("primary")}
               onClick={handleAddClick}>➕ Add Medicine</button>
          </div>
        </header>

        
        <div style={{ padding:28, flex:1 }}>

         
          <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:16, marginBottom:24 }}>
            {STATS.map((st, i) => (
              <StatCard key={st.id} {...st} delay={i * 0.06}/>
            ))}
          </div>

        
          <div
            ref={inventoryRef}
            style={{
              ...cardStyle(),
              marginBottom:20,
              transition: "border-color .3s, box-shadow .3s",
              border: inventoryHighlight
                ? `1.5px solid ${C.accent}`
                : `1px solid ${C.border}`,
              boxShadow: inventoryHighlight
                ? `0 0 0 3px ${C.accent}22`
                : "none",
              animation: inventoryHighlight ? "invPulse 1.5s ease" : "none",
            }}
          >
            <div style={flexRow(0, "center", "space-between")}>
              <div style={{ marginBottom:20 }}>
                <div style={{ fontFamily:"Syne,sans-serif", fontWeight:700, fontSize:25 }}>
                  Inventory Overview
                </div>
                <div style={{ fontSize:15, color:C.muted, marginTop:2 }}>
                  Real-time stock levels by medicine
                </div>
              </div>
              <div style={flexRow(10)}>
                <div style={{ display:"flex", gap:4, background:C.surface2, padding:4, borderRadius:10 }}>
                  {FILTERS.map((f) => (
                    <button key={f} onClick={() => setActiveFilter(f)}
                      style={{ padding:"7px 14px", borderRadius:8, fontSize:15, fontWeight:500,
                        cursor:"pointer", border:"none", fontFamily:"DM Sans,sans-serif",
                        transition:"all .2s",
                        background: activeFilter === f ? C.surface : "transparent",
                        color:      activeFilter === f ? C.text : C.muted,
                        boxShadow:  activeFilter === f ? "0 1px 4px rgba(0,0,0,.3)" : "none",
                      }}>{f}</button>
                  ))}
                </div>
               
                <div id="sort-dropdown-root" style={{ position:"relative" }}>
                  <button
                    className="ms-btn-outline"
                    onClick={() => setSortOpen((p) => !p)}
                    style={{ ...btnStyle("outline"), gap:8 }}
                  >
                    <span>↕</span>
                    Sort by{sortBy !== "none" ? `: ${SORT_OPTIONS.find(s => s.key === sortBy)?.label}` : ""}
                    <span style={{ fontSize:10, marginLeft:2 }}>{sortOpen ? "▲" : "▼"}</span>
                  </button>
                  {sortOpen && (
                    <div style={{
                      position:"absolute", top:"calc(100% + 8px)", right:0, zIndex:200,
                      background:C.surface, border:`1px solid ${C.border}`,
                      borderRadius:12, padding:6, minWidth:180,
                      boxShadow:"0 8px 32px rgba(0,0,0,.4)",
                    }}>
                      {SORT_OPTIONS.map((opt) => (
                        <div
                          key={opt.key}
                          onMouseDown={(e) => {
                            e.preventDefault();        
                            setSortBy(opt.key);
                            setSortOpen(false);
                          }}
                          style={{
                            display:"flex", alignItems:"center", gap:10,
                            padding:"9px 12px", borderRadius:8, cursor:"pointer",
                            fontSize:13, fontWeight: sortBy === opt.key ? 700 : 400,
                            color:    sortBy === opt.key ? C.accent : C.text,
                            background: sortBy === opt.key ? `${C.accent}12` : "transparent",
                            transition:"all .15s",
                          }}
                          onMouseEnter={e => (e.currentTarget.style.background = C.surface2)}
                          onMouseLeave={e => (e.currentTarget.style.background = sortBy === opt.key ? `${C.accent}12` : "transparent")}
                        >
                          <span>{opt.icon}</span>
                          {opt.label}
                          {sortBy === opt.key && <span style={{ marginLeft:"auto", fontSize:12 }}>✓</span>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div style={{ overflowX:"auto" }}>
              <table style={{ width:"100%", borderCollapse:"collapse" }}>
                <thead>
                  <tr>
                    {TABLE_HEADERS.map((h) => (
                      <th key={h} style={{ textAlign:"left", fontSize:15, fontWeight:700,
                        letterSpacing:.8, textTransform:"uppercase", color:C.muted,
                        padding:"10px 14px", borderBottom:`1px solid ${C.border}` }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  
                  {loading ? (
                    <tr>
                      <td colSpan={TABLE_HEADERS.length}
                        style={{ textAlign:"center", padding:40, color:C.muted, fontSize:15 }}>
                        <div style={{ display:"flex", alignItems:"center",
                          justifyContent:"center", gap:10 }}>
                          <div style={{ width:16, height:16, borderRadius:"50%",
                            border:`2px solid ${C.accent}`,
                            borderTopColor:"transparent",
                            animation:"spin 0.7s linear infinite" }}/>
                          Loading medicines...
                        </div>
                      </td>
                    </tr>
                  ) : filteredInventory.length === 0 ? (
                  
                    <tr>
                      <td colSpan={TABLE_HEADERS.length}
                        style={{ textAlign:"center", padding:40, color:C.muted, fontSize:20 }}>
                        No medicines found{searchVal ? ` for "${searchVal}"` : ""}.
                      </td>
                    </tr>
                  ) : (
                    
                    pagedInventory.map((item, i) => {
                      const borderB = i < pagedInventory.length - 1
                        ? `1px solid ${C.border}` : "none";
                      const tdBase: CSSProperties = { padding:"13px 14px", borderBottom: borderB };
                      return (
                        // <tr key={item.id} className="ms-tbl-row"></tr>
                        <tr key={item.id} className="ms-tbl-row"  style={item.isExpired ? {
                              background: "rgba(204, 188, 188, 0.06)",
                              borderLeft: "3px solid #dc2626", } : undefined}>
                          {/* Medicine / Brand */}
                          {/* <td style={tdBase}>
                            <div style={{ fontWeight:700 }}>{item.name}</div>
                            <div style={{ fontSize:11, color:C.muted }}>{item.brand}</div>
                          </td> */}
                          <td style={tdBase}>
                          <div style={{ fontWeight:700, fontSize:15, color: item.isExpired ? "#df5550" : C.text }}>
                            {item.name}
                          </div>
                          <div style={{ fontSize:11, color:C.muted }}>{item.brand}</div>
                          {item.isExpired && (
                            <span style={{
                              display: "inline-flex", alignItems: "center",
                              padding: "1px 7px", borderRadius: 20, fontSize: 10, fontWeight: 800,
                              background: "rgba(226, 235, 235, 0.96)", color: "#dc2626",
                              marginTop: 3, letterSpacing: .6, textTransform: "uppercase",
                            }}>⛔ Expired</span>
                          )}
                        </td>

                         
                          <td style={tdBase}>
                            <span style={{
                              display:"inline-flex", alignItems:"center",
                              padding:"3px 10px", borderRadius:20,
                              fontSize:15, fontWeight:700,
                              background:`${item.catColor}22`, //22
                              color: item.catColor,
                            }}>{item.cat}</span>
                          </td>

                         
                          <td style={tdBase}>
                            <StockBar pct={item.stock}/>
                          </td>

                         
                          <td style={{ ...tdBase, fontWeight:700,
                            color: item.stock < 20 ? C.danger : item.stock < 40 ? C.warning : C.text }}>
                            {item.qty}
                          </td>

                         
                          <td style={{ ...tdBase, fontSize:15,
                            color: item.expiry.includes("⚠") ? C.danger : C.text,
                            fontWeight: item.expiry.includes("⚠") ? 700 : 400 }}>
                            {item.expiry}
                          </td>

                         
                          <td style={tdBase}>
                            {item.isBoth ? (
                              <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
                                <span style={{
                                  display:"inline-flex", alignItems:"center",
                                  padding:"2px 8px", borderRadius:20,
                                  fontSize:15, fontWeight:700,
                                  background:"#f59e0b22", color:"#f59e0b",
                                }}>⚠ Low Stock</span>
                                <span style={{
                                  display:"inline-flex", alignItems:"center",
                                  padding:"2px 8px", borderRadius:20,
                                  fontSize:15, fontWeight:700,
                                  background:"#a855f722", color:"#a855f7",
                                }}>⏰ Expiring</span>
                              </div>
                            ) : (
                              <span style={{
                                display:"inline-flex", alignItems:"center",
                                padding:"3px 10px", borderRadius:20,
                                fontSize:15, fontWeight:700, //10
                                background:`${item.statusColor}22`,
                                color: item.statusColor,
                              }}>{item.status}</span>
                            )}
                          </td>

                        
                          <td style={tdBase}>
                            <button
                              className="ms-btn-outline"
                              onClick={() => handleEditClick(item._original)}
                              style={{ ...btnStyle("outline"), padding:"5px 12px", fontSize:12 }}
                            >
                              ✏️ Edit
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

          
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center",
              marginTop:16, paddingTop:14, borderTop:`1px solid ${C.border}`,
              fontSize:12, color:C.muted, flexWrap:"wrap", gap:10 }}>

              
              <div style={flexRow(12)}>
                <span>
                  Showing {filteredInventory.length === 0 ? 0 : currentPage * rowsPerPage + 1}–
                  {Math.min((currentPage + 1) * rowsPerPage, filteredInventory.length)} of {filteredInventory.length} items
                </span>
                <div style={flexRow(6)}>
                  <span>Rows:</span>
                  {[5, 10, 15].map((n) => (
                    <button key={n}
                      onClick={() => setRowsPerPage(n)}
                      style={{
                        padding:"3px 10px", borderRadius:6, fontSize:12, cursor:"pointer",
                        border:`1px solid ${C.border}`, fontFamily:"DM Sans,sans-serif",
                        background: rowsPerPage === n ? C.accent    : C.surface2,
                        color:      rowsPerPage === n ? "#0b0f1a"   : C.muted,
                        fontWeight: rowsPerPage === n ? 700         : 400,
                      }}>{n}</button>
                  ))}
                </div>
              </div>

            
              <div style={flexRow(4)}>
                <button
                  disabled={currentPage === 0}
                  onClick={() => setCurrentPage(p => p - 1)}
                  style={{ ...btnStyle("outline"), padding:"5px 12px", fontSize:12,
                    opacity: currentPage === 0 ? 0.35 : 1,
                    cursor:  currentPage === 0 ? "not-allowed" : "pointer" }}>
                  ← Prev
                </button>

                {Array.from({ length: totalPages }, (_, idx) => idx).map((idx) => (
                  <button key={idx}
                    onClick={() => setCurrentPage(idx)}
                    style={{ ...btnStyle("outline"), padding:"5px 11px", fontSize:12,
                      background: currentPage === idx ? C.accent    : C.surface2,
                      color:      currentPage === idx ? "#0b0f1a"   : C.muted,
                      fontWeight: currentPage === idx ? 700         : 400,
                      border:     currentPage === idx ? "none"      : `1px solid ${C.border}`,
                    }}>{idx + 1}</button>
                ))}

                <button
                  disabled={currentPage >= totalPages - 1}
                  onClick={() => setCurrentPage(p => p + 1)}
                  style={{ ...btnStyle("outline"), padding:"5px 12px", fontSize:12,
                    opacity: currentPage >= totalPages - 1 ? 0.35 : 1,
                    cursor:  currentPage >= totalPages - 1 ? "not-allowed" : "pointer" }}>
                  Next →
                </button>
              </div>
            </div>
          </div>

          
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr 1fr", gap:20 }}>

           
            <div style={cardStyle()}>
              <div style={{ marginBottom:20 }}>
                <div style={{ fontFamily:"dans,sans-serif", fontWeight:700, fontSize:20 }}>Stock by Category</div>
                <div style={{ fontSize:15, color:C.muted, marginTop:2 }}>Distribution of {medicines.length} SKUs</div>
              </div>
              <DonutChart medicines={medicines}/>
            </div>

            
            <div style={cardStyle()}>
              <div style={flexRow(0, "flex-start", "space-between")}>
                <div style={{ marginBottom:20 }}>
                  <div style={{ fontFamily:"dans,sans-serif", fontWeight:700, fontSize:20 }}>Expiry Timeline</div>
                  <div style={{ fontSize:15, color:C.muted, marginTop:2 }}>Upcoming expirations ({expiring.length})</div>
                </div>
                <span style={{ fontSize:15, color:C.accent, fontWeight:700, cursor:"pointer" }}>View All</span>
              </div>
              <ExpiryTimeline expiring={expiring}/>
            </div>

           
            <div style={cardStyle()}>
              <div style={{ marginBottom:20 }}>
                <div style={{ fontFamily:"dans,sans-serif", fontWeight:700, fontSize:20 }}>Top Usage This Month</div>
                <div style={{ fontSize:15, color:C.muted, marginTop:2 }}>By dispensation volume</div>
              </div>
              <ProgressUsage sales={sales}/>
            </div>


         
            <div style={cardStyle()}>
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontFamily:"dans,sans-serif", fontWeight:700, fontSize:20 }}>
                  🤖 AI Disease Insights
                </div>
                <div style={{ fontSize:13, color:C.muted }}>
                  Smart stock suggestions based on seasonal diseases
                </div>
              </div>

              {aiSuggestions.length === 0 ? (
                <div style={{ fontSize:13, color:C.muted }}>
                  No AI suggestions available
                </div>
              ) : (
                <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
                  {aiSuggestions.map((item, i) => (
                    <div key={i} style={{
                      padding:10,
                      borderRadius:10,
                      background:C.surface2,
                      border:`1px solid ${C.border}`
                    }}>
                      <div style={{ fontSize:13, fontWeight:700 }}>
                        {item.disease.toUpperCase()} → {item.medicine}
                      </div>

                      <div style={{
                        fontSize:12,
                        marginTop:4,
                        color:
                          item.recommendation === "Out of Stock"
                            ? C.danger
                            : item.recommendation === "Increase Stock"
                            ? C.warning
                            : C.success
                      }}>
                        {item.recommendation} (Stock: {item.stock})
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>
      </div>

   
      <AddMedicineDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSave={handleSave}
        editMedicine={editMedicine}
         medicines={medicines} 
      />

      
      {showSaleDialog && (
        <RecordSaleDialog
          open={showSaleDialog}
          medicines={medicines}
          onSaleRecorded={() => { fetchData(); fetchSales(); }}
          onClose={() => setShowSaleDialog(false)}
        />
      )}
    </div>
  );
};

export default MediStockDashboard;
