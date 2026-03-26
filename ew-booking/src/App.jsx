import { useState, useEffect, useCallback } from "react";

// ════════════════════════════════════════════════════════════════
// CONFIG — À remplir après création du compte EmailJS
// ════════════════════════════════════════════════════════════════
const EMAIL_CONFIG = {
  serviceId:    "service_vj87thk",     // depuis emailjs.com
  templateId:   "template_lkwfu7i",   // depuis emailjs.com
  publicKey:    "gvvj5Fnp31VbMNL7M",     // depuis emailjs.com
  adminEmail:   "ewpavage@gmail.com",
  adminName:    "Euclides",
  siteUrl:      "https://ew-pavage.vercel.app", // URL finale
};

// ════════════════════════════════════════════════════════════════
// STORAGE (localStorage pour Vercel)
// ════════════════════════════════════════════════════════════════
function useLocal(key, init) {
  const [val, setVal] = useState(() => {
    try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : init; }
    catch { return init; }
  });
  const update = useCallback((nv) => {
    setVal(prev => {
      const v = typeof nv === "function" ? nv(prev) : nv;
      try { localStorage.setItem(key, JSON.stringify(v)); } catch {}
      return v;
    });
  }, [key]);
  return [val, update];
}

// ════════════════════════════════════════════════════════════════
// HELPERS
// ════════════════════════════════════════════════════════════════
const JOURS = ["Dim","Lun","Mar","Mer","Jeu","Ven","Sam"];
const MOIS  = ["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"];

const fmtKey  = d => d.toISOString().slice(0,10);
const fmtFr   = d => `${JOURS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]} ${d.getFullYear()}`;
const toDate  = s => new Date(s + "T12:00:00");
const genRef  = () => "EWP-" + Date.now().toString().slice(-6);

function next30() {
  const days = [], today = new Date();
  today.setHours(0,0,0,0);
  for (let i = 1; i <= 60; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    if (d.getDay() !== 0 && d.getDay() !== 6) days.push(d);
    if (days.length >= 30) break;
  }
  return days;
}

function rangeKeys(s, e) {
  const keys = [], cur = toDate(s), end = toDate(e);
  while (cur <= end) {
    if (cur.getDay() !== 0 && cur.getDay() !== 6) keys.push(fmtKey(new Date(cur)));
    cur.setDate(cur.getDate() + 1);
  }
  return keys;
}

