import { useState, useEffect } from "react";
import { type Medicine, addMedicine, updateMedicine,getAllMedicines } from "../services/dashboardService";
import { Dialog } from "@mui/material";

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
} as const;

export enum Category {
  ALLERGIES = "ALLERGIES",
  ANTIBIOTIC = "ANTIBIOTIC",
  GENERAL = "GENERAL",
  CARDIOLOGY = "CARDIOLOGY",
  DERMATOLOGY = "DERMATOLOGY",
  OPHTHALMOLOGY = "OPHTHALMOLOGY"
}

const categoryLabels: Record<Category, string> = {
  ALLERGIES: "Allergies",
  ANTIBIOTIC: "Antibiotic",
  GENERAL: "General",
  CARDIOLOGY: "Cardiology",
  DERMATOLOGY: "Dermatology",
  OPHTHALMOLOGY: "Ophthalmology",
};

// ─── TYPES ────────────────────────────────────────────────────────────────────
interface AddMedicineDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: (med: Medicine) => void;
  editMedicine?: Medicine;
  medicines: Medicine[]; // ← NEW: needed for duplicate detection
}

// ─── FIELD COMPONENT ─────────────────────────────────────────────────────────
interface FieldProps {
  label: string;
  icon: string;
  type?: string;
  value: string | number;
  min?: string;
  error?: string;
  warning?: string;
  done?: boolean;
  step: number;
  onChange: (val: string) => void;
}



const Field = ({
  label, icon, type = "text", value, min,
  error, warning, done = false, step, onChange,
}: FieldProps) => {
  const [focused, setFocused] = useState(false);

  const borderColor = error
    ? C.danger
    : done
    ? C.success
    : focused
    ? C.accent
    : C.border;

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:6 }}>

      {/* Label row */}
      <div style={{ display:"flex", alignItems:"center", gap:8 }}>
        <div style={{
          width:20, height:20, borderRadius:6, flexShrink:0,
          display:"flex", alignItems:"center", justifyContent:"center",
          fontSize:10, fontWeight:800,
          background: done ? C.success : `${C.accent}22`,
          color:      done ? "#0b0f1a" : C.accent,
          transition:"all .3s",
        }}>
          {done ? "✓" : step}
        </div>
        <label style={{
          fontSize:12, fontWeight:600, letterSpacing:.5, textTransform:"uppercase",
          color: error ? C.danger : done ? C.success : C.muted,
          transition:"color .3s",
        }}>
          {label}
        </label>
      </div>

      {/* Input */}
      <div style={{
        display:"flex", alignItems:"center", gap:10,
        background: C.surface2,
        border:`1.5px solid ${borderColor}`,
        borderRadius:10, padding:"0 14px",
        transition:"border-color .25s, box-shadow .25s",
        boxShadow: focused && !error
          ? `0 0 0 3px ${C.accent}18`
          : done ? `0 0 0 2px ${C.success}18` : "none",
      }}>
        <span style={{ fontSize:16, flexShrink:0 }}>{icon}</span>
        <input
          type={type}
          value={value}
          min={min}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={e => onChange(e.target.value)}
          style={{
            flex:1, background:"none", border:"none", outline:"none",
            color: C.text, fontSize:14, fontFamily:"DM Sans,sans-serif",
            padding:"12px 0",
          }}
        />
        {done && !focused && (
          <span style={{ color:C.success, fontSize:14, flexShrink:0 }}>✓</span>
        )}
      </div>

      {/* Validation error */}
      {error && (
        <span style={{ fontSize:11, color:C.danger, display:"flex", alignItems:"center", gap:4 }}>
          ⚠ {error}
        </span>
      )}

      {/* Gentle warning */}
      {!error && warning && focused && (
        <span style={{ fontSize:11, color:C.warning, display:"flex", alignItems:"center", gap:4 }}>
          ⚡ {warning}
        </span>
      )}
    </div>
  );
};

// ─── PROGRESS BAR ─────────────────────────────────────────────────────────────
const ProgressBar = ({ step, total }: { step: number; total: number }) => (
  <div style={{ display:"flex", gap:5 }}>
    {Array.from({ length: total }, (_, i) => (
      <div key={i} style={{
        flex:1, height:3, borderRadius:99,
        background: i < step ? C.accent : C.surface3,
        transition:"background .3s",
      }}/>
    ))}
  </div>
);



// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
const AddMedicineDialog = ({ open, onClose, onSave, editMedicine, medicines }: AddMedicineDialogProps) => {
  const [name,       setName]       = useState("");
  const [quantity,   setQuantity]   = useState(0);
  const [threshold,  setThreshold]  = useState(0);
  const [category, setCategory] = useState<Category | "">("");
  const [companyname, setCompanyName]       = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [errors,     setErrors]     = useState<Record<string, string>>({});
  const [saving,     setSaving]     = useState(false);
const normalizeName = (name: string) =>
  name.toLowerCase().replace(/\s+/g, "").replace(/[^a-z0-9]/g, "");
  // ── NEW: duplicate detection state ────────────────────────────────────────
  const [duplicateInfo, setDuplicateInfo] = useState<{
    exists: boolean;
    willMerge: boolean;
    existingQty: number;
    existingMed: Medicine | null;
  }>({ exists: false, willMerge: false, existingQty: 0, existingMed: null });

  const today  = new Date().toISOString().split("T")[0];
  const isEdit = !!editMedicine;

  // ─── Reset / populate ─────────────────────────────────────────────────────
  useEffect(() => {
    if (editMedicine) {
      setName(editMedicine.name);
      setQuantity(editMedicine.quantity || 0);
      setExpiryDate(editMedicine.expiryDate?.split("T")[0] ?? "");
      setThreshold(editMedicine.threshold || 0);
      //setCategory(editMedicine.category);
      setCategory((editMedicine.category ?? "") as Category | "");
      setCompanyName(editMedicine.companyName ?? "");
      
    } else {
      setName(""); setQuantity(0); setExpiryDate(""); setThreshold(0); setCategory(""); setCompanyName("");
    }
    setErrors({});
    setDuplicateInfo({ exists: false, willMerge: false, existingQty: 0, existingMed: null });
  }, [editMedicine, open]);

  // ── NEW: Real-time duplicate detection ────────────────────────────────────
  // Runs whenever name or expiryDate changes (only in Add mode)
  useEffect(() => {
    // Skip duplicate check in edit mode or if name/expiry not filled yet
    if (isEdit || !name.trim() || !expiryDate) {
      setDuplicateInfo({ exists: false, willMerge: false, existingQty: 0, existingMed: null });
      return;
    }
  
    //const normalizedName = name.trim().toLowerCase();

    // Find all medicines with the same name (case-insensitive)
    // const sameName = medicines.filter(
    //   (m) => m.name.trim().toLowerCase() === normalizedName
    // );
    const normalizedName = normalizeName(name);
    const sameName = medicines.filter(
      (m) => normalizeName(m.name) === normalizedName
    );
    if (sameName.length === 0) {
     
      setDuplicateInfo({ exists: false, willMerge: false, existingQty: 0, existingMed: null });
      return;
    }

   
    const sameNameSameExpiry = sameName.find(
      (m) => m.expiryDate?.split("T")[0] === expiryDate
    );

    if (sameNameSameExpiry) {
     
      setDuplicateInfo({
        exists: true,
        willMerge: true,
        existingQty: sameNameSameExpiry.quantity,
        existingMed: sameNameSameExpiry,
      });
    } else {
     
      setDuplicateInfo({
        exists: true,
        willMerge: false,
        existingQty: 0,
        existingMed: null,
      });
    }
  }, [name, expiryDate, medicines, isEdit]);

  
  const nameDone   = name.trim().length > 0 && !errors.name;
  const qtyDone    = quantity > 0 && !errors.quantity;
  const threshDone = threshold > 0 && !errors.threshold;
  const expiryDone = !!expiryDate && !errors.expiryDate &&
                     new Date(expiryDate) > new Date();

  //const categoryDone = category.trim().length > 0 && !errors.category;
  const categoryDone = (category ?? "").trim().length > 0 && !errors.category;
  const companyNameDone=companyname.trim().length > 0 && !errors.companyName;
  const canSubmit   = nameDone && qtyDone && threshDone && expiryDone && categoryDone && companyNameDone;
  const currentStep = !nameDone ? 0 : !qtyDone ? 1 : !threshDone ? 2 : !expiryDone ? 3 : !categoryDone ? 4 : !companyNameDone ? 5 :  6;

  
  const validateField = (field: string, value: any) => {
    let msg = "";
    if (field === "name"      && !String(value).trim())       msg = "Name is required";
    if (field === "quantity"  && Number(value) <= 0)          msg = "Must be greater than 0";
    if (field === "threshold" && Number(value) <= 0)          msg = "Must be greater than 0";
    //if (field === "category"      && !String(value).trim())       msg = "Category is required";
    if (field === "category" && !(value ?? "").toString().trim()) msg = "Category is required";
    if (field === "companyName"      && !String(value).trim())       msg = "companyName is required";
    if (field === "expiryDate") {
      if (!value)                                             msg = "Expiry date is required";
      else if (new Date(value) <= new Date())                msg = "Must be a future date";
    }
    setErrors(prev => ({ ...prev, [field]: msg }));
  };

  
  const handleSave = async () => {
    if (!canSubmit) return;
    setSaving(true);
     try {
    if (!isEdit) {
     const freshMedicines = await getAllMedicines();  // import this from dashboardService
      // const normalizedNewName = name.trim().toLowerCase();
      // const sameName = freshMedicines.filter(
      //   (m) => m.name.trim().toLowerCase() === normalizedNewName
      // );
      const normalizedNewName = normalizeName(name);
      const sameName = freshMedicines.filter(
        (m) => normalizeName(m.name) === normalizedNewName
      );
      if (sameName.length > 0) {
        const sameNameSameExpiry = sameName.find(
          (m) => m.expiryDate?.split("T")[0] === expiryDate
        );

        if (sameNameSameExpiry) {
          const updatedQty = (sameNameSameExpiry.quantity || 0) + quantity;
          const updated = await updateMedicine(sameNameSameExpiry.id!, {
            ...sameNameSameExpiry,
            quantity: updatedQty,
            companyName: companyname,   // ← was missing
            category: category,    
          });
          onSave(updated);
          onClose();
          return;
        }
      }
    }
      

      // ── Normal Add or Edit ─────────────────────────────────────────────
    const med: Medicine = { name, quantity, expiryDate, threshold, category, companyName: companyname };
    console.log("📦 companyname state:", companyname);
    console.log("📦 med object:", med);
    console.log("📦 JSON being sent:", JSON.stringify(med));
    const saved = isEdit && editMedicine?.id
      ? await updateMedicine(editMedicine.id, med)
      : await addMedicine(med);
    onSave(saved);
    onClose();
  } finally {
    setSaving(false);
  }
};

  const stepLabels = ["Name", "Quantity", "Threshold", "Date", "Category", "CompanyName"];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      PaperProps={{
        style: {
          background:"transparent", boxShadow:"none",
          overflow:"visible", maxWidth:480, width:"100%",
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
        maxHeight:"90vh",
      }}>

        
        <div style={{
          padding:"22px 24px 18px", borderBottom:`1px solid ${C.border}`,
          display:"flex", alignItems:"center", gap:14, background:C.surface2,
          borderRadius:"20px 20px 0 0", flexShrink:0,
        }}>
          <div style={{
            width:52, height:52, borderRadius:14, flexShrink:0,
            background:`linear-gradient(135deg,${C.accent},${C.accent2})`,
            display:"flex", alignItems:"center", justifyContent:"center", fontSize:22,
          }}>
            {isEdit ? "✏️" : "💊"}
          </div>
          <div style={{ flex:1 }}>
            <div style={{
              fontFamily:"DM Sans,,sans-serif", fontWeight:900,
              fontSize:20, color:C.text, letterSpacing:.1,
            }}>
              {isEdit ? "Update Medicine" : "Add New Medicine"}
            </div>
            <div style={{ fontSize:12, color:C.muted, marginTop:3 }}>
              {isEdit
                ? `Editing — ${editMedicine?.name}`
                : "Fill each step in order to continue"}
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

        
        {!isEdit && (
          <div style={{ padding:"14px 24px 4px", flexShrink:0 }}>
            <ProgressBar step={currentStep} total={6}/>
            <div style={{
              display:"flex", justifyContent:"space-between", marginTop:7,
            }}>
              {stepLabels.map((lbl, i) => (
                <span key={lbl} style={{
                  fontSize:10, fontWeight:600, letterSpacing:.3,
                  color: i < currentStep
                    ? C.success
                    : i === currentStep
                    ? C.accent
                    : C.surface3,
                  transition:"color .3s",
                }}>
                  {i < currentStep ? "✓ " : `${i + 1}. `}{lbl}
                </span>
              ))}
            </div>
          </div>
        )}

        
        <div style={{
          padding:"18px 24px 22px", display:"flex", flexDirection:"column", gap:16,
          overflowY:"auto", flex:1,
        }}>

          
          <Field
            step={1} label="Medicine Name" icon="💊"
            value={name} error={errors.name} done={nameDone}
            // onChange={val => {
            //   const v = val.replace(/[^a-zA-Z0-9\s\-./]/g, "");
            //   setName(v);
            //   validateField("name", v);
            onChange={val => {
            let v = val.replace(/[^a-zA-Z0-9\s\-./]/g, "");

            // Allow only if it starts with a letter
            if (/^[a-zA-Z]/.test(v) || v === "") {
              setName(v);
              validateField("name", v);
            }
          }}
            
          />

          
          <Field
            step={2} label="Quantity" icon="📦"
            type="number" value={quantity} error={errors.quantity}
            done={qtyDone}
            warning={!nameDone ? "Please fill Medicine Name first" : undefined}
            onChange={val => {
              setQuantity(Number(val));
              validateField("quantity", Number(val));
            }}
          />

          
          <Field
            step={3} label="Threshold" icon="⚠️"
            type="number" value={threshold} error={errors.threshold}
            done={threshDone}
            warning={
              !nameDone ? "Please fill Medicine Name first" :
              !qtyDone  ? "Please fill Quantity first"      : undefined
            }
            onChange={val => {
              setThreshold(Number(val));
              validateField("threshold", Number(val));
            }}
          />

          
          <div style={{
            background:`${C.accent}0d`, border:`1px solid ${C.accent}22`,
            borderRadius:10, padding:"10px 14px",
            display:"flex", alignItems:"center", gap:10,
            fontSize:12, color:C.muted,
          }}>
            <span style={{ fontSize:14 }}>💡</span>
            Threshold = minimum quantity before a low-stock alert fires.
          </div>

         
          <div style={{ maxWidth:260 }}>
            <Field
              step={4} label="Expiry Date" icon="📅"
              type="date" value={expiryDate} min={today}
              error={errors.expiryDate} done={expiryDone}
              warning={
                !nameDone   ? "Please fill Medicine Name first" :
                !qtyDone    ? "Please fill Quantity first"      :
                !threshDone ? "Please fill Threshold first"     : undefined
              }
              onChange={val => {
                setExpiryDate(val);
                validateField("expiryDate", val);
              }}
            />

           <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{
              width:20, height:20, borderRadius:6, marginTop:"15px",
              display:"flex", alignItems:"center", justifyContent:"center",
              fontSize:10, fontWeight:800,
              background: categoryDone ? C.success : `${C.accent}22`,
              color: categoryDone ? "#0b0f1a" : C.accent,
            }}>
              {categoryDone ? "✓" : 5}
            </div>

            <label style={{
              fontSize:12, fontWeight:600, letterSpacing:.5, marginTop:"15px",
              textTransform:"uppercase",
              color: errors.category ? C.danger : categoryDone ? C.success : C.muted,
            }}>
              Category
            </label>
          </div>

          <div style={{
            display:"flex", alignItems:"center", gap:10,  marginTop:"10px",marginBottom:"10px",
            background: C.surface2,
            border:`1.5px solid ${errors.category ? C.danger : C.border}`,
            borderRadius:10, padding:"0 14px"
          }}>
            <span>📂</span>

            <select
              value={category}
              onChange={(e) => {
               setCategory(e.target.value as Category);
                validateField("category", e.target.value);
              }}
              style={{
                flex:1,
                background:"none",
                border:"none",
                outline:"none",
                color:C.text,
                fontSize:14,
                padding:"12px 0",
                fontFamily:"DM Sans,sans-serif"
              }}
            >
              <option value="">Select Category</option>
              {Object.values(Category).map((cat) => (
                <option key={cat} value={cat}>
                 {categoryLabels[cat]}
                </option>
              ))}
            </select>
          </div>

          {errors.category && (
            <span style={{ fontSize:11, color:C.danger }}>
              ⚠ {errors.category}
            </span>
          )}
        </div>

              <Field 
                step={6}  label="Company Name"    icon="🏭" 
                value={companyname}   error={errors.companyName}
                done={companyNameDone}
                warning={
                !nameDone   ? "Please fill Medicine Name first" :
                !qtyDone    ? "Please fill Quantity first"      :
                !threshDone ? "Please fill Threshold first"     : 
                !expiryDone ? "Please fill ExpiryDate first"     : 
                !categoryDone ? "Please fill Categroy first"     : undefined
              }
                 onChange={val => {
                  setCompanyName(val);
                  validateField("companyName", val);
                }}
              />
          </div>

        
          {!isEdit && duplicateInfo.exists && (
            <div style={{
              borderRadius: 10,
              padding: "12px 14px",
              display: "flex",
              alignItems: "flex-start",
              gap: 10,
              fontSize: 12,
              lineHeight: 1.6,
              ...(duplicateInfo.willMerge
                ? {
                    background: `${C.accent}0d`,
                    border: `1px solid ${C.accent}44`,
                    color: C.accent,
                  }
                : {
                    background: `${C.accent2}0d`,
                    border: `1px solid ${C.accent2}44`,
                    color: C.accent2,
                  }),
            }}>
              <span style={{ fontSize: 18, flexShrink: 0, lineHeight: 1 }}>
                {duplicateInfo.willMerge ? "🔄" : "ℹ️"}
              </span>
              <div>
                {duplicateInfo.willMerge ? (
                  <>
                    <div style={{ fontWeight: 700, marginBottom: 3 }}>
                      Duplicate detected — quantities will be merged
                    </div>
                    <div style={{ color: C.muted }}>
                      <strong style={{ color: C.text }}>{name}</strong> with expiry{" "}
                      <strong style={{ color: C.text }}>{expiryDate}</strong> already exists
                      (current qty:{" "}
                      <strong style={{ color: C.warning }}>{duplicateInfo.existingQty}</strong>).
                      Saving will add{" "}
                      <strong style={{ color: C.accent }}>{quantity}</strong> qty → new total:{" "}
                      <strong style={{ color: C.success }}>
                        {duplicateInfo.existingQty + quantity}
                      </strong>
                      
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ fontWeight: 700, marginBottom: 3 }}>
                      Same name, different expiry — new batch
                    </div>
                    <div style={{ color: C.muted }}>
                      <strong style={{ color: C.text }}>{name}</strong> already exists with a
                      different expiry date. This will be added as a{" "}
                      <strong style={{ color: C.accent2 }}>separate batch entry</strong> in the
                      inventory.
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

        </div>

        
        <div style={{
          padding:"16px 24px", borderTop:`1px solid ${C.border}`,
          display:"flex", justifyContent:"space-between",
          alignItems:"center", background:C.surface2,
          borderRadius:"0 0 20px 20px", flexShrink:0,
        }}>
          
          <span style={{ fontSize:12 }}>
            {canSubmit
              ? <span style={{ color:C.success, fontWeight:700 }}>✓ All steps complete</span>
              : <span style={{ color:C.muted }}>Step {currentStep + 1} of 6</span>
            }
          </span>

          <div style={{ display:"flex", gap:10 }}>

           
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

            
            <button
              onClick={handleSave}
              disabled={!canSubmit || saving}
              title={!canSubmit ? `Complete step ${currentStep + 1} first` : ""}
              style={{
                padding:"10px 24px", borderRadius:10, fontSize:13, fontWeight:700,
                border:"none", fontFamily:"DM Sans,sans-serif",
                display:"flex", alignItems:"center", gap:8,
                transition:"all .25s",
                cursor: !canSubmit || saving ? "not-allowed" : "pointer",
                background: canSubmit
                  ? duplicateInfo.willMerge
                    ? `linear-gradient(135deg,${C.accent},${C.success})`   // teal-green for merge
                    : `linear-gradient(135deg,${C.accent},${C.accent2})`   // teal-blue for normal
                  : C.surface3,
                color:  canSubmit ? "#0b0f1a" : C.muted,
                opacity: saving ? .7 : 1,
                boxShadow: canSubmit
                  ? duplicateInfo.willMerge
                    ? `0 4px 16px ${C.success}33`
                    : `0 4px 16px ${C.accent}33`
                  : "none",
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
                    border:`2px solid ${canSubmit ? "#0b0f1a" : C.muted}`,
                    borderTopColor:"transparent",
                    animation:"spin 0.7s linear infinite",
                  }}/>
                  {duplicateInfo.willMerge ? "Merging…" : isEdit ? "Updating…" : "Saving…"}
                </>
              ) : (
                
                isEdit
                  ? "✓ Update"
                  : duplicateInfo.willMerge
                  ? `🔄 Merge +${quantity} Units`
                  : "+ Add Medicine"
              )}
            </button>

          </div>
        </div>
      </div>

      <style>{`@keyframes spin { to { transform:rotate(360deg) } }`}</style>
    </Dialog>
  );
};

export default AddMedicineDialog;
