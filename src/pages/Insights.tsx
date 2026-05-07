import { useEffect, useState, useRef } from "react";
import {
  getTopSold,
  getLowStockInsights,
  getExpiringInsights,
  type TopSoldMedicine,
  type MedicineInsight,
} from "../services/insightService";
import Header from "../components/Header";
import { useNavigate } from "react-router-dom";

// ─── THEME ────────────────────────────────────────────────────────────────────
const C = {
  bg:      "#0b0f1a",
  surface: "#111827",
  surface2:"#1a2235",
  surface3:"#1f2d47",
  border:  "rgba(255,255,255,0.07)",
  text:    "#e8edf5",
  muted:   "#6b7a99",
  accent:  "#00d4aa",
  accent2: "#3b82f6",
  danger:  "#ef4444",
  success: "#10b981",
  warning: "#f59e0b",
  purple:  "#8b5cf6",
} as const;

// ─── STYLE HELPERS ────────────────────────────────────────────────────────────
const card = (extra: React.CSSProperties = {}): React.CSSProperties => ({
  background:   C.surface,
  border:       `1px solid ${C.border}`,
  borderRadius: 16,
  padding:      22,
  ...extra,
});

// ─── TOP SOLD CARD ────────────────────────────────────────────────────────────
const MEDAL = ["💊","🩺","🏥","💉","🩹","🧪","🫀","🧬","⚕️","🩻"];

const BAR_COLORS = [
  C.accent,   // 1 — teal
  C.accent2,  // 2 — blue
  C.warning,  // 3 — amber
  C.purple,   // 4 — purple
  "#ec4899",  // 5 — pink
  C.success,  // 6 — green
  "#06b6d4",  // 7 — cyan
  "#f97316",  // 8 — orange
  "#a3e635",  // 9 — lime
  "#e879f9",  // 10 — fuchsia
];

interface TopSoldCardProps {
  item: TopSoldMedicine;
  index: number;
  maxQty: number;
  delay: number;
}
const TopSoldCard = ({ item, index, maxQty, delay }: TopSoldCardProps) => {
  const [animated, setAnimated] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setAnimated(true), delay * 1000 + 100);
    return () => clearTimeout(t);
  }, []);

  const pct   = maxQty ? Math.round((item.quantitySold / maxQty) * 100) : 0;
  const color = BAR_COLORS[index % BAR_COLORS.length];

  return (
    <div style={{
      ...card(),
      display:   "flex",
      flexDirection:"column",
      gap:       14,
      animation: `fadeUp .4s ease ${delay}s both`,
      transition:"transform .2s, box-shadow .2s",
      position:  "relative",
      overflow:  "hidden",
    }}
      onMouseEnter={e => {
        (e.currentTarget as HTMLDivElement).style.transform  = "translateY(-3px)";
        (e.currentTarget as HTMLDivElement).style.boxShadow  = `0 8px 32px rgba(0,0,0,.35)`;
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLDivElement).style.transform  = "translateY(0)";
        (e.currentTarget as HTMLDivElement).style.boxShadow  = "none";
      }}
    >
      {/* Top accent */}
      <div style={{
        position:"absolute", top:0, left:0, right:0, height:2,
        background:`linear-gradient(90deg,${color},${color}44)`,
      }}/>

      {/* Rank + name */}
      <div style={{ display:"flex", alignItems:"center", gap:10 }}>
        {/* Rank icon + number */}
        <div style={{ position:"relative", flexShrink:0 }}>
          <div style={{
            width:42, height:42, borderRadius:12,
            background:`${color}18`,
            display:"flex", alignItems:"center",
            justifyContent:"center", fontSize:22,
          }}>
            {MEDAL[index % MEDAL.length]}
          </div>
          {/* Rank badge — auto-scales for any count */}
          <div style={{
            position:       "absolute",
            bottom:         -6,
            right:          -6,
            minWidth:       20,
            height:         20,
            borderRadius:   10,
            background:     color,
            display:        "flex",
            alignItems:     "center",
            justifyContent: "center",
            fontSize:       index + 1 >= 10000 ? 6
                          : index + 1 >= 1000  ? 7
                          : index + 1 >= 100   ? 8
                          : index + 1 >= 10    ? 9
                          : 10,
            fontWeight:     800,
            color:          "#0b0f1a",
            fontFamily:     "dans,sans-serif",
            border:         `2px solid ${C.surface}`,
            padding:        "0 4px",
            letterSpacing:  -0.3,
          }}>
            {index + 1 >= 10000
              ? `${Math.round((index + 1) / 1000)}k`
              : index + 1 >= 1000
              ? `${((index + 1) / 1000).toFixed(1)}k`
              : index + 1}
          </div>
        </div>
        <div style={{ flex:1, overflow:"hidden" }}>
          <div style={{
            fontSize:14, fontWeight:700, color:C.text,
            whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis",
          }}>
            {item.medicine}
          </div>
          <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>
            Top selling medicine
          </div>
        </div>
        <div style={{
          fontFamily:"dans,sans-serif", fontWeight:800,
          fontSize:22, color, letterSpacing:-1,
        }}>
          {item.quantitySold.toLocaleString()}
        </div>
      </div>

      {/* Progress bar */}
      <div>
        <div style={{
          height:6, background:C.surface3,
          borderRadius:99, overflow:"hidden",
        }}>
          <div style={{
            height:"100%", borderRadius:99,
            background:color,
            width: animated ? `${pct}%` : "0%",
            transition:"width 1s cubic-bezier(.4,0,.2,1)",
          }}/>
        </div>
        <div style={{
          display:"flex", justifyContent:"space-between",
          marginTop:5, fontSize:11, color:C.muted,
        }}>
          <span>{pct}% of top seller</span>
          <span style={{ color }}>{item.quantitySold} qty sold</span>
        </div>
      </div>
    </div>
  );
};

