import { useEffect, useState, useRef } from "react";
import {
  getTotalSales,
  getDailySales,
  type DailySales,
} from "../services/salesAnalyticsService";
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
  Filler,
} from "chart.js";
import { Bar, Pie } from "react-chartjs-2";
import Header from "../components/Header";
import { useNavigate } from "react-router-dom";

ChartJS.register(
  BarElement, CategoryScale, LinearScale,
  Tooltip, Legend, ArcElement,
  PointElement, LineElement, Filler
);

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

const CHART_COLORS = [
  "#00d4aa","#3b82f6","#f59e0b","#8b5cf6",
  "#ec4899","#10b981","#ef4444","#06b6d4",
];

// ─── STYLE HELPERS ────────────────────────────────────────────────────────────
const card = (extra: React.CSSProperties = {}): React.CSSProperties => ({
  background:   C.surface,
  border:       `1px solid ${C.border}`,
  borderRadius: 16,
  padding:      24,
  ...extra,
});

// ─── DATE FIELD ───────────────────────────────────────────────────────────────
interface DateFieldProps {
  label: string;
  value: string;
  min?: string;
  max?: string;
  onChange: (v: string) => void;
}
const DateField = ({ label, value, min, max, onChange }: DateFieldProps) => {
  const [focused, setFocused] = useState(false);
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
      <label style={{
        fontSize:11, fontWeight:600, letterSpacing:.6,
        textTransform:"uppercase", color:C.muted,
      }}>{label}</label>
      <div style={{
        display:"flex", alignItems:"center", gap:8,
        background:C.surface2,
        border:`1.5px solid ${focused ? C.accent : C.border}`,
        borderRadius:10, padding:"0 12px",
        transition:"border-color .2s, box-shadow .2s",
        boxShadow: focused ? `0 0 0 3px ${C.accent}18` : "none",
      }}>
        <span style={{ fontSize:14, color:C.muted }}>📅</span>
        <input
          type="date" value={value}
          min={min} max={max}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={e => onChange(e.target.value)}
          style={{
            background:"none", border:"none", outline:"none",
            color:C.text, fontSize:13, fontFamily:"dans,sans-serif", //DM Sans
            padding:"10px 0", cursor:"pointer",
          }}
        />
      </div>
    </div>
  );
};

