import { useState, useEffect, useRef } from "react";

// ─── STORAGE ─────────────────────────────────────────────────────────────────
const store = {
  get: (k) => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : null; } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del: (k) => { try { localStorage.removeItem(k); } catch {} },
};
const uKey = (uid, k) => `bb_${uid}_${k}`;

// ─── DATE / LOCALE UTILS ──────────────────────────────────────────────────────
const MONTHS   = ["1-р сар","2-р сар","3-р сар","4-р сар","5-р сар","6-р сар","7-р сар","8-р сар","9-р сар","10-р сар","11-р сар","12-р сар"];
const WEEKDAYS = ["Ня","Да","Мя","Лх","Пү","Ба","Бя"];
const WD_FULL  = ["Ням","Даваа","Мягмар","Лхагва","Пүрэв","Баасан","Бямба"];
const todayStr = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
const fmtDate  = (ds) => { if(!ds) return ""; const [y,m,d]=ds.split("-"); return `${y}/${m}/${d}`; };
const weekdayOf = (ds) => { const [y,m,d]=ds.split("-").map(Number); return new Date(y,m-1,d).getDay(); };

// ─── BREAK / HOUR CALCULATION ─────────────────────────────────────────────────
function parseHours(input) {
  if (!input || !input.trim()) return null;
  const m = input.match(/(\d{1,2})\s*[–\-:]\s*(\d{1,2})/);
  if (!m) return null;
  const s = parseInt(m[1], 10), e = parseInt(m[2], 10);
  if (isNaN(s)||isNaN(e)||s<9||s>23||e<1||e>24||s>=e) return null;
  return { start: s, end: e };
}

function calcWork(input) {
  const p = parseHours(input);
  if (!p) return null;
  const { start, end } = p;
  const rawMin = (end - start) * 60;
  let breaks = 0;
  if (start < 14 && end > 14) breaks += 30;
  if (start < 18 && end > 18) breaks += 30;
  const net = rawMin - breaks;
  const h = Math.floor(net / 60), min = net % 60;
  return { start, end, rawMin, breaks, net, display: min > 0 ? `${h}ц ${min}м` : `${h}ц`, h, min };
}

// ─── GLOBAL CSS ───────────────────────────────────────────────────────────────
const GLOBAL_CSS = `
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700;800&family=DM+Mono:wght@400;500&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
html,body,#root{width:100%;height:100%;overflow:hidden;font-family:'DM Sans',sans-serif;}
::-webkit-scrollbar{width:6px;height:6px;}
::-webkit-scrollbar-track{background:transparent;}
::-webkit-scrollbar-thumb{background:#025864;border-radius:99px;}

/* LOGIN */
.login-wrap{min-height:100vh;background:linear-gradient(135deg,#012f35 0%,#025864 50%,#01404a 100%);display:flex;align-items:center;justify-content:center;padding:20px;}
.login-card{background:rgba(255,255,255,0.04);backdrop-filter:blur(20px);border:1px solid rgba(255,255,255,0.1);border-radius:24px;padding:48px 44px;width:100%;max-width:420px;box-shadow:0 24px 80px rgba(0,0,0,0.4);}
.login-logo{display:flex;align-items:center;gap:12px;margin-bottom:36px;justify-content:center;}
.login-logo-icon{width:44px;height:44px;background:#00D47E;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:22px;}
.login-title{color:#fff;font-size:26px;font-weight:800;letter-spacing:-0.5px;}
.login-subtitle{color:rgba(255,255,255,0.45);font-size:13px;text-align:center;margin-bottom:32px;}
.login-field{margin-bottom:16px;}
.login-label{color:rgba(255,255,255,0.6);font-size:12px;font-weight:600;letter-spacing:0.5px;text-transform:uppercase;margin-bottom:6px;display:block;}
.login-input{width:100%;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.12);border-radius:12px;padding:13px 16px;color:#fff;font-size:14px;font-family:'DM Sans',sans-serif;outline:none;transition:all 0.2s;}
.login-input::placeholder{color:rgba(255,255,255,0.3);}
.login-input:focus{border-color:#00D47E;background:rgba(0,212,126,0.08);}
.login-btn{width:100%;background:#00D47E;color:#012f35;border:none;border-radius:12px;padding:14px;font-size:15px;font-weight:800;cursor:pointer;transition:all 0.2s;margin-top:8px;letter-spacing:-0.2px;}
.login-btn:hover{background:#00f090;transform:translateY(-1px);box-shadow:0 8px 24px rgba(0,212,126,0.3);}
.login-err{background:rgba(239,68,68,0.15);border:1px solid rgba(239,68,68,0.3);border-radius:10px;padding:10px 14px;color:#fca5a5;font-size:13px;margin-bottom:14px;}
.login-divider{display:flex;align-items:center;gap:12px;margin:20px 0;color:rgba(255,255,255,0.25);font-size:12px;}
.login-divider::before,.login-divider::after{content:'';flex:1;height:1px;background:rgba(255,255,255,0.1);}
.login-alt-btn{width:100%;background:transparent;border:1px solid rgba(255,255,255,0.15);border-radius:12px;padding:13px;color:rgba(255,255,255,0.7);font-size:14px;font-weight:600;cursor:pointer;transition:all 0.2s;}
.login-alt-btn:hover{border-color:rgba(255,255,255,0.3);color:#fff;background:rgba(255,255,255,0.05);}

/* LAYOUT */
.app-wrap{display:flex;height:100vh;width:100vw;overflow:hidden;}
.sidebar{width:240px;min-width:240px;background:#012f35;display:flex;flex-direction:column;height:100vh;}
.sidebar-header{padding:24px 20px 18px;border-bottom:1px solid rgba(255,255,255,0.07);}
.sidebar-user{background:rgba(0,212,126,0.1);border:1px solid rgba(0,212,126,0.2);border-radius:12px;padding:10px 14px;margin-top:14px;display:flex;align-items:center;gap:10px;}
.sidebar-avatar{width:30px;height:30px;background:#00D47E;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:800;color:#012f35;flex-shrink:0;}
.sidebar-username{color:#00D47E;font-size:13px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.sidebar-nav{padding:12px 10px;flex:1;overflow-y:auto;}
.nav-btn{display:flex;align-items:center;gap:10px;width:100%;padding:10px 12px;margin-bottom:2px;border-radius:10px;border:none;cursor:pointer;text-align:left;font-family:'DM Sans',sans-serif;font-size:13.5px;transition:all 0.15s;}
.nav-btn.active{background:rgba(0,212,126,0.15);color:#00D47E;font-weight:700;}
.nav-btn:not(.active){background:transparent;color:rgba(255,255,255,0.55);font-weight:400;}
.nav-btn:not(.active):hover{background:rgba(255,255,255,0.06);color:rgba(255,255,255,0.85);}
.sidebar-footer{padding:12px 16px;border-top:1px solid rgba(255,255,255,0.07);display:flex;justify-content:space-between;align-items:center;}
.logout-btn{background:none;border:1px solid rgba(255,255,255,0.15);border-radius:8px;padding:6px 12px;color:rgba(255,255,255,0.45);font-size:12px;cursor:pointer;transition:all 0.15s;font-family:'DM Sans',sans-serif;}
.logout-btn:hover{border-color:rgba(239,68,68,0.4);color:#fca5a5;}
.main{flex:1;background:#eef1f4;overflow:auto;height:100vh;}

/* CALENDAR */
.cal-cell{padding:10px;border-radius:10px;border:1px solid #f1f5f9;background:#fafafa;cursor:pointer;transition:all 0.12s;position:relative;min-height:80px;}
.cal-cell:hover{border-color:#00D47E;background:#f0fdf8;transform:translateY(-1px);box-shadow:0 4px 12px rgba(0,212,126,0.12);}
.cal-cell.selected{border:2px solid #00D47E!important;background:#f0fdf8!important;box-shadow:0 4px 16px rgba(0,212,126,0.18);}
.cal-cell.istoday{border:2px dashed #025864!important;}
.cal-cell.has-entry{background:#f0fdf8;border-color:#86efac;}
.cal-cell.faded{background:transparent;border-color:transparent;cursor:default;pointer-events:none;}
.nbtn{background:#f1f5f9;border:none;border-radius:8px;padding:8px 10px;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:background 0.15s;}
.nbtn:hover{background:#e2e8f0;}
.primary-btn{background:#fff;color:#025864;border:1.5px solid #025864;border-radius:10px;padding:9px 18px;font-family:'DM Sans',sans-serif;font-size:13px;font-weight:700;cursor:pointer;transition:all 0.15s;display:flex;align-items:center;gap:6px;}
.primary-btn:hover{background:#025864;color:#fff;}
.danger-btn{background:transparent;border:1px solid rgba(239,68,68,0.3);color:#ef4444;border-radius:8px;padding:5px 12px;font-family:'DM Sans',sans-serif;font-size:12px;cursor:pointer;transition:all 0.15s;}
.danger-btn:hover{background:rgba(239,68,68,0.08);}
.page-title{font-size:24px;font-weight:800;color:#025864;margin-bottom:4px;letter-spacing:-0.5px;}
.page-sub{color:#64748b;font-size:13.5px;}

/* SALARY TABLE */
.sal-input{width:100%;border:1.5px solid #e2e8f0;border-radius:8px;padding:8px 10px;font-family:'DM Mono',monospace;font-size:13px;color:#1e293b;outline:none;text-align:center;transition:border-color 0.15s;background:#fff;}
.sal-input:focus{border-color:#025864;background:#f0fdf8;}
.sal-input.error{border-color:#fca5a5;background:#fff5f5;}
.sal-input.ok{border-color:#86efac;background:#f0fdf8;}
.badge{display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:6px;font-size:11px;font-weight:700;font-family:'DM Mono',monospace;}
.badge-blue{background:#dbeafe;color:#1d4ed8;}
.badge-green{background:#dcfce7;color:#15803d;}
.badge-yellow{background:#fef9c3;color:#a16207;}
.badge-red{background:#fee2e2;color:#dc2626;}

/* CHAT */
.msg-bubble{background:#fff;border-radius:12px;padding:14px 16px;box-shadow:0 1px 3px rgba(0,0,0,0.06);border:1px solid #f1f5f9;transition:border-color 0.15s;}
.msg-bubble:hover{border-color:#e2e8f0;}
.act-btn{background:none;border:1px solid;border-radius:6px;padding:3px 10px;font-size:11px;font-family:'DM Sans',sans-serif;cursor:pointer;transition:all 0.15s;white-space:nowrap;}
.edit-act{color:#025864;border-color:#025864;}
.edit-act:hover{background:#025864;color:#fff;}
.del-act{color:#ef4444;border-color:#ef4444;}
.del-act:hover{background:#ef4444;color:#fff;}
.send-btn-ch{background:#025864;color:#fff;border:none;border-radius:10px;padding:12px 22px;font-family:'DM Sans',sans-serif;font-size:14px;font-weight:700;cursor:pointer;transition:background 0.15s;flex-shrink:0;}
.send-btn-ch:hover{background:#037a8a;}
.send-btn-ch:disabled{background:#94a3b8;cursor:default;}

/* DEBT */
.debt-table-section{background:#fff;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;margin-bottom:10px;}
.debt-section-header{background:#334155;padding:12px 18px;display:flex;align-items:center;justify-content:space-between;}
.month-summary-card{background:#fff;border-radius:14px;padding:20px;border:1px solid #e2e8f0;margin-bottom:16px;}
`;