// ─── LOW STOCK CARD ───────────────────────────────────────────────────────────
interface LowStockCardProps {
  item: MedicineInsight;
  highlight: boolean;
  delay: number;
}
const LowStockCard = ({ item, highlight, delay }: LowStockCardProps) => {
  const urgency = item.quantity === 0
    ? C.danger
    : item.quantity < 10
    ? C.danger
    : C.warning;

  return (
    <div style={{
      background:  highlight ? `${C.danger}18` : C.surface,
      border:      `1px solid ${highlight ? C.danger : urgency + "44"}`,
      borderRadius:14,
      padding:     18,
      animation:   `fadeUp .4s ease ${delay}s both`,
      transition:  "background .5s, border-color .5s, transform .2s, box-shadow .2s",
      position:    "relative",
      overflow:    "hidden",
    }}
      onMouseEnter={e => {
        (e.currentTarget as HTMLDivElement).style.transform  = "translateY(-2px)";
        (e.currentTarget as HTMLDivElement).style.boxShadow  = `0 6px 24px rgba(0,0,0,.3)`;
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLDivElement).style.transform  = "translateY(0)";
        (e.currentTarget as HTMLDivElement).style.boxShadow  = "none";
      }}
    >
      {/* Left urgency strip */}
      <div style={{
        position:"absolute", left:0, top:0, bottom:0,
        width:3, background:urgency, borderRadius:"99px 0 0 99px",
      }}/>

      <div style={{ paddingLeft:8 }}>
        {/* Status badge */}
        <div style={{
          display:"inline-flex", alignItems:"center", gap:5,
          padding:"3px 10px", borderRadius:20, marginBottom:10,
          fontSize:11, fontWeight:700,
          background:`${urgency}22`, color:urgency,
        }}>
          {item.quantity === 0 ? "⛔ Out of Stock" : "⚠️ Low Stock"} 
         //{item.quantity === 0 ? "⛔ Out of Stock" : item.quantity <= item.threshold ? "⚠️ Low Stock" : "✅ In Stock"}
        </div>

        <div style={{ fontSize:14, fontWeight:700, color:C.text, marginBottom:6 }}>
          {item.name}
        </div>

        <div style={{
          display:"flex", alignItems:"center",
          justifyContent:"space-between",
        }}>
          <span style={{ fontSize:13, color:C.muted }}>Remaining</span>
          <span style={{
            fontFamily:"dans,sans-serif", fontWeight:800,
            fontSize:20, color:urgency,
          }}>
            {item.quantity}
            <span style={{ fontSize:12, fontWeight:400, color:C.muted, marginLeft:4 }}>
              qty
            </span>
          </span>
        </div>

        {/* Mini bar */}
        <div style={{
          marginTop:10, height:4, background:C.surface3,
          borderRadius:99, overflow:"hidden",
        }}>
          <div style={{
            height:"100%", borderRadius:99, background:urgency,
            width:`${Math.min((item.quantity / 50) * 100, 100)}%`,
          }}/>
        </div>
      </div>
    </div>
  );
};

