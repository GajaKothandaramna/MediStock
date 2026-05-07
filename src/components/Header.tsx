import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";

// ─── THEME — matches MediStockDashboard exactly ───────────────────────────────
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
} as const;

// ─── NAV LINKS ────────────────────────────────────────────────────────────────
const NAV_LINKS = [
  { label:"Dashboard",      path:"/dashboard"      },
  { label:"Analytics",      path:"/analytics"      },
  { label:"Insights",       path:"/insights"       },
  { label:"User Dashboard", path:"/user-dashboard" },
];

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
const Header = () => {
  const navigate  = useNavigate();
  const location  = useLocation();
  const username  = localStorage.getItem("username") ?? "User";
  const isLoggedIn= !!localStorage.getItem("token");

  const [scrolled,     setScrolled]     = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  // Shadow on scroll
  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handler);
    return () => window.removeEventListener("scroll", handler);
  }, []);

  // Close user menu on outside click
  useEffect(() => {
    if (!userMenuOpen) return;
    const handler = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (!t.closest("#user-menu-root")) setUserMenuOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [userMenuOpen]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    navigate("/login");
  };

  const initials = username.slice(0, 2).toUpperCase();

  return (
    <>
      {/* Inject fonts once */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Syne:wght@700;800&display=swap');
        .ms-header-link:hover { color: ${C.text} !important; background: ${C.surface2} !important; }
        .ms-menu-item:hover   { background: ${C.surface2} !important; }
      `}</style>

      <header style={{
        position:        "sticky",
        top:             0,
        zIndex:          200,
        background:      C.surface,
        borderBottom:    `1px solid ${C.border}`,
        fontFamily:      "DM Sans,sans-serif",
        transition:      "box-shadow .3s",
        boxShadow:       scrolled ? "0 4px 24px rgba(0,0,0,.4)" : "none",
      }}>
        <div style={{
          maxWidth:      1400,
          margin:        "0 auto",
          padding:       "0 28px",
          height:        64,
          display:       "flex",
          alignItems:    "center",
          gap:           32,
        }}>

          {/* ── Logo ── */}
          <div
            onClick={() => navigate("/dashboard")}
            style={{
              display:"flex", alignItems:"center", gap:10,
              cursor:"pointer", flexShrink:0,
            }}
          >
            <div style={{
              width:36, height:36, borderRadius:10, fontSize:18,
              background:`linear-gradient(135deg,${C.accent},${C.accent2})`,
              display:"flex", alignItems:"center", justifyContent:"center",
              boxShadow:`0 0 12px ${C.accent}44`,
            }}>💊</div>
            <div style={{
              fontFamily:"Syne,sans-serif", fontWeight:800,
              fontSize:20, letterSpacing:-.5, color:C.text,
            }}>
              Medi<span style={{ color:C.accent }}>Stock</span>
            </div>
          </div>

          {/* ── Nav links (only when logged in) ── */}
          {isLoggedIn && (
            <nav style={{ display:"flex", alignItems:"center", gap:4, flex:1 }}>
              {NAV_LINKS.map(link => {
                const isActive = location.pathname === link.path;
                return (
                  <button
                    key={link.path}
                    className="ms-header-link"
                    onClick={() => navigate(link.path)}
                    style={{
                      padding:         "7px 14px",
                      borderRadius:    8,
                      fontSize:        15,
                      fontWeight:      isActive ? 700 : 500,
                      cursor:          "pointer",
                      border:          "none",
                      fontFamily:      "DM Sans,sans-serif",
                      transition:      "all .2s",
                      background:      isActive ? `${C.accent}15` : "transparent",
                      color:           isActive ? C.accent : C.muted,
                      position:        "relative",
                    }}
                  >
                    {link.label}
                    {/* Active underline */}
                    {isActive && (
                      <div style={{
                        position:   "absolute",
                        bottom:     2, left:"50%",
                        transform:  "translateX(-50%)",
                        width:      "60%", height:2,
                        borderRadius:99,
                        background: C.accent,
                      }}/>
                    )}
                  </button>
                );
              })}
            </nav>
          )}

          {/* ── Right side ── */}
          <div style={{ display:"flex", alignItems:"center", gap:12, marginLeft:"auto" }}>

            {isLoggedIn ? (
              <>
                {/* Current page label */}
                <div style={{
                  fontSize:12, color:C.muted,
                  display:"flex", alignItems:"center", gap:6,
                }}>
                  <div style={{
                    width:6, height:6, borderRadius:"50%",
                    background:C.accent,
                    boxShadow:`0 0 6px ${C.accent}`,
                    animation:"pulse 2s infinite",
                  }}/>
                  {new Date().toLocaleDateString("default", {
                    weekday:"short", day:"numeric", month:"short",
                  })}
                </div>

                {/* Divider */}
                <div style={{
                  width:1, height:24,
                  background:C.border,
                }}/>

                {/* User menu */}
                <div id="user-menu-root" style={{ position:"relative" }}>
                  <div
                    onClick={() => setUserMenuOpen(p => !p)}
                    style={{
                      display:     "flex",
                      alignItems:  "center",
                      gap:         10,
                      padding:     "6px 12px 6px 6px",
                      borderRadius:10,
                      cursor:      "pointer",
                      border:      `1px solid ${userMenuOpen ? C.accent : C.border}`,
                      background:  userMenuOpen ? `${C.accent}10` : C.surface2,
                      transition:  "all .2s",
                    }}
                    onMouseEnter={e => {
                      (e.currentTarget as HTMLDivElement).style.borderColor = C.accent;
                      (e.currentTarget as HTMLDivElement).style.background  = `${C.accent}10`;
                    }}
                    onMouseLeave={e => {
                      if (!userMenuOpen) {
                        (e.currentTarget as HTMLDivElement).style.borderColor = C.border;
                        (e.currentTarget as HTMLDivElement).style.background  = C.surface2;
                      }
                    }}
                  >
                    {/* Avatar */}
                    <div style={{
                      width:30, height:30, borderRadius:"50%", flexShrink:0,
                      background:"linear-gradient(135deg,#6366f1,#8b5cf6)",
                      display:"flex", alignItems:"center", justifyContent:"center",
                      fontWeight:700, fontSize:12, color:"#fff",
                    }}>
                     {/* 👤 {initials} */} 👤
                    </div>
                    <div>
                      <div style={{
                        fontSize:13, fontWeight:700, color:C.text,
                        whiteSpace:"nowrap",
                      }}>
                        {username}
                      </div>
                      <div style={{ fontSize:11, color:C.muted }}>
                        Pharmacist
                      </div>
                    </div>
                    <span style={{
                      fontSize:10, color:C.muted, marginLeft:4,
                    }}>
                      {userMenuOpen ? "▲" : "▼"}
                    </span>
                  </div>

                  {/* Dropdown menu */}
                  {userMenuOpen && (
                    <div style={{
                      position:   "absolute",
                      top:        "calc(100% + 8px)",
                      right:      0,
                      zIndex:     300,
                      minWidth:   200,
                      background: C.surface,
                      border:     `1px solid ${C.border}`,
                      borderRadius:12,
                      boxShadow:  "0 12px 40px rgba(0,0,0,.5)",
                      overflow:   "hidden",
                    }}>

                      {/* User info header */}
                      <div style={{
                        padding:       "14px 16px",
                        borderBottom:  `1px solid ${C.border}`,
                        background:    C.surface2,
                      }}>
                        <div style={{ fontSize:13, fontWeight:700, color:C.text,  }}>
                      
                           {username} 
                          {/* 👤  {initials}*/}
                        </div>
                        <div style={{ fontSize:11, color:C.muted, marginTop:3 }}>
                          Pharmacist 
                        </div>
                      </div>

                      {/* Menu items */}
                      {[
                        { icon:"📊", label:"Dashboard",  action:() => navigate("/dashboard")      },
                        { icon:"📈", label:"Analytics",  action:() => navigate("/analytics")      },
                        { icon:"💡", label:"Insights",   action:() => navigate("/insights")       },
                        { icon:"👤", label:"My Profile", action:() => navigate("/user-dashboard") },
                      ].map(item => (
                        <div
                          key={item.label}
                          className="ms-menu-item"
                          onClick={() => { item.action(); setUserMenuOpen(false); }}
                          style={{
                            display:    "flex",
                            alignItems: "center",
                            gap:        10,
                            padding:    "11px 16px",
                            cursor:     "pointer",
                            fontSize:   13,
                            color:      C.text,
                            borderBottom:`1px solid ${C.border}`,
                            transition: "background .15s",
                          }}
                        >
                          <span>{item.icon}</span>
                          {item.label}
                        </div>
                      ))}

                      {/* Logout */}
                      <div
                        className="ms-menu-item"
                        onClick={handleLogout}
                        style={{
                          display:    "flex",
                          alignItems: "center",
                          gap:        10,
                          padding:    "11px 16px",
                          cursor:     "pointer",
                          fontSize:   13,
                          fontWeight: 700,
                          color:      C.danger,
                          transition: "background .15s",
                        }}
                        onMouseEnter={e =>
                          (e.currentTarget as HTMLDivElement).style.background = `${C.danger}18`
                        }
                        onMouseLeave={e =>
                          (e.currentTarget as HTMLDivElement).style.background = "transparent"
                        }
                      >
                          Logout
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* Not logged in — show login button */
              <button
                onClick={() => navigate("/login")}
                style={{
                  padding:    "9px 20px",
                  borderRadius:10,
                  fontSize:   13,
                  fontWeight: 700,
                  cursor:     "pointer",
                  border:     "none",
                  fontFamily: "DM Sans,sans-serif",
                  background: `linear-gradient(135deg,${C.accent},${C.accent2})`,
                  color:      "#0b0f1a",
                  transition: "all .2s",
                }}
                onMouseEnter={e =>
                  (e.currentTarget as HTMLButtonElement).style.transform = "translateY(-1px)"
                }
                onMouseLeave={e =>
                  (e.currentTarget as HTMLButtonElement).style.transform = "translateY(0)"
                }
              >
                Login
              </button>
            )}
          </div>
        </div>

        <style>{`
          @keyframes pulse {
            0%,100% { box-shadow:0 0 0 0 ${C.accent}66 }
            50%      { box-shadow:0 0 0 4px ${C.accent}00 }
          }
        `}</style>
      </header>
    </>
  );
};

export default Header;
