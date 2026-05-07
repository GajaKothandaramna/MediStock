import { useEffect, useState } from "react";
import {
  getUserDashboard,
  type Medicine,
  type Sale,
} from "../services/userDashboardService";
import Header from "../components/Header";
import { useNavigate } from "react-router-dom";
import { color } from "chart.js/helpers";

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

// ─── CARD TITLE ───────────────────────────────────────────────────────────────
interface CardTitleProps {
  title: string;
  sub?: string;
  badge?: string;
  badgeColor?: string;
}
const CardTitle = ({ title, sub, badge, badgeColor = C.accent }: CardTitleProps) => (
  <div style={{
    display:        "flex",
    alignItems:     "center",
    justifyContent: badge ? "space-between" : "flex-start",
    marginBottom:   20,
    paddingBottom:  16,
    borderBottom:   `1px solid ${C.border}`,
  }}>
    <div>
      <div style={{
        fontFamily:   "DM Sans,sans-serif",
        fontWeight:   700,
        fontSize:     25,
        color:        C.text,
        letterSpacing:.1,
      }}>{title}</div>
      {sub && (
        <div style={{ fontSize:15, color:C.muted, marginTop:3, fontWeight:400 }}>
          {sub}
        </div>
      )}
    </div>
    {badge && (
      <div style={{
        padding:`5px 14px`, borderRadius:20,
        background:`${badgeColor}15`, border:`1px solid ${badgeColor}30`,
        color:badgeColor, fontSize:12, fontWeight:700,
        fontFamily:"DM Sans,sans-serif", flexShrink:0,
      }}>{badge}</div>
    )}
  </div>
);

// ─── STAT CARD ────────────────────────────────────────────────────────────────
interface StatProps {
  icon: string; label: string;
  value: string | number; sub?: string;
  color: string; delay?: number;
}
const StatCard = ({ icon, label, value, sub, color, delay = 0 }: StatProps) => (
  <div style={{
    ...card(),
    position:"relative", overflow:"hidden",
    animation:`fadeUp .4s ease ${delay}s both`,
    transition:"transform .2s, box-shadow .2s",
    cursor:"default",
  }}
    onMouseEnter={e => {
      (e.currentTarget as HTMLDivElement).style.transform = "translateY(-3px)";
      (e.currentTarget as HTMLDivElement).style.boxShadow = "0 8px 32px rgba(0,0,0,.35)";
    }}
    onMouseLeave={e => {
      (e.currentTarget as HTMLDivElement).style.transform = "translateY(0)";
      (e.currentTarget as HTMLDivElement).style.boxShadow = "none";
    }}
  >
    <div style={{
      position:"absolute", top:0, left:0, right:0, height:2,
      background:`linear-gradient(90deg,${color},${color}55)`,
    }}/>
    <div style={{
      width:42, height:42, borderRadius:12,
      background:`${color}18`,
      display:"flex", alignItems:"center",
      justifyContent:"center", fontSize:20, marginBottom:14,
    }}>{icon}</div>
    <div style={{
      fontFamily:"dans,sans-serif", fontSize:30,
      fontWeight:800, letterSpacing:-1,
      color:C.text, marginBottom:4,
    }}>{value}</div>
    <div style={{ fontSize:13, color:C.muted }}>{label}</div>
    {sub && (
      <div style={{ fontSize:11, color, marginTop:4, fontWeight:600 }}>{sub}</div>
    )}
  </div>
);