// ─── EXPIRING CARD ────────────────────────────────────────────────────────────
interface ExpiringCardProps {
  item: MedicineInsight;
  delay: number;
}
const ExpiringCard = ({ item, delay }: ExpiringCardProps) => {
  const expDate  = new Date(item.expiryDate);
  const today    = new Date();
  const daysLeft = Math.ceil((expDate.getTime() - today.getTime()) / (1000*60*60*24));
  const urgency  = daysLeft <= 7 ? C.danger : daysLeft <= 14 ? C.warning : C.warning;
  const day      = String(expDate.getDate()).padStart(2,"0");
  const mon      = expDate.toLocaleString("default",{ month:"short" });

  return (
    <div style={{
      background:   C.surface,
      border:       `1px solid ${urgency}33`,
      borderRadius: 14,
      padding:      18,
      animation:    `fadeUp .4s ease ${delay}s both`,
      transition:   "transform .2s, box-shadow .2s",
      display:      "flex",
      gap:          14,
      alignItems:   "center",
    }}
      onMouseEnter={e => {
        (e.currentTarget as HTMLDivElement).style.transform  = "translateY(-2px)";
        (e.currentTarget as HTMLDivElement).style.boxShadow  = `0 6px 24px rgba(0,0,0,.3)`;
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLDivElement).style.transform  = "translateY(0)";
        (e.currentTarget as HTMLDivElement).style.boxShadow  = "none";
      }}
    >
      {/* Date badge */}
      <div style={{
        width:52, flexShrink:0, textAlign:"center",
        background:C.surface2, borderRadius:10, padding:"8px 6px",
        borderLeft:`3px solid ${urgency}`,
      }}>
        <div style={{
          fontFamily:"dans,sans-serif", fontWeight:800,
          fontSize:20, color:urgency, lineHeight:1,
        }}>{day}</div>
        <div style={{
          fontSize:10, color:C.muted, textTransform:"uppercase",
          letterSpacing:.5, marginTop:3,
        }}>{mon}</div>
      </div>

      {/* Info */}
      <div style={{ flex:1 }}>
        <div style={{ fontSize:14, fontWeight:700, color:C.text, marginBottom:4 }}>
          {item.name}
        </div>
        <div style={{ fontSize:12, color:C.muted }}>
          {item.quantity} qty · Exp {expDate.toLocaleDateString()}
        </div>
      </div>

      {/* Days left pill */}
      <div style={{
        padding:"4px 12px", borderRadius:20, flexShrink:0,
        background:`${urgency}18`, color:urgency,
        fontSize:12, fontWeight:700,
      }}>
        {daysLeft <= 0 ? "Expired" : `${daysLeft}d left`}
      </div>
    </div>
  );
};