// ═══════════════════════════════════════════════════════════════════════════
// LOGIN / REGISTER
// ═══════════════════════════════════════════════════════════════════════════
function LoginView({ onLogin, onCancel }) {
  const [mode, setMode] = useState("login");
  const [cid, setCid]   = useState("");
  const [name, setName] = useState("");
  const [err, setErr]   = useState("");

  const handleLogin = () => {
    const users = store.get("bb_users") || {};
    if (!cid.trim()) { setErr("ID оруулна уу."); return; }
    if (!users[cid.trim()]) { setErr("Энэ ID бүртгэлгүй байна."); return; }
    setErr("");
    onLogin({ id: cid.trim(), name: users[cid.trim()].name });
  };

  const handleCreate = () => {
    if (!cid.trim() || !name.trim()) { setErr("Нэр болон ID оруулна уу."); return; }
    const users = store.get("bb_users") || {};
    if (users[cid.trim()]) { setErr("Энэ ID аль хэдийн бүртгэлтэй."); return; }
    users[cid.trim()] = { name: name.trim() };
    store.set("bb_users", users);
    setErr("");
    onLogin({ id: cid.trim(), name: name.trim() });
  };

  const card = (
    <div className="login-card">
      <div className="login-logo">
        <div className="login-logo-icon">👔</div>
        <div><div className="login-title">SalaryBook</div></div>
      </div>
      <div className="login-subtitle">
        {mode==="login" ? "Цалин тооцооны системд нэвтрэх" : "Шинэ бүртгэл үүсгэх"}
      </div>
      {err && <div className="login-err">{err}</div>}
      {mode === "create" && (
        <div className="login-field">
          <label className="login-label">Таны нэр</label>
          <input className="login-input" value={name} onChange={e=>setName(e.target.value)} placeholder="Жишээ: Бат" autoFocus onKeyDown={e=>e.key==="Enter"&&handleCreate()}/>
        </div>
      )}
      <div className="login-field">
        <label className="login-label">Нэвтрэх ID</label>
        <input className="login-input" value={cid} onChange={e=>setCid(e.target.value)} placeholder="Жишээ: bat2024" autoFocus={mode==="login"} onKeyDown={e=>e.key==="Enter"&&(mode==="login"?handleLogin():handleCreate())}/>
      </div>
      {mode === "login" ? (
        <>
          <button className="login-btn" onClick={handleLogin}>Нэвтрэх →</button>
          <div className="login-divider">эсвэл</div>
          <button className="login-alt-btn" onClick={()=>{setMode("create");setErr("");}}>Шинэ бүртгэл үүсгэх</button>
        </>
      ) : (
        <>
          <button className="login-btn" onClick={handleCreate}>Бүртгэл үүсгэх →</button>
          <div className="login-divider">эсвэл</div>
          <button className="login-alt-btn" onClick={()=>{setMode("login");setErr("");}}>← Нэвтрэхийн буцах</button>
        </>
      )}
      {onCancel && (
        <button onClick={onCancel}
          style={{width:"100%",marginTop:16,background:"transparent",border:"none",color:"rgba(255,255,255,0.35)",fontSize:13,fontWeight:500,cursor:"pointer",fontFamily:"'DM Sans',sans-serif",padding:"10px",borderRadius:10,transition:"color 0.15s"}}
          onMouseEnter={e=>e.currentTarget.style.color="rgba(255,255,255,0.65)"}
          onMouseLeave={e=>e.currentTarget.style.color="rgba(255,255,255,0.35)"}>
          ← Буцах
        </button>
      )}
    </div>
  );

  return (
    <div style={{position:onCancel?"fixed":"relative",inset:onCancel?0:"auto",zIndex:onCancel?200:"auto",minHeight:onCancel?"auto":"100vh",width:"100%",height:onCancel?"100%":"auto",background:"linear-gradient(135deg,#012f35 0%,#025864 50%,#01404a 100%)",display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      {card}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// CALENDAR SELECT VIEW  –  multi-select worked days
// ═══════════════════════════════════════════════════════════════════════════
function CalendarSelectView({ workEntries, onAdd }) {
  const today = new Date();
  const [calMonth, setCalMonth] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const [selected, setSelected] = useState(new Set());
  const { year, month } = calMonth;
  const ts = todayStr();

  const prev    = () => setCalMonth(c => c.month===0  ? {year:c.year-1,month:11} : {year:c.year,month:c.month-1});
  const next    = () => setCalMonth(c => c.month===11 ? {year:c.year+1,month:0}  : {year:c.year,month:c.month+1});
  const goToday = () => setCalMonth({ year: today.getFullYear(), month: today.getMonth() });

  const ds = (d) => `${year}-${String(month+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
  const firstDay = new Date(year,month,1).getDay();
  const daysInMonth = new Date(year,month+1,0).getDate();
  const prevMonLast = new Date(year,month,0).getDate();
  const cells = [];
  for (let i=firstDay-1;i>=0;i--) cells.push({day:prevMonLast-i,cur:false});
  for (let d=1;d<=daysInMonth;d++) cells.push({day:d,cur:true});
  while (cells.length<42) cells.push({day:cells.length-firstDay-daysInMonth+1,cur:false});

  const toggle = (dk) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(dk)) next.delete(dk); else next.add(dk);
      return next;
    });
  };

  const handleSave = () => {
    if (selected.size === 0) return;
    const sorted = Array.from(selected).sort();
    onAdd(sorted);
    setSelected(new Set());
  };

  const existingDates = new Set(workEntries.map(e=>e.date));

  return (
    <div style={{display:"flex",flexDirection:"column",padding:"28px 32px",height:"100%",boxSizing:"border-box"}}>
      <div style={{marginBottom:20}}>
        <div className="page-title">Ажилласан өдрүүд сонгох</div>
        <div className="page-sub">Ажилласан өдрүүдээ товшиж сонгоод, доорх "Нэмэх" товчийг дарна уу.</div>
      </div>

      {selected.size > 0 && (
        <div style={{background:"#f0fdf8",border:"1.5px solid #86efac",borderRadius:12,padding:"12px 20px",marginBottom:16,display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:10}}>
          <div style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}>
            <span style={{fontSize:13,fontWeight:700,color:"#15803d"}}>✓ {selected.size} өдөр сонгогдсон</span>
            {Array.from(selected).sort().map(d=>(
              <span key={d} style={{background:"#dcfce7",color:"#15803d",padding:"2px 8px",borderRadius:6,fontSize:12,fontWeight:700,fontFamily:"'DM Mono',monospace"}}>{fmtDate(d)}</span>
            ))}
          </div>
          <div style={{display:"flex",gap:8}}>
            <button onClick={()=>setSelected(new Set())} style={{background:"transparent",border:"1px solid #86efac",borderRadius:8,padding:"7px 14px",color:"#15803d",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"'DM Sans',sans-serif"}}>Цэвэрлэх</button>
            <button className="primary-btn" onClick={handleSave} style={{background:"#15803d"}}>
              <span>✓</span> Цалин хүснэгтэд нэмэх
            </button>
          </div>
        </div>
      )}

      <div style={{background:"#fff",borderRadius:16,boxShadow:"0 1px 4px rgba(0,0,0,0.06)",padding:24,flex:1,display:"flex",flexDirection:"column"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:20}}>
          <button className="nbtn" onClick={prev}><svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#025864" strokeWidth="2" strokeLinecap="round"><path d="M15 18l-6-6 6-6"/></svg></button>
          <div style={{display:"flex",alignItems:"center",gap:12}}>
            <span style={{fontSize:20,fontWeight:800,color:"#025864",letterSpacing:"-0.5px"}}>{MONTHS[month]} {year}</span>
            <button onClick={goToday} style={{background:"#025864",color:"#fff",border:"none",borderRadius:8,padding:"7px 14px",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"'DM Sans',sans-serif"}}>Өнөөдөр</button>
          </div>
          <button className="nbtn" onClick={next}><svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#025864" strokeWidth="2" strokeLinecap="round"><path d="M9 18l6-6-6-6"/></svg></button>
        </div>

        <div style={{background:"#f8fafc",borderRadius:10,padding:"8px 12px",marginBottom:14,fontSize:12,color:"#64748b",display:"flex",alignItems:"center",gap:16,flexWrap:"wrap"}}>
          <span style={{display:"flex",alignItems:"center",gap:6}}><span style={{width:14,height:14,background:"#f0fdf8",border:"2px solid #00D47E",borderRadius:3,display:"inline-block"}}></span> Сонгосон</span>
          <span style={{display:"flex",alignItems:"center",gap:6}}><span style={{width:14,height:14,background:"#f0fdf8",border:"1px solid #86efac",borderRadius:3,display:"inline-block"}}></span> Аль хэдийн бүртгэлтэй</span>
          <span style={{display:"flex",alignItems:"center",gap:6}}><span style={{width:14,height:14,background:"#fafafa",border:"2px dashed #025864",borderRadius:3,display:"inline-block"}}></span> Өнөөдөр</span>
        </div>

        <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:6,marginBottom:6}}>
          {WEEKDAYS.map(d=><div key={d} style={{textAlign:"center",fontSize:11,fontWeight:700,color:"#94a3b8",padding:"4px 0"}}>{d}</div>)}
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gridTemplateRows:"repeat(6,1fr)",gap:6,flex:1}}>
          {cells.map((cell,i) => {
            const dk = cell.cur ? ds(cell.day) : null;
            const isToday  = dk === ts;
            const isSel    = dk && selected.has(dk);
            const hasEntry = dk && existingDates.has(dk);
            return (
              <div key={i}
                className={`cal-cell${isSel?" selected":""}${!isSel&&isToday?" istoday":""}${!isSel&&hasEntry?" has-entry":""}${!cell.cur?" faded":""}`}
                onClick={() => cell.cur && toggle(dk)}>
                {cell.cur ? (
                  <>
                    <div style={{fontSize:13,fontWeight:isToday?800:500,color:isSel?"#00D47E":isToday?"#025864":"#1e293b",marginBottom:4}}>{cell.day}</div>
                    {isSel  && <div style={{fontSize:10,background:"#00D47E22",color:"#025864",padding:"2px 5px",borderRadius:4,fontWeight:700}}>✓</div>}
                    {!isSel && hasEntry && <div style={{fontSize:10,background:"#dcfce7",color:"#15803d",padding:"2px 5px",borderRadius:4,fontWeight:700}}>📋</div>}
                  </>
                ) : <div style={{fontSize:12,color:"#e2e8f0"}}>{cell.day}</div>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// WORK TABLE VIEW  –  salary calculation table
// ═══════════════════════════════════════════════════════════════════════════
function WorkTableView({ workEntries, setWorkEntries }) {
  const [hourlyRate, setHourlyRate] = useState(() => store.get("bb_hourly_rate") || "");
  const [flash, setFlash] = useState(false);
  const [filterMonth, setFilterMonth] = useState(() => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`; });

  useEffect(() => { store.set("bb_hourly_rate", hourlyRate); }, [hourlyRate]);

  const updateHours = (date, val) => {
    setWorkEntries(prev => prev.map(e => e.date===date ? {...e, hours: val} : e));
  };
  const removeEntry = (date) => {
    setWorkEntries(prev => prev.filter(e => e.date !== date));
  };

  // Group by months for filter
  const months = Array.from(new Set(workEntries.map(e => e.date.slice(0,7)))).sort().reverse();
  const filtered = workEntries.filter(e => e.date.startsWith(filterMonth)).sort((a,b)=>a.date.localeCompare(b.date));

  // Totals
  let totalNetMin = 0, totalRawMin = 0, totalBreaks = 0;
  filtered.forEach(e => {
    const c = calcWork(e.hours);
    if (c) { totalNetMin += c.net; totalRawMin += c.rawMin; totalBreaks += c.breaks; }
  });
  const totalNetH = Math.floor(totalNetMin/60), totalNetM = totalNetMin%60;
  const netHoursDecimal = totalNetMin / 60;
  const rate = parseFloat(hourlyRate) || 0;
  const totalSalary = rate > 0 ? Math.round(rate * netHoursDecimal) : null;

  const thStyle = (bg="#334155", align="center") => ({
    padding:"11px 14px", textAlign:align, fontWeight:700, color:"#fff",
    fontSize:11, letterSpacing:"0.4px", whiteSpace:"nowrap", background:bg, textTransform:"uppercase"
  });

  return (
    <div style={{padding:"28px 32px",minHeight:"100%",paddingBottom:40}}>
      {/* Header */}
      <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:20,flexWrap:"wrap",gap:12}}>
        <div>
          <div className="page-title">Цалин хүснэгт 📊</div>
          <div className="page-sub">Ажилласан цаг болон цалинг автоматаар тооцоолно.</div>
        </div>
        {/* Hourly Rate Input */}
        <div style={{background:"#fff",border:"1px solid #e2e8f0",borderRadius:12,padding:"14px 18px",display:"flex",alignItems:"center",gap:12,boxShadow:"0 1px 4px rgba(0,0,0,0.05)"}}>
          <div>
            <div style={{fontSize:10,fontWeight:700,color:"#64748b",letterSpacing:"0.5px",textTransform:"uppercase",marginBottom:4}}>Цагийн хөлс (₮)</div>
            <input value={hourlyRate} onChange={e=>setHourlyRate(e.target.value)} placeholder="Жишээ: 5000"
              style={{width:130,border:"1.5px solid #e2e8f0",borderRadius:8,padding:"7px 10px",fontFamily:"'DM Mono',monospace",fontSize:14,fontWeight:700,color:"#025864",outline:"none",textAlign:"right",background:"#fff"}}
              onFocus={e=>e.target.style.borderColor="#025864"} onBlur={e=>e.target.style.borderColor="#e2e8f0"}/>
          </div>
          {rate > 0 && totalSalary !== null && (
            <div style={{borderLeft:"1px solid #e2e8f0",paddingLeft:14}}>
              <div style={{fontSize:10,fontWeight:700,color:"#64748b",letterSpacing:"0.5px",textTransform:"uppercase",marginBottom:4}}>Нийт цалин</div>
              <div style={{fontSize:20,fontWeight:800,color:"#025864",fontFamily:"'DM Mono',monospace"}}>{totalSalary.toLocaleString()}₮</div>
            </div>
          )}
        </div>
      </div>

      {/* Break time info */}
      <div style={{background:"#fef9c3",border:"1px solid #fde047",borderRadius:10,padding:"10px 16px",marginBottom:16,fontSize:12,color:"#a16207",display:"flex",alignItems:"center",gap:8}}>
        <span>⏱</span>
        <span><strong>Завсарлагааны дүрэм:</strong> 14:00 болон 18:00 цагт тус бүр 30 минутын завсарлага автоматаар хасагдана.</span>
      </div>

      {/* Month filter */}
      {months.length > 0 && (
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16,flexWrap:"wrap"}}>
          <span style={{fontSize:12,fontWeight:700,color:"#64748b",textTransform:"uppercase",letterSpacing:"0.5px"}}>Сар:</span>
          {[...new Set([filterMonth,...months])].map(m=>(
            <button key={m} onClick={()=>setFilterMonth(m)}
              style={{background:filterMonth===m?"#025864":"#f1f5f9",color:filterMonth===m?"#fff":"#475569",border:"none",borderRadius:8,padding:"5px 12px",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"'DM Sans',sans-serif"}}>
              {m}
            </button>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <div style={{textAlign:"center",padding:"80px 20px",color:"#94a3b8",background:"#fff",borderRadius:14,border:"1px solid #e2e8f0"}}>
          <div style={{fontSize:48,marginBottom:16}}>📅</div>
          <div style={{fontSize:16,fontWeight:700,color:"#64748b",marginBottom:6}}>{filterMonth} сард ажилласан өдөр бүртгэлгүй</div>
          <div style={{fontSize:13}}>Хуанли цэснээс өдрүүдээ сонгоод нэмнэ үү.</div>
        </div>
      ) : (
        <div style={{background:"#fff",borderRadius:14,boxShadow:"0 1px 4px rgba(0,0,0,0.06)",overflow:"hidden"}}>
          <table style={{width:"100%",borderCollapse:"collapse"}}>
            <thead>
              <tr>
                <th style={thStyle("#334155","center")}>#</th>
                <th style={thStyle("#334155","left")}>Огноо</th>
                <th style={thStyle("#334155","center")}>Гараг</th>
                <th style={thStyle("#1d4ed8","center")}>Ажлын цаг<br/><span style={{fontWeight:400,opacity:.7,fontSize:9,textTransform:"none"}}>Жишээ: 9 – 23</span></th>
                <th style={thStyle("#0e7490","center")}>Нийт цаг<br/><span style={{fontWeight:400,opacity:.7,fontSize:9,textTransform:"none"}}>(завсарлагаагүй)</span></th>
                <th style={thStyle("#a16207","center")}>Завсарлага</th>
                <th style={thStyle("#15803d","center")}>Ажилласан цаг</th>
                {parseFloat(hourlyRate) > 0 && <th style={thStyle("#7c3aed","center")}>Цалин ₮</th>}
                <th style={thStyle("#334155","center")}></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((entry, i) => {
                const calc = calcWork(entry.hours);
                const isValid = entry.hours && entry.hours.trim() !== "";
                const hasErr  = isValid && !calc;
                const wd = weekdayOf(entry.date);
                const isWeekend = wd === 0 || wd === 6;
                const rowSalary = calc && parseFloat(hourlyRate) > 0 ? Math.round((calc.net/60) * parseFloat(hourlyRate)) : null;

                return (
                  <tr key={entry.date} style={{borderBottom:"1px solid #f1f5f9",background:isWeekend?"#fafcff":"#fff"}}>
                    <td style={{padding:"10px 12px",textAlign:"center",color:"#94a3b8",fontWeight:600,fontSize:12,fontFamily:"'DM Mono',monospace"}}>{i+1}</td>
                    <td style={{padding:"10px 14px"}}>
                      <div style={{fontWeight:700,color:"#1e293b",fontSize:13,fontFamily:"'DM Mono',monospace"}}>{fmtDate(entry.date)}</div>
                    </td>
                    <td style={{padding:"10px 12px",textAlign:"center"}}>
                      <span style={{
                        background: isWeekend ? "#fee2e2" : "#f1f5f9",
                        color: isWeekend ? "#dc2626" : "#475569",
                        padding:"2px 8px", borderRadius:6, fontSize:11, fontWeight:700
                      }}>{WD_FULL[wd]}</span>
                    </td>
                    <td style={{padding:"8px 12px",textAlign:"center",minWidth:150}}>
                      <input
                        className={`sal-input${hasErr?" error":""}${calc?" ok":""}`}
                        value={entry.hours || ""}
                        onChange={e => updateHours(entry.date, e.target.value)}
                        placeholder="9 – 23"
                        style={{maxWidth:130}}
                      />
                      {hasErr && <div style={{fontSize:10,color:"#dc2626",marginTop:3}}>Буруу формат (9–23)</div>}
                    </td>
                    <td style={{padding:"10px 12px",textAlign:"center"}}>
                      {calc ? (
                        <span className="badge badge-blue">{Math.floor(calc.rawMin/60)}ц {calc.rawMin%60>0?`${calc.rawMin%60}м`:""}</span>
                      ) : <span style={{color:"#cbd5e1"}}>—</span>}
                    </td>
                    <td style={{padding:"10px 12px",textAlign:"center"}}>
                      {calc ? (
                        calc.breaks > 0
                          ? <span className="badge badge-yellow">−{calc.breaks}м</span>
                          : <span style={{color:"#cbd5e1",fontSize:12}}>—</span>
                      ) : <span style={{color:"#cbd5e1"}}>—</span>}
                    </td>
                    <td style={{padding:"10px 12px",textAlign:"center"}}>
                      {calc ? (
                        <span className="badge badge-green" style={{fontSize:13,padding:"4px 12px"}}>{calc.display}</span>
                      ) : <span style={{color:"#cbd5e1"}}>—</span>}
                    </td>
                    {parseFloat(hourlyRate) > 0 && (
                      <td style={{padding:"10px 12px",textAlign:"center"}}>
                        {rowSalary !== null
                          ? <span style={{fontFamily:"'DM Mono',monospace",color:"#7c3aed",fontWeight:800,fontSize:13}}>{rowSalary.toLocaleString()}₮</span>
                          : <span style={{color:"#cbd5e1"}}>—</span>}
                      </td>
                    )}
                    <td style={{padding:"8px 12px",textAlign:"center"}}>
                      <button onClick={()=>removeEntry(entry.date)}
                        style={{background:"none",border:"none",color:"#cbd5e1",cursor:"pointer",fontSize:14,padding:"2px 6px",borderRadius:4,transition:"color 0.15s"}}
                        onMouseEnter={e=>e.target.style.color="#ef4444"}
                        onMouseLeave={e=>e.target.style.color="#cbd5e1"}>✕</button>
                    </td>
                  </tr>
                );
              })}

              {/* TOTALS ROW */}
              <tr style={{borderTop:"2px solid #e2e8f0",background:"#f8fafc"}}>
                <td colSpan={3} style={{padding:"12px 14px",fontSize:11,fontWeight:700,color:"#475569",textTransform:"uppercase",letterSpacing:"0.5px"}}>
                  Нийт дүн — {filtered.length} өдөр
                </td>
                <td style={{padding:"12px"}}></td>
                <td style={{padding:"12px",textAlign:"center"}}>
                  <span className="badge badge-blue" style={{fontSize:13}}>
                    {Math.floor(totalRawMin/60)}ц {totalRawMin%60>0?`${totalRawMin%60}м`:""}
                  </span>
                </td>
                <td style={{padding:"12px",textAlign:"center"}}>
                  {totalBreaks > 0
                    ? <span className="badge badge-yellow" style={{fontSize:13}}>−{totalBreaks}м</span>
                    : <span style={{color:"#cbd5e1"}}>—</span>}
                </td>
                <td style={{padding:"12px",textAlign:"center"}}>
                  <span className="badge badge-green" style={{fontSize:14,padding:"5px 14px"}}>
                    {totalNetH}ц {totalNetM>0?`${totalNetM}м`:""}
                  </span>
                </td>
                {parseFloat(hourlyRate) > 0 && (
                  <td style={{padding:"12px",textAlign:"center"}}>
                    {totalSalary !== null && <span style={{fontFamily:"'DM Mono',monospace",color:"#7c3aed",fontWeight:800,fontSize:15}}>{totalSalary.toLocaleString()}₮</span>}
                  </td>
                )}
                <td></td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* Legend */}
      <div style={{marginTop:16,display:"flex",gap:16,flexWrap:"wrap",fontSize:12,color:"#64748b",alignItems:"center"}}>
        <span>🟦 Нийт цаг = Завсарлагаагүй нийт ажилласан цаг</span>
        <span>🟨 Завсарлага = 14:00 болон/эсвэл 18:00 цагийн завсарлага</span>
        <span>🟩 Ажилласан цаг = Нийт − Завсарлага</span>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// CHAT VIEW  (unchanged)
// ═══════════════════════════════════════════════════════════════════════════
function ChatView({ uid }) {
  const [messages, setMessages] = useState(() => store.get(uKey(uid,"chat")) || []);
  const [text, setText] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");
  const [now, setNow] = useState(Date.now());
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(()=>{ store.set(uKey(uid,"chat"),messages); },[messages]);
  useEffect(()=>{ const t=setInterval(()=>setNow(Date.now()),10000); return()=>clearInterval(t); },[]);
  useEffect(()=>{ bottomRef.current?.scrollIntoView({behavior:"smooth"}); },[messages]);

  const send = () => {
    const t = text.trim(); if (!t) return;
    setMessages(prev=>[...prev,{id:Date.now(),text:t,timestamp:Date.now()}]);
    setText(""); inputRef.current?.focus();
  };
  const deleteMsg = id => setMessages(p=>p.filter(m=>m.id!==id));
  const startEdit = msg => { setEditingId(msg.id); setEditText(msg.text); };
  const saveEdit = () => {
    if (!editText.trim()) return;
    setMessages(p=>p.map(m=>m.id===editingId?{...m,text:editText.trim()}:m));
    setEditingId(null); setEditText("");
  };

  const canEdit   = ts => now-ts<60000;
  const canDelete = ts => now-ts<300000;
  const fmtTs = ts => {
    const d=new Date(ts);
    return { date:`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`, time:`${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}` };
  };
  const timeAgo = ts => {
    const s=Math.floor((now-ts)/1000);
    if(s<60) return`${s}с өмнө`; if(s<3600) return`${Math.floor(s/60)}м өмнө`; if(s<86400) return`${Math.floor(s/3600)}ц өмнө`; return`${Math.floor(s/86400)}өдөр өмнө`;
  };

  return (
    <div style={{display:"flex",flexDirection:"column",height:"100%"}}>
      <div style={{background:"#025864",padding:"16px 24px",flexShrink:0}}>
        <div style={{fontSize:18,fontWeight:800,color:"#fff"}}>Харилцах дэвтэр 📒</div>
        <div style={{fontSize:12,color:"rgba(255,255,255,0.5)",marginTop:2}}>1 мин дотор засна · 5 мин дотор устгана</div>
      </div>
      <div style={{flex:1,overflowY:"auto",padding:"20px 24px",display:"flex",flexDirection:"column",gap:10}}>
        {messages.length===0 && <div style={{textAlign:"center",marginTop:60,color:"#94a3b8"}}><div style={{fontSize:40,marginBottom:12}}>📒</div><div style={{fontSize:15,fontWeight:600,color:"#64748b"}}>Хоосон байна</div><div style={{fontSize:13,marginTop:4}}>Доор мессеж бичиж эхлээрэй.</div></div>}
        {messages.map(msg=>{
          const {date,time}=fmtTs(msg.timestamp); const isEditing=editingId===msg.id;
          return (
            <div key={msg.id} className="msg-bubble">
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}>
                <div style={{display:"flex",alignItems:"center",gap:8}}>
                  <span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:"#025864",fontWeight:700,background:"#f0fdf8",padding:"2px 8px",borderRadius:4}}>{date}</span>
                  <span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:"#64748b",background:"#f8fafc",padding:"2px 8px",borderRadius:4}}>{time}</span>
                  <span style={{fontSize:11,color:"#94a3b8"}}>{timeAgo(msg.timestamp)}</span>
                </div>
                {!isEditing&&<div style={{display:"flex",gap:6}}>
                  {canEdit(msg.timestamp)&&<button className="act-btn edit-act" onClick={()=>startEdit(msg)}>✎ засах</button>}
                  {canDelete(msg.timestamp)&&<button className="act-btn del-act" onClick={()=>deleteMsg(msg.id)}>✕ устгах</button>}
                  {!canEdit(msg.timestamp)&&!canDelete(msg.timestamp)&&<span style={{fontSize:10,color:"#cbd5e1",fontStyle:"italic"}}>бүртгэлд орсон</span>}
                </div>}
              </div>
              {isEditing ? (
                <div>
                  <textarea style={{width:"100%",border:"1.5px solid #00D47E",borderRadius:8,padding:"8px 12px",fontFamily:"'DM Sans',sans-serif",fontSize:14,color:"#1e293b",resize:"none",outline:"none",minHeight:60}} autoFocus value={editText} onChange={e=>setEditText(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();saveEdit();}if(e.key==="Escape"){setEditingId(null);setEditText("");}}}/>
                  <div style={{display:"flex",gap:8,marginTop:8}}>
                    <button style={{background:"#00D47E",color:"#fff",border:"none",borderRadius:8,padding:"6px 14px",fontSize:12,fontFamily:"'DM Sans',sans-serif",fontWeight:700,cursor:"pointer"}} onClick={saveEdit}>Хадгалах</button>
                    <button style={{background:"none",border:"1px solid #e2e8f0",borderRadius:8,padding:"6px 14px",fontSize:12,fontFamily:"'DM Sans',sans-serif",color:"#64748b",cursor:"pointer"}} onClick={()=>{setEditingId(null);setEditText("");}}>Болих</button>
                  </div>
                </div>
              ) : <div style={{fontSize:14,color:"#1e293b",lineHeight:1.7,whiteSpace:"pre-wrap"}}>{msg.text}</div>}
            </div>
          );
        })}
        <div ref={bottomRef}/>
      </div>
      <div style={{padding:"14px 24px 20px",background:"#fff",borderTop:"1px solid #e2e8f0",flexShrink:0}}>
        <div style={{display:"flex",gap:10,alignItems:"flex-end"}}>
          <textarea ref={inputRef} value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send();}}} placeholder="Мессеж бичих… (Enter — илгээх)" rows={2}
            style={{flex:1,border:"1.5px solid #e2e8f0",borderRadius:10,padding:"10px 14px",fontFamily:"'DM Sans',sans-serif",fontSize:14,color:"#1e293b",resize:"none",outline:"none",maxHeight:120,transition:"border-color 0.15s"}}
            onFocus={e=>e.target.style.borderColor="#025864"} onBlur={e=>e.target.style.borderColor="#e2e8f0"}/>
          <button className="send-btn-ch" onClick={send} disabled={!text.trim()}>Илгээх →</button>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// DEBT VIEW  (unchanged)