// ─── MEDICINE CARD ────────────────────────────────────────────────────────────
interface MedCardProps {
  med: Medicine;
  isLow: boolean;
  isExpiring: boolean;
  delay: number;
}
const MedCard = ({ med, isLow, isExpiring, delay }: MedCardProps) => {
  const isBoth    = isLow && isExpiring;
  const borderCol = isBoth    ? C.danger  :
                    isLow     ? C.warning :
                    isExpiring? C.warning : C.border;
  const bgCol     = isBoth    ? `${C.danger}0a`  :
                    isLow     ? `${C.warning}0a` :
                    isExpiring? `${C.warning}0a` : C.surface;

  return (
    <div style={{
      background:   bgCol,
      border:       `1px solid ${borderCol}`,
      borderRadius: 14,
      padding:      18,
      animation:    `fadeUp .4s ease ${delay}s both`,
      transition:   "transform .2s, box-shadow .2s",
      minWidth:     200, flex:"1 1 200px",
      position:     "relative", overflow:"hidden",
    }}
      onMouseEnter={e => {
        (e.currentTarget as HTMLDivElement).style.transform = "translateY(-2px)";
        (e.currentTarget as HTMLDivElement).style.boxShadow = "0 6px 24px rgba(0,0,0,.3)";
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLDivElement).style.transform = "translateY(0)";
        (e.currentTarget as HTMLDivElement).style.boxShadow = "none";
      }}
    >
      {/* Left accent strip */}
      <div style={{
        position:"absolute", left:0, top:0, bottom:0, width:3,
        background: isBoth    ? C.danger  :
                    isLow     ? C.warning :
                    isExpiring? C.warning : C.accent,
        borderRadius:"99px 0 0 99px",
      }}/>

      <div style={{ paddingLeft:8 }}>
        {/* Status badges */}
        <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:10 }}>
          {isLow && (
            <span style={{
              fontSize:10, fontWeight:700, padding:"2px 8px",
              borderRadius:20, background:`${C.warning}22`, color:C.warning,
            }}>⚠ Low Stock</span>
          )}
          {isExpiring && (
            <span style={{
              fontSize:10, fontWeight:700, padding:"2px 8px",
              borderRadius:20, background:`${C.danger}22`, color:C.danger,
            }}>⏰ Expiring</span>
          )}
          {!isLow && !isExpiring && (
            <span style={{
              fontSize:10, fontWeight:700, padding:"2px 8px",
              borderRadius:20, background:`${C.success}22`, color:C.success,
            }}>✓ In Stock</span>
          )}
        </div>

        <div style={{ fontSize:14, fontWeight:700, color:C.text, marginBottom:8 }}>
          {med.name}
        </div>

        <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
          <div style={{ display:"flex", justifyContent:"space-between", fontSize:12 }}>
            <span style={{ color:C.muted }}>Quantity</span>
            <span style={{
              fontWeight:700,
              color: isLow ? C.warning : C.text,
            }}>{med.quantity} qty</span>
          </div>
          <div style={{ display:"flex", justifyContent:"space-between", fontSize:12 }}>
            <span style={{ color:C.muted }}>Expiry</span>
            <span style={{
              fontWeight:600,
              color: isExpiring ? C.danger : C.muted,
            }}>
              {new Date(med.expiryDate).toLocaleDateString()}
            </span>
          </div>
          <div style={{ display:"flex", justifyContent:"space-between", fontSize:12 }}>
            <span style={{ color:C.muted }}>Threshold</span>
            <span style={{ color:C.muted }}>{med.threshold} qty</span>
          </div>
        </div>

        {/* Stock bar */}
        <div style={{
          marginTop:10, height:4, background:C.surface3,
          borderRadius:99, overflow:"hidden",
        }}>
          <div style={{
            height:"100%", borderRadius:99,
            background: isLow ? C.warning : C.success,
            width:`${Math.min((med.quantity / (med.threshold * 3)) * 100, 100)}%`,
            transition:"width .6s",
          }}/>
        </div>
      </div>
    </div>
  );
};

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
function UserDashboard() {
  const navigate = useNavigate();
  const [username,      setUsername]      = useState("");
  const [role,          setRole]          = useState("");
  const [medicines,     setMedicines]     = useState<Medicine[]>([]);
  const [sales,         setSales]         = useState<Sale[]>([]);
  const [loading,       setLoading]       = useState(true);
  const [dateSortOrder, setDateSortOrder] = useState<"asc"|"desc">("desc");
  const [searchSales,   setSearchSales]   = useState("");
  const [medSearch,     setMedSearch]     = useState("");
  const [medFilter,     setMedFilter]     = useState<"All"|"Low"|"Expiring"|"Instock">("All");
  const [medPage,       setMedPage]       = useState(0);
  const [medPerPage,    setMedPerPage]    = useState(8);
  const [salesPage, setSalesPage] = useState(0);
  const [salesRowsPerPage, setSalesRowsPerPage] = useState(10);
  useEffect(() => { loadDashboard(); }, []);
  useEffect(() => { setSalesPage(0); }, [searchSales]);
  const loadDashboard = async () => {
    try {
      const data = await getUserDashboard();
      setUsername(data.username);
      setRole(data.role);
      setMedicines(data.medicines);
      setSales(data.sales);
    } catch (err) {
      console.error("Failed to load dashboard", err);
    } finally {
      setLoading(false);
    }
  };

  const today = new Date();

  const isExpiringSoon = (date: string) => {
    const expiry    = new Date(date);
    const thirtyDays= new Date(today);
    thirtyDays.setDate(today.getDate() + 30);
    return expiry <= thirtyDays && expiry > today;
  };

  // ─── Computed stats ──────────────────────────────────────────────────────────
  const totalQtySold = sales.reduce((t, s) => t + s.quantity, 0);

  // const predictedLowStock = medicines.filter(med => {
  //   const medSales     = sales.filter(s => s.medicine.id === med.id);
  //   const totalSold    = medSales.reduce((s, x) => s + x.quantity, 0);
  //   const firstDate    = medSales.length ? new Date(medSales[0].saleDate).getTime() : Date.now();
  //   const days         = Math.max(1, (Date.now() - firstDate) / (1000*60*60*24));
  //   const avgDaily     = totalSold / days;
  //   const daysLeft     = avgDaily ? med.quantity / avgDaily : Infinity;
  //   return Math.ceil(daysLeft) <= 7;
  // });

  // const expiringRisk = medicines.filter(med => {
  //   const medSales    = sales.filter(s => s.medicine.id === med.id);
  //   const totalSold   = medSales.reduce((s, x) => s + x.quantity, 0);
  //   const firstDate   = medSales.length ? new Date(medSales[0].saleDate).getTime() : Date.now();
  //   const days        = Math.max(1, (Date.now() - firstDate) / (1000*60*60*24));
  //   const avgDaily    = totalSold / days;
  //   const daysUntilEx = (new Date(med.expiryDate).getTime() - Date.now()) / (1000*60*60*24);
  //   return avgDaily * daysUntilEx < med.quantity;
  // });

  //low stock filter
  //   const lowStockMedicines = medicines.filter(
  //   (med) => med.quantity <= med.threshold
  // );

  const lowStockMedicines = medicines.filter(
  (med) => med.quantity > 0 && med.quantity <= med.threshold
);
  // Expiring soon (within 30 days)
  const expiringSoonMedicines = medicines.filter((med) => {
    const expiry = new Date(med.expiryDate);
    const today = new Date();
    const next30Days = new Date();
    next30Days.setDate(today.getDate() + 30);

    return expiry <= next30Days && expiry > today;
  });
  // ─── Grouped + sorted sales ──────────────────────────────────────────────────
  const groupedSales = sales.reduce((acc: any[], curr) => {
    const date     = new Date(curr.saleDate).toLocaleDateString();
    const existing = acc.find(
      i => i.medicine?.id === curr.medicine?.id && i.date === date
    );
    if (existing) {
      existing.quantity += curr.quantity;
    } else {
      acc.push({ id:curr.id, medicine:curr.medicine,
        quantity:curr.quantity, date, saleDate:curr.saleDate });
    }
    return acc;
  }, []);

  const sortedSales = [...groupedSales]
    .filter(s => s.medicine?.name?.toLowerCase().includes(searchSales.toLowerCase()))
    .sort((a, b) => {
      const dA = new Date(a.saleDate).getTime();
      const dB = new Date(b.saleDate).getTime();
      return dateSortOrder === "asc" ? dA - dB : dB - dA;
    });
  const totalSalesPages = Math.ceil(sortedSales.length / salesRowsPerPage);
  const pagedSales = sortedSales.slice(salesPage * salesRowsPerPage, (salesPage + 1) * salesRowsPerPage);
  // ─── Filtered medicines ──────────────────────────────────────────────────────
  const filteredMeds = medicines
    .filter(m => m.quantity > 0)
    .filter(m => m.name.toLowerCase().includes(medSearch.toLowerCase()))
    .filter(m => {
      if (medFilter === "Low")      return  m.quantity > 0 && m.quantity <= m.threshold;
      if (medFilter === "Expiring")  return  isExpiringSoon(m.expiryDate); //return  m.quantity > m.threshold && isExpiringSoon(m.expiryDate);
      if (medFilter === "Instock")       return m.quantity > m.threshold && !isExpiringSoon(m.expiryDate);
      return true;
    });

  // ─── Medicine pagination ─────────────────────────────────────────────────────
  const medTotalPages = Math.ceil(filteredMeds.length / medPerPage);
  const pagedMeds     = filteredMeds.slice(medPage * medPerPage, (medPage + 1) * medPerPage);

  // Reset page when search / filter / perPage changes
  useEffect(() => { setMedPage(0); }, [medSearch, medFilter, medPerPage]);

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
        Loading dashboard…
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  const initials = username.slice(0, 2).toUpperCase();
  const MED_FILTERS = ["All","Low","Expiring","Instock"] as const;

  return (
    <div style={{
      minHeight:"100vh", background:C.bg,
      color:C.text, fontFamily:"DM Sans,sans-serif",
      display:"flex", flexDirection:"column",
    }}>
      <Header/>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Syne:wght@700;800&display=swap');
        @keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
        @keyframes spin{to{transform:rotate(360deg)}}
        ::-webkit-scrollbar{width:4px;height:4px}
        ::-webkit-scrollbar-thumb{background:${C.surface3};border-radius:99px}
        input[type="date"]::-webkit-calendar-picker-indicator{filter:invert(.5)}
      `}</style>

      <div style={{
        padding:"28px 32px", flex:1,
        maxWidth:1400, width:"100%", margin:"0 auto",
      }}>

        {/* ── Welcome banner ── */}
        <div style={{
          ...card(),
          marginBottom:28,
          display:"flex", alignItems:"center",
          justifyContent:"space-between",
          background:`linear-gradient(135deg,${C.surface} 60%,${C.accent}12)`,
          border:`1px solid ${C.accent}22`,
          animation:"fadeUp .4s ease both",
        }}>
          <div style={{ display:"flex", alignItems:"center", gap:16 }}>
            {/* User icon avatar */}
            <div style={{
              width:64, height:64, borderRadius:"50%", flexShrink:0,
              background:"linear-gradient(135deg,#6366f1,#8b5cf6)",
              display:"flex", alignItems:"center", justifyContent:"center",
              boxShadow:"0 0 0 3px rgba(99,102,241,.25), 0 0 0 6px rgba(99,102,241,.08)",
              position:"relative",
            }}>
              {/* SVG user silhouette */}
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none"
                xmlns="http://www.w3.org/2000/svg">
                {/* Head */}
                <circle cx="12" cy="8" r="4" fill="rgba(255,255,255,0.95)"/>
                {/* Body */}
                <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"
                  stroke="rgba(255,255,255,0.95)" strokeWidth="2"
                  strokeLinecap="round" fill="none"/>
              </svg>
              {/* Online dot */}
              <div style={{
                position:"absolute", bottom:2, right:2,
                width:14, height:14, borderRadius:"50%",
                background:C.success,
                border:`2px solid ${C.surface}`,
                boxShadow:`0 0 6px ${C.success}`,
              }}/>
            </div>
            <div>
              <div style={{
                fontFamily:"dans,sans-serif", fontWeight:800,
                fontSize:22, letterSpacing:-.3, color:C.text,
              }}>
                Welcome, {username} 
              </div>
              <div style={{ fontSize:13, color:C.muted, marginTop:3 }}>
                {role} · {new Date().toLocaleDateString("default",{
                  weekday:"long", day:"numeric", month:"long", year:"numeric"
                })}
              </div>
            </div>
          </div>
          {/* <button
            onClick={() => navigate("/dashboard")}
            style={{
              padding:"9px 18px", borderRadius:10, fontSize:13,
              fontWeight:600, cursor:"pointer", border:`1px solid ${C.border}`,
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
          >← Dashboard</button> */}
        </div>

        {/* ── Stat cards ── */}
        <div style={{
          display:"grid", gridTemplateColumns:"repeat(4,1fr)",
          gap:16, marginBottom:28,
        }}>
          <StatCard icon="💊" label="Total Medicines"
            value={medicines.length} color={C.accent} delay={0}/>
          <StatCard icon="🛒" label="Total Qty Sold"
            value={totalQtySold.toLocaleString()}
            sub="qty sold" color={C.accent2} delay={0.06}/>
          {/* <StatCard icon="🤖" label="AI Predicted Low Stock"
            value={predictedLowStock.length}
            sub="≤ 7 days remaining" color={C.warning} delay={0.12}/>
          <StatCard icon="⚠️" label="AI Expiring Risk"
            value={expiringRisk.length}
            sub="won't sell before expiry" color={C.danger} delay={0.18}/> */}
            <StatCard  icon="⚠️" label="Low Stock Medicines"  value={lowStockMedicines.length}
                  sub="Below threshold"  color={C.warning}  />

            <StatCard  icon="⏰"  label="Expiring Soon"  value={expiringSoonMedicines.length}
                  sub="Within 30 days"  color={C.danger} />
        </div>

        {/* ── Medicines ── */}
         <div style={{ ...card(), marginBottom:24 }}>
          <CardTitle
            title="💊 Medicines"
            sub={`Showing ${filteredMeds.length === 0 ? 0 : medPage * medPerPage + 1}–${Math.min((medPage + 1) * medPerPage, filteredMeds.length)} of ${filteredMeds.length} medicines`}
           // badge={`${medicines.filter(m => m.quantity < m.threshold).length} low stock`}
           badge={`${medicines.filter(m => m.quantity > 0 && m.quantity <= m.threshold).length} low stock`}
            badgeColor={C.warning}
          />

          {/* Search + filter */}
          <div style={{
            display:"flex", gap:12, alignItems:"center",
            marginBottom:18, flexWrap:"wrap",
          }}>
            {/* Search */}
            <div style={{
              display:"flex", alignItems:"center", gap:8,
              background:C.surface2, border:`1px solid ${C.border}`,
              borderRadius:10, padding:"8px 14px", flex:1, minWidth:200,
            }}>
              <span style={{ color:C.muted, fontSize:13 }}>🔍</span>
              <input
                value={medSearch}
                onChange={e => setMedSearch(e.target.value)}
                placeholder="Search medicines…"
                style={{
                  flex:1, background:"none", border:"none", outline:"none",
                  color:C.text, fontSize:13, fontFamily:"DM Sans,sans-serif",
                }}
              />
            </div>
            {/* Filter pills */}
            <div style={{
              display:"flex", gap:4,
              background:C.surface2, padding:4, borderRadius:10,
            }}>
              {MED_FILTERS.map(f => (
                <button key={f} onClick={() => setMedFilter(f)} style={{
                  padding:"7px 14px", borderRadius:8, fontSize:13,
                  fontWeight:500, cursor:"pointer", border:"none",
                  fontFamily:"DM Sans,sans-serif", transition:"all .2s",
                  background: medFilter === f ? C.surface    : "transparent",
                  color:      medFilter === f ? C.text       : C.muted,
                  boxShadow:  medFilter === f ? "0 1px 4px rgba(0,0,0,.3)" : "none",
                }}>{f}</button>
              ))}
            </div>
          </div>

          {/* Medicine cards grid */}
          {filteredMeds.length === 0 ? (
            <div style={{
              textAlign:"center", padding:"32px 16px", color:C.muted, fontSize:13,
            }}>
              <div style={{ fontSize:36, marginBottom:10 }}>📭</div>
              No medicines found
            </div>
          ) : (
            <>
              <div style={{ display:"flex", flexWrap:"wrap", gap:12 }}>
                {pagedMeds.map((med, i) => (
                  <MedCard
                    key={med.id} med={med}
                    isLow={med.quantity < med.threshold}
                    //isLow={med.quantity > 0 && med.quantity <= med.threshold}
                    isExpiring={isExpiringSoon(med.expiryDate)}
                    delay={i * 0.04}
                  />
                ))}
              </div>

              {/* ── Pagination footer ── */}
              <div style={{
                display:"flex", alignItems:"center",
                justifyContent:"space-between",
                marginTop:18, paddingTop:16,
                borderTop:`1px solid ${C.border}`,
                flexWrap:"wrap", gap:10,
              }}>
                {/* Left: count + per-page selector */}
                <div style={{ display:"flex", alignItems:"center", gap:12, fontSize:12, color:C.muted }}>
                  <span>
                    {filteredMeds.length === 0 ? 0 : medPage * medPerPage + 1}–
                    {Math.min((medPage + 1) * medPerPage, filteredMeds.length)} of {filteredMeds.length}
                  </span>
                  <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                    <span>Show:</span>
                    {[4, 8, 12, 16].map(n => (
                      <button key={n} onClick={() => setMedPerPage(n)} style={{
                        padding:"3px 10px", borderRadius:6, fontSize:12,
                        cursor:"pointer", border:`1px solid ${C.border}`,
                        fontFamily:"DM Sans,sans-serif", transition:"all .2s",
                        background: medPerPage === n ? C.accent    : C.surface2,
                        color:      medPerPage === n ? "#0b0f1a"   : C.muted,
                        fontWeight: medPerPage === n ? 700         : 400,
                      }}>{n}</button>
                    ))}
                  </div>
                </div>

                {/* Right: page buttons */}
                <div style={{ display:"flex", gap:4 }}>
                  <button
                    disabled={medPage === 0}
                    onClick={() => setMedPage(p => p - 1)}
                    style={{
                      padding:"5px 12px", borderRadius:8, fontSize:12,
                      cursor: medPage === 0 ? "not-allowed" : "pointer",
                      border:`1px solid ${C.border}`,
                      background:"transparent", color:C.muted,
                      fontFamily:"DM Sans,sans-serif",
                      opacity: medPage === 0 ? .4 : 1,
                    }}>← Prev</button>

                  {Array.from({ length: medTotalPages }, (_, idx) => idx).map(idx => (
                    <button key={idx} onClick={() => setMedPage(idx)} style={{
                      padding:"5px 10px", borderRadius:8, fontSize:12,
                      cursor:"pointer", border:"none",
                      fontFamily:"DM Sans,sans-serif", fontWeight:700,
                      background: medPage === idx ? C.accent    : C.surface2,
                      color:      medPage === idx ? "#0b0f1a"   : C.muted,
                      transition:"all .2s",
                    }}>{idx + 1}</button>
                  ))}

                  <button
                    disabled={medPage >= medTotalPages - 1}
                    onClick={() => setMedPage(p => p + 1)}
                    style={{
                      padding:"5px 12px", borderRadius:8, fontSize:12,
                      cursor: medPage >= medTotalPages - 1 ? "not-allowed" : "pointer",
                      border:`1px solid ${C.border}`,
                      background:"transparent", color:C.muted,
                      fontFamily:"DM Sans,sans-serif",
                      opacity: medPage >= medTotalPages - 1 ? .4 : 1,
                    }}>Next →</button>
                </div>
              </div>
              
            </>
            
          )}
          
        </div>

        {/* ── Sales History ── */}
        <div style={card()}>
          <CardTitle
            title="🛒 Sales History"
            sub="Grouped by medicine per day"
            badge={`${sortedSales.length} records`}
            badgeColor={C.accent2}
          />

          {/* Search sales */}
          <div style={{
            display:"flex", alignItems:"center", gap:8,
            background:C.surface2, border:`1px solid ${C.border}`,
            borderRadius:10, padding:"8px 14px",
            marginBottom:16, maxWidth:300, 
          }}>
            <span style={{ color:C.muted, fontSize:13 }}>🔍</span>
            <input
              value={searchSales}
              onChange={e => setSearchSales(e.target.value)}
              placeholder="Search by medicine…"
              style={{
                flex:1, background:"none", border:"none", outline:"none",
                color:C.text, fontSize:13, fontFamily:"DM Sans,sans-serif",
              }}
            />
          </div>

          {/* Table */}
          <div style={{ overflowX:"auto", maxHeight:420, overflowY:"auto" }}>
            <table style={{ width:"100%", borderCollapse:"collapse" }}>
              <thead style={{ position:"sticky", top:0, zIndex:10 }}>
                <tr style={{ background:`linear-gradient(90deg,${C.accent2},${C.border})` }}>
                  {[
                    { label:"Medicine", align:"left",   sortable:false, icon:"💊"  },
                    { label:"Qty Sold",  align:"center", sortable:false, icon:"📦" },
                    { label:"Date",      align:"center", sortable:true,  icon:"📅" },
                  ].map(h => (
                    <th
                      key={h.label}
                      onClick={h.sortable
                        ? () => setDateSortOrder(p => p === "asc" ? "desc" : "asc")
                        : undefined}
                      style={{
                        textAlign:     h.align as any,
                        fontSize:      20,
                        fontWeight:    700,
                        letterSpacing: .5,
                        fontFamily:    "DM Sans,sans-serif",
                        color:         h.sortable ? C.accent : C.text,
                        padding:       "13px 16px",
                        borderBottom:  `2px solid ${C.accent}44`,
                        background:    "transparent",
                        cursor:        h.sortable ? "pointer" : "default",
                        userSelect:    "none",
                        whiteSpace:    "nowrap",
                      }}
                    >
                      <span style={{ marginRight:6 }}>{h.icon}</span>
                      {h.label}
                      {h.sortable && (
                        <span style={{
                          marginLeft:6, fontSize:15,
                          color:C.accent, fontWeight:800,
                        }}>
                          {dateSortOrder === "asc" ? "▲" : "▼"}
                        </span>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sortedSales.length === 0 ? (
                  <tr>
                    <td colSpan={3} style={{
                      textAlign:"center", padding:"40px 16px",
                      color:C.muted, fontSize:15,
                      fontFamily:"DM Sans,sans-serif",
                    }}>
                      <div style={{ fontSize:32, marginBottom:8 }}>📭</div>
                      No sales recorded yet
                    </td>
                  </tr>
                //) : sortedSales.map((s, i) => {
                   ) : pagedSales.map((s, i) => {
                  const isLast = i === sortedSales.length - 1;
                  const td: React.CSSProperties = {
                    padding:      "13px 16px",
                    borderBottom: isLast ? "none" : `1px solid ${C.border}`,
                    fontSize:     15,
                    fontFamily:   "DM Sans,sans-serif",
                  };
                  return (
                    <tr key={`${s.medicine?.id}-${s.date}`}
                      style={{ transition:"background .15s" }}
                      onMouseEnter={e =>
                        (e.currentTarget as HTMLTableRowElement).style.background = C.surface2
                      }
                      onMouseLeave={e =>
                        (e.currentTarget as HTMLTableRowElement).style.background = "transparent"
                      }
                    >
                      {/* Medicine name */}
                      <td style={{ ...td, fontWeight:600, color:C.text }}>
                        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                          <div style={{
                            width:28, height:28, borderRadius:8, flexShrink:0,
                            background:`${C.accent}18`,
                            display:"flex", alignItems:"center",
                            justifyContent:"center", fontSize:14,
                          }}>💊</div>
                          <span style={{ fontSize:16, fontWeight:600 }}>
                            {s.medicine?.name}
                          </span>
                        </div>
                      </td>
                      {/* Qty */}
                      <td style={{ ...td, textAlign:"center" }}>
                        <span style={{
                          fontFamily:"dans,sans-serif", fontWeight:800,
                          fontSize:17, color:C.accent2,
                        }}>{s.quantity}</span>
                        <span style={{
                          fontSize:16, color:C.muted,
                          marginLeft:4, fontFamily:"DM Sans,sans-serif",
                        }}>qty</span>
                      </td>
                      {/* Date */}
                      <td style={{ ...td, textAlign:"center" }}>
                        <span style={{
                          fontSize:16, color:C.muted,
                          fontFamily:"DM Sans,sans-serif", fontWeight:500,
                        }}>
                          {new Date(s.saleDate).toLocaleDateString("default",{
                            day:"numeric", month:"short", year:"numeric",
                          })}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          
        <div style={{
          display: "flex", justifyContent: "space-between", alignItems: "center",
          marginTop: 16, paddingTop: 14, borderTop: `1px solid ${C.border}`,
          fontSize: 12, color: C.muted, flexWrap: "wrap", gap: 10,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span>
              Showing {sortedSales.length === 0 ? 0 : salesPage * salesRowsPerPage + 1}–
              {Math.min((salesPage + 1) * salesRowsPerPage, sortedSales.length)} of {sortedSales.length} records
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span>Rows:</span>
              {[5, 10, 20].map(n => (
                <button
                  key={n}
                  onClick={() => { setSalesRowsPerPage(n); setSalesPage(0); }}
                  style={{
                    padding: "3px 10px", borderRadius: 6, fontSize: 12,
                    cursor: "pointer", border: `1px solid ${C.border}`,
                    fontFamily: "DM Sans,sans-serif",
                    background: salesRowsPerPage === n ? C.accent : C.surface2,
                    color: salesRowsPerPage === n ? "#0b0f1a" : C.muted,
                    fontWeight: salesRowsPerPage === n ? 700 : 400,
                  }}
                >
                  {n}
                </button>
              ))}
            </div>
        </div>
      </div>
      
     {/* Pagination of Sales Table */}
     
     <div style={{ display: "flex", alignItems: "center", gap: 4 ,marginTop:"10px"}}>
            {/* Prev */}
            <button
              disabled={salesPage === 0}
              onClick={() => setSalesPage(p => p - 1)}
              style={{
                padding: "5px 12px", borderRadius: 8, fontSize: 12,
                cursor: salesPage === 0 ? "not-allowed" : "pointer",
                border: `1px solid ${C.border}`, background: C.surface2,
                color: salesPage === 0 ? C.muted : C.text,
                opacity: salesPage === 0 ? 0.35 : 1,
                fontFamily: "DM Sans,sans-serif",
              }}
            >
              ← Prev
            </button>

            {/* Page numbers */}
            {Array.from({ length: totalSalesPages }, (_, idx) => idx)
              .filter(idx =>
                idx === 0 ||
                idx === totalSalesPages - 1 ||
                Math.abs(idx - salesPage) <= 1
              )
              .reduce((acc: (number | string)[], idx, i, arr) => {
                if (i > 0 && (idx as number) - (arr[i - 1] as number) > 1) acc.push("...");
                acc.push(idx);
                return acc;
              }, [])
              .map((idx, i) =>
                idx === "..." ? (
                  <span key={`ellipsis-${i}`} style={{ padding: "0 4px", color: C.muted }}>…</span>
                ) : (
                  <button
                    key={idx}
                    onClick={() => setSalesPage(idx as number)}
                    style={{
                      padding: "5px 11px", borderRadius: 8, fontSize: 12,
                      cursor: "pointer", fontFamily: "DM Sans,sans-serif",
                      border: salesPage === idx ? "none" : `1px solid ${C.border}`,
                      background: salesPage === idx ? C.accent : C.surface2,
                      color: salesPage === idx ? "#0b0f1a" : C.muted,
                      fontWeight: salesPage === idx ? 700 : 400,
                    }}
                  >
                    {(idx as number) + 1}
                  </button>
                  
                )
               
              )
          }
          

            {/* Next */}
            <button
              disabled={salesPage >= totalSalesPages - 1}
              onClick={() => setSalesPage(p => p + 1)}
              style={{
                padding: "5px 12px", borderRadius: 8, fontSize: 12,
                cursor: salesPage >= totalSalesPages - 1 ? "not-allowed" : "pointer",
                border: `1px solid ${C.border}`, background: C.surface2,
                color: salesPage >= totalSalesPages - 1 ? C.muted : C.text,
                opacity: salesPage >= totalSalesPages - 1 ? 0.35 : 1,
                fontFamily: "DM Sans,sans-serif",
              }}
            >
              Next →
            </button>
          </div>
        </div>
  
   </div>
</div>   
  );
  
}

export default UserDashboard;