// ─── SECTION HEADER ───────────────────────────────────────────────────────────
interface SectionHeaderProps {
  icon: string;
  title: string;
  count: number;
  color: string;
  lastUpdated: string;
}
const SectionHeader = ({ icon, title, count, color, lastUpdated }: SectionHeaderProps) => (
  <div style={{
    display:"flex", alignItems:"center",
    justifyContent:"space-between", marginBottom:16,
  }}>
    <div style={{ display:"flex", alignItems:"center", gap:10 }}>
      <div style={{
        width:40, height:40, borderRadius:12,
        background:`${color}18`,
        display:"flex", alignItems:"center", justifyContent:"center",
        fontSize:20,
      }}>{icon}</div>
      <div>
        <div style={{
          fontFamily:"DM Sans,sans-serif", fontWeight:700,
          fontSize:28, color:C.text,
        }}>{title}</div>
        <div style={{ fontSize:15,fontWeight:400, color:C.muted, marginTop:1 }}>
          Last updated {lastUpdated}
        </div>
      </div>
    </div>
    <div style={{
      padding:"4px 12px", borderRadius:20,
      background:`${color}18`, color,
      fontSize:12, fontWeight:700,
    }}>
      {count} {count === 1 ? "item" : "items"}
    </div>
  </div>
);

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
function Insights() {
  const navigate    = useNavigate();
  const [topSold,   setTopSold]   = useState<TopSoldMedicine[]>([]);
  const [lowStock,  setLowStock]  = useState<MedicineInsight[]>([]);
  const [expiring,  setExpiring]  = useState<MedicineInsight[]>([]);
  const [highlightIds, setHighlightIds] = useState<number[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [lastUpdated, setLastUpdated] = useState("—");
  const [refreshing,  setRefreshing]  = useState(false);
  const prevLowIds = useRef<number[]>([]);

  useEffect(() => {
    loadInsights();
    const interval = setInterval(() => loadInsights(true), 15000);
    return () => clearInterval(interval);
  }, []);

  const loadInsights = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    try {
      const [sold, low, exp] = await Promise.all([
        getTopSold(),
        getLowStockInsights(),
        getExpiringInsights(),
      ]);
      setTopSold(sold);
      setLowStock(low);
      setExpiring(exp);

      // Highlight newly low stock items
      const newIds = low.map(m => m.id).filter(id => !prevLowIds.current.includes(id));
      if (newIds.length > 0) {
        setHighlightIds(newIds);
        setTimeout(() => setHighlightIds([]), 2000);
      }
      prevLowIds.current = low.map(m => m.id);

      const now = new Date();
      setLastUpdated(`${now.toLocaleTimeString([], { hour:"2-digit", minute:"2-digit" })}`);
    } catch (err) {
      console.error("Insights loading error:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const maxQty = topSold.reduce((m, t) => Math.max(m, t.quantitySold), 0);

  if (loading) return (
    <div style={{ minHeight:"100vh", background:C.bg, display:"flex", flexDirection:"column" }}>
      <Header/>
      <div style={{
        flex:1, display:"flex", alignItems:"center",
        justifyContent:"center", gap:14,
        color:C.muted, fontFamily:"DM Sans,sans-serif",
      }}>
        <div style={{
          width:20, height:20, borderRadius:"50%",
          border:`2px solid ${C.accent}`, borderTopColor:"transparent",
          animation:"spin .7s linear infinite",
        }}/>
        Loading insights…
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  return (
    <div style={{
      minHeight:"100vh", background:C.bg,
      color:C.text, fontFamily:"DM Sans,sans-serif",
      display:"flex", flexDirection:"column",
    }}>
      <Header/>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Syne:wght@700;800&display=swap');
        @keyframes fadeUp { from{opacity:0;transform:translateY(14px)} to{opacity:1;transform:translateY(0)} }
        @keyframes spin   { to{transform:rotate(360deg)} }
        @keyframes pulse  { 0%,100%{opacity:1} 50%{opacity:.4} }
        ::-webkit-scrollbar{width:4px} ::-webkit-scrollbar-thumb{background:${C.surface3};border-radius:99px}
      `}</style>

      <div style={{
        padding:"28px 32px", flex:1,
        maxWidth:1400, width:"100%", margin:"0 auto",
      }}>

        {/* ── Page title ── */}
        <div style={{
          display:"flex", alignItems:"center",
          justifyContent:"space-between", marginBottom:28,
        }}>
          <div>
            <div style={{
              fontFamily:"dans,sans-serif", fontWeight:800,
              fontSize:30, letterSpacing:-.5, color:C.text,
            }}>
              🧠 Pharmacy Insights
            </div>
            <div style={{ fontSize:13, color:C.muted, marginTop:4 }}>
              Real-time stock intelligence · Auto-refreshes every 15 seconds
            </div>
          </div>

          <div style={{ display:"flex", gap:10, alignItems:"center" }}>
            {/* Live indicator */}
            {/* <div style={{
              display:"flex", alignItems:"center", gap:7,
              padding:"7px 14px", borderRadius:10,
              background:`${C.success}10`, border:`1px solid ${C.success}22`,
              fontSize:12, color:C.success, fontWeight:600,
            }}>
              <div style={{
                width:7, height:7, borderRadius:"50%",
                background: refreshing ? C.warning : C.success,
                animation: "pulse 2s infinite",
              }}/>
              {refreshing ? "Refreshing…" : `Live · ${lastUpdated}`}
            </div> */}

            {/* Manual refresh */}
            {/* <button
              onClick={() => loadInsights(true)}
              disabled={refreshing}
              style={{
                padding:"8px 14px", borderRadius:10, fontSize:13,
                fontWeight:600, cursor: refreshing ? "not-allowed" : "pointer",
                border:`1px solid ${C.border}`,
                background:C.surface2, color:C.muted,
                fontFamily:"DM Sans,sans-serif", transition:"all .2s",
                display:"flex", alignItems:"center", gap:7,
                opacity: refreshing ? .6 : 1,
              }}
              onMouseEnter={e => {
                if (!refreshing) {
                  (e.currentTarget as HTMLButtonElement).style.color = C.text;
                  (e.currentTarget as HTMLButtonElement).style.borderColor = C.accent;
                }
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLButtonElement).style.color = C.muted;
                (e.currentTarget as HTMLButtonElement).style.borderColor = C.border;
              }}
            >
              <span style={{
                display:"inline-block",
                animation: refreshing ? "spin .7s linear infinite" : "none",
              }}>🔄</span>
              Refresh
            </button> */}

            {/* Back */}
            {/* <button
              onClick={() => navigate("/dashboard")}
              style={{
                padding:"8px 16px", borderRadius:10, fontSize:13,
                fontWeight:600, cursor:"pointer",
                border:`1px solid ${C.border}`,
                background:C.surface2, color:C.muted,
                fontFamily:"DM Sans,sans-serif", transition:"all .2s",
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLButtonElement).style.color = C.text;
                (e.currentTarget as HTMLButtonElement).style.borderColor = C.accent;
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLButtonElement).style.color = C.muted;
                (e.currentTarget as HTMLButtonElement).style.borderColor = C.border;
              }}
            >
              ← Dashboard
            </button> */}
          </div>
        </div>

        {/* ── Summary stat bar ── */}
        <div style={{
          display:"grid", gridTemplateColumns:"repeat(3,1fr)",
          gap:16, marginBottom:28,
        }}>
          {[
            { icon:"📈", label:"Top Selling Medicines", value:topSold.length,  color:C.accent  },
            { icon:"⚠️", label:"Low Stock Alerts",      value:lowStock.length, color:C.warning },
            { icon:"⏰", label:"Expiring Soon",          value:expiring.length, color:C.danger  },
          ].map((s, i) => (
            <div key={s.label} style={{
              ...card(),
              display:"flex", alignItems:"center", gap:16,
              animation:`fadeUp .4s ease ${i * 0.07}s both`,
              position:"relative", overflow:"hidden",
            }}>
              <div style={{
                position:"absolute", top:0, left:0, right:0, height:2,
                background:`linear-gradient(90deg,${s.color},${s.color}44)`,
              }}/>
              <div style={{
                width:48, height:48, borderRadius:12, flexShrink:0,
                background:`${s.color}18`,
                display:"flex", alignItems:"center",
                justifyContent:"center", fontSize:22,
              }}>{s.icon}</div>
              <div>
                <div style={{
                  fontFamily:"dans,sans-serif", fontWeight:800,
                  fontSize:35, color:s.color, letterSpacing:-1,
                }}>{s.value}</div>
                <div style={{ fontSize:15, color:C.muted }}>{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* ── Top Sold ── */}
        <div style={{ ...card(), marginBottom:24 }}>
          <SectionHeader
            icon="📈" title="Top Sold Medicines"
            count={topSold.length} color={C.accent}
            lastUpdated={lastUpdated}
          />
          {topSold.length === 0 ? (
            <EmptyState icon="📭" msg="No sales data available yet"/>
          ) : (
            <div style={{
              display:"grid",
              gridTemplateColumns:"repeat(auto-fill, minmax(280px, 1fr))",
              gap:14,
            }}>
              {topSold.map((item, i) => (
                <TopSoldCard
                  key={i} item={item} index={i}
                  maxQty={maxQty} delay={i * 0.05}
                />
              ))}
            </div>
          )}
        </div>

        {/* ── Low Stock + Expiring side by side ── */}
        <div style={{
          display:"grid",
          gridTemplateColumns:"1fr 1fr",
          gap:20,
        }}>

          {/* Low Stock */}
          <div style={card()}>
            <SectionHeader
              icon="⚠️" title="Low Stock Alerts"
              count={lowStock.length} color={C.warning}
              lastUpdated={lastUpdated}
            />
            {lowStock.length === 0 ? (
              <EmptyState icon="✅" msg="All medicines have sufficient stock" positive/>
            ) : (
              <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                {lowStock.map((item, i) => (
                  <LowStockCard
                    key={item.id} item={item}
                    highlight={highlightIds.includes(item.id)}
                    delay={i * 0.05}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Expiring Soon */}
          <div style={card()}>
            <SectionHeader
              icon="⏰" title="Expiring Soon"
              count={expiring.length} color={C.danger}
              lastUpdated={lastUpdated}
            />
            {expiring.length === 0 ? (
              <EmptyState icon="✅" msg="No medicines expiring soon" positive/>
            ) : (
              <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                {expiring.map((item, i) => (
                  <ExpiringCard key={item.id} item={item} delay={i * 0.05}/>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── EMPTY STATE ─────────────────────────────────────────────────────────────
const EmptyState = ({ icon, msg, positive }: { icon:string; msg:string; positive?:boolean }) => (
  <div style={{
    textAlign:"center", padding:"32px 16px",
    color: positive ? C.success : C.muted,
  }}>
    <div style={{ fontSize:36, marginBottom:10 }}>{icon}</div>
    <div style={{ fontSize:13, fontWeight: positive ? 600 : 400 }}>{msg}</div>
  </div>
);

export default Insights;