// ── Envoi email via EmailJS ───────────────────────────────────────
async function sendEmail(templateParams) {
  try {
    const res = await fetch(`https://api.emailjs.com/api/v1.0/email/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service_id:  EMAIL_CONFIG.serviceId,
        template_id: EMAIL_CONFIG.templateId,
        user_id:     EMAIL_CONFIG.publicKey,
        template_params: templateParams,
      }),
    });
    return res.ok;
  } catch { return false; }
}

// ── CSS ───────────────────────────────────────────────────────────
const css = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@400;500;600;700&display=swap');
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  html{scroll-behavior:smooth}
  body{font-family:'DM Sans',sans-serif;-webkit-font-smoothing:antialiased}
  .fade{animation:fu 0.3s ease}
  @keyframes fu{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
  .daybtn{transition:all 0.15s ease;-webkit-tap-highlight-color:transparent}
  .daybtn:hover{transform:translateY(-2px);box-shadow:0 6px 18px rgba(245,166,35,0.25)}
  .daybtn:active{transform:scale(0.97)}
  input,textarea,select{outline:none;-webkit-appearance:none}
  input:focus,textarea:focus{border-color:#F5A623!important}
  button{-webkit-tap-highlight-color:transparent}
  @media(max-width:600px){
    .grid2{grid-template-columns:1fr!important}
    .hide-mobile{display:none!important}
  }
`;

const ST = {
  pending:   { label:"⏳ En attente",  bg:"#F5A62322", col:"#F5A623", border:"#F5A62344" },
  confirmed: { label:"✓ Confirmé",     bg:"#4caf7d22", col:"#4caf7d", border:"#4caf7d44" },
  cancelled: { label:"✕ Annulé",       bg:"#e0525222", col:"#e05252", border:"#e0525244" },
  proposed:  { label:"📅 Autre date proposée", bg:"#6baed622", col:"#6baed6", border:"#6baed644" },
};

// ════════════════════════════════════════════════════════════════
// MAIN APP
// ════════════════════════════════════════════════════════════════
export default function App() {
  const [resas,   setResas]   = useLocal("ewp-resas-v4",   []);
  const [blocked, setBlocked] = useLocal("ewp-blocked-v4", []);

  // Détecte si on arrive via lien admin direct (?admin=1&id=xxx)
  const params   = new URLSearchParams(window.location.search);
  const isAdmin  = params.get("admin") === "1";
  const deepId   = params.get("id");   // id résa à ouvrir directement

  const [view, setView] = useState(isAdmin ? "admin" : "client");

  return (
    <div style={{minHeight:"100vh",background:"#f7f5f1",fontFamily:"'DM Sans',sans-serif"}}>
      <style>{css}</style>
      {view === "client"
        ? <ClientView resas={resas} setResas={setResas} blocked={blocked} goAdmin={()=>setView("admin")}/>
        : <AdminView  resas={resas} setResas={setResas} blocked={blocked} setBlocked={setBlocked} goBack={()=>setView("client")} deepId={deepId}/>
      }
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
// CLIENT VIEW
// ════════════════════════════════════════════════════════════════
function ClientView({ resas, setResas, blocked, goAdmin }) {
  const [step, setStep]   = useState(1);
  const [sel,  setSel]    = useState(null);
  const [form, setForm]   = useState({ nom:"", entreprise:"", tel:"", email:"", devis:"", adresse:"", surface:"", desc:"" });
  const [ref,  setRef]    = useState("");
  const [sending, setSending] = useState(false);

  // Seules les dates CONFIRMÉES et blocages manuels bloquent le calendrier
  const hardBlocked = new Set([
    ...blocked,
    ...resas.filter(r => r.statut === "confirmed").flatMap(r => r.keys || [r.startKey]),
  ]);
  const freeDays = next30().filter(d => !hardBlocked.has(fmtKey(d)));

  const canSubmit = form.nom && form.tel && form.adresse && form.devis && sel && !sending;

  const submit = async () => {
    if (!canSubmit) return;
    setSending(true);
    const refNum = genRef();
    setRef(refNum);

    const resa = {
      id: Date.now(), ref: refNum,
      startKey: fmtKey(sel), startFr: fmtFr(sel),
      endKey: null, endFr: null, keys: [fmtKey(sel)],
      nbJours: null, statut: "pending",
      proposedKey: null, proposedFr: null,
      ...form, createdAt: new Date().toISOString(),
    };

    setResas(p => [...p, resa]);

    // Email à Euclides avec lien direct admin
    const adminLink = `${EMAIL_CONFIG.siteUrl}?admin=1&id=${resa.id}`;
    await sendEmail({
      to_email:    EMAIL_CONFIG.adminEmail,
      to_name:     EMAIL_CONFIG.adminName,
      subject:     `🏗 Nouvelle demande EW-Pavage — ${refNum} — ${form.devis}`,
      client_nom:  form.nom,
      client_entreprise: form.entreprise || "—",
      client_tel:  form.tel,
      client_email: form.email || "—",
      devis:       form.devis,
      adresse:     form.adresse,
      surface:     form.surface || "—",
      date_souhaite: fmtFr(sel),
      ref:         refNum,
      desc:        form.desc || "—",
      admin_link:  adminLink,
      message: `Nouvelle demande de réservation reçue.\n\nClient: ${form.nom}\nDevis: ${form.devis}\nDate souhaitée: ${fmtFr(sel)}\nTéléphone: ${form.tel}\nAdresse: ${form.adresse}\n\n👉 Cliquez ici pour confirmer/refuser directement:\n${adminLink}`,
    });

    setSending(false);
    setStep(3);
  };

  const inp = (lb, k, tp, ph, full) => (
    <div key={k} style={full ? {gridColumn:"1/-1"} : {}}>
      <label style={{display:"block",fontSize:11,fontWeight:700,color:"#888",textTransform:"uppercase",letterSpacing:0.5,marginBottom:6}}>{lb}</label>
      <input type={tp} placeholder={ph} value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})}
        style={{width:"100%",padding:"12px 14px",border:"2px solid #e0e0e0",borderRadius:10,fontFamily:"'DM Sans',sans-serif",fontSize:14,background:"#fff"}}/>
    </div>
  );

  return (
    <div>
      {/* Hero */}
      <div style={{background:"#1C1C1C",position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",inset:0,opacity:0.04,backgroundImage:"repeating-linear-gradient(0deg,#fff 0,#fff 1px,transparent 1px,transparent 40px),repeating-linear-gradient(90deg,#fff 0,#fff 1px,transparent 1px,transparent 40px)",backgroundSize:"40px 40px"}}/>
        <div style={{maxWidth:960,margin:"0 auto",padding:"36px 24px 32px",position:"relative"}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:36}}>
            <div style={{display:"flex",alignItems:"center",gap:12}}>
              <div style={{width:44,height:44,background:"#F5A623",borderRadius:8,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20}}>🏗</div>
              <div>
                <div style={{fontFamily:"'Syne',sans-serif",fontSize:17,fontWeight:800,color:"#F5A623",letterSpacing:2,textTransform:"uppercase"}}>Euclides & Wilson</div>
                <div style={{fontSize:11,color:"#666",letterSpacing:1}}>PAVAGE SÀRL</div>
              </div>
            </div>
            <button onClick={goAdmin} style={{fontSize:11,color:"#444",background:"transparent",border:"1px solid #333",borderRadius:6,padding:"5px 12px",cursor:"pointer"}}>Admin ↗</button>
          </div>

          <div style={{maxWidth:600}}>
            <div style={{display:"inline-block",background:"#F5A623",color:"#000",fontSize:11,fontWeight:700,letterSpacing:2,padding:"4px 12px",borderRadius:4,marginBottom:14,textTransform:"uppercase"}}>Réservation en ligne</div>
            <h1 style={{fontFamily:"'Syne',sans-serif",fontSize:"clamp(26px,4.5vw,44px)",fontWeight:800,color:"#fff",lineHeight:1.1,marginBottom:14}}>
              Réservez votre<br/><span style={{color:"#F5A623"}}>démarrage de chantier</span>
            </h1>
            <p style={{fontSize:14,color:"#aaa",lineHeight:1.6,marginBottom:20}}>
              Choisissez votre date souhaitée. La confirmation est faite par Euclides dès réception de l'offre signée.
            </p>

            {/* Processus */}
            <div style={{background:"#ffffff0f",border:"1px solid #ffffff15",borderRadius:10,padding:"12px 16px",display:"flex",gap:14,flexWrap:"wrap",marginBottom:18}}>
              {[["1️⃣","Choisissez une date"],["2️⃣","Envoyez l'offre signée"],["3️⃣","Euclides confirme"]].map(([ic,lb])=>(
                <div key={lb} style={{display:"flex",alignItems:"center",gap:7,fontSize:12,color:"#aaa"}}><span>{ic}</span>{lb}</div>
              ))}
            </div>

            {/* ⚠ AVERTISSEMENT */}
            <div style={{background:"#e0525220",border:"2px solid #e05252",borderRadius:12,padding:"16px 20px",display:"flex",gap:14,alignItems:"flex-start"}}>
              <span style={{fontSize:28,flexShrink:0}}>⚠️</span>
              <div>
                <div style={{fontFamily:"'Syne',sans-serif",fontSize:15,fontWeight:800,color:"#e05252",marginBottom:6,textTransform:"uppercase",letterSpacing:1}}>
                  Attention — Aucune date n'est garantie sans offre signée
                </div>
                <div style={{fontSize:13,color:"#ffaaaa",lineHeight:1.6}}>
                  Choisir une date ne la bloque <strong style={{color:"#fff"}}>PAS</strong>. Votre demande reste <strong style={{color:"#F5A623"}}>en attente</strong> jusqu'à ce qu'Euclides reçoive votre offre signée et confirme manuellement. Une autre entreprise avec une offre signée peut obtenir la même date.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style={{maxWidth:960,margin:"0 auto",padding:"36px 24px"}}>
        {/* Stepper */}
        <div style={{display:"flex",alignItems:"center",marginBottom:32,maxWidth:500}}>
          {[["1","Date souhaitée"],["2","Vos informations"],["3","Demande envoyée"]].map(([n,lb],i)=>(
            <div key={n} style={{display:"flex",alignItems:"center",flex:1}}>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <div style={{width:30,height:30,borderRadius:"50%",background:step>i?"#F5A623":step===i+1?"#1C1C1C":"#e0e0e0",color:step>i?"#000":step===i+1?"#F5A623":"#999",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,fontSize:13,border:step===i+1?"2px solid #F5A623":"2px solid transparent",flexShrink:0}}>{step>i?"✓":n}</div>
                <span style={{fontSize:12,fontWeight:600,color:step===i+1?"#1C1C1C":"#aaa",whiteSpace:"nowrap"}}>{lb}</span>
              </div>
              {i<2&&<div style={{flex:1,height:2,background:step>i+1?"#F5A623":"#e0e0e0",margin:"0 8px"}}/>}
            </div>
          ))}
        </div>

        {/* ── Step 1 ── */}
        {step===1&&(
          <div className="fade">
            <h2 style={{fontFamily:"'Syne',sans-serif",fontSize:21,fontWeight:800,marginBottom:6}}>Choisissez votre date de démarrage</h2>
            <p style={{fontSize:14,color:"#888",marginBottom:24}}>Seules les dates <strong>disponibles</strong> sont affichées. Lundi–Vendredi uniquement.</p>

            {freeDays.length===0 ? (
              <div style={{background:"#fff8ee",border:"2px solid #F5A623",borderRadius:12,padding:"28px",textAlign:"center",maxWidth:480}}>
                <div style={{fontSize:28,marginBottom:10}}>📅</div>
                <div style={{fontFamily:"'Syne',sans-serif",fontSize:17,fontWeight:800,marginBottom:6}}>Aucune disponibilité dans les 30 prochains jours ouvrés</div>
                <div style={{fontSize:13,color:"#888"}}>Appelez-nous : <strong style={{color:"#1C1C1C"}}>+41 793 642 333</strong></div>
              </div>
            ) : (
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(110px,1fr))",gap:10,marginBottom:28}}>
                {freeDays.map(d=>{
                  const key  = fmtKey(d);
                  const isSel = sel && fmtKey(sel)===key;
                  return (
                    <button key={key} className="daybtn" onClick={()=>setSel(d)}
                      style={{background:isSel?"#1C1C1C":"#fff",border:`2px solid ${isSel?"#F5A623":"#e8e8e8"}`,borderRadius:12,padding:"14px 8px",cursor:"pointer",textAlign:"center"}}>
                      <div style={{fontSize:10,fontWeight:700,color:isSel?"#F5A623":"#999",textTransform:"uppercase",letterSpacing:0.8,marginBottom:3}}>{JOURS[d.getDay()]}</div>
                      <div style={{fontSize:24,fontWeight:800,fontFamily:"'Syne',sans-serif",color:isSel?"#fff":"#1C1C1C",lineHeight:1}}>{d.getDate()}</div>
                      <div style={{fontSize:10,color:isSel?"#777":"#bbb",marginTop:3}}>{MOIS[d.getMonth()].slice(0,3)}.</div>
                      <div style={{fontSize:9,fontWeight:700,textTransform:"uppercase",color:isSel?"#F5A623":"#4caf7d",marginTop:5}}>{isSel?"✓ Choisi":"Disponible"}</div>
                    </button>
                  );
                })}
              </div>
            )}

            {sel&&(
              <div style={{background:"#fff",border:"2px solid #F5A623",borderRadius:14,padding:"18px 22px",display:"flex",justifyContent:"space-between",alignItems:"center",maxWidth:580,flexWrap:"wrap",gap:12}}>
                <div>
                  <div style={{fontSize:11,color:"#888",textTransform:"uppercase",letterSpacing:1,marginBottom:4}}>Date souhaitée</div>
                  <div style={{fontFamily:"'Syne',sans-serif",fontSize:19,fontWeight:800}}>{fmtFr(sel)}</div>
                  <div style={{fontSize:12,color:"#888",marginTop:3}}>⚠ Non garantie sans offre signée</div>
                </div>
                <button onClick={()=>setStep(2)} style={{background:"#F5A623",color:"#000",border:"none",borderRadius:10,padding:"12px 26px",fontWeight:700,fontSize:15,cursor:"pointer",fontFamily:"'DM Sans',sans-serif"}}>Continuer →</button>
              </div>
            )}
          </div>
        )}

        {/* ── Step 2 ── */}
        {step===2&&(
          <div className="fade">
            <button onClick={()=>setStep(1)} style={{background:"none",border:"none",cursor:"pointer",color:"#888",fontSize:14,marginBottom:18,fontFamily:"'DM Sans',sans-serif"}}>← Changer de date</button>
            <div style={{background:"#1C1C1C",borderRadius:9,padding:"11px 16px",display:"inline-flex",alignItems:"center",gap:10,marginBottom:24}}>
              <span style={{color:"#F5A623",fontWeight:700,fontSize:14}}>📅 {fmtFr(sel)}</span>
            </div>
            <h2 style={{fontFamily:"'Syne',sans-serif",fontSize:21,fontWeight:800,marginBottom:6}}>Vos informations</h2>
            <p style={{fontSize:14,color:"#888",marginBottom:24}}>Remplissez le formulaire — Euclides confirmera après réception de l'offre signée</p>

            <div className="grid2" style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,maxWidth:660}}>
              {inp("Nom & Prénom *","nom","text","Ex: Jean Dupont")}
              {inp("Entreprise","entreprise","text","Ex: SA Construction")}
              {inp("Téléphone *","tel","tel","Ex: +41 79 000 00 00")}
              {inp("Email","email","email","Ex: jean@mail.ch")}
              {inp("N° de devis EW-Pavage *","devis","text","Ex: EW-00445", true)}
              {inp("Adresse du chantier *","adresse","text","Ex: Rue de la Paix 12, 1000 Lausanne", true)}
              {inp("Surface estimée (m²)","surface","number","Ex: 250")}
              <div style={{gridColumn:"1/-1"}}>
                <label style={{display:"block",fontSize:11,fontWeight:700,color:"#888",textTransform:"uppercase",letterSpacing:0.5,marginBottom:6}}>Description des travaux</label>
                <textarea placeholder="Ex: Pose pavés béton, bordures..." value={form.desc} onChange={e=>setForm({...form,desc:e.target.value})} rows={3}
                  style={{width:"100%",padding:"12px 14px",border:"2px solid #e0e0e0",borderRadius:10,fontFamily:"'DM Sans',sans-serif",fontSize:14,background:"#fff",resize:"vertical"}}/>
              </div>
            </div>

            <div style={{marginTop:20,maxWidth:660}}>
              <button onClick={submit} disabled={!canSubmit}
                style={{background:canSubmit?"#F5A623":"#e0e0e0",color:canSubmit?"#000":"#aaa",border:"none",borderRadius:12,padding:"14px 40px",fontWeight:700,fontSize:15,cursor:canSubmit?"pointer":"not-allowed",width:"100%",fontFamily:"'DM Sans',sans-serif",display:"flex",alignItems:"center",justifyContent:"center",gap:10}}>
                {sending ? <>⏳ Envoi en cours...</> : <>✓ Envoyer ma demande</>}
              </button>
              <div style={{marginTop:14,background:"#fff8dc",border:"2px solid #e0a800",borderRadius:10,padding:"12px 16px",display:"flex",gap:10,alignItems:"flex-start"}}>
                <span style={{fontSize:18,flexShrink:0}}>⚠️</span>
                <div style={{fontSize:12,color:"#7a5800",lineHeight:1.5}}>
                  <strong>Important :</strong> En soumettant, votre date <strong>n'est pas encore réservée</strong>. Envoyez votre offre signée à Euclides : <strong>ewpavage@gmail.com</strong> · <strong>+41 793 642 333</strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Step 3 ── */}
        {step===3&&(
          <div className="fade" style={{maxWidth:560,textAlign:"center"}}>
            <div style={{width:76,height:76,background:"#fff8ee",borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:34,margin:"0 auto 22px"}}>📋</div>
            <h2 style={{fontFamily:"'Syne',sans-serif",fontSize:26,fontWeight:800,marginBottom:8}}>Demande envoyée !</h2>
            <p style={{fontSize:14,color:"#888",marginBottom:28,lineHeight:1.6}}>Euclides a reçu votre demande. Il vous confirmera la date dès réception de l'offre signée.</p>
            <div style={{background:"#1C1C1C",borderRadius:14,padding:"22px 24px",textAlign:"left",marginBottom:20}}>
              {[["Référence",ref],["N° devis",form.devis],["Date souhaitée",fmtFr(sel)],["Statut","⏳ En attente de confirmation"],["Nom",form.nom],...(form.entreprise?[["Entreprise",form.entreprise]]:[]),["Adresse",form.adresse],...(form.surface?[["Surface",form.surface+" m²"]]:[]),["Contact","ewpavage@gmail.com · +41 793 642 333"]].map(([l,v])=>(
                <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"7px 0",borderBottom:"1px solid #2e2e2e"}}>
                  <span style={{fontSize:12,color:"#888",fontWeight:600}}>{l}</span>
                  <span style={{fontSize:13,color:v.includes("attente")?"#F5A623":"#f0ede8",fontWeight:600,textAlign:"right",maxWidth:"60%"}}>{v}</span>
                </div>
              ))}
            </div>
            <div style={{background:"#fff8ee",border:"2px solid #F5A623",borderRadius:10,padding:"14px 18px",marginBottom:20,textAlign:"left"}}>
              <div style={{fontWeight:700,fontSize:13,marginBottom:10,color:"#1C1C1C"}}>📌 Prochaines étapes :</div>
              {[["1","Envoyez votre offre signée à ewpavage@gmail.com"],["2","Euclides vérifie et confirme votre date"],["3","La date est bloquée — votre chantier est planifié"]].map(([n,t])=>(
                <div key={n} style={{display:"flex",gap:10,alignItems:"flex-start",marginBottom:8}}>
                  <span style={{background:"#F5A623",color:"#000",borderRadius:"50%",width:20,height:20,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:800,flexShrink:0}}>{n}</span>
                  <span style={{fontSize:13,color:"#555",lineHeight:1.4}}>{t}</span>
                </div>
              ))}
            </div>
            <button onClick={()=>{setStep(1);setSel(null);setForm({nom:"",entreprise:"",tel:"",email:"",devis:"",adresse:"",surface:"",desc:""});}}
              style={{background:"#1C1C1C",color:"#F5A623",border:"2px solid #F5A623",borderRadius:10,padding:"11px 26px",fontWeight:700,fontSize:14,cursor:"pointer",fontFamily:"'DM Sans',sans-serif"}}>
              Nouvelle demande
            </button>
          </div>
        )}
      </div>

      {/* Footer */}
      <div style={{background:"#1C1C1C",padding:"24px",marginTop:40}}>
        <div style={{maxWidth:960,margin:"0 auto",display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:14}}>
          <div>
            <div style={{fontFamily:"'Syne',sans-serif",fontSize:15,fontWeight:800,color:"#F5A623",letterSpacing:2}}>EUCLIDES & WILSON PAVAGE SÀRL</div>
            <div style={{fontSize:12,color:"#555",marginTop:3}}>Rue du Simplon 32C · 1020 Renens · ewpavage@gmail.com · TVA: CHE-366.870.772</div>
          </div>
          <div style={{fontSize:13,color:"#666"}}>+41 793 642 333</div>
        </div>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
// ADMIN VIEW
// ════════════════════════════════════════════════════════════════
function AdminView({ resas, setResas, blocked, setBlocked, goBack, deepId }) {
  const [pin,  setPin]    = useState("");
  const [auth, setAuth]   = useState(false);
  const [err,  setErr]    = useState(false);
  const [tab,  setTab]    = useState("resas");
  const [filter, setFilter] = useState("pending");

  const tryLogin = () => {
    if (pin === "1234") setAuth(true);
    else { setErr(true); setPin(""); setTimeout(()=>setErr(false),1500); }
  };

  const delResa    = id => setResas(p => p.filter(r => r.id !== id));
  const toggleBlock = key => {
    if (blocked.includes(key)) setBlocked(p => p.filter(d => d !== key));
    else setBlocked(p => [...p, key]);
  };

  // Confirmer = fixer dates + annuler conflits
  const confirmResa = (id, startKey, endKey) => {
    if (!startKey || !endKey) return;
    const keys   = rangeKeys(startKey, endKey);
    const startD = toDate(startKey), endD = toDate(endKey);
    setResas(p => p.map(r => {
      if (r.id === id) return { ...r, startKey, startFr:fmtFr(startD), endKey, endFr:fmtFr(endD), keys, nbJours:keys.length, statut:"confirmed" };
      // Annuler les demandes en attente qui se chevauchent
      if ((r.statut==="pending"||r.statut==="proposed") && (r.keys||[r.startKey]).some(k=>keys.includes(k)))
        return { ...r, statut:"cancelled", cancelReason:"Date attribuée à un autre client avec offre signée" };
      return r;
    }));
  };

  const cancelResa = id => setResas(p => p.map(r => r.id===id ? {...r, statut:"cancelled", cancelReason:"Refusé par Euclides"} : r));

  // Proposer une autre date
  const proposeDate = (id, newKey) => {
    const d = toDate(newKey);
    setResas(p => p.map(r => r.id===id ? {...r, statut:"proposed", proposedKey:newKey, proposedFr:fmtFr(d)} : r));
  };

  const counts = {
    pending:   resas.filter(r=>r.statut==="pending").length,
    confirmed: resas.filter(r=>r.statut==="confirmed").length,
    cancelled: resas.filter(r=>r.statut==="cancelled").length,
    proposed:  resas.filter(r=>r.statut==="proposed").length,
  };

  if (!auth) return (
    <div style={{minHeight:"100vh",background:"#0f0f0f",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:18}}>
      <div style={{fontFamily:"'Syne',sans-serif",fontSize:20,fontWeight:800,color:"#F5A623",letterSpacing:2}}>🔒 ADMIN EW-PAVAGE</div>
      {deepId && <div style={{fontSize:12,color:"#F5A623",background:"#F5A62322",border:"1px solid #F5A62344",borderRadius:8,padding:"6px 14px"}}>📋 Demande #{deepId} — Entrez votre PIN</div>}
      <div style={{background:"#1a1a1a",border:"1px solid #2e2e2e",borderRadius:14,padding:"28px 24px",width:270,textAlign:"center"}}>
        <div style={{fontSize:13,color:"#888",marginBottom:18}}>Code PIN Euclides</div>
        <div style={{display:"flex",justifyContent:"center",gap:10,marginBottom:22}}>
          {[0,1,2,3].map(i=><div key={i} style={{width:13,height:13,borderRadius:"50%",background:pin.length>i?(err?"#e05252":"#F5A623"):"#2e2e2e"}}/>)}
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:12}}>
          {[1,2,3,4,5,6,7,8,9,"⌫",0,"✓"].map((d,i)=>(
            <button key={i} onClick={()=>d==="⌫"?setPin(p=>p.slice(0,-1)):d==="✓"?tryLogin():pin.length<4&&setPin(p=>p+d)}
              style={{padding:"13px 6px",borderRadius:9,border:"none",cursor:"pointer",fontWeight:700,fontSize:17,background:d==="✓"?"#F5A623":"#242424",color:d==="✓"?"#000":"#f0ede8",fontFamily:"'DM Sans',sans-serif"}}>
              {d}
            </button>
          ))}
        </div>
        {err && <div style={{color:"#e05252",fontSize:13,fontWeight:600,marginBottom:8}}>❌ Code incorrect</div>}
        <button onClick={goBack} style={{marginTop:10,background:"none",border:"1px solid #2e2e2e",borderRadius:7,padding:"7px 14px",color:"#555",cursor:"pointer",fontFamily:"'DM Sans',sans-serif",fontSize:12}}>← Retour site</button>
      </div>
    </div>
  );

  const filtered = filter==="all" ? resas : resas.filter(r=>r.statut===filter);

  return (
    <div style={{minHeight:"100vh",background:"#0f0f0f",color:"#f0ede8",fontFamily:"'DM Sans',sans-serif"}}>
      {/* Topbar */}
      <div style={{background:"#1a1a1a",borderBottom:"2px solid #F5A623",padding:"0 1.5rem",height:56,display:"flex",alignItems:"center",justifyContent:"space-between",position:"sticky",top:0,zIndex:100}}>
        <div style={{fontFamily:"'Syne',sans-serif",fontSize:17,fontWeight:800,color:"#F5A623",letterSpacing:2}}>🏗 ADMIN EW-PAVAGE</div>
        <div style={{display:"flex",gap:6,alignItems:"center"}}>
          {[["resas","📋 Demandes"],["planning","📅 Planning"]].map(([t,lb])=>(
            <button key={t} onClick={()=>setTab(t)} style={{padding:"6px 13px",borderRadius:6,border:"none",cursor:"pointer",fontFamily:"'DM Sans',sans-serif",fontWeight:600,fontSize:13,background:tab===t?"#F5A623":"transparent",color:tab===t?"#000":"#888",position:"relative"}}>
              {lb}
              {t==="resas"&&counts.pending>0&&<span style={{position:"absolute",top:-4,right:-4,background:"#e05252",color:"#fff",borderRadius:"50%",width:16,height:16,fontSize:9,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center"}}>{counts.pending}</span>}
            </button>
          ))}
          <button onClick={goBack} style={{padding:"6px 13px",borderRadius:6,border:"1px solid #2e2e2e",cursor:"pointer",fontFamily:"'DM Sans',sans-serif",fontWeight:600,fontSize:12,background:"transparent",color:"#555",marginLeft:6}}>← Site client</button>
        </div>
      </div>

      <div style={{maxWidth:1100,margin:"0 auto",padding:"2rem 1.5rem"}}>

        {/* ── DEMANDES ── */}
        {tab==="resas"&&(
          <div>
            <div style={{fontFamily:"'Syne',sans-serif",fontSize:22,fontWeight:800,marginBottom:5}}>Demandes de réservation</div>

            {/* KPI */}
            <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,maxWidth:600,marginBottom:22}}>
              {[["⏳",counts.pending,"En attente","#F5A623"],["✓",counts.confirmed,"Confirmées","#4caf7d"],["📅",counts.proposed,"Autre date prop.","#6baed6"],["✕",counts.cancelled,"Annulées","#e05252"]].map(([ic,n,l,c])=>(
                <div key={l} style={{background:"#1a1a1a",border:`1px solid ${c}44`,borderRadius:10,padding:"10px",textAlign:"center",cursor:"pointer"}} onClick={()=>setFilter(l.toLowerCase().includes("attente")?"pending":l.toLowerCase().includes("confirm")?"confirmed":l.toLowerCase().includes("annul")?"cancelled":"proposed")}>
                  <div style={{fontFamily:"'Syne',sans-serif",fontSize:24,fontWeight:800,color:c}}>{n}</div>
                  <div style={{fontSize:10,color:"#666",marginTop:2}}>{l}</div>
                </div>
              ))}
            </div>

            {/* Filtres */}
            <div style={{display:"flex",gap:8,marginBottom:20,flexWrap:"wrap"}}>
              {[["all","Toutes"],["pending","⏳ En attente"],["confirmed","✓ Confirmées"],["proposed","📅 Autre date"],["cancelled","✕ Annulées"]].map(([v,lb])=>(
                <button key={v} onClick={()=>setFilter(v)} style={{padding:"6px 14px",borderRadius:20,border:`1px solid ${filter===v?"#F5A623":"#2e2e2e"}`,cursor:"pointer",fontFamily:"'DM Sans',sans-serif",fontWeight:600,fontSize:12,background:filter===v?"#F5A623":"transparent",color:filter===v?"#000":"#888"}}>
                  {lb}
                </button>
              ))}
            </div>

            {filtered.length===0&&(
              <div style={{background:"#1a1a1a",border:"1px solid #2e2e2e",borderRadius:12,padding:"36px",textAlign:"center",color:"#444"}}>
                Aucune demande {filter!=="all"?`avec ce statut`:""}
              </div>
            )}

            <div style={{display:"flex",flexDirection:"column",gap:14}}>
              {[...filtered].sort((a,b)=>a.startKey>b.startKey?1:-1).map(r=>(
                <ResaCard key={r.id} r={r} autoOpen={deepId && String(r.id)===deepId}
                  confirmResa={confirmResa} cancelResa={cancelResa} proposeDate={proposeDate} delResa={delResa}
                  freeDays={next30().filter(d=>!blocked.includes(fmtKey(d))&&!resas.filter(x=>x.statut==="confirmed"&&x.id!==r.id).flatMap(x=>x.keys||[x.startKey]).includes(fmtKey(d)))}
                />
              ))}
            </div>
          </div>
        )}

        {/* ── PLANNING ── */}
        {tab==="planning"&&(
          <div>
            <div style={{fontFamily:"'Syne',sans-serif",fontSize:22,fontWeight:800,marginBottom:5}}>Planning — 30 jours ouvrés</div>
            <div style={{color:"#888",fontSize:13,marginBottom:20}}>Cliquez sur une date libre pour la <strong style={{color:"#e05252"}}>bloquer manuellement</strong></div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(100px,1fr))",gap:9}}>
              {next30().map(d=>{
                const key  = fmtKey(d);
                const conf = resas.find(r=>r.statut==="confirmed"&&(r.keys||[]).includes(key));
                const pend = resas.find(r=>r.statut==="pending"&&(r.keys||[r.startKey]).includes(key));
                const prop = resas.find(r=>r.statut==="proposed"&&(r.keys||[r.startKey]).includes(key));
                const isBlk = blocked.includes(key);
                const status = conf?"confirmed":isBlk?"blocked":pend?"pending":prop?"proposed":"free";
                const colorMap = {confirmed:["#1a3a1a","#4caf7d"],blocked:["#3a1a1a","#e05252"],pending:["#2a2010","#F5A623"],proposed:["#1a2a3a","#6baed6"],free:["#1a1a1a","#2e2e2e"]};
                const [bg,bc] = colorMap[status];
                return (
                  <div key={key} onClick={()=>status!=="confirmed"&&status!=="pending"&&status!=="proposed"&&toggleBlock(key)}
                    style={{background:bg,border:`2px solid ${bc}`,borderRadius:10,padding:"11px 8px",textAlign:"center",cursor:status==="confirmed"||status==="pending"||status==="proposed"?"default":"pointer",userSelect:"none"}}>
                    <div style={{fontSize:9,fontWeight:700,color:"#555",textTransform:"uppercase",letterSpacing:1,marginBottom:3}}>{JOURS[d.getDay()]}</div>
                    <div style={{fontFamily:"'Syne',sans-serif",fontSize:20,fontWeight:800,color:bc==="#2e2e2e"?"#f0ede8":bc}}>{d.getDate()}</div>
                    <div style={{fontSize:9,color:"#555",marginTop:1}}>{MOIS[d.getMonth()].slice(0,3)}.</div>
                    <div style={{marginTop:5,fontSize:8,fontWeight:700,textTransform:"uppercase",color:bc==="#2e2e2e"?"#444":bc}}>
                      {status==="confirmed"?"✓ Confirmé":status==="blocked"?"✕ Bloqué":status==="pending"?"⏳ Attente":status==="proposed"?"📅 Proposé":"Libre"}
                    </div>
                    {(conf||pend||prop)&&<div style={{fontSize:8,color:bc,marginTop:2,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",padding:"0 2px"}}>{(conf||pend||prop).nom?.split(" ")[0]}</div>}
                  </div>
                );
              })}
            </div>
            <div style={{marginTop:20,display:"flex",gap:14,flexWrap:"wrap"}}>
              {[["#4caf7d","Confirmé"],["#F5A623","En attente"],["#6baed6","Autre date proposée"],["#e05252","Bloqué manuellement"],["#2e2e2e","Libre"]].map(([c,l])=>(
                <div key={l} style={{display:"flex",alignItems:"center",gap:6,fontSize:12}}>
                  <div style={{width:10,height:10,borderRadius:3,background:c}}/><span style={{color:"#666"}}>{l}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
// RESA CARD — Actions complètes : confirmer / refuser / proposer autre date
// ════════════════════════════════════════════════════════════════
function ResaCard({ r, autoOpen, confirmResa, cancelResa, proposeDate, delResa, freeDays }) {
  const [open,    setOpen]    = useState(!!autoOpen);
  const [startIn, setStartIn] = useState(r.startKey);
  const [endIn,   setEndIn]   = useState(r.endKey || "");
  const [propIn,  setPropIn]  = useState("");
  const [action,  setAction]  = useState(r.statut==="pending"||r.statut==="proposed" ? "decide" : r.statut==="confirmed"?"edit":"view");

  // Scroll to card if opened via deeplink
  useEffect(() => {
    if (autoOpen) {
      setTimeout(() => document.getElementById(`resa-${r.id}`)?.scrollIntoView({behavior:"smooth",block:"center"}), 300);
    }
  }, [autoOpen]);

  const st = ST[r.statut] || ST.pending;
  const canConfirm = startIn && endIn && endIn >= startIn;

  return (
    <div id={`resa-${r.id}`} style={{background:"#1a1a1a",border:`2px solid ${autoOpen?"#F5A623":st.border}`,borderRadius:12,overflow:"hidden",
      boxShadow: autoOpen?"0 0 0 3px #F5A62333":"none"}}>

      {/* Header — toujours visible */}
      <div onClick={()=>setOpen(o=>!o)} style={{padding:"16px 20px",cursor:"pointer",display:"flex",justifyContent:"space-between",alignItems:"center",gap:12}}>
        <div style={{flex:1,minWidth:0}}>
          <div style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap",marginBottom:4}}>
            <span style={{fontFamily:"'Syne',sans-serif",fontSize:15,fontWeight:800}}>{r.nom}</span>
            {r.entreprise&&<span style={{fontSize:12,color:"#666"}}>— {r.entreprise}</span>}
            <span style={{padding:"2px 9px",borderRadius:20,fontSize:11,fontWeight:700,background:st.bg,color:st.col,border:`1px solid ${st.border}`,flexShrink:0}}>{st.label}</span>
          </div>
          <div style={{display:"flex",gap:14,flexWrap:"wrap",fontSize:12}}>
            <span style={{color:"#F5A623",fontWeight:700}}>📅 {r.startFr}</span>
            {r.statut==="confirmed"&&r.endFr&&<span style={{color:"#4caf7d",fontWeight:700}}>→ {r.endFr} ({r.nbJours}j)</span>}
            {r.statut==="proposed"&&r.proposedFr&&<span style={{color:"#6baed6"}}>📅 Proposé : {r.proposedFr}</span>}
            <span style={{color:"#555"}}>📄 {r.devis}</span>
            <span style={{color:"#555"}}>📞 {r.tel}</span>
          </div>
          {r.cancelReason&&<div style={{fontSize:11,color:"#e05252",marginTop:3}}>Motif : {r.cancelReason}</div>}
        </div>
        <div style={{display:"flex",gap:6,alignItems:"center",flexShrink:0}}>
          <span style={{fontSize:11,color:"#444"}}>{r.ref}</span>
          <span style={{color:"#666",fontSize:16}}>{open?"▲":"▼"}</span>
        </div>
      </div>

      {/* Corps — dépliable */}
      {open&&(
        <div style={{borderTop:"1px solid #2e2e2e",padding:"16px 20px"}}>

          {/* Infos client */}
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:9,marginBottom:16}}>
            {[["📍 Adresse",r.adresse],["📞 Téléphone",r.tel],["✉️ Email",r.email||"—"],["📐 Surface",r.surface?r.surface+" m²":"—"],["📄 Devis",r.devis],["📅 Demandé le",new Date(r.createdAt).toLocaleDateString("fr-CH")]].map(([l,v])=>(
              <div key={l} style={{background:"#242424",borderRadius:7,padding:"8px 11px"}}>
                <div style={{fontSize:10,color:"#555",marginBottom:2}}>{l}</div>
                <div style={{fontSize:13,fontWeight:600}}>{v}</div>
              </div>
            ))}
            {r.desc&&(
              <div style={{gridColumn:"1/-1",background:"#242424",borderRadius:7,padding:"8px 11px"}}>
                <div style={{fontSize:10,color:"#555",marginBottom:2}}>📋 Description</div>
                <div style={{fontSize:13}}>{r.desc}</div>
              </div>
            )}
          </div>

          {/* Actions */}
          {(r.statut==="pending"||r.statut==="proposed")&&action==="decide"&&(
            <div style={{background:"#2a1e0e",border:"1px solid #F5A62344",borderRadius:9,padding:"14px 16px",marginBottom:12}}>
              <div style={{fontSize:12,fontWeight:700,color:"#F5A623",marginBottom:14}}>⚡ Action requise — Offre {r.devis} reçue et signée ?</div>

              {/* Dates */}
              <div style={{display:"flex",gap:14,alignItems:"flex-end",flexWrap:"wrap",marginBottom:14}}>
                <div>
                  <label style={{display:"block",fontSize:11,fontWeight:700,color:"#888",textTransform:"uppercase",letterSpacing:0.5,marginBottom:5}}>Début</label>
                  <input type="date" value={startIn} onChange={e=>setStartIn(e.target.value)}
                    style={{padding:"9px 12px",border:"2px solid #F5A623",borderRadius:8,background:"#1a1a1a",color:"#f0ede8",fontFamily:"'DM Sans',sans-serif",fontSize:14}}/>
                </div>
                <div style={{color:"#555",fontSize:18,paddingBottom:8}}>→</div>
                <div>
                  <label style={{display:"block",fontSize:11,fontWeight:700,color:"#888",textTransform:"uppercase",letterSpacing:0.5,marginBottom:5}}>Fin</label>
                  <input type="date" value={endIn} min={startIn} onChange={e=>setEndIn(e.target.value)}
                    style={{padding:"9px 12px",border:"2px solid #4caf7d",borderRadius:8,background:"#1a1a1a",color:"#f0ede8",fontFamily:"'DM Sans',sans-serif",fontSize:14}}/>
                </div>
                {canConfirm&&<div style={{fontSize:12,color:"#888",paddingBottom:10}}>= <strong style={{color:"#f0ede8"}}>{rangeKeys(startIn,endIn).length}</strong> j.</div>}
              </div>

              {/* Boutons décision */}
              <div style={{display:"flex",gap:10,flexWrap:"wrap",marginBottom:10}}>
                <button onClick={()=>confirmResa(r.id,startIn,endIn)} disabled={!canConfirm}
                  style={{background:canConfirm?"#4caf7d":"#333",color:canConfirm?"#fff":"#555",border:"none",borderRadius:8,padding:"10px 20px",fontFamily:"'DM Sans',sans-serif",fontWeight:700,fontSize:13,cursor:canConfirm?"pointer":"not-allowed",flex:1}}>
                  ✓ Confirmer & bloquer les dates
                </button>
                <button onClick={()=>setAction("propose")}
                  style={{background:"#6baed622",color:"#6baed6",border:"1px solid #6baed644",borderRadius:8,padding:"10px 16px",fontFamily:"'DM Sans',sans-serif",fontWeight:600,fontSize:13,cursor:"pointer"}}>
                  📅 Proposer autre date
                </button>
                <button onClick={()=>cancelResa(r.id)}
                  style={{background:"#e0525218",color:"#e05252",border:"1px solid #e0525244",borderRadius:8,padding:"10px 16px",fontFamily:"'DM Sans',sans-serif",fontWeight:600,fontSize:13,cursor:"pointer"}}>
                  ✕ Refuser
                </button>
              </div>
              <div style={{fontSize:11,color:"#888",fontStyle:"italic"}}>
                ⚠ En confirmant, les autres demandes en attente sur ces dates seront automatiquement annulées.
              </div>
            </div>
          )}

          {/* Proposer autre date */}
          {action==="propose"&&(
            <div style={{background:"#1a2a3a",border:"1px solid #6baed644",borderRadius:9,padding:"14px 16px",marginBottom:12}}>
              <div style={{fontSize:12,fontWeight:700,color:"#6baed6",marginBottom:12}}>📅 Proposer une autre date au client</div>
              <div style={{display:"flex",gap:12,alignItems:"flex-end",flexWrap:"wrap",marginBottom:12}}>
                <div>
                  <label style={{display:"block",fontSize:11,fontWeight:700,color:"#888",textTransform:"uppercase",letterSpacing:0.5,marginBottom:5}}>Date proposée</label>
                  <input type="date" value={propIn} onChange={e=>setPropIn(e.target.value)}
                    style={{padding:"9px 12px",border:"2px solid #6baed6",borderRadius:8,background:"#1a1a1a",color:"#f0ede8",fontFamily:"'DM Sans',sans-serif",fontSize:14}}/>
                </div>
                <button onClick={()=>{proposeDate(r.id,propIn);setAction("decide");}} disabled={!propIn}
                  style={{background:propIn?"#6baed6":"#333",color:propIn?"#000":"#555",border:"none",borderRadius:8,padding:"9px 18px",fontFamily:"'DM Sans',sans-serif",fontWeight:700,fontSize:13,cursor:propIn?"pointer":"not-allowed",marginBottom:1}}>
                  ✓ Proposer cette date
                </button>
                <button onClick={()=>setAction("decide")} style={{background:"transparent",color:"#666",border:"1px solid #2e2e2e",borderRadius:8,padding:"9px 14px",fontFamily:"'DM Sans',sans-serif",fontSize:12,cursor:"pointer",marginBottom:1}}>
                  Annuler
                </button>
              </div>
            </div>
          )}

          {/* Modifier dates (confirmation déjà faite) */}
          {r.statut==="confirmed"&&action==="edit"&&(
            <div style={{background:"#1e2a1e",border:"1px solid #4caf7d44",borderRadius:9,padding:"14px 16px",marginBottom:12}}>
              <div style={{fontSize:12,fontWeight:700,color:"#4caf7d",marginBottom:12}}>✏️ Modifier la période</div>
              <div style={{display:"flex",gap:14,alignItems:"flex-end",flexWrap:"wrap",marginBottom:12}}>
                <div>
                  <label style={{display:"block",fontSize:11,fontWeight:700,color:"#888",textTransform:"uppercase",letterSpacing:0.5,marginBottom:5}}>Début</label>
                  <input type="date" value={startIn} onChange={e=>setStartIn(e.target.value)}
                    style={{padding:"9px 12px",border:"2px solid #F5A623",borderRadius:8,background:"#1a1a1a",color:"#f0ede8",fontFamily:"'DM Sans',sans-serif",fontSize:14}}/>
                </div>
                <div style={{color:"#555",fontSize:18,paddingBottom:8}}>→</div>
                <div>
                  <label style={{display:"block",fontSize:11,fontWeight:700,color:"#888",textTransform:"uppercase",letterSpacing:0.5,marginBottom:5}}>Fin</label>
                  <input type="date" value={endIn} min={startIn} onChange={e=>setEndIn(e.target.value)}
                    style={{padding:"9px 12px",border:"2px solid #4caf7d",borderRadius:8,background:"#1a1a1a",color:"#f0ede8",fontFamily:"'DM Sans',sans-serif",fontSize:14}}/>
                </div>
                {canConfirm&&<div style={{fontSize:12,color:"#888",paddingBottom:10}}>= <strong style={{color:"#f0ede8"}}>{rangeKeys(startIn,endIn).length}</strong> j.</div>}
              </div>
              <div style={{display:"flex",gap:10}}>
                <button onClick={()=>confirmResa(r.id,startIn,endIn)} disabled={!canConfirm}
                  style={{background:canConfirm?"#4caf7d":"#333",color:canConfirm?"#fff":"#555",border:"none",borderRadius:8,padding:"9px 20px",fontFamily:"'DM Sans',sans-serif",fontWeight:700,fontSize:13,cursor:canConfirm?"pointer":"not-allowed"}}>
                  ✓ Mettre à jour
                </button>
                <button onClick={()=>setAction("view")} style={{background:"transparent",color:"#666",border:"1px solid #2e2e2e",borderRadius:8,padding:"9px 14px",fontFamily:"'DM Sans',sans-serif",fontSize:12,cursor:"pointer"}}>
                  Annuler
                </button>
              </div>
            </div>
          )}

          {/* Boutons bas de carte */}
          <div style={{display:"flex",gap:8,justifyContent:"flex-end",marginTop:8}}>
            {r.statut==="confirmed"&&action==="view"&&(
              <button onClick={()=>setAction("edit")} style={{padding:"6px 12px",borderRadius:6,border:"1px solid #2e2e2e",cursor:"pointer",background:"transparent",color:"#888",fontSize:12,fontFamily:"'DM Sans',sans-serif"}}>✏️ Modifier dates</button>
            )}
            <button onClick={()=>delResa(r.id)} style={{padding:"6px 12px",borderRadius:6,border:"1px solid #e0525244",cursor:"pointer",background:"#e0525218",color:"#e05252",fontSize:12,fontFamily:"'DM Sans',sans-serif"}}>Supprimer</button>
          </div>
        </div>
      )}
    </div>
  );
}