// ─── STAT CARD ────────────────────────────────────────────────────────────────
interface StatProps {
  icon: string; label: string; value: string | number;
  sub?: string; color: string; delay?: number;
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
    {/* Top accent bar */}
    <div style={{
      position:"absolute", top:0, left:0, right:0, height:2,
      background:`linear-gradient(90deg,${color},${color}55)`,
    }}/>
    <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", marginBottom:14 }}>
      <div style={{
        width:42, height:42, borderRadius:12,
        background:`${color}18`, display:"flex",
        alignItems:"center", justifyContent:"center", fontSize:20,
      }}>{icon}</div>
    </div>
    <div style={{
      fontFamily:"dans,sans-serif", fontSize:32,
      fontWeight:800, letterSpacing:-1, color:C.text, marginBottom:4,
    }}>{value}</div>
    <div style={{ fontSize:15, color:C.muted }}>{label}</div>
    {sub && <div style={{ fontSize:11, color, marginTop:4, fontWeight:600 }}>{sub}</div>}
  </div>
);

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
function SalesAnalytics() {
  const navigate = useNavigate();
  const [totalSales,         setTotalSales]         = useState(0);
  const [dailyData,          setDailyData]          = useState<DailySales[]>([]);
  const [loading,            setLoading]            = useState(true);
  const [fromDate,           setFromDate]           = useState("");
  const [toDate,             setToDate]             = useState("");
  const [viewType,           setViewType]           = useState<"daily"|"monthly">("daily");
  const [filteredDailyData,  setFilteredDailyData]  = useState<DailySales[]>([]);
  const [filteredTotalSales, setFilteredTotalSales] = useState(0);
  const [activeChart,        setActiveChart]        = useState<"bar"|"pie">("bar");

  const today = new Date().toISOString().split("T")[0];

  // ─── Load data ──────────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const [total, daily] = await Promise.all([getTotalSales(), getDailySales()]);
        setTotalSales(total.totalSales);
        setDailyData(daily);
        setFilteredDailyData(daily);
        setFilteredTotalSales(total.totalSales);
      } catch (err) {
        console.error("Failed to load analytics", err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // ─── Filter ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!dailyData.length) return;
    let validFrom = fromDate && fromDate <= today ? fromDate : "";
    let validTo   = toDate   && toDate   <= today ? toDate   : today;
    if (validFrom && validTo && validTo < validFrom) validTo = validFrom;

    const filtered = dailyData.filter(d => {
      const afterFrom  = validFrom ? d.date >= validFrom : true;
      const beforeTo   = validTo   ? d.date <= validTo   : true;
      return afterFrom && beforeTo;
    });

    setFilteredDailyData(filtered);
    setFilteredTotalSales(filtered.reduce((s, d) => s + d.quantitySold, 0));
  }, [fromDate, toDate, dailyData]);

  // ─── Chart data builder ──────────────────────────────────────────────────────
  const getChartData = (type: "bar" | "pie") => {
    let labels: string[];
    let data:   number[];

    if (viewType === "monthly") {
      const map: Record<string, number> = {};
      filteredDailyData.forEach(d => {
        const m = d.date.slice(0, 7);
        map[m] = (map[m] ?? 0) + d.quantitySold;
      });
      labels = Object.keys(map);
      data   = Object.values(map);
    } else {
      labels = filteredDailyData.map(d => d.date);
      data   = filteredDailyData.map(d => d.quantitySold);
    }

    if (type === "bar") {
      return {
        labels,
        datasets: [{
          label: viewType === "monthly" ? "Monthly Sales" : "Daily Sales",
          data,
          backgroundColor: `${C.accent}cc`,
          borderColor:      C.accent,
          borderWidth:      1,
          borderRadius:     6,
          hoverBackgroundColor: C.accent,
        }],
      };
    }

    return {
      labels,
      datasets: [{
        label: "Sales",
        data,
        backgroundColor: CHART_COLORS.map(c => `${c}cc`),
        borderColor:     CHART_COLORS,
        borderWidth:     2,
        hoverOffset:     8,
      }],
    };
  };

  // ─── Chart options ───────────────────────────────────────────────────────────
  const barOptions = {
    responsive:          true,
    maintainAspectRatio: true,
    plugins: {
      legend: { display:false },
      tooltip: {
        backgroundColor: C.surface2,
        titleColor:      C.text,
        bodyColor:       C.muted,
        borderColor:     C.border,
        borderWidth:     1,
        padding:         10,
        callbacks: {
          label: (ctx: any) => ` ${ctx.parsed.y} qty sold`,
        },
      },
    },
    scales: {
      x: {
        ticks: { color:C.muted, font:{ size:11 } },
        grid:  { color:C.border },
      },
      y: {
        ticks: { color:C.muted, font:{ size:11 } },
        grid:  { color:C.border },
        beginAtZero: true,
      },
    },
  };

  const pieOptions = {
    responsive:          true,
    maintainAspectRatio: true,
    plugins: {
      legend: {
        position: "bottom" as const,
        labels: {
          color:   C.muted,
          padding: 16,
          font:    { size:12 },
        },
      },
      tooltip: {
        backgroundColor: C.surface2,
        titleColor:      C.text,
        bodyColor:       C.muted,
        borderColor:     C.border,
        borderWidth:     1,
        padding:         10,
        callbacks: {
          label: (ctx: any) => ` ${ctx.parsed} qty (${
            Math.round((ctx.parsed / filteredTotalSales) * 100)
          }%)`,
        },
      },
    },
  };

  // ─── Derived stats ───────────────────────────────────────────────────────────
  const avgDaily  = filteredDailyData.length
    ? Math.round(filteredTotalSales / filteredDailyData.length) : 0;
  const peakDay   = filteredDailyData.reduce(
    (best, d) => d.quantitySold > best.quantitySold ? d : best,
    { date:"—", quantitySold:0 }
  );
  const activeDays = filteredDailyData.filter(d => d.quantitySold > 0).length;

  // ─── Loading ─────────────────────────────────────────────────────────────────
  if (loading) return (
    <div style={{
      minHeight:"100vh", background:C.bg,
      display:"flex", flexDirection:"column",
    }}>
      <Header/>
      <div style={{
        flex:1, display:"flex", alignItems:"center", justifyContent:"center",
        gap:14, color:C.muted, fontFamily:"DM Sans,sans-serif",
      }}>
        <div style={{
          width:20, height:20, borderRadius:"50%",
          border:`2px solid ${C.accent}`, borderTopColor:"transparent",
          animation:"spin .7s linear infinite",
        }}/>
        Loading analytics…
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  return (
    <div style={{
      minHeight:   "100vh",
      background:  C.bg,
      color:       C.text,
      fontFamily:  "DM Sans,sans-serif",
      display:     "flex",
      flexDirection:"column",
    }}>
      <Header/>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Syne:wght@700;800&display=swap');
        @keyframes fadeUp { from{opacity:0;transform:translateY(14px)} to{opacity:1;transform:translateY(0)} }
        @keyframes spin   { to{transform:rotate(360deg)} }
        ::-webkit-scrollbar{width:4px;height:4px}
        ::-webkit-scrollbar-thumb{background:${C.surface3};border-radius:99px}
        input[type="date"]::-webkit-calendar-picker-indicator{ filter:invert(0.5) }
      `}</style>

      <div style={{ padding:"28px 32px", flex:1, maxWidth:1400, width:"100%", margin:"0 auto" }}>

        {/* ── Page title ── */}
        <div style={{
          display:"flex", alignItems:"center",
          justifyContent:"space-between", marginBottom:28,
        }}>
          <div>
            <div style={{
              fontFamily:"dans,sans-serif", fontWeight:800,
              fontSize:38, letterSpacing:-.5, color:C.text,
            }}>
              Sales Analytics 📈
            </div>
            <div style={{ fontSize:15, color:C.muted, marginTop:4 }}>
              Track and analyse your medicine sales over time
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
          >
            ← Back to Dashboard
          </button> */}
        </div>

        {/* ── Stat cards ── */}
        <div style={{
          display:"grid",
          gridTemplateColumns:"repeat(4,1fr)",
          gap:16, marginBottom:24,
        }}>
          <StatCard icon="🛒" label="Total Sales (Units)"
            value={totalSales.toLocaleString()}
            color={C.accent} delay={0}/>
          <StatCard icon="📊" label="Filtered Period Sales"
            value={filteredTotalSales.toLocaleString()} 
            sub={fromDate || toDate ? "filtered range qty" : "all dates qty"}
            color={C.accent2} delay={0.06}/>
          <StatCard icon="📅" label="Avg. Daily Sales"
            value={avgDaily.toLocaleString()}
            sub="qty per day" color={C.warning} delay={0.12}/>
          <StatCard icon="🏆" label="Peak Day"
            value={peakDay.quantitySold}
            sub={peakDay.date !== "—" ? peakDay.date : "no data"}
            color={C.purple} delay={0.18}/>
        </div>

        {/* ── Filter bar ── */}
        <div style={{ ...card(), marginBottom:24 }}>
          <div style={{
            display:"flex", alignItems:"center",
            justifyContent:"space-between", marginBottom:18,
          }}>
            <div>
              <div style={{
                fontFamily:"Syne,sans-serif", fontWeight:700,
                fontSize:25, color:C.text,
              }}>Filter Sales</div>
              <div style={{ fontSize:15, color:C.muted, marginTop:2 }}>
                Narrow down by date range and view type
              </div>
            </div>

            {/* Clear filters */}
            {(fromDate || toDate) && (
              <button
                onClick={() => { setFromDate(""); setToDate(""); }}
                style={{
                  padding:"7px 14px", borderRadius:8, fontSize:12,
                  fontWeight:600, cursor:"pointer",
                  border:`1px solid ${C.danger}44`,
                  background:`${C.danger}10`, color:C.danger,
                  fontFamily:"DM Sans,sans-serif", transition:"all .2s",
                }}
                onMouseEnter={e =>
                  (e.currentTarget as HTMLButtonElement).style.background = `${C.danger}20`
                }
                onMouseLeave={e =>
                  (e.currentTarget as HTMLButtonElement).style.background = `${C.danger}10`
                }
              >
                ✕ Clear Filters
              </button>
            )}
          </div>

          <div style={{
            display:"flex", alignItems:"flex-end",
            gap:16, flexWrap:"wrap",
          }}>
            <DateField label="From Date" value={fromDate}
              max={today} onChange={setFromDate}/>
            <DateField label="To Date" value={toDate}
              min={fromDate || undefined} max={today} onChange={setToDate}/>

            {/* View type toggle */}
            {/* <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
              <label style={{
                fontSize:11, fontWeight:600, letterSpacing:.6,
                textTransform:"uppercase", color:C.muted,
              }}>View Type</label>
              <div style={{
                display:"flex", gap:4, background:C.surface2,
                padding:4, borderRadius:10,
              }}>
                {(["daily","monthly"] as const).map(v => (
                  <button key={v} onClick={() => setViewType(v)} style={{
                    padding:"8px 16px", borderRadius:8, fontSize:13,
                    fontWeight:500, cursor:"pointer", border:"none",
                    fontFamily:"DM Sans,sans-serif", transition:"all .2s",
                    background:   viewType === v ? C.surface  : "transparent",
                    color:        viewType === v ? C.text     : C.muted,
                    boxShadow:    viewType === v ? "0 1px 4px rgba(0,0,0,.3)" : "none",
                    textTransform:"capitalize",
                  }}>
                    {v === "daily" ? "📅 Daily" : "📆 Monthly"}
                  </button>
                ))}
              </div>
            </div> */}

            {/* Chart type toggle */}
            <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
              <label style={{
                fontSize:11, fontWeight:600, letterSpacing:.6,
                textTransform:"uppercase", color:C.muted,
              }}>Chart Type</label>
              <div style={{
                display:"flex", gap:4, background:C.surface2,
                padding:4, borderRadius:10,
              }}>
                {([
                  { key:"bar", label:"📊 Bar"  },
                  { key:"pie", label:"🥧 Pie"  },
                ] as const).map(({ key, label }) => (
                  <button key={key} onClick={() => setActiveChart(key)} style={{
                    padding:"8px 16px", borderRadius:8, fontSize:13,
                    fontWeight:500, cursor:"pointer", border:"none",
                    fontFamily:"DM Sans,sans-serif", transition:"all .2s",
                    background: activeChart === key ? C.surface  : "transparent",
                    color:      activeChart === key ? C.text     : C.muted,
                    boxShadow:  activeChart === key ? "0 1px 4px rgba(0,0,0,.3)" : "none",
                  }}>
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Active days badge */}
            {filteredDailyData.length > 0 && (
              <div style={{
                padding:"10px 16px", borderRadius:10,
                background:`${C.accent}10`, border:`1px solid ${C.accent}22`,
                fontSize:12, color:C.accent, fontWeight:600,
                display:"flex", alignItems:"center", gap:8,
              }}>
                <span>📈</span>
                {activeDays} active day{activeDays !== 1 ? "s" : ""} in range
              </div>
            )}
          </div>
        </div>

        {/* ── Charts ── */}
        {filteredDailyData.length === 0 ? (
          <div style={{
            ...card(),
            textAlign:"center", padding:"60px 24px",
          }}>
            <div style={{ fontSize:48, marginBottom:16 }}>📭</div>
            <div style={{
              fontFamily:"dans,sans-serif", fontWeight:700,
              fontSize:18, color:C.text, marginBottom:8,
            }}>No sales data found</div>
            <div style={{ fontSize:13, color:C.muted }}>
              Try adjusting your date range or clearing the filters
            </div>
          </div>
        ) : (
          <div style={{
            display:"grid",
            gridTemplateColumns: activeChart === "pie" ? "1fr 1fr" : "1fr",
            gap:20,
          }}>

            {/* Bar chart */}
            {(activeChart === "bar" || activeChart === "pie") && activeChart === "bar" && (
              <div style={card()}>
                <div style={{
                  display:"flex", alignItems:"center",
                  justifyContent:"space-between", marginBottom:20,
                }}>
                  <div>
                    <div style={{
                      fontFamily:"dans,sans-serif", fontWeight:700,
                      fontSize:20, color:C.text,
                    }}>
                      Sales Trend
                      <span style={{
                        fontSize:20, fontWeight:400, color:C.muted,
                        marginLeft:8, textTransform:"capitalize",
                      }}>· {viewType}</span>
                    </div>
                    <div style={{ fontSize:15, color:C.muted, marginTop:2 }}>
                      Units sold over time
                    </div>
                  </div>
                  <div style={{
                    padding:"4px 12px", borderRadius:20,
                    background:`${C.accent}18`, color:C.accent,
                    fontSize:12, fontWeight:700,
                  }}>
                    {filteredTotalSales} total qty
                  </div>
                </div>
                <Bar data={getChartData("bar")} options={barOptions as any}/>
              </div>
            )}

            {/* Pie chart */}
            {activeChart === "pie" && (
              <>
                <div style={card()}>
                  <div style={{ marginBottom:20 }}>
                    <div style={{
                      fontFamily:"dans,sans-serif", fontWeight:700, //Syne
                      fontSize:20, color:C.text,
                    }}>
                      Sales Distribution
                      <span style={{
                        fontSize:20, fontWeight:400, color:C.muted,
                        marginLeft:8, textTransform:"capitalize",
                      }}>· {viewType}</span>
                    </div>
                    <div style={{ fontSize:15, color:C.muted, marginTop:2 }}>
                      Breakdown by period
                    </div>
                  </div>
                  <Pie data={getChartData("pie")} options={pieOptions as any}/>
                </div>

                {/* Summary table next to pie */}
                <div style={card()}>
                  <div style={{ marginBottom:20 }}>
                    <div style={{
                      fontFamily:"dans,sans-serif", fontWeight:700,//Syne
                      fontSize:20, color:C.text,
                    }}>Period Breakdown</div>
                    <div style={{ fontSize:15, color:C.muted, marginTop:2 }}>
                      Sales by {viewType === "monthly" ? "month" : "day"}
                    </div>
                  </div>
                  <div style={{ display:"flex", flexDirection:"column", gap:0 }}>
                    {/* Header */}
                    <div style={{
                      display:"grid", gridTemplateColumns:"1fr 80px 80px",  //1fr auto auto
                      gap:12, padding:"8px 12px",
                      borderBottom:`1px solid ${C.border}`,
                      fontSize:11, fontWeight:700, color:C.muted,
                      letterSpacing:.6, textTransform:"uppercase",
                    }}>
                      <span>Period</span>
                      <span style={{ textAlign:"left" }}>Units</span>
                      <span style={{ textAlign:"left" }}>Share</span>
                    </div>
                    {/* Rows */}
                    <div style={{ maxHeight:340, overflowY:"auto" }}>
                      {(() => {
                        const data = getChartData("pie");
                        return data.labels.map((label, i) => {
                          const val = data.datasets[0].data[i] as number;
                          const pct = filteredTotalSales
                            ? Math.round((val / filteredTotalSales) * 100) : 0;
                          return (
                            <div key={label} style={{
                              display:"grid", gridTemplateColumns:"1fr 80px 80px",  //1fr auto auto
                              gap:12, padding:"10px 12px",
                              borderBottom:`1px solid ${C.border}`,
                              fontSize:13, transition:"background .15s",
                            }}
                              onMouseEnter={e =>
                                (e.currentTarget as HTMLDivElement).style.background = C.surface2
                              }
                              onMouseLeave={e =>
                                (e.currentTarget as HTMLDivElement).style.background = "transparent"
                              }
                            >
                              <span style={{ color:C.text,textAlign:"left" }}>{label}</span>
                              <span style={{
                                textAlign:"left", fontWeight:700,  
                                color:CHART_COLORS[i % CHART_COLORS.length],
                              }}>{val}</span>
                              <span style={{
                                textAlign:"left", color:C.muted, fontSize:12,  
                              }}>{pct}%</span>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default SalesAnalytics;