// ═══════════════════════════════════════════════════════════════════════════
function DebtView({ uid, userName }) {
  const storageKey = uKey(uid, "debts");
  const [debts, setDebts]         = useState(() => store.get(storageKey) || []);
  const [viewMode, setViewMode]   = useState("list");
  const [filterMonth, setFilterMonth] = useState(() => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`; });
  const [showAddForm, setShowAddForm] = useState(false);
  const [editId, setEditId]       = useState(null);
  const [formErr, setFormErr]     = useState("");

  const emptyForm = () => ({ debtor:userName || "", amount:"", note:"", date:todayStr(), type:"" });
  const [form, setForm] = useState(()=>emptyForm());

  useEffect(()=>{ store.set(storageKey, debts); },[debts]);

  const saveDebt = () => {
    const amt = String(form.amount).trim();
    if (!amt) { setFormErr("Дүн оруулна уу."); return; }
    setFormErr("");
    const entry = { debtor:userName||form.debtor, amount:amt, note:form.note||"", date:form.date||todayStr(), type:form.type||"", id:editId!==null?editId:Date.now() };
    if (editId !== null) { setDebts(p=>p.map(d=>d.id===editId?entry:d)); setEditId(null); }
    else { setDebts(p=>[...p,entry]); }
    setForm(emptyForm()); setShowAddForm(false);
  };

  const startEdit = (debt) => { setForm({debtor:userName,amount:debt.amount,note:debt.note,date:debt.date,type:debt.type}); setEditId(debt.id); setFormErr(""); setShowAddForm(true); };
  const deleteDebt = (id) => setDebts(p=>p.filter(d=>d.id!==id));

  const months = Array.from(new Set(debts.map(d=>d.date.slice(0,7)))).sort().reverse();
  const filteredDebts = debts.filter(d=>d.date.startsWith(filterMonth));
  const totalAmount = filteredDebts.reduce((s,d)=>s+(parseFloat(d.amount)||0),0);
  const byType = filteredDebts.reduce((acc,d)=>{ const t=d.type||"(Төрөл байхгүй)"; if(!acc[t]) acc[t]={count:0,total:0}; acc[t].count++; acc[t].total+=parseFloat(d.amount)||0; return acc; },{});
  const fmtD = ds => { const [y,m,d2]=ds.split("-"); return `${y}/${m}/${d2}`; };

  return (
    <div style={{padding:"24px 28px",minHeight:"100%"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:20}}>
        <div>
          <div className="page-title">Өрийн дэвтэр 💳</div>
          <div className="page-sub">Хэнд хэдийг өглөө, авлагын бүртгэл хөтлөх.</div>
        </div>
        <div style={{display:"flex",gap:10,alignItems:"center"}}>
          <button onClick={()=>setViewMode(v=>v==="list"?"summary":"list")} style={{background:viewMode==="summary"?"#025864":"#f1f5f9",color:viewMode==="summary"?"#fff":"#025864",border:"none",borderRadius:10,padding:"9px 16px",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"'DM Sans',sans-serif"}}>
            {viewMode==="list" ? "📊 Сарын тайлан" : "📋 Жагсаалт"}
          </button>
          <button className="primary-btn" onClick={()=>{ setForm(emptyForm()); setEditId(null); setFormErr(""); setShowAddForm(true); }}>+ Өр нэмэх</button>
        </div>
      </div>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16,flexWrap:"wrap"}}>
        <span style={{fontSize:12,fontWeight:700,color:"#64748b",textTransform:"uppercase",letterSpacing:"0.5px"}}>Сар:</span>
        {[...new Set([filterMonth,...months])].map(m=>(
          <button key={m} onClick={()=>setFilterMonth(m)} style={{background:filterMonth===m?"#025864":"#f1f5f9",color:filterMonth===m?"#fff":"#475569",border:"none",borderRadius:8,padding:"5px 12px",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"'DM Sans',sans-serif"}}>{m}</button>
        ))}
      </div>
      {showAddForm && (
        <div style={{background:"#fff",borderRadius:14,padding:20,marginBottom:16,border:"1px solid #e2e8f0",boxShadow:"0 4px 16px rgba(0,0,0,0.06)"}}>
          <div style={{fontWeight:800,fontSize:14,color:"#025864",marginBottom:16}}>{editId!==null?"Засах":"Шинэ өр бүртгэл"}</div>
          {formErr && <div style={{background:"#fee2e2",border:"1px solid #fca5a5",borderRadius:8,padding:"8px 14px",fontSize:13,color:"#dc2626",marginBottom:12,fontWeight:600}}>⚠ {formErr}</div>}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:12,marginBottom:12}}>
            <div>
              <label style={{fontSize:11,fontWeight:700,color:"#64748b",letterSpacing:"0.5px",textTransform:"uppercase",display:"block",marginBottom:4}}>Нэр (Та)</label>
              <div style={{width:"100%",background:"#f1f5f9",border:"1.5px solid #e2e8f0",borderRadius:8,padding:"9px 12px",fontSize:13,fontFamily:"'DM Sans',sans-serif",color:"#475569",display:"flex",alignItems:"center",gap:6,height:42}}>
                <span style={{width:20,height:20,background:"#00D47E",borderRadius:6,display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:800,color:"#012f35",flexShrink:0}}>{userName.charAt(0).toUpperCase()}</span>
                <span style={{fontWeight:700,color:"#025864"}}>{userName}</span>
              </div>
            </div>
            <div>
              <label style={{fontSize:11,fontWeight:700,color:"#64748b",letterSpacing:"0.5px",textTransform:"uppercase",display:"block",marginBottom:4}}>Дүн (₮)</label>
              <input value={form.amount} onChange={e=>{setFormErr("");setForm(p=>({...p,amount:e.target.value}));}} onKeyDown={e=>e.key==="Enter"&&saveDebt()} placeholder="0" style={{width:"100%",border:formErr?"1.5px solid #fca5a5":"1.5px solid #e2e8f0",borderRadius:8,padding:"9px 12px",fontSize:13,fontFamily:"'DM Mono',monospace",outline:"none",height:42}}/>
            </div>
            <div>
              <label style={{fontSize:11,fontWeight:700,color:"#64748b",letterSpacing:"0.5px",textTransform:"uppercase",display:"block",marginBottom:4}}>Огноо</label>
              <input type="date" value={form.date} onChange={e=>setForm(p=>({...p,date:e.target.value}))} style={{width:"100%",border:"1.5px solid #e2e8f0",borderRadius:8,padding:"9px 12px",fontSize:13,fontFamily:"'DM Sans',sans-serif",outline:"none",height:42}}/>
            </div>
            <div>
              <label style={{fontSize:11,fontWeight:700,color:"#64748b",letterSpacing:"0.5px",textTransform:"uppercase",display:"block",marginBottom:4}}>Төрөл</label>
              <input value={form.type} onChange={e=>setForm(p=>({...p,type:e.target.value}))} onKeyDown={e=>e.key==="Enter"&&saveDebt()} placeholder="Жишэ: Аяга…" style={{width:"100%",border:"1.5px solid #e2e8f0",borderRadius:8,padding:"9px 12px",fontSize:13,fontFamily:"'DM Sans',sans-serif",outline:"none",height:42}}/>
            </div>
          </div>
          <div style={{display:"flex",gap:12,alignItems:"flex-end"}}>
            <div style={{flex:1}}>
              <label style={{fontSize:11,fontWeight:700,color:"#64748b",letterSpacing:"0.5px",textTransform:"uppercase",display:"block",marginBottom:4}}>Тэмдэглэл</label>
              <input value={form.note} onChange={e=>setForm(p=>({...p,note:e.target.value}))} onKeyDown={e=>e.key==="Enter"&&saveDebt()} placeholder="Нэмэлт тэмдэглэл…" style={{width:"100%",border:"1.5px solid #e2e8f0",borderRadius:8,padding:"9px 12px",fontSize:13,fontFamily:"'DM Sans',sans-serif",outline:"none",height:42}}/>
            </div>
            <button className="primary-btn" onClick={saveDebt} style={{height:42,whiteSpace:"nowrap",paddingLeft:20,paddingRight:20}}>{editId!==null?"✓ Хадгалах":"+ Нэмэх"}</button>
            <button onClick={()=>{setShowAddForm(false);setForm(emptyForm());setEditId(null);setFormErr("");}} style={{height:42,background:"transparent",border:"1.5px solid #e2e8f0",borderRadius:10,padding:"0 16px",fontSize:13,fontWeight:600,color:"#64748b",cursor:"pointer",fontFamily:"'DM Sans',sans-serif",whiteSpace:"nowrap"}}>Болих</button>
          </div>
        </div>
      )}
      {viewMode === "summary" && (
        <div className="month-summary-card">
          <div style={{fontWeight:800,fontSize:16,color:"#025864",marginBottom:16}}>📊 {filterMonth} — Сарын тайлан</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginBottom:20}}>
            <div style={{background:"#e0f2fe",borderRadius:12,padding:"16px 20px"}}>
              <div style={{fontSize:11,fontWeight:700,color:"#0c4a6e",letterSpacing:"0.5px",textTransform:"uppercase",marginBottom:6}}>Нийт дүн</div>
              <div style={{fontSize:24,fontWeight:800,color:"#0369a1",fontFamily:"'DM Mono',monospace"}}>{totalAmount.toLocaleString()}₮</div>
              <div style={{fontSize:12,color:"#0ea5e9",marginTop:4}}>{filteredDebts.length} нийт бүртгэл</div>
            </div>
            <div style={{background:"#f1f5f9",borderRadius:12,padding:"16px 20px"}}>
              <div style={{fontSize:11,fontWeight:700,color:"#475569",letterSpacing:"0.5px",textTransform:"uppercase",marginBottom:8}}>Төрлөөр</div>
              {Object.keys(byType).length===0 ? <div style={{fontSize:12,color:"#94a3b8"}}>Бүртгэл алга</div> :
                Object.entries(byType).map(([t,v])=>(
                  <div key={t} style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}>
                    <span style={{fontSize:12,color:"#334155",fontWeight:600}}>{t}</span>
                    <span style={{fontFamily:"'DM Mono',monospace",fontSize:12,color:"#025864",fontWeight:700}}>{v.total.toLocaleString()}₮ <span style={{color:"#94a3b8",fontWeight:400}}>({v.count})</span></span>
                  </div>
                ))}
            </div>
          </div>
          {filteredDebts.length>0&&(
            <div style={{marginTop:20}}>
              <div style={{fontWeight:700,fontSize:13,color:"#475569",marginBottom:10}}>{filterMonth}-д бүртгэгдсэн өрүүд:</div>
              <table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}>
                <thead><tr style={{background:"#f8fafc"}}>
                  {["Нэр","Дүн","Огноо","Төрөл","Тэмдэглэл"].map(h=><th key={h} style={{padding:"8px 12px",textAlign:"left",fontSize:11,fontWeight:700,color:"#64748b",borderBottom:"1px solid #e2e8f0"}}>{h}</th>)}
                </tr></thead>
                <tbody>
                  {filteredDebts.map(d=>(
                    <tr key={d.id} style={{borderBottom:"1px solid #f1f5f9"}}>
                      <td style={{padding:"9px 12px",fontWeight:700,color:"#1e293b"}}>{d.debtor}</td>
                      <td style={{padding:"9px 12px",fontFamily:"'DM Mono',monospace",color:"#025864",fontWeight:700}}>{parseFloat(d.amount).toLocaleString()}₮</td>
                      <td style={{padding:"9px 12px",fontFamily:"'DM Mono',monospace",color:"#64748b",fontSize:12}}>{fmtD(d.date)}</td>
                      <td style={{padding:"9px 12px"}}><span style={{background:"#f1f5f9",color:"#334155",padding:"2px 8px",borderRadius:6,fontSize:11,fontWeight:700,fontFamily:"'DM Mono',monospace"}}>{d.type||"—"}</span></td>
                      <td style={{padding:"9px 12px",color:"#64748b",fontSize:12}}>{d.note||"—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {viewMode==="list"&&(
        <div>
          {filteredDebts.length===0&&<div style={{textAlign:"center",padding:"60px 20px",color:"#94a3b8"}}><div style={{fontSize:36,marginBottom:12}}>💳</div><div style={{fontSize:15,fontWeight:600,color:"#64748b",marginBottom:4}}>{filterMonth}-д өрийн бүртгэл алга</div><div style={{fontSize:13}}>Дээрх "+ Өр нэмэх" дарж бүртгэлийг эхлүүлнэ үү.</div></div>}
          {filteredDebts.map(debt=>(
            <div key={debt.id} className="debt-table-section">
              <div className="debt-section-header">
                <div style={{display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"}}>
                  {debt.type&&<span style={{background:"rgba(0,212,126,0.2)",color:"#00D47E",padding:"2px 10px",borderRadius:6,fontSize:11,fontWeight:700,fontFamily:"'DM Mono',monospace"}}>{debt.type}</span>}
                  <span style={{color:"#fff",fontWeight:800,fontSize:15}}>{debt.debtor}</span>
                  <span style={{fontFamily:"'DM Mono',monospace",color:"#fde68a",fontWeight:800,fontSize:15}}>{parseFloat(debt.amount).toLocaleString()}₮</span>
                  <span style={{fontFamily:"'DM Mono',monospace",color:"rgba(255,255,255,0.4)",fontSize:11}}>{fmtD(debt.date)}</span>
                  {debt.note&&<span style={{color:"rgba(255,255,255,0.5)",fontSize:12,fontStyle:"italic"}}>"{debt.note}"</span>}
                </div>
                <div style={{display:"flex",gap:8,alignItems:"center"}}>
                  <button onClick={()=>startEdit(debt)} style={{background:"rgba(0,212,126,0.15)",border:"1px solid rgba(0,212,126,0.3)",borderRadius:8,padding:"5px 12px",color:"#00D47E",fontSize:12,cursor:"pointer",fontFamily:"'DM Sans',sans-serif",fontWeight:600}}>✎ Засах</button>
                  <button onClick={()=>deleteDebt(debt.id)} style={{background:"rgba(239,68,68,0.12)",border:"1px solid rgba(239,68,68,0.25)",borderRadius:8,padding:"5px 10px",color:"#fca5a5",fontSize:12,cursor:"pointer",fontFamily:"'DM Sans',sans-serif"}}>✕</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// ROOT APP
// ═══════════════════════════════════════════════════════════════════════════
const GUEST = "guest";

export default function App() {
  const [user, setUser]             = useState(() => store.get("bb_current_user"));
  const [view, setView]             = useState("calendar");
  const [showDebtLogin, setShowDebtLogin] = useState(false);

  // Work entries: [{ date: "2026-02-10", hours: "12 – 23" }, ...]
  const [workEntries, setWorkEntries] = useState(() => store.get(uKey(GUEST,"workEntries")) || []);
  useEffect(() => { store.set(uKey(GUEST,"workEntries"), workEntries); }, [workEntries]);

  const handleAddDays = (dates) => {
    setWorkEntries(prev => {
      const existing = new Set(prev.map(e=>e.date));
      const newEntries = dates.filter(d=>!existing.has(d)).map(d=>({ date:d, hours:"" }));
      return [...prev, ...newEntries].sort((a,b)=>a.date.localeCompare(b.date));
    });
    setView("worktable");
  };

  const handleLogin  = (u) => { store.set("bb_current_user",u); setUser(u); setShowDebtLogin(false); setView("debt"); };
  const handleLogout = () => { store.del("bb_current_user"); setUser(null); setView("calendar"); };
  const goToDebt     = () => { if (user) setView("debt"); else setShowDebtLogin(true); };

  const NAV = [
    { id:"calendar",  label:"Өдөр сонгох",      emoji:"📅", action:()=>{ setShowDebtLogin(false); setView("calendar"); } },
    { id:"worktable", label:"Цалин хүснэгт",     emoji:"📊", action:()=>{ setShowDebtLogin(false); setView("worktable"); } },
    { id:"chat",      label:"Харилцах дэвтэр",   emoji:"📒", action:()=>{ setShowDebtLogin(false); setView("chat"); } },
    { id:"debt",      label:"Өрийн дэвтэр",      emoji:"💳", action:goToDebt },
  ];

  const activeNav = showDebtLogin ? "debt" : view;
  const entryCount = workEntries.length;

  return (
    <>
      <style>{GLOBAL_CSS}</style>
      {showDebtLogin && <LoginView onLogin={handleLogin} onCancel={()=>setShowDebtLogin(false)}/>}
      <div className="app-wrap">
        <aside className="sidebar">
          <div className="sidebar-header">
            <div style={{display:"flex",alignItems:"center",gap:10}}>
              <div style={{width:34,height:34,background:"#00D47E",borderRadius:10,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>👔</div>
              <div>
                <div style={{color:"#fff",fontWeight:800,fontSize:17,letterSpacing:"-0.3px"}}>SalaryBook</div>
                <div style={{color:"rgba(255,255,255,0.35)",fontSize:10}}>Цалин тооцооны систем</div>
              </div>
            </div>
            {user && (
              <div className="sidebar-user">
                <div className="sidebar-avatar">{user.name.charAt(0).toUpperCase()}</div>
                <div className="sidebar-username">{user.name}</div>
              </div>
            )}
          </div>
          <nav className="sidebar-nav">
            {NAV.map(n=>(
              <button key={n.id} className={`nav-btn${activeNav===n.id?" active":""}`} onClick={n.action}>
                <span style={{fontSize:16}}>{n.emoji}</span>
                {n.label}
                {n.id==="worktable" && entryCount>0 && (
                  <span style={{marginLeft:"auto",background:"rgba(0,212,126,0.2)",color:"#00D47E",fontSize:10,fontWeight:800,padding:"1px 7px",borderRadius:99}}>{entryCount}</span>
                )}
                {n.id==="debt" && !user && <span style={{marginLeft:"auto",fontSize:10,opacity:0.4}}>🔒</span>}
              </button>
            ))}
          </nav>
          <div className="sidebar-footer">
            <span style={{color:"rgba(255,255,255,0.25)",fontSize:11}}>© 2026 SalaryBook</span>
            {user && <button className="logout-btn" onClick={handleLogout}>Гарах</button>}
          </div>
        </aside>
        <div className="main">
          {view==="calendar"  && <CalendarSelectView workEntries={workEntries} onAdd={handleAddDays}/>}
          {view==="worktable" && <WorkTableView workEntries={workEntries} setWorkEntries={setWorkEntries}/>}
          {view==="chat"      && <ChatView uid={GUEST}/>}
          {view==="debt"      && user && <DebtView uid={user.id} userName={user.name}/>}
        </div>
      </div>
    </>
  );
}
