import { useState, useEffect } from "react";
import axios from "axios";
import { Dialog } from "@mui/material";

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

// ─── TYPES ────────────────────────────────────────────────────────────────────
interface Medicine {
  id?: number;
  name: string;
  quantity: number;
  expiryDate: string;
  threshold: number;
}

interface Props {
  open: boolean;
  onClose: () => void;
  medicines: Medicine[];
  onSaleRecorded: () => void;
}

// ─── TOAST COMPONENT ─────────────────────────────────────────────────────────
interface ToastProps {
  message: string;
  type: "success" | "error" | "info";
  onClose: () => void;
}
const Toast = ({ message, type, onClose }: ToastProps) => {
  const colors = {
    success: C.success,
    error:   C.danger,
    info:    C.accent2,
  };
  const icons = { success:"✅", error:"❌", info:"ℹ️" };
  useEffect(() => {
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, []);

  return (
    <div style={{
      position:"fixed", top:24, left:"50%", transform:"translateX(-50%)",
      zIndex:9999, minWidth:320, maxWidth:480,
      background:C.surface, border:`1px solid ${colors[type]}44`,
      borderRadius:12, padding:"14px 18px",
      display:"flex", alignItems:"center", gap:12,
      boxShadow:`0 8px 32px rgba(0,0,0,.5), 0 0 0 1px ${colors[type]}22`,
      animation:"slideDown .25s ease",
    }}>
      <span style={{ fontSize:18 }}>{icons[type]}</span>
      <span style={{ flex:1, fontSize:13, color:C.text, fontFamily:"DM Sans,sans-serif" }}>
        {message}
      </span>
      <span onClick={onClose} style={{
        cursor:"pointer", color:C.muted, fontSize:14, padding:"0 4px",
      }}>✕</span>
    </div>
  );
};

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
const RecordSaleDialog = ({ open, onClose, medicines, onSaleRecorded }: Props) => {
  const [medicineId,   setMedicineId]   = useState<number | "">("");
  const [quantity,     setQuantity]     = useState<number>(1);
  const [errors,       setErrors]       = useState<{ medicine?: string; quantity?: string }>({});
  const [saving,       setSaving]       = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchQuery,  setSearchQuery]  = useState("");
  const [toast,        setToast]        = useState<{ msg:string; type:"success"|"error"|"info" } | null>(null);
  const [qtyFocused,   setQtyFocused]   = useState(false);

  // ─── Reset on open ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (open) {
      setMedicineId(""); setQuantity(1);
      setErrors({}); setSearchQuery("");
      setDropdownOpen(false);
    }
  }, [open]);

  // Close dropdown on outside click
  useEffect(() => {
    if (!dropdownOpen) return;
    const handler = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (!t.closest("#medicine-dropdown-root")) setDropdownOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [dropdownOpen]);

  // ─── Derived selected medicine ──────────────────────────────────────────────
  const selectedMed = medicines.find(m => m.id === medicineId) ?? null;
  const stockLeft   = selectedMed?.quantity ?? 0;
  const stockPct    = selectedMed ? Math.min((quantity / stockLeft) * 100, 100) : 0;
  const stockColor  = stockPct > 75 ? C.danger : stockPct > 40 ? C.warning : C.success;

  // ─── Filtered medicines for search ─────────────────────────────────────────
  // const filteredMeds = medicines.filter(m =>
  //   m.name.toLowerCase().includes(searchQuery.toLowerCase())
  // );
  const today = new Date();
  today.setHours(0, 0, 0, 0); // normalize to start of day

  // const filteredMeds = medicines.filter(m => {
  //   const notExpired = !m.expiryDate || new Date(m.expiryDate) > today;
  //   const matchesSearch = m.name.toLowerCase().includes(searchQuery.toLowerCase());
  //   return notExpired && matchesSearch;
  // });

  const filteredMeds = medicines.filter(m => {
  const notExpired = !m.expiryDate || new Date(m.expiryDate) > today;
  const inStock = m.quantity > 0;          // ← filter out zero qty
  const matchesSearch = m.name.toLowerCase().includes(searchQuery.toLowerCase());
  return notExpired && inStock && matchesSearch;
});

  // ─── Validation ─────────────────────────────────────────────────────────────
  const validateMedicine = (id: number | "") => {
    const msg = !id ? "Please select a medicine" : "";
    setErrors(prev => ({ ...prev, medicine: msg }));
    return !msg;
  };

  const validateQuantity = (qty: number, medId: number | "" = medicineId) => {
    let msg = "";
    if (!qty || qty <= 0) {
      msg = "Quantity must be greater than 0";
    } else {
      const med = medicines.find(m => m.id === medId);
      if (med && qty > med.quantity) {
        msg = `Exceeds available stock (${med.quantity} qty)`;
      }
    }
    setErrors(prev => ({ ...prev, quantity: msg }));
    return !msg;
  };

  const handleMedicineSelect = (id: number) => {
    setMedicineId(id);
    setDropdownOpen(false);
    setSearchQuery("");
    validateMedicine(id);
    validateQuantity(quantity, id);
  };

  const handleQuantityChange = (val: number) => {
    setQuantity(val);
    validateQuantity(val);
  };

  // ─── Step logic ─────────────────────────────────────────────────────────────
  const medicineDone = !!medicineId && !errors.medicine;
  const quantityDone = quantity > 0 && !errors.quantity && !!medicineId;
  const canSubmit    = medicineDone && quantityDone;

  // ─── Submit ─────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    const medOk = validateMedicine(medicineId);
    const qtyOk = validateQuantity(quantity);
    if (!medOk || !qtyOk) {
      setToast({ msg:"Please fix the errors before submitting", type:"error" });
      return;
    }
    setSaving(true);
    try {
      await axios.post(
        "http://localhost:8080/api/sales/record",
        {},
        {
          params: { medicineId, quantity },
          headers: { Authorization:`Bearer ${localStorage.getItem("token")}` },
        }
      );
      setToast({ msg:"✅ Sale recorded successfully!", type:"success" });
      onSaleRecorded();
      setTimeout(() => { onClose(); }, 1800);
    } catch (err: any) {
      setToast({
        msg:"Failed to record sale: " + (err.response?.data || err.message),
        type:"error",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {/* Toast notification */}
      {toast && (
        <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)}/>
      )}

      <Dialog
        open={open}
        onClose={onClose}
        PaperProps={{
          style: {
            background:"transparent", boxShadow:"none",
            overflow:"visible", maxWidth:440, width:"100%",
          },
        }}
        BackdropProps={{
          style: { backdropFilter:"blur(6px)", background:"rgba(6,10,22,0.7)" },
        }}
      >
        <div style={{
          background:C.surface, border:`1px solid ${C.border}`,
          borderRadius:20, overflow:"visible",
          fontFamily:"DM Sans,sans-serif",
          boxShadow:"0 24px 64px rgba(0,0,0,.6)",
          display:"flex", flexDirection:"column",
        }}>

          {/* ── Header ── */}
          <div style={{
            padding:"22px 24px 18px", borderBottom:`1px solid ${C.border}`,
            display:"flex", alignItems:"center", gap:14,
            background:C.surface2, borderRadius:"20px 20px 0 0", flexShrink:0,
          }}>
            <div style={{
              width:52, height:52, borderRadius:14, flexShrink:0,
              background:`linear-gradient(135deg,#f59e0b,#ef4444)`,
              display:"flex", alignItems:"center", justifyContent:"center", fontSize:22,
            }}>🛒</div>
            <div style={{ flex:1 }}>
              <div style={{
                fontFamily:"DM Sans,sans-serif", fontWeight:600,
                fontSize:20, color:C.text, letterSpacing:.1,
              }}>Record Sale</div>
              <div style={{ fontSize:15, color:C.muted, marginTop:3 }}>
                Select medicine and enter quantity sold
              </div>
            </div>
            <div onClick={onClose} style={{
              width:30, height:30, borderRadius:8, display:"flex",
              alignItems:"center", justifyContent:"center",
              cursor:"pointer", color:C.muted, fontSize:14,
              background:C.surface3, transition:"all .2s",
            }}
              onMouseEnter={e => (e.currentTarget.style.background = C.danger + "33")}
              onMouseLeave={e => (e.currentTarget.style.background = C.surface3)}
            >✕</div>
          </div>

          {/* ── Body ── */}
          <div style={{
            padding:"22px 24px", display:"flex", flexDirection:"column", gap:20,
          }}>

            {/* ── Step 1: Medicine selector ── */}
            <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
              <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                <div style={{
                  width:20, height:20, borderRadius:6, flexShrink:0,
                  display:"flex", alignItems:"center", justifyContent:"center",
                  fontSize:10, fontWeight:800,
                  background: medicineDone ? C.success : `${C.accent}22`,
                  color:      medicineDone ? "#0b0f1a" : C.accent,
                  transition:"all .3s",
                }}>
                  {medicineDone ? "✓" : "1"}
                </div>
                <label style={{
                  fontSize:15, fontWeight:600, letterSpacing:.5,
                  textTransform:"uppercase",
                  color: errors.medicine ? C.danger : medicineDone ? C.success : C.muted,
                  transition:"color .3s",
                }}>
                  Select Medicine
                </label>
              </div>

              {/* Custom dropdown */}
              <div id="medicine-dropdown-root" style={{ position:"relative" }}>
                <div
                  onClick={() => setDropdownOpen(p => !p)}
                  style={{
                    display:"flex", alignItems:"center", gap:10,
                    background:C.surface2,
                    border:`1.5px solid ${
                      errors.medicine ? C.danger :
                      medicineDone    ? C.success :
                      dropdownOpen    ? C.accent  : C.border
                    }`,
                    borderRadius:10, padding:"12px 14px",
                    cursor:"pointer", transition:"all .25s",
                    boxShadow: medicineDone ? `0 0 0 2px ${C.success}18` :
                               dropdownOpen ? `0 0 0 3px ${C.accent}18` : "none",
                  }}
                >
                  <span style={{ fontSize:18 }}>💊</span>
                  <span style={{
                    flex:1, fontSize:16,
                    color: selectedMed ? C.text : C.muted,
                  }}>
                    {selectedMed
                      ? `${selectedMed.name}`
                      : "Choose a medicine…"}
                  </span>
                  {selectedMed && (
                    <span style={{
                      fontSize:15, fontWeight:700, padding:"2px 8px",
                      borderRadius:20, background:`${C.accent}22`, color:C.accent,
                    }}>
                      {selectedMed.quantity} in stock
                    </span>
                  )}
                  <span style={{ color:C.muted, fontSize:12 }}>
                    {dropdownOpen ? "▲" : "▼"}
                  </span>
                </div>

                {/* Dropdown panel */}
                {dropdownOpen && (
                  <div style={{
                    position:"absolute", top:"calc(100% + 6px)", left:0, right:0,
                    zIndex:500, background:C.surface,
                    border:`1px solid ${C.border}`, borderRadius:12,
                    boxShadow:"0 12px 40px rgba(0,0,0,.5)", overflow:"hidden",
                  }}>
                    {/* Search inside dropdown */}
                    <div style={{
                      padding:"10px 12px", borderBottom:`1px solid ${C.border}`,
                      display:"flex", alignItems:"center", gap:8,
                      background:C.surface2,
                    }}>
                      <span style={{ color:C.muted, fontSize:13 }}>🔍</span>
                      <input
                        autoFocus
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        placeholder="Search medicine…"
                        style={{
                          flex:1, background:"none", border:"none", outline:"none",
                          color:C.text, fontSize:15, fontFamily:"DM Sans,sans-serif",
                        }}
                      />
                    </div>

                    {/* Medicine list */}
                    <div style={{ maxHeight:200, overflowY:"auto" }}>
                      {filteredMeds.length === 0 ? (
                        <div style={{
                          padding:"16px", textAlign:"center",
                          color:C.muted, fontSize:15,
                        }}>
                          No medicines found
                        </div>
                      ) : filteredMeds.map(med => {
                        const isSelected = med.id === medicineId;
                       // const isOutOfStock = med.quantity === 0;
                        return (
                          <div
                            key={med.id}
                            onMouseDown={e => {
                              e.preventDefault();
                              //if (!isOutOfStock) handleMedicineSelect(med.id!);
                               handleMedicineSelect(med.id!);
                            }}
                            style={{
                              display:"flex", alignItems:"center", gap:12,
                              //padding:"11px 14px", cursor: isOutOfStock ? "not-allowed" : "pointer",
                              background: isSelected ? `${C.accent}12` : "transparent",
                              borderBottom:`1px solid ${C.border}`,
                              //opacity: isOutOfStock ? 0.4 : 1,
                              transition:"background .15s",
                            }}
                            onMouseEnter={e => {
                              //if (!isOutOfStock && !isSelected)
                              if (!isSelected)
                                (e.currentTarget as HTMLDivElement).style.background = C.surface2;
                            }}
                            onMouseLeave={e => {
                              (e.currentTarget as HTMLDivElement).style.background =
                                isSelected ? `${C.accent}12` : "transparent";
                            }}
                          >
                            <div style={{ flex:1 }}>
                              <div style={{
                                fontSize:15, fontWeight: isSelected ? 700 : 500,
                                color: isSelected ? C.accent : C.text,
                              }}>
                                {med.name}
                              </div>
                              <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>
                                {/* {isOutOfStock
                                  ? "⚠ Out of stock"
                                  : `${med.quantity} units available`} */}
                                  ${med.quantity} qty available
                              </div>
                            </div>
                            {isSelected && (
                              <span style={{ color:C.accent, fontSize:14 }}>✓</span>
                            )}
                            {/* {!isSelected && !isOutOfStock && ( */}
                             {!isSelected && (
                              <span style={{
                                fontSize:11, padding:"2px 8px", borderRadius:20,
                                background: med.quantity < (med.threshold ?? 20)
                                  ? `${C.warning}22` : `${C.success}22`,
                                color: med.quantity < (med.threshold ?? 20)
                                  ? C.warning : C.success,
                                fontWeight:700,
                              }}>
                                {med.quantity < (med.threshold ?? 20) ? "Low" : "OK"}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {errors.medicine && (
                <span style={{
                  fontSize:11, color:C.danger,
                  display:"flex", alignItems:"center", gap:4,
                }}>
                  ⚠ {errors.medicine}
                </span>
              )}
            </div>

            {/* ── Step 2: Quantity ── */}
            <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
              <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                <div style={{
                  width:20, height:20, borderRadius:6, flexShrink:0,
                  display:"flex", alignItems:"center", justifyContent:"center",
                  fontSize:10, fontWeight:800,
                  background: quantityDone ? C.success : `${C.accent}22`,
                  color:      quantityDone ? "#0b0f1a" : C.accent,
                  transition:"all .3s",
                }}>
                  {quantityDone ? "✓" : "2"}
                </div>
                <label style={{
                  fontSize:15, fontWeight:600, letterSpacing:.5,
                  textTransform:"uppercase",
                  color: errors.quantity ? C.danger : quantityDone ? C.success : C.muted,
                  transition:"color .3s",
                }}>
                  Quantity Sold
                </label>
              </div>

              <div style={{
                display:"flex", alignItems:"center", gap:10,
                background:C.surface2,
                border:`1.5px solid ${
                  errors.quantity   ? C.danger  :
                  quantityDone      ? C.success :
                  qtyFocused        ? C.accent  : C.border
                }`,
                borderRadius:10, padding:"0 14px",
                transition:"border-color .25s, box-shadow .25s",
                boxShadow: qtyFocused && !errors.quantity
                  ? `0 0 0 3px ${C.accent}18`
                  : quantityDone ? `0 0 0 2px ${C.success}18` : "none",
              }}>
                <span style={{ fontSize:16, flexShrink:0 }}>📦</span>
                <input
                  type="number"
                  min={1}
                  max={stockLeft || undefined}
                  value={quantity}
                  onFocus={() => setQtyFocused(true)}
                  onBlur={() => { setQtyFocused(false); validateQuantity(quantity); }}
                  onChange={e => handleQuantityChange(Number(e.target.value))}
                  style={{
                    flex:1, background:"none", border:"none", outline:"none",
                    color:C.text, fontSize:14, fontFamily:"DM Sans,sans-serif",
                    padding:"12px 0",
                  }}
                />
                {selectedMed && (
                  <span style={{ fontSize:12, color:C.muted, flexShrink:0 }}>
                    / {stockLeft} max
                  </span>
                )}
                {quantityDone && !qtyFocused && (
                  <span style={{ color:C.success, fontSize:14, flexShrink:0 }}>✓</span>
                )}
              </div>

              {/* Stock usage bar — shows only when medicine selected */}
              {selectedMed && quantity > 0 && !errors.quantity && (
                <div style={{ marginTop:2 }}>
                  <div style={{
                    height:4, background:C.surface3,
                    borderRadius:99, overflow:"hidden",
                  }}>
                    <div style={{
                      height:"100%", borderRadius:99,
                      background:stockColor,
                      width:`${stockPct}%`,
                      transition:"width .3s, background .3s",
                    }}/>
                  </div>
                  <div style={{
                    display:"flex", justifyContent:"space-between",
                    marginTop:4, fontSize:11, color:C.muted,
                  }}>
                    <span>Selling {quantity} qty</span>
                    <span style={{ color:stockColor }}>
                      {stockLeft - quantity} remaining after sale
                    </span>
                  </div>
                </div>
              )}

              {/* Gentle warning if no medicine selected yet */}
              {!medicineDone && qtyFocused && (
                <span style={{
                  fontSize:11, color:C.warning,
                  display:"flex", alignItems:"center", gap:4,
                }}>
                  ⚡ Please select a medicine first
                </span>
              )}

              {errors.quantity && (
                <span style={{
                  fontSize:11, color:C.danger,
                  display:"flex", alignItems:"center", gap:4,
                }}>
                  ⚠ {errors.quantity}
                </span>
              )}
            </div>

            {/* ── Selected medicine info card ── */}
            {selectedMed && (
              <div style={{
                background:`${C.accent}08`,
                border:`1px solid ${C.accent}22`,
                borderRadius:10, padding:"12px 14px",
                display:"flex", gap:16,
              }}>
                {[
                  { label:"In Stock",    value:`${selectedMed.quantity} qty`,
                    color: selectedMed.quantity < (selectedMed.threshold ?? 20)
                      ? C.warning : C.success },
                  { label:"Expires",
                    value: new Date(selectedMed.expiryDate).toLocaleDateString(),
                    color: C.text },
                  { label:"Threshold",   value:`${selectedMed.threshold ?? "—"} qty`,
                    color: C.muted },
                ].map(item => (
                  <div key={item.label} style={{ flex:1, textAlign:"center" }}>
                    <div style={{ fontSize:11, color:C.muted, marginBottom:4 }}>
                      {item.label}
                    </div>
                    <div style={{
                      fontSize:13, fontWeight:700, color:item.color,
                    }}>
                      {item.value}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── Footer ── */}
          <div style={{
            padding:"16px 24px", borderTop:`1px solid ${C.border}`,
            display:"flex", justifyContent:"space-between",
            alignItems:"center", background:C.surface2,
            borderRadius:"0 0 20px 20px", flexShrink:0,
          }}>
            <span style={{ fontSize:12 }}>
              {canSubmit
                ? <span style={{ color:C.success, fontWeight:700 }}>✓ Ready to record</span>
                : <span style={{ color:C.muted }}>
                    {!medicineDone ? "Step 1 of 2" : "Step 2 of 2"}
                  </span>
              }
            </span>

            <div style={{ display:"flex", gap:10 }}>
              {/* Cancel */}
              <button
                onClick={onClose}
                style={{
                  padding:"10px 20px", borderRadius:10, fontSize:13, fontWeight:600,
                  cursor:"pointer", border:`1px solid ${C.border}`,
                  background:"transparent", color:C.muted,
                  fontFamily:"DM Sans,sans-serif", transition:"all .2s",
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLButtonElement).style.background = C.surface3;
                  (e.currentTarget as HTMLButtonElement).style.color = C.text;
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLButtonElement).style.background = "transparent";
                  (e.currentTarget as HTMLButtonElement).style.color = C.muted;
                }}
              >
                Cancel
              </button>

              {/* Record Sale */}
              <button
                onClick={handleSubmit}
                disabled={!canSubmit || saving}
                title={!canSubmit ? "Complete both steps first" : ""}
                style={{
                  padding:"10px 24px", borderRadius:10, fontSize:13, fontWeight:700,
                  border:"none", fontFamily:"DM Sans,sans-serif",
                  display:"flex", alignItems:"center", gap:8,
                  transition:"all .25s",
                  cursor: !canSubmit || saving ? "not-allowed" : "pointer",
                  background: canSubmit
                    ? `linear-gradient(135deg,#f59e0b,#ef4444)`
                    : C.surface3,
                  color:  canSubmit ? "#fff" : C.muted,
                  opacity: saving ? .7 : 1,
                  boxShadow: canSubmit ? `0 4px 16px #f59e0b33` : "none",
                }}
                onMouseEnter={e => {
                  if (canSubmit && !saving)
                    (e.currentTarget as HTMLButtonElement).style.transform = "translateY(-1px)";
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLButtonElement).style.transform = "translateY(0)";
                }}
              >
                {saving ? (
                  <>
                    <div style={{
                      width:14, height:14, borderRadius:"50%",
                      border:`2px solid #fff`, borderTopColor:"transparent",
                      animation:"spin 0.7s linear infinite",
                    }}/>
                    Recording…
                  </>
                ) : (
                  "🛒 Record Sale"
                )}
              </button>
            </div>
          </div>
        </div>

        <style>{`
          @keyframes spin     { to { transform:rotate(360deg) } }
          @keyframes slideDown{ from { opacity:0; transform:translateX(-50%) translateY(-10px) }
                                to   { opacity:1; transform:translateX(-50%) translateY(0) } }
        `}</style>
      </Dialog>
    </>
  );
};

export default RecordSaleDialog;
