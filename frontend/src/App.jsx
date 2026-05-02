import { useState, useEffect, useRef } from "react";
import * as api from "./api.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const fmt = (iso) => new Date(iso).toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric" });

export default function App() {
  const [me, setMe] = useState(() => { try { return JSON.parse(localStorage.getItem("hs_utente")); } catch { return null; } });
  const [page, setPage] = useState("home");
  const [scuoleList, setScuoleList] = useState([]);
  const [scuolaSelezionata, setScuolaSelezionata] = useState(null);
  const [argomenti, setArgomenti] = useState([]);
  const [post, setPost] = useState([]);
  const [fArgomento, setFArgomento] = useState("");
  const [postLoad, setPostLoad] = useState(false);
  const [commentiAperti, setCommentiAperti] = useState({});
  const [nuovoCommento, setNuovoCommento] = useState({});
  const [commentoLoad, setCommentoLoad] = useState({});
  const [mReg, setMReg] = useState(false);
  const [mLogin, setMLogin] = useState(false);
  const [mPost, setMPost] = useState(false);
  const [mProfilo, setMProfilo] = useState(false);
  const [mContatto, setMContatto] = useState(false);
  const [mRecupero, setMRecupero] = useState(false);
  const [mRichiediScuola, setMRichiediScuola] = useState(false);
  const [mSetupRef, setMSetupRef] = useState(null);
  const [mVerificaEmail, setMVerificaEmail] = useState(null);
  const [mVerificaMsg, setMVerificaMsg] = useState("");
  const [mReset, setMReset] = useState(null);
  const [regStep, setRegStep] = useState(1);
  const [reg, setReg] = useState({ nome: "", email: "", password: "", scuola_id: "", ruolo: "studente", mostra_nome: true, pseudonimo: "" });
  const [regLoad, setRegLoad] = useState(false);
  const [regErr, setRegErr] = useState("");
  const [regScuolaSearch, setRegScuolaSearch] = useState("");
  const [log, setLog] = useState({ email: "", password: "" });
  const [logLoad, setLogLoad] = useState(false);
  const [logErr, setLogErr] = useState("");
  const [logErrVerifica, setLogErrVerifica] = useState(false);
  const [newPost, setNewPost] = useState({ argomento_id: "", titolo: "", testo: "" });
  const [postSubmitLoad, setPostSubmitLoad] = useState(false);
  const [postRifiutato, setPostRifiutato] = useState(null);
  const [contatto, setContatto] = useState({ nome: "", email: "", messaggio: "" });
  const [contattoStep, setContattoStep] = useState("form");
  const [contattoOtp, setContattoOtp] = useState("");
  const [contattoLoad, setContattoLoad] = useState(false);
  const [recuperoEmail, setRecuperoEmail] = useState("");
  const [recuperoStep, setRecuperoStep] = useState("form");
  const [recuperoLoad, setRecuperoLoad] = useState(false);
  const [resetPwd, setResetPwd] = useState("");
  const [resetLoad, setResetLoad] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const [profiloPrivacy, setProfiloPrivacy] = useState({ mostra_nome: true, pseudonimo: "" });
  const [profiloLoad, setProfiloLoad] = useState(false);
  const [richiesta, setRichiesta] = useState({ nome: "", tipo: "liceo", citta: "", provincia: "", indirizzo: "", codice_meccanografico: "", richiedente_nome: "", richiedente_email: "", richiedente_ruolo: "docente", motivazione: "" });
  const [richiestaLoad, setRichiestaLoad] = useState(false);
  const [richiestaOk, setRichiestaOk] = useState(false);
  const [setupRef, setSetupRef] = useState({ nome: "", email: "", password: "", mostra_nome: true, pseudonimo: "" });
  const [setupRefLoad, setSetupRefLoad] = useState(false);
  const [adminTab, setAdminTab] = useState("stats");
  const [adminStats, setAdminStats] = useState(null);
  const [adminScuole, setAdminScuole] = useState([]);
  const [adminFiltroScuole, setAdminFiltroScuole] = useState("in_attesa");
  const [adminUtenti, setAdminUtenti] = useState([]);
  const [adminPost, setAdminPost] = useState([]);
  const [adminCommenti, setAdminCommenti] = useState([]);
  const [adminVisite, setAdminVisite] = useState(null);
  const [adminRifiutaMotivo, setAdminRifiutaMotivo] = useState({});
  const [refTab, setRefTab] = useState("stats");
  const [refStats, setRefStats] = useState(null);
  const [refUtenti, setRefUtenti] = useState([]);
  const [refPost, setRefPost] = useState([]);
  const [refCommenti, setRefCommenti] = useState([]);
  const [refArgomenti, setRefArgomenti] = useState([]);
  const [nuovoArgomento, setNuovoArgomento] = useState({ nome: "", emoji: "📝", colore: "#3b82f6" });
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  function toast2(msg, type = "ok") {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ msg, type });
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  }

  function salvaLogin({ token, utente }) {
    localStorage.setItem("hs_token", token);
    localStorage.setItem("hs_utente", JSON.stringify(utente));
    setMe(utente);
  }

  function logout() {
    localStorage.removeItem("hs_token");
    localStorage.removeItem("hs_utente");
    setMe(null);
    setPage("home");
    setScuolaSelezionata(null);
  }

  function chiudiContatto() {
    setMContatto(false);
    setContattoStep("form");
    setContatto({ nome: "", email: "", messaggio: "" });
    setContattoOtp("");
  }

  useEffect(() => {
    api.getScuole().then(setScuoleList).catch(() => {});
    const path = window.location.pathname;
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");
    if (path === "/verifica-email" && token) {
      setMVerificaEmail("loading");
      window.history.replaceState({}, "", "/");
      api.verificaEmail(token)
        .then(res => { salvaLogin(res); setMVerificaEmail("ok"); setMVerificaMsg(res.utente.nome); })
        .catch(err => { setMVerificaEmail("err"); setMVerificaMsg(err.message || "Link non valido o già utilizzato"); });
    } else if (path === "/setup-referente" && token) {
      window.history.replaceState({}, "", "/");
      api.setupReferente(token)
        .then(res => setMSetupRef({ scuola: res.scuola, token }))
        .catch(err => { setMVerificaEmail("err"); setMVerificaMsg(err.message || "Link non valido o scaduto"); });
    } else if (path === "/reset-password" && token) {
      window.history.replaceState({}, "", "/");
      api.verificaToken(token)
        .then(() => setMReset(token))
        .catch(() => { setMVerificaEmail("err"); setMVerificaMsg("Link di recupero non valido o scaduto."); });
    }
    let sid = sessionStorage.getItem("hs_sid");
    if (!sid) { sid = crypto.randomUUID(); sessionStorage.setItem("hs_sid", sid); }
    api.registraVisita(sid).catch(() => {});
  }, []);

  useEffect(() => {
    if (!scuolaSelezionata) return;
    setArgomenti([]); setPost([]); setFArgomento("");
    Promise.all([api.getArgomenti(scuolaSelezionata.id), api.getPost(scuolaSelezionata.id)])
      .then(([arg, p]) => { setArgomenti(arg); setPost(p); }).catch(() => {});
  }, [scuolaSelezionata]);

  useEffect(() => {
    if (!scuolaSelezionata) return;
    setPostLoad(true);
    api.getPost(scuolaSelezionata.id, fArgomento).then(setPost).catch(() => {}).finally(() => setPostLoad(false));
  }, [fArgomento]);

  useEffect(() => {
    if (me?.scuola_id && !scuolaSelezionata && scuoleList.length > 0) {
      const s = scuoleList.find(s => s.id === me.scuola_id);
      if (s) setScuolaSelezionata(s);
    }
  }, [me, scuoleList]);

  useEffect(() => {
    if (me) setProfiloPrivacy({ mostra_nome: me.mostra_nome ?? true, pseudonimo: me.pseudonimo ?? "" });
  }, [me]);

  useEffect(() => {
    if (page === "admin" && me?.is_admin) loadAdminTab("stats");
    if (page === "referente" && me?.ruolo === "referente") loadRefTab("stats");
  }, [page]);

  async function doRegistra() {
    setRegErr("");
    if (!reg.nome.trim()) return setRegErr("Inserisci il tuo nome");
    if (!EMAIL_RE.test(reg.email)) return setRegErr("Email non valida");
    if (reg.password.length < 8) return setRegErr("Password di almeno 8 caratteri");
    if (!reg.scuola_id) return setRegErr("Seleziona la tua scuola");
    if (!reg.mostra_nome && reg.pseudonimo.trim().length < 2) return setRegErr("Pseudonimo di almeno 2 caratteri");
    setRegLoad(true);
    try { await api.registra(reg); setRegStep("verifica"); }
    catch (err) { setRegErr(err.message); }
    setRegLoad(false);
  }

  async function doLogin() {
    setLogErr(""); setLogErrVerifica(false); setLogLoad(true);
    try {
      const res = await api.login(log);
      salvaLogin(res); setMLogin(false); setLog({ email: "", password: "" });
    } catch (err) {
      setLogErr(err.message);
      if (err.message.toLowerCase().includes("verif")) setLogErrVerifica(true);
    }
    setLogLoad(false);
  }

  async function doCreaPost() {
    setPostRifiutato(null);
    if (!newPost.argomento_id) return toast2("Seleziona un argomento", "err");
    if (newPost.titolo.trim().length < 5) return toast2("Titolo troppo breve (min 5 caratteri)", "err");
    if (newPost.testo.trim().length < 30) return toast2("Testo troppo breve (min 30 caratteri)", "err");
    setPostSubmitLoad(true);
    try {
      const p = await api.creaPost(newPost);
      setPost(prev => [p, ...prev]);
      setMPost(false); setNewPost({ argomento_id: "", titolo: "", testo: "" });
      toast2("Post pubblicato!");
    } catch (err) {
      try { const d = JSON.parse(err.message); if (d.rifiutato) setPostRifiutato(d.motivazione); else toast2(err.message, "err"); }
      catch { toast2(err.message, "err"); }
    }
    setPostSubmitLoad(false);
  }

  async function doVota(post_id) {
    if (!me) { setMLogin(true); return; }
    try {
      const res = await api.votaPost(post_id);
      setPost(prev => prev.map(p => p.id === post_id ? { ...p, voti: p.voti + (res.voto ? 1 : -1) } : p));
    } catch (err) { toast2(err.message, "err"); }
  }

  async function toggleCommenti(post_id) {
    if (commentiAperti[post_id]) { setCommentiAperti(prev => { const n = { ...prev }; delete n[post_id]; return n; }); return; }
    setCommentiAperti(prev => ({ ...prev, [post_id]: "loading" }));
    try { const c = await api.getCommenti(post_id); setCommentiAperti(prev => ({ ...prev, [post_id]: c })); }
    catch { setCommentiAperti(prev => { const n = { ...prev }; delete n[post_id]; return n; }); }
  }

  async function doCommento(post_id) {
    const testo = nuovoCommento[post_id] || "";
    if (testo.trim().length < 10) return toast2("Commento troppo breve (min 10 caratteri)", "err");
    setCommentoLoad(prev => ({ ...prev, [post_id]: true }));
    try {
      const c = await api.creaCommento(post_id, testo.trim());
      setCommentiAperti(prev => ({ ...prev, [post_id]: [...(Array.isArray(prev[post_id]) ? prev[post_id] : []), c] }));
      setNuovoCommento(prev => ({ ...prev, [post_id]: "" }));
    } catch (err) { toast2(err.message, "err"); }
    setCommentoLoad(prev => ({ ...prev, [post_id]: false }));
  }

  async function doEliminaPost(id) {
    if (!confirm("Eliminare questo post?")) return;
    try { await api.eliminaPost(id); setPost(prev => prev.filter(p => p.id !== id)); toast2("Post eliminato"); }
    catch (err) { toast2(err.message, "err"); }
  }

  async function doEliminaCommento(post_id, commento_id) {
    try {
      await api.eliminaCommento(commento_id);
      setCommentiAperti(prev => ({ ...prev, [post_id]: prev[post_id].filter(c => c.id !== commento_id) }));
    } catch (err) { toast2(err.message, "err"); }
  }

  async function inviaContattoForm() {
    if (contatto.messaggio.trim().length < 10) return toast2("Messaggio troppo breve", "err");
    if (me) {
      setContattoLoad(true);
      try { await api.inviaContatto({ messaggio: contatto.messaggio.trim() }); setContattoStep("inviato"); }
      catch (err) { toast2(err.message, "err"); }
      setContattoLoad(false); return;
    }
    if (!contatto.nome.trim()) return toast2("Inserisci il tuo nome", "err");
    if (!EMAIL_RE.test(contatto.email.trim())) return toast2("Inserisci un'email valida", "err");
    setContattoLoad(true);
    try { await api.inviaOtpContatto(contatto.email.trim()); setContattoStep("otp"); }
    catch (err) { toast2(err.message, "err"); }
    setContattoLoad(false);
  }

  async function confermaSendContatto() {
    if (contattoOtp.trim().length !== 6) return toast2("Il codice deve essere di 6 cifre", "err");
    setContattoLoad(true);
    try {
      await api.inviaContatto({ nome: contatto.nome.trim(), email: contatto.email.trim(), messaggio: contatto.messaggio.trim(), otp: contattoOtp.trim() });
      setContattoStep("inviato");
    } catch (err) { toast2(err.message, "err"); }
    setContattoLoad(false);
  }

  async function doRecupero() {
    if (!EMAIL_RE.test(recuperoEmail)) return toast2("Email non valida", "err");
    setRecuperoLoad(true);
    try { await api.recuperaPassword(recuperoEmail); setRecuperoStep("inviato"); }
    catch (err) { toast2(err.message, "err"); }
    setRecuperoLoad(false);
  }

  async function doReset() {
    if (resetPwd.length < 8) return toast2("Password di almeno 8 caratteri", "err");
    setResetLoad(true);
    try { await api.resetPassword({ token: mReset, nuova_password: resetPwd }); setResetDone(true); }
    catch (err) { toast2(err.message, "err"); }
    setResetLoad(false);
  }

  async function doPrivacy() {
    setProfiloLoad(true);
    try { const res = await api.aggiornaPrivacy(profiloPrivacy); salvaLogin(res); toast2("Impostazioni salvate"); }
    catch (err) { toast2(err.message, "err"); }
    setProfiloLoad(false);
  }

  async function doRichiediScuola() {
    setRichiestaLoad(true);
    try { await api.richiediScuola(richiesta); setRichiestaOk(true); }
    catch (err) { toast2(err.message, "err"); }
    setRichiestaLoad(false);
  }

  async function doSetupReferente() {
    if (!setupRef.nome.trim()) return toast2("Inserisci il tuo nome", "err");
    if (!EMAIL_RE.test(setupRef.email)) return toast2("Email non valida", "err");
    if (setupRef.password.length < 8) return toast2("Password di almeno 8 caratteri", "err");
    setSetupRefLoad(true);
    try {
      const res = await api.completaReferente({ ...setupRef, token: mSetupRef.token });
      salvaLogin(res); setMSetupRef(null); setPage("referente");
      toast2("Account creato! Benvenuto nel pannello referente.");
    } catch (err) { toast2(err.message, "err"); }
    setSetupRefLoad(false);
  }

  async function loadAdminTab(tab) {
    setAdminTab(tab);
    try {
      if (tab === "stats") setAdminStats(await api.getAdminStats());
      if (tab === "scuole") setAdminScuole(await api.getAdminScuole(adminFiltroScuole));
      if (tab === "utenti") setAdminUtenti(await api.getAdminUtenti());
      if (tab === "post") setAdminPost(await api.getAdminPost());
      if (tab === "commenti") setAdminCommenti(await api.getAdminCommenti());
      if (tab === "visite") setAdminVisite(await api.getAdminVisite());
    } catch (err) { toast2(err.message, "err"); }
  }

  async function doApprovaScuola(id) {
    try {
      await api.approvaScuola(id);
      setAdminScuole(prev => prev.map(s => s.id === id ? { ...s, stato: "approvata" } : s));
      toast2("Scuola approvata! Email inviata al referente.");
    } catch (err) { toast2(err.message, "err"); }
  }

  async function doRifiutaScuola(id) {
    try {
      await api.rifiutaScuola(id, adminRifiutaMotivo[id] || "");
      setAdminScuole(prev => prev.map(s => s.id === id ? { ...s, stato: "rifiutata" } : s));
      toast2("Scuola rifiutata");
    } catch (err) { toast2(err.message, "err"); }
  }

  async function loadRefTab(tab) {
    setRefTab(tab);
    try {
      if (tab === "stats") setRefStats(await api.getRefStats());
      if (tab === "utenti") setRefUtenti(await api.getRefUtenti());
      if (tab === "post") setRefPost(await api.getRefPost());
      if (tab === "commenti") setRefCommenti(await api.getRefCommenti());
      if (tab === "argomenti") setRefArgomenti(await api.getRefArgomenti());
    } catch (err) { toast2(err.message, "err"); }
  }

  const scuoleFiltrate = scuoleList.filter(s =>
    regScuolaSearch === "" || s.nome.toLowerCase().includes(regScuolaSearch.toLowerCase()) || s.citta.toLowerCase().includes(regScuolaSearch.toLowerCase())
  );
  const scuolaReg = scuoleList.find(s => s.id === reg.scuola_id);

  const css = `
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --bg: #f0f4f8; --surface: #ffffff; --surface2: #f8fafc;
      --border: #e2e8f0; --border-hi: #cbd5e1;
      --text: #111827; --muted: #6b7280; --dim: #9ca3af;
      --accent: #1a56db; --accent-light: #eff6ff; --accent-border: #bfdbfe;
      --green: #059669; --red: #dc2626; --yellow: #d97706;
    }
    body { background: var(--bg); color: var(--text); font-family: system-ui, -apple-system, sans-serif; min-height: 100vh; }
    .btn { border: none; border-radius: 8px; cursor: pointer; font-family: inherit; font-size: 14px; padding: 8px 16px; transition: opacity .15s; }
    .btn:hover { opacity: .85; } .btn:disabled { opacity: .5; cursor: not-allowed; }
    .inp { width: 100%; padding: 10px 12px; border: 1px solid var(--border); border-radius: 8px; font-family: inherit; font-size: 14px; background: var(--surface); color: var(--text); outline: none; transition: border-color .15s; }
    .inp:focus { border-color: var(--accent); }
    .lbl { display: block; font-size: 12px; font-weight: 600; color: var(--muted); margin-bottom: 6px; text-transform: uppercase; letter-spacing: .5px; }
    .card { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 20px; }
    .overlay { position: fixed; inset: 0; background: rgba(0,0,0,.4); z-index: 100; display: flex; align-items: center; justify-content: center; padding: 16px; }
    .modal { background: var(--surface); border-radius: 16px; width: 100%; max-width: 480px; max-height: 90vh; overflow-y: auto; padding: 28px; }
    .tag { display: inline-flex; align-items: center; gap: 4px; padding: 3px 10px; border-radius: 20px; font-size: 12px; font-weight: 600; }
    select.inp { appearance: none; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 12px center; padding-right: 32px; }
    .tab-bar { display: flex; gap: 4px; background: var(--surface2); border: 1px solid var(--border); border-radius: 10px; padding: 4px; }
    .tab { padding: 7px 14px; border-radius: 7px; border: none; background: none; font-family: inherit; font-size: 13px; font-weight: 600; cursor: pointer; color: var(--muted); transition: all .15s; }
    .tab.active { background: var(--surface); color: var(--accent); box-shadow: 0 1px 3px rgba(0,0,0,.1); }
  `;

  return (
    <>
      <style>{css}</style>

      {toast && (
        <div style={{ position: "fixed", bottom: 24, left: "50%", transform: "translateX(-50%)", zIndex: 9999, background: toast.type === "err" ? "#dc2626" : "#059669", color: "#fff", padding: "12px 22px", borderRadius: 10, fontWeight: 600, fontSize: 14, boxShadow: "0 4px 16px rgba(0,0,0,.2)", maxWidth: "90vw", textAlign: "center" }}>
          {toast.msg}
        </div>
      )}

      {/* EMAIL VERIFICA / ERRORI LINK */}
      {mVerificaEmail && (
        <div className="overlay">
          <div className="modal" style={{ textAlign: "center" }}>
            {mVerificaEmail === "loading" && <><div style={{ fontSize: 48, marginBottom: 16 }}>⏳</div><p style={{ color: "var(--muted)" }}>Verifica in corso…</p></>}
            {mVerificaEmail === "ok" && <>
              <div style={{ fontSize: 52, marginBottom: 16 }}>🎉</div>
              <h3 style={{ fontSize: 22, marginBottom: 8 }}>Email verificata!</h3>
              <p style={{ color: "var(--muted)", marginBottom: 24 }}>Benvenuto/a <strong>{mVerificaMsg}</strong>!</p>
              <button className="btn" style={{ background: "var(--accent)", color: "#fff", padding: "11px 28px", fontWeight: 700 }} onClick={() => setMVerificaEmail(null)}>Inizia →</button>
            </>}
            {mVerificaEmail === "err" && <>
              <div style={{ fontSize: 48, marginBottom: 16 }}>❌</div>
              <h3 style={{ fontSize: 20, marginBottom: 8 }}>Link non valido</h3>
              <p style={{ color: "var(--muted)", marginBottom: 24 }}>{mVerificaMsg}</p>
              <button className="btn" style={{ background: "var(--accent)", color: "#fff", padding: "11px 28px", fontWeight: 700 }} onClick={() => setMVerificaEmail(null)}>Chiudi</button>
            </>}
          </div>
        </div>
      )}

      {/* SETUP REFERENTE */}
      {mSetupRef && (
        <div className="overlay">
          <div className="modal">
            <h2 style={{ fontSize: 20, marginBottom: 4 }}>🏫 Configura il tuo account</h2>
            <p style={{ color: "var(--muted)", fontSize: 14, marginBottom: 24 }}>Stai diventando il referente di <strong>{mSetupRef.scuola.nome}</strong></p>
            <div style={{ marginBottom: 14 }}><label className="lbl">Nome completo</label><input className="inp" value={setupRef.nome} onChange={e => setSetupRef(p => ({ ...p, nome: e.target.value }))} /></div>
            <div style={{ marginBottom: 14 }}><label className="lbl">Email</label><input className="inp" type="email" value={setupRef.email} onChange={e => setSetupRef(p => ({ ...p, email: e.target.value }))} /></div>
            <div style={{ marginBottom: 20 }}><label className="lbl">Password (min 8 caratteri)</label><input className="inp" type="password" value={setupRef.password} onChange={e => setSetupRef(p => ({ ...p, password: e.target.value }))} /></div>
            <div style={{ marginBottom: 20, padding: "12px 14px", background: "var(--surface2)", borderRadius: 8, border: "1px solid var(--border)" }}>
              <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", fontSize: 14 }}>
                <input type="checkbox" checked={!setupRef.mostra_nome} onChange={e => setSetupRef(p => ({ ...p, mostra_nome: !e.target.checked }))} />
                Usa uno pseudonimo invece del nome reale
              </label>
              {!setupRef.mostra_nome && <input className="inp" placeholder="Il tuo pseudonimo" value={setupRef.pseudonimo} onChange={e => setSetupRef(p => ({ ...p, pseudonimo: e.target.value }))} style={{ marginTop: 10 }} />}
            </div>
            <button className="btn" style={{ background: "var(--accent)", color: "#fff", width: "100%", padding: "13px", fontWeight: 700, fontSize: 15 }} onClick={doSetupReferente} disabled={setupRefLoad}>
              {setupRefLoad ? "⏳ Creazione account…" : "🚀 Crea il mio account"}
            </button>
          </div>
        </div>
      )}

      {/* PASSWORD RESET */}
      {mReset && (
        <div className="overlay">
          <div className="modal">
            <h2 style={{ fontSize: 20, marginBottom: 20 }}>🔑 Nuova password</h2>
            {resetDone ? (
              <div style={{ textAlign: "center", padding: "16px 0" }}>
                <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
                <p style={{ marginBottom: 20, color: "var(--muted)" }}>Password aggiornata!</p>
                <button className="btn" style={{ background: "var(--accent)", color: "#fff", padding: "11px 24px", fontWeight: 700 }} onClick={() => { setMReset(null); setMLogin(true); }}>Vai al login</button>
              </div>
            ) : (
              <>
                <div style={{ marginBottom: 20 }}><label className="lbl">Nuova password</label><input className="inp" type="password" placeholder="Minimo 8 caratteri" value={resetPwd} onChange={e => setResetPwd(e.target.value)} /></div>
                <button className="btn" style={{ background: "var(--accent)", color: "#fff", width: "100%", padding: "13px", fontWeight: 700 }} onClick={doReset} disabled={resetLoad}>{resetLoad ? "⏳ Salvataggio…" : "Salva password"}</button>
              </>
            )}
          </div>
        </div>
      )}

      {/* NAVBAR */}
      <nav style={{ background: "var(--surface)", borderBottom: "1px solid var(--border)", position: "sticky", top: 0, zIndex: 50 }}>
        <div style={{ maxWidth: 900, margin: "0 auto", padding: "0 16px", height: 58, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <button style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }} onClick={() => setPage("home")}>
            <span style={{ fontSize: 22 }}>🏫</span>
            <span style={{ fontWeight: 800, fontSize: 18, color: "var(--accent)" }}>Happy School</span>
          </button>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {me?.is_admin && <button className="btn" style={{ background: page === "admin" ? "var(--accent)" : "var(--surface2)", color: page === "admin" ? "#fff" : "var(--text)", border: "1px solid var(--border)", fontSize: 13 }} onClick={() => setPage("admin")}>Admin</button>}
            {me?.ruolo === "referente" && <button className="btn" style={{ background: page === "referente" ? "var(--accent)" : "var(--surface2)", color: page === "referente" ? "#fff" : "var(--text)", border: "1px solid var(--border)", fontSize: 13 }} onClick={() => setPage("referente")}>Referente</button>}
            {me ? <>
              <button className="btn" style={{ background: "var(--surface2)", border: "1px solid var(--border)", fontSize: 13 }} onClick={() => setMProfilo(true)}>👤 {me.mostra_nome ? me.nome.split(" ")[0] : me.pseudonimo}</button>
              <button className="btn" style={{ background: "var(--surface2)", border: "1px solid var(--border)", fontSize: 13, color: "var(--muted)" }} onClick={logout}>Esci</button>
            </> : <>
              <button className="btn" style={{ background: "none", border: "1px solid var(--border)", fontSize: 13 }} onClick={() => setMLogin(true)}>Accedi</button>
              <button className="btn" style={{ background: "var(--accent)", color: "#fff", fontSize: 13, fontWeight: 700 }} onClick={() => { setRegStep(1); setMReg(true); }}>Registrati</button>
            </>}
          </div>
        </div>
      </nav>

      {/* ADMIN */}
      {page === "admin" && me?.is_admin && (
        <div style={{ maxWidth: 900, margin: "0 auto", padding: "24px 16px" }}>
          <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 20 }}>Dashboard Admin</h1>
          <div className="tab-bar" style={{ marginBottom: 20, flexWrap: "wrap" }}>
            {["stats", "scuole", "utenti", "post", "commenti", "visite"].map(t => (
              <button key={t} className={`tab${adminTab === t ? " active" : ""}`} onClick={() => loadAdminTab(t)}>{t.charAt(0).toUpperCase() + t.slice(1)}</button>
            ))}
          </div>

          {adminTab === "stats" && adminStats && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12 }}>
              {[["🏫", "Scuole attive", adminStats.scuole_approvate], ["⏳", "In attesa", adminStats.scuole_in_attesa], ["👥", "Utenti", adminStats.totale_utenti], ["📝", "Post", adminStats.totale_post], ["💬", "Commenti", adminStats.totale_commenti]].map(([ico, label, val]) => (
                <div key={label} className="card" style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 28, marginBottom: 6 }}>{ico}</div>
                  <div style={{ fontSize: 26, fontWeight: 800, color: "var(--accent)" }}>{val}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>{label}</div>
                </div>
              ))}
            </div>
          )}

          {adminTab === "scuole" && (
            <>
              <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
                {["in_attesa", "approvata", "rifiutata"].map(s => (
                  <button key={s} className="btn" style={{ background: adminFiltroScuole === s ? "var(--accent)" : "var(--surface)", color: adminFiltroScuole === s ? "#fff" : "var(--text)", border: "1px solid var(--border)", fontSize: 13 }}
                    onClick={() => { setAdminFiltroScuole(s); api.getAdminScuole(s).then(setAdminScuole).catch(() => {}); }}>{s.replace("_", " ")}</button>
                ))}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {adminScuole.map(s => (
                  <div key={s.id} className="card">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 700, fontSize: 16 }}>{s.nome}</div>
                        <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 2 }}>{s.tipo} · {s.citta} ({s.provincia})</div>
                        <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 2 }}>Richiedente: {s.richiedente_nome} ({s.richiedente_ruolo}) · {s.richiedente_email}</div>
                        {s.motivazione && <div style={{ fontSize: 13, color: "var(--text)", marginTop: 6, fontStyle: "italic" }}>"{s.motivazione.slice(0, 150)}{s.motivazione.length > 150 ? "…" : ""}"</div>}
                      </div>
                      {s.stato === "in_attesa" && (
                        <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 180 }}>
                          <button className="btn" style={{ background: "var(--green)", color: "#fff", fontWeight: 700, fontSize: 13 }} onClick={() => doApprovaScuola(s.id)}>✅ Approva</button>
                          <input className="inp" placeholder="Motivo rifiuto (opzionale)" style={{ fontSize: 12 }} value={adminRifiutaMotivo[s.id] || ""} onChange={e => setAdminRifiutaMotivo(p => ({ ...p, [s.id]: e.target.value }))} />
                          <button className="btn" style={{ background: "var(--red)", color: "#fff", fontWeight: 700, fontSize: 13 }} onClick={() => doRifiutaScuola(s.id)}>❌ Rifiuta</button>
                        </div>
                      )}
                      {s.stato === "approvata" && <span style={{ color: "var(--green)", fontWeight: 700, fontSize: 13 }}>✅ Approvata</span>}
                      {s.stato === "rifiutata" && <span style={{ color: "var(--red)", fontWeight: 700, fontSize: 13 }}>❌ Rifiutata</span>}
                    </div>
                  </div>
                ))}
                {adminScuole.length === 0 && <p style={{ color: "var(--muted)", textAlign: "center", padding: "32px 0" }}>Nessuna scuola in questa categoria</p>}
              </div>
            </>
          )}

          {adminTab === "utenti" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {adminUtenti.map(u => (
                <div key={u.id} className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                  <div>
                    <span style={{ fontWeight: 600 }}>{u.nome}</span>
                    <span style={{ color: "var(--muted)", fontSize: 13, marginLeft: 8 }}>{u.email}</span>
                    <span className="tag" style={{ marginLeft: 8, background: "var(--accent-light)", color: "var(--accent)", fontSize: 11 }}>{u.ruolo}</span>
                    {u.scuole && <span style={{ color: "var(--muted)", fontSize: 12, marginLeft: 8 }}>{u.scuole.nome}</span>}
                    {u.bloccato && <span className="tag" style={{ marginLeft: 8, background: "#fef2f2", color: "var(--red)", fontSize: 11 }}>bloccato</span>}
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button className="btn" style={{ background: u.bloccato ? "var(--green)" : "var(--yellow)", color: "#fff", fontSize: 12, padding: "5px 12px" }}
                      onClick={async () => { try { await api.bloccaAdminUtente(u.id); setAdminUtenti(prev => prev.map(x => x.id === u.id ? { ...x, bloccato: !x.bloccato } : x)); } catch (e) { toast2(e.message, "err"); } }}>
                      {u.bloccato ? "Sblocca" : "Blocca"}
                    </button>
                    <button className="btn" style={{ background: "var(--red)", color: "#fff", fontSize: 12, padding: "5px 12px" }}
                      onClick={async () => { if (!confirm("Eliminare utente?")) return; try { await api.deleteAdminUtente(u.id); setAdminUtenti(p => p.filter(x => x.id !== u.id)); } catch (e) { toast2(e.message, "err"); } }}>
                      Elimina
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {adminTab === "post" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {adminPost.map(p => (
                <div key={p.id} className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600 }}>{p.titolo}</div>
                    <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>{p.autore_nome} · {p.scuole?.nome} · {p.argomenti?.nome}</div>
                  </div>
                  <button className="btn" style={{ background: "var(--red)", color: "#fff", fontSize: 12, padding: "5px 12px", flexShrink: 0 }}
                    onClick={async () => { if (!confirm("Eliminare?")) return; try { await api.deleteAdminPost(p.id); setAdminPost(prev => prev.filter(x => x.id !== p.id)); } catch (e) { toast2(e.message, "err"); } }}>
                    Elimina
                  </button>
                </div>
              ))}
            </div>
          )}

          {adminTab === "commenti" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {adminCommenti.map(c => (
                <div key={c.id} className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14 }}>{c.testo}</div>
                    <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>{c.autore_nome} · "{c.post?.titolo?.slice(0, 50)}"</div>
                  </div>
                  <button className="btn" style={{ background: "var(--red)", color: "#fff", fontSize: 12, padding: "5px 12px", flexShrink: 0 }}
                    onClick={async () => { try { await api.deleteAdminCommento(c.id); setAdminCommenti(p => p.filter(x => x.id !== c.id)); } catch (e) { toast2(e.message, "err"); } }}>
                    Elimina
                  </button>
                </div>
              ))}
            </div>
          )}

          {adminTab === "visite" && adminVisite && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12 }}>
              {[["📊", "Totale", adminVisite.totale], ["📅", "Oggi", adminVisite.oggi], ["📆", "Ultimi 7gg", adminVisite.ultimi_7], ["🗓️", "Ultimi 30gg", adminVisite.ultimi_30]].map(([ico, label, val]) => (
                <div key={label} className="card" style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 28, marginBottom: 6 }}>{ico}</div>
                  <div style={{ fontSize: 26, fontWeight: 800, color: "var(--accent)" }}>{val}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>{label}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* REFERENTE */}
      {page === "referente" && me?.ruolo === "referente" && (
        <div style={{ maxWidth: 900, margin: "0 auto", padding: "24px 16px" }}>
          <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 4 }}>Dashboard Referente</h1>
          <p style={{ color: "var(--muted)", fontSize: 14, marginBottom: 20 }}>{me.scuola_nome}</p>
          <div className="tab-bar" style={{ marginBottom: 20, flexWrap: "wrap" }}>
            {["stats", "utenti", "post", "commenti", "argomenti"].map(t => (
              <button key={t} className={`tab${refTab === t ? " active" : ""}`} onClick={() => loadRefTab(t)}>{t.charAt(0).toUpperCase() + t.slice(1)}</button>
            ))}
          </div>

          {refTab === "stats" && refStats && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))", gap: 12 }}>
              {[["🎒", "Studenti", refStats.studenti], ["🧑‍🏫", "Docenti", refStats.docenti], ["📝", "Post", refStats.totale_post], ["💬", "Commenti", refStats.totale_commenti]].map(([ico, label, val]) => (
                <div key={label} className="card" style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 28, marginBottom: 6 }}>{ico}</div>
                  <div style={{ fontSize: 26, fontWeight: 800, color: "var(--accent)" }}>{val}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>{label}</div>
                </div>
              ))}
            </div>
          )}

          {refTab === "utenti" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {refUtenti.map(u => (
                <div key={u.id} className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                  <div>
                    <span style={{ fontWeight: 600 }}>{u.mostra_nome ? u.nome : u.pseudonimo || "Anonimo"}</span>
                    <span className="tag" style={{ marginLeft: 8, background: "var(--accent-light)", color: "var(--accent)", fontSize: 11 }}>{u.ruolo}</span>
                    {u.bloccato && <span className="tag" style={{ marginLeft: 8, background: "#fef2f2", color: "var(--red)", fontSize: 11 }}>bloccato</span>}
                  </div>
                  {u.ruolo !== "referente" && (
                    <button className="btn" style={{ background: u.bloccato ? "var(--green)" : "var(--yellow)", color: "#fff", fontSize: 12, padding: "5px 12px" }}
                      onClick={async () => { try { await api.bloccaRefUtente(u.id); setRefUtenti(p => p.map(x => x.id === u.id ? { ...x, bloccato: !x.bloccato } : x)); } catch (e) { toast2(e.message, "err"); } }}>
                      {u.bloccato ? "Sblocca" : "Blocca"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {refTab === "post" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {refPost.map(p => (
                <div key={p.id} className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600 }}>{p.titolo}</div>
                    <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>{p.autore_nome} · {p.argomenti?.emoji} {p.argomenti?.nome} · ❤️ {p.voti}</div>
                    {p.bloccato && <span className="tag" style={{ background: "#fef2f2", color: "var(--red)", fontSize: 11, marginTop: 4 }}>commenti chiusi</span>}
                  </div>
                  <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                    <button className="btn" style={{ background: "var(--surface2)", border: "1px solid var(--border)", fontSize: 12, padding: "5px 10px" }}
                      onClick={async () => { try { const r = await api.bloccaRefPost(p.id); setRefPost(pr => pr.map(x => x.id === p.id ? { ...x, bloccato: r.bloccato } : x)); } catch (e) { toast2(e.message, "err"); } }}>
                      {p.bloccato ? "🔓 Apri" : "🔒 Chiudi"}
                    </button>
                    <button className="btn" style={{ background: "var(--red)", color: "#fff", fontSize: 12, padding: "5px 12px" }}
                      onClick={async () => { if (!confirm("Eliminare?")) return; try { await api.deleteRefPost(p.id); setRefPost(pr => pr.filter(x => x.id !== p.id)); } catch (e) { toast2(e.message, "err"); } }}>
                      Elimina
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {refTab === "commenti" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {refCommenti.map(c => (
                <div key={c.id} className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14 }}>{c.testo}</div>
                    <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>{c.autore_nome} · "{c.post?.titolo?.slice(0, 50)}"</div>
                  </div>
                  <button className="btn" style={{ background: "var(--red)", color: "#fff", fontSize: 12, padding: "5px 12px", flexShrink: 0 }}
                    onClick={async () => { try { await api.deleteRefCommento(c.id); setRefCommenti(p => p.filter(x => x.id !== c.id)); } catch (e) { toast2(e.message, "err"); } }}>
                    Elimina
                  </button>
                </div>
              ))}
            </div>
          )}

          {refTab === "argomenti" && (
            <>
              <div className="card" style={{ marginBottom: 16 }}>
                <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>Aggiungi argomento</h3>
                <div style={{ display: "flex", gap: 8, alignItems: "flex-end", flexWrap: "wrap" }}>
                  <div style={{ flex: 2, minWidth: 140 }}><label className="lbl">Nome</label><input className="inp" value={nuovoArgomento.nome} onChange={e => setNuovoArgomento(p => ({ ...p, nome: e.target.value }))} /></div>
                  <div style={{ width: 70 }}><label className="lbl">Emoji</label><input className="inp" value={nuovoArgomento.emoji} onChange={e => setNuovoArgomento(p => ({ ...p, emoji: e.target.value }))} style={{ textAlign: "center" }} /></div>
                  <div style={{ width: 70 }}><label className="lbl">Colore</label><input type="color" value={nuovoArgomento.colore} onChange={e => setNuovoArgomento(p => ({ ...p, colore: e.target.value }))} style={{ width: "100%", height: 38, padding: 2, border: "1px solid var(--border)", borderRadius: 8, cursor: "pointer" }} /></div>
                  <button className="btn" style={{ background: "var(--accent)", color: "#fff", fontWeight: 700, padding: "10px 16px" }}
                    onClick={async () => { try { const a = await api.creaArgomento(nuovoArgomento); setRefArgomenti(p => [...p, a]); setNuovoArgomento({ nome: "", emoji: "📝", colore: "#3b82f6" }); } catch (e) { toast2(e.message, "err"); } }}>
                    + Aggiungi
                  </button>
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {refArgomenti.map(a => (
                  <div key={a.id} className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontSize: 20 }}>{a.emoji}</span>
                      <span style={{ fontWeight: 600 }}>{a.nome}</span>
                      <span style={{ width: 12, height: 12, borderRadius: "50%", background: a.colore, display: "inline-block" }} />
                      {!a.attivo && <span className="tag" style={{ background: "#f3f4f6", color: "var(--muted)", fontSize: 11 }}>inattivo</span>}
                    </div>
                    <button className="btn" style={{ background: "var(--surface2)", border: "1px solid var(--border)", fontSize: 12, padding: "5px 12px" }}
                      onClick={async () => { try { const r = await api.aggiornaArgomento(a.id, { attivo: !a.attivo }); setRefArgomenti(p => p.map(x => x.id === a.id ? r : x)); } catch (e) { toast2(e.message, "err"); } }}>
                      {a.attivo ? "Disattiva" : "Attiva"}
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* HOME */}
      {page === "home" && (
        <div style={{ maxWidth: 900, margin: "0 auto", padding: "24px 16px" }}>
          <div className="card" style={{ marginBottom: 20 }}>
            <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <label className="lbl" style={{ marginBottom: 8 }}>Scegli una scuola</label>
                <select className="inp" value={scuolaSelezionata?.id || ""} onChange={e => { const s = scuoleList.find(s => s.id === e.target.value); setScuolaSelezionata(s || null); setFArgomento(""); }}>
                  <option value="">— Seleziona una scuola —</option>
                  {scuoleList.map(s => <option key={s.id} value={s.id}>{s.nome} · {s.citta}</option>)}
                </select>
              </div>
              <button className="btn" style={{ background: "none", border: "1px dashed var(--border-hi)", color: "var(--muted)", fontSize: 13, padding: "8px 14px", whiteSpace: "nowrap" }} onClick={() => { setRichiestaOk(false); setMRichiediScuola(true); }}>
                + La tua scuola non c'è?
              </button>
            </div>
          </div>

          {!scuolaSelezionata && (
            <div style={{ textAlign: "center", padding: "60px 20px" }}>
              <div style={{ fontSize: 64, marginBottom: 16 }}>🏫</div>
              <h2 style={{ fontSize: 26, fontWeight: 800, marginBottom: 8 }}>Benvenuto su Happy School</h2>
              <p style={{ color: "var(--muted)", fontSize: 16, maxWidth: 460, margin: "0 auto 28px" }}>Il blog scolastico per studenti e docenti. Seleziona la tua scuola per leggere e partecipare alle discussioni.</p>
              {!me && (
                <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
                  <button className="btn" style={{ background: "var(--accent)", color: "#fff", fontWeight: 700, padding: "11px 24px" }} onClick={() => { setRegStep(1); setMReg(true); }}>Registrati gratis</button>
                  <button className="btn" style={{ background: "none", border: "1px solid var(--border)", padding: "11px 24px" }} onClick={() => setMLogin(true)}>Accedi</button>
                </div>
              )}
            </div>
          )}

          {scuolaSelezionata && (
            <>
              <div className="card" style={{ marginBottom: 16, background: "var(--accent)", color: "#fff", border: "none" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
                  <div>
                    <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 2 }}>{scuolaSelezionata.nome}</h2>
                    <div style={{ fontSize: 14, opacity: .85 }}>{scuolaSelezionata.tipo} · {scuolaSelezionata.citta}</div>
                  </div>
                  {me?.scuola_id === scuolaSelezionata.id
                    ? <button className="btn" style={{ background: "rgba(255,255,255,.2)", color: "#fff", fontWeight: 700 }} onClick={() => { setPostRifiutato(null); setNewPost({ argomento_id: argomenti[0]?.id || "", titolo: "", testo: "" }); setMPost(true); }}>✏️ Scrivi un post</button>
                    : !me && <button className="btn" style={{ background: "rgba(255,255,255,.2)", color: "#fff", fontSize: 13 }} onClick={() => setMLogin(true)}>Accedi per scrivere</button>
                  }
                </div>
              </div>

              {argomenti.length > 0 && (
                <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
                  <button className="btn" style={{ background: !fArgomento ? "var(--accent)" : "var(--surface)", color: !fArgomento ? "#fff" : "var(--text)", border: "1px solid var(--border)", fontSize: 13, fontWeight: 600 }} onClick={() => setFArgomento("")}>Tutti</button>
                  {argomenti.map(a => (
                    <button key={a.id} className="btn" style={{ background: fArgomento === a.id ? a.colore : "var(--surface)", color: fArgomento === a.id ? "#fff" : "var(--text)", border: "1px solid var(--border)", fontSize: 13, fontWeight: 600 }} onClick={() => setFArgomento(a.id)}>
                      {a.emoji} {a.nome}
                    </button>
                  ))}
                </div>
              )}

              {postLoad && <div style={{ textAlign: "center", padding: "40px 0", color: "var(--muted)" }}>Caricamento…</div>}
              {!postLoad && post.length === 0 && (
                <div style={{ textAlign: "center", padding: "48px 0" }}>
                  <div style={{ fontSize: 44, marginBottom: 12 }}>📭</div>
                  <p style={{ color: "var(--muted)" }}>Nessun post ancora. Sii il primo a scrivere!</p>
                </div>
              )}
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {post.map(p => (
                  <div key={p.id} className="card">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10, gap: 12 }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6, flexWrap: "wrap" }}>
                          {p.argomenti && <span className="tag" style={{ background: `${p.argomenti.colore}22`, color: p.argomenti.colore }}>{p.argomenti.emoji} {p.argomenti.nome}</span>}
                          <span style={{ fontSize: 12, color: "var(--dim)" }}>{fmt(p.created_at)}</span>
                        </div>
                        <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 4 }}>{p.titolo}</h3>
                        <div style={{ fontSize: 13, color: "var(--muted)" }}>di <strong>{p.autore_nome}</strong></div>
                      </div>
                      {(me?.id === p.autore_id || me?.ruolo === "referente" || me?.is_admin) && (
                        <button className="btn" style={{ background: "none", color: "var(--dim)", fontSize: 13, padding: "4px 8px" }} onClick={() => doEliminaPost(p.id)}>✕</button>
                      )}
                    </div>
                    <p style={{ fontSize: 15, lineHeight: 1.7, color: "var(--text)", marginBottom: 14, whiteSpace: "pre-wrap" }}>{p.testo}</p>
                    <div style={{ display: "flex", alignItems: "center", gap: 12, borderTop: "1px solid var(--border)", paddingTop: 10 }}>
                      <button className="btn" style={{ background: "none", padding: 0, fontSize: 14, color: "var(--muted)", display: "flex", alignItems: "center", gap: 5 }} onClick={() => doVota(p.id)}>❤️ <span>{p.voti}</span></button>
                      <button className="btn" style={{ background: "none", padding: 0, fontSize: 14, color: "var(--muted)", display: "flex", alignItems: "center", gap: 5 }} onClick={() => toggleCommenti(p.id)}>
                        💬 <span>{Array.isArray(commentiAperti[p.id]) ? commentiAperti[p.id].length : "Commenti"}</span>
                      </button>
                    </div>
                    {commentiAperti[p.id] && (
                      <div style={{ marginTop: 14, borderTop: "1px solid var(--border)", paddingTop: 14 }}>
                        {commentiAperti[p.id] === "loading" && <div style={{ color: "var(--muted)", fontSize: 13 }}>Caricamento…</div>}
                        {Array.isArray(commentiAperti[p.id]) && (
                          <>
                            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 14 }}>
                              {commentiAperti[p.id].map(c => (
                                <div key={c.id} style={{ background: "var(--surface2)", borderRadius: 8, padding: "10px 12px", border: "1px solid var(--border)" }}>
                                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                                    <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>{c.autore_nome} <span style={{ color: "var(--dim)", fontWeight: 400 }}>· {fmt(c.created_at)}</span></div>
                                    {(me?.is_admin || me?.ruolo === "referente") && <button className="btn" style={{ background: "none", color: "var(--dim)", fontSize: 12, padding: "2px 6px" }} onClick={() => doEliminaCommento(p.id, c.id)}>✕</button>}
                                  </div>
                                  <div style={{ fontSize: 14, lineHeight: 1.6 }}>{c.testo}</div>
                                </div>
                              ))}
                            </div>
                            {me && (
                              <div style={{ display: "flex", gap: 8 }}>
                                <input className="inp" placeholder="Scrivi un commento…" value={nuovoCommento[p.id] || ""} onChange={e => setNuovoCommento(prev => ({ ...prev, [p.id]: e.target.value }))} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); doCommento(p.id); } }} />
                                <button className="btn" style={{ background: "var(--accent)", color: "#fff", fontWeight: 700, whiteSpace: "nowrap", flexShrink: 0 }} onClick={() => doCommento(p.id)} disabled={commentoLoad[p.id]}>{commentoLoad[p.id] ? "…" : "Invia"}</button>
                              </div>
                            )}
                            {!me && <p style={{ fontSize: 13, color: "var(--muted)" }}><span style={{ cursor: "pointer", color: "var(--accent)", fontWeight: 600 }} onClick={() => setMLogin(true)}>Accedi</span> per commentare.</p>}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {page === "home" && (
        <footer style={{ borderTop: "1px solid var(--border)", marginTop: 40, padding: "20px 16px" }}>
          <div style={{ maxWidth: 900, margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
            <span style={{ fontSize: 13, color: "var(--dim)" }}>© 2025 Happy School</span>
            <button className="btn" style={{ background: "none", border: "1px solid var(--border)", fontSize: 13, color: "var(--muted)" }} onClick={() => { setContattoStep("form"); setMContatto(true); }}>Contattaci</button>
          </div>
        </footer>
      )}

      {/* LOGIN MODAL */}
      {mLogin && (
        <div className="overlay" onClick={e => { if (e.target === e.currentTarget) { setMLogin(false); setLogErr(""); } }}>
          <div className="modal">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h2 style={{ fontSize: 20, fontWeight: 800 }}>Accedi</h2>
              <button style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: "var(--muted)" }} onClick={() => { setMLogin(false); setLogErr(""); }}>×</button>
            </div>
            <div style={{ marginBottom: 14 }}><label className="lbl">Email</label><input className="inp" type="email" value={log.email} onChange={e => setLog(p => ({ ...p, email: e.target.value }))} onKeyDown={e => e.key === "Enter" && doLogin()} /></div>
            <div style={{ marginBottom: 20 }}><label className="lbl">Password</label><input className="inp" type="password" value={log.password} onChange={e => setLog(p => ({ ...p, password: e.target.value }))} onKeyDown={e => e.key === "Enter" && doLogin()} /></div>
            {logErr && <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: "10px 12px", color: "var(--red)", fontSize: 13, marginBottom: 16 }}>{logErr}</div>}
            {logErrVerifica && <button className="btn" style={{ background: "none", border: "1px solid var(--border)", fontSize: 13, color: "var(--muted)", marginBottom: 16, width: "100%" }} onClick={() => api.resendVerifica(log.email).then(() => toast2("Email di verifica inviata!")).catch(e => toast2(e.message, "err"))}>Reinvia email di verifica</button>}
            <button className="btn" style={{ background: "var(--accent)", color: "#fff", width: "100%", padding: "13px", fontSize: 15, fontWeight: 700 }} onClick={doLogin} disabled={logLoad}>{logLoad ? "⏳ Accesso…" : "Accedi"}</button>
            <div style={{ textAlign: "center", marginTop: 14, fontSize: 13, color: "var(--muted)" }}>
              <span style={{ cursor: "pointer", color: "var(--accent)", fontWeight: 600 }} onClick={() => { setMLogin(false); setMRecupero(true); }}>Password dimenticata?</span>
              {" · "}
              <span style={{ cursor: "pointer", color: "var(--accent)", fontWeight: 600 }} onClick={() => { setMLogin(false); setRegStep(1); setMReg(true); }}>Registrati</span>
            </div>
          </div>
        </div>
      )}

      {/* REGISTRAZIONE MODAL */}
      {mReg && (
        <div className="overlay" onClick={e => { if (e.target === e.currentTarget) { setMReg(false); setRegErr(""); setRegStep(1); } }}>
          <div className="modal">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h2 style={{ fontSize: 20, fontWeight: 800 }}>
                {regStep === "verifica" ? "📬 Controlla la tua email" : regStep === 1 ? "1. Scegli la scuola" : regStep === 2 ? "2. Il tuo ruolo" : "3. I tuoi dati"}
              </h2>
              <button style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: "var(--muted)" }} onClick={() => { setMReg(false); setRegErr(""); setRegStep(1); }}>×</button>
            </div>

            {regStep === "verifica" && (
              <div style={{ textAlign: "center", padding: "12px 0" }}>
                <div style={{ fontSize: 52, marginBottom: 16 }}>📬</div>
                <p style={{ color: "var(--muted)", lineHeight: 1.7, marginBottom: 20 }}>Abbiamo inviato un link di attivazione a <strong>{reg.email}</strong>.<br />Controlla la tua casella (anche spam).</p>
                <button className="btn" style={{ background: "none", border: "1px solid var(--border)", fontSize: 13, color: "var(--muted)" }} onClick={() => api.resendVerifica(reg.email).then(() => toast2("Email reinviata!")).catch(e => toast2(e.message, "err"))}>Rinvia email</button>
              </div>
            )}

            {regStep === 1 && (
              <>
                <div style={{ marginBottom: 14 }}><label className="lbl">Cerca la tua scuola</label><input className="inp" placeholder="Nome scuola o città…" value={regScuolaSearch} onChange={e => setRegScuolaSearch(e.target.value)} /></div>
                <div style={{ maxHeight: 200, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}>
                  {scuoleFiltrate.map(s => (
                    <button key={s.id} className="btn" style={{ textAlign: "left", padding: "10px 14px", background: reg.scuola_id === s.id ? "var(--accent-light)" : "var(--surface2)", border: `1px solid ${reg.scuola_id === s.id ? "var(--accent)" : "var(--border)"}`, color: reg.scuola_id === s.id ? "var(--accent)" : "var(--text)", borderRadius: 8 }}
                      onClick={() => setReg(p => ({ ...p, scuola_id: s.id }))}>
                      <span style={{ fontWeight: 600 }}>{s.nome}</span>
                      <span style={{ color: "var(--muted)", fontSize: 12, marginLeft: 8 }}>{s.tipo} · {s.citta}</span>
                    </button>
                  ))}
                  {scuoleFiltrate.length === 0 && <p style={{ color: "var(--muted)", fontSize: 13, textAlign: "center", padding: "16px 0" }}>Nessuna scuola trovata. <span style={{ color: "var(--accent)", cursor: "pointer", fontWeight: 600 }} onClick={() => { setMReg(false); setMRichiediScuola(true); }}>Richiedila qui →</span></p>}
                </div>
                {regErr && <div style={{ color: "var(--red)", fontSize: 13, marginBottom: 10 }}>{regErr}</div>}
                <button className="btn" style={{ background: "var(--accent)", color: "#fff", width: "100%", padding: "13px", fontWeight: 700 }} onClick={() => { if (!reg.scuola_id) return setRegErr("Seleziona una scuola"); setRegErr(""); setRegStep(2); }}>Avanti →</button>
              </>
            )}

            {regStep === 2 && (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 20 }}>
                  {[["studente", "🎒", "Studente", "Partecipo alle discussioni"], ["docente", "🧑‍🏫", "Docente", "Guido le discussioni"]].map(([v, ico, label, desc]) => (
                    <button key={v} className="btn" style={{ padding: "20px 14px", background: reg.ruolo === v ? "var(--accent-light)" : "var(--surface2)", border: `2px solid ${reg.ruolo === v ? "var(--accent)" : "var(--border)"}`, color: reg.ruolo === v ? "var(--accent)" : "var(--text)", borderRadius: 12, textAlign: "left", height: "auto" }}
                      onClick={() => setReg(p => ({ ...p, ruolo: v }))}>
                      <div style={{ fontSize: 28, marginBottom: 8 }}>{ico}</div>
                      <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{label}</div>
                      <div style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.4 }}>{desc}</div>
                    </button>
                  ))}
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn" style={{ flex: 1, background: "var(--surface2)", border: "1px solid var(--border)", fontWeight: 600 }} onClick={() => setRegStep(1)}>← Indietro</button>
                  <button className="btn" style={{ flex: 2, background: "var(--accent)", color: "#fff", fontWeight: 700, padding: "13px" }} onClick={() => setRegStep(3)}>Avanti →</button>
                </div>
              </>
            )}

            {regStep === 3 && (
              <>
                <div style={{ background: "var(--accent-light)", border: "1px solid var(--accent-border)", borderRadius: 8, padding: "10px 14px", marginBottom: 16, fontSize: 13, color: "var(--accent)" }}>
                  🏫 {scuolaReg?.nome} · {reg.ruolo === "studente" ? "🎒 Studente" : "🧑‍🏫 Docente"}
                </div>
                <div style={{ marginBottom: 14 }}><label className="lbl">Nome completo</label><input className="inp" value={reg.nome} onChange={e => setReg(p => ({ ...p, nome: e.target.value }))} /></div>
                <div style={{ marginBottom: 14 }}><label className="lbl">Email</label><input className="inp" type="email" value={reg.email} onChange={e => setReg(p => ({ ...p, email: e.target.value }))} /></div>
                <div style={{ marginBottom: 16 }}><label className="lbl">Password (min 8 caratteri)</label><input className="inp" type="password" value={reg.password} onChange={e => setReg(p => ({ ...p, password: e.target.value }))} /></div>
                <div style={{ marginBottom: 20, padding: "12px 14px", background: "var(--surface2)", borderRadius: 8, border: "1px solid var(--border)" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", fontSize: 14, marginBottom: 8 }}>
                    <input type="checkbox" checked={!reg.mostra_nome} onChange={e => setReg(p => ({ ...p, mostra_nome: !e.target.checked }))} />
                    Usa uno pseudonimo invece del nome reale
                  </label>
                  {!reg.mostra_nome && <input className="inp" placeholder="Il tuo pseudonimo (min 2 caratteri)" value={reg.pseudonimo} onChange={e => setReg(p => ({ ...p, pseudonimo: e.target.value }))} style={{ fontSize: 13 }} />}
                </div>
                {regErr && <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: "10px 12px", color: "var(--red)", fontSize: 13, marginBottom: 16 }}>{regErr}</div>}
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn" style={{ flex: 1, background: "var(--surface2)", border: "1px solid var(--border)", fontWeight: 600 }} onClick={() => setRegStep(2)}>← Indietro</button>
                  <button className="btn" style={{ flex: 2, background: "var(--accent)", color: "#fff", fontWeight: 700, padding: "13px" }} onClick={doRegistra} disabled={regLoad}>{regLoad ? "⏳ Registrazione…" : "Registrati"}</button>
                </div>
                <p style={{ fontSize: 11, color: "var(--dim)", textAlign: "center", marginTop: 12 }}>Se sei minorenne, fai registrare un genitore o tutore.</p>
              </>
            )}
          </div>
        </div>
      )}

      {/* NUOVO POST */}
      {mPost && (
        <div className="overlay" onClick={e => { if (e.target === e.currentTarget) setMPost(false); }}>
          <div className="modal">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h2 style={{ fontSize: 20, fontWeight: 800 }}>✏️ Scrivi un post</h2>
              <button style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: "var(--muted)" }} onClick={() => setMPost(false)}>×</button>
            </div>
            {postRifiutato ? (
              <div>
                <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: 14, marginBottom: 16 }}>
                  <div style={{ fontWeight: 700, color: "var(--red)", marginBottom: 6 }}>⚠️ Post non approvato dal moderatore</div>
                  <p style={{ fontSize: 14, color: "#7f1d1d", lineHeight: 1.6 }}>{postRifiutato}</p>
                </div>
                <button className="btn" style={{ background: "var(--surface2)", border: "1px solid var(--border)", width: "100%", padding: "11px", fontWeight: 600 }} onClick={() => setPostRifiutato(null)}>← Modifica il post</button>
              </div>
            ) : (
              <>
                <div style={{ marginBottom: 14 }}>
                  <label className="lbl">Argomento</label>
                  <select className="inp" value={newPost.argomento_id} onChange={e => setNewPost(p => ({ ...p, argomento_id: e.target.value }))}>
                    <option value="">— Scegli —</option>
                    {argomenti.map(a => <option key={a.id} value={a.id}>{a.emoji} {a.nome}</option>)}
                  </select>
                </div>
                <div style={{ marginBottom: 14 }}><label className="lbl">Titolo</label><input className="inp" placeholder="Titolo del post (5–150 caratteri)" value={newPost.titolo} onChange={e => setNewPost(p => ({ ...p, titolo: e.target.value }))} /></div>
                <div style={{ marginBottom: 20 }}>
                  <label className="lbl">Testo</label>
                  <textarea className="inp" rows={6} placeholder="Scrivi il tuo post… (minimo 30 caratteri)" value={newPost.testo} onChange={e => setNewPost(p => ({ ...p, testo: e.target.value }))} style={{ resize: "vertical" }} />
                  <div style={{ fontSize: 11, color: "var(--dim)", marginTop: 4 }}>{newPost.testo.length}/3000 · Verificato dal moderatore AI</div>
                </div>
                <button className="btn" style={{ background: "var(--accent)", color: "#fff", width: "100%", padding: "13px", fontSize: 15, fontWeight: 700 }} onClick={doCreaPost} disabled={postSubmitLoad}>
                  {postSubmitLoad ? "⏳ Pubblicazione…" : "📤 Pubblica"}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* PROFILO */}
      {mProfilo && me && (
        <div className="overlay" onClick={e => { if (e.target === e.currentTarget) setMProfilo(false); }}>
          <div className="modal">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h2 style={{ fontSize: 20, fontWeight: 800 }}>Il mio profilo</h2>
              <button style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: "var(--muted)" }} onClick={() => setMProfilo(false)}>×</button>
            </div>
            <div style={{ background: "var(--surface2)", borderRadius: 10, padding: 14, marginBottom: 20 }}>
              <div style={{ fontWeight: 700, marginBottom: 4 }}>{me.mostra_nome ? me.nome : me.pseudonimo || "Anonimo"}</div>
              <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 4 }}>{me.email}</div>
              <div style={{ fontSize: 13, color: "var(--muted)" }}>
                <span className="tag" style={{ background: "var(--accent-light)", color: "var(--accent)", fontSize: 11 }}>{me.ruolo}</span>
                {me.scuola_nome && <span style={{ marginLeft: 8 }}>🏫 {me.scuola_nome}</span>}
              </div>
            </div>
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Privacy</h3>
            <div style={{ padding: "12px 14px", background: "var(--surface2)", borderRadius: 8, border: "1px solid var(--border)", marginBottom: 20 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", fontSize: 14, marginBottom: 8 }}>
                <input type="checkbox" checked={!profiloPrivacy.mostra_nome} onChange={e => setProfiloPrivacy(p => ({ ...p, mostra_nome: !e.target.checked }))} />
                Mostra pseudonimo invece del nome reale
              </label>
              {!profiloPrivacy.mostra_nome && <input className="inp" placeholder="Il tuo pseudonimo" value={profiloPrivacy.pseudonimo} onChange={e => setProfiloPrivacy(p => ({ ...p, pseudonimo: e.target.value }))} />}
            </div>
            <button className="btn" style={{ background: "var(--accent)", color: "#fff", width: "100%", padding: "11px", fontWeight: 700 }} onClick={doPrivacy} disabled={profiloLoad}>{profiloLoad ? "⏳ Salvataggio…" : "Salva impostazioni"}</button>
          </div>
        </div>
      )}

      {/* CONTATTO */}
      {mContatto && (
        <div className="overlay" onClick={e => { if (e.target === e.currentTarget) chiudiContatto(); }}>
          <div className="modal">
            {contattoStep === "form" && (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                  <h2 style={{ fontSize: 20, fontWeight: 800 }}>Contattaci</h2>
                  <button style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: "var(--muted)" }} onClick={chiudiContatto}>×</button>
                </div>
                {!me && <>
                  <div style={{ marginBottom: 14 }}><label className="lbl">Nome</label><input className="inp" value={contatto.nome} onChange={e => setContatto(p => ({ ...p, nome: e.target.value }))} /></div>
                  <div style={{ marginBottom: 14 }}><label className="lbl">Email</label><input className="inp" type="email" value={contatto.email} onChange={e => setContatto(p => ({ ...p, email: e.target.value }))} /></div>
                </>}
                <div style={{ marginBottom: 20 }}>
                  <label className="lbl">Messaggio</label>
                  <textarea className="inp" rows={5} placeholder="Il tuo messaggio…" value={contatto.messaggio} onChange={e => setContatto(p => ({ ...p, messaggio: e.target.value }))} style={{ resize: "vertical" }} />
                  <div style={{ fontSize: 11, color: "var(--dim)", marginTop: 4 }}>{contatto.messaggio.length}/2000</div>
                </div>
                <button className="btn" style={{ background: "var(--accent)", color: "#fff", width: "100%", padding: "13px", fontSize: 15, fontWeight: 700 }} onClick={inviaContattoForm} disabled={contattoLoad}>
                  {contattoLoad ? (me ? "⏳ Invio…" : "⏳ Invio codice…") : (me ? "📩 Invia messaggio" : "📩 Continua →")}
                </button>
                {!me && <div style={{ background: "var(--accent-light)", border: "1px solid var(--accent-border)", borderRadius: 7, padding: "10px 14px", marginTop: 12, fontSize: 13, color: "var(--accent)", textAlign: "center" }}>🔐 Riceverai un codice di verifica via email.</div>}
              </>
            )}
            {contattoStep === "otp" && (
              <div>
                <div style={{ textAlign: "center", marginBottom: 22 }}>
                  <div style={{ fontSize: 44, marginBottom: 12 }}>📬</div>
                  <h3 style={{ fontSize: 20, fontWeight: 800, marginBottom: 6 }}>Inserisci il codice</h3>
                  <p style={{ color: "var(--muted)", fontSize: 13, lineHeight: 1.6 }}>Abbiamo inviato un codice a 6 cifre a<br /><strong style={{ color: "var(--text)" }}>{contatto.email}</strong>.</p>
                </div>
                <div style={{ marginBottom: 20 }}>
                  <label className="lbl">Codice OTP</label>
                  <input className="inp" placeholder="123456" maxLength={6} value={contattoOtp} onChange={e => setContattoOtp(e.target.value.replace(/\D/g, ""))} style={{ letterSpacing: 8, textAlign: "center", fontSize: 24, fontWeight: 700, fontFamily: "monospace" }} autoFocus />
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 8, textAlign: "center" }}>
                    Non hai ricevuto il codice? <span style={{ color: "var(--accent)", cursor: "pointer", fontWeight: 600 }} onClick={() => api.inviaOtpContatto(contatto.email).then(() => toast2("Nuovo codice inviato!")).catch(e => toast2(e.message, "err"))}>Rinvia</span>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 9 }}>
                  <button className="btn" style={{ flex: 1, background: "var(--surface2)", border: "1px solid var(--border)", padding: "11px" }} onClick={() => setContattoStep("form")}>Indietro</button>
                  <button className="btn" style={{ flex: 2, background: "var(--accent)", color: "#fff", padding: "11px", fontWeight: 700 }} onClick={confermaSendContatto} disabled={contattoLoad || contattoOtp.length !== 6}>{contattoLoad ? "⏳ Invio…" : "✅ Conferma e invia"}</button>
                </div>
              </div>
            )}
            {contattoStep === "inviato" && (
              <div style={{ textAlign: "center", padding: "20px 0" }}>
                <div style={{ fontSize: 52, marginBottom: 16 }}>✅</div>
                <h3 style={{ fontSize: 22, fontWeight: 800, marginBottom: 10 }}>Messaggio inviato!</h3>
                <p style={{ color: "var(--muted)", fontSize: 14, marginBottom: 24 }}>Grazie per averci scritto. Ti risponderemo il prima possibile.</p>
                <button className="btn" style={{ background: "var(--accent)", color: "#fff", padding: "11px 28px", fontWeight: 700 }} onClick={chiudiContatto}>Chiudi</button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* RECUPERO PASSWORD */}
      {mRecupero && (
        <div className="overlay" onClick={e => { if (e.target === e.currentTarget) { setMRecupero(false); setRecuperoStep("form"); } }}>
          <div className="modal">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h2 style={{ fontSize: 20, fontWeight: 800 }}>Recupera password</h2>
              <button style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: "var(--muted)" }} onClick={() => { setMRecupero(false); setRecuperoStep("form"); }}>×</button>
            </div>
            {recuperoStep === "form" ? <>
              <div style={{ marginBottom: 20 }}><label className="lbl">Email</label><input className="inp" type="email" value={recuperoEmail} onChange={e => setRecuperoEmail(e.target.value)} /></div>
              <button className="btn" style={{ background: "var(--accent)", color: "#fff", width: "100%", padding: "13px", fontWeight: 700 }} onClick={doRecupero} disabled={recuperoLoad}>{recuperoLoad ? "⏳ Invio…" : "Invia link di recupero"}</button>
            </> : (
              <div style={{ textAlign: "center", padding: "12px 0" }}>
                <div style={{ fontSize: 48, marginBottom: 12 }}>📬</div>
                <p style={{ color: "var(--muted)" }}>Se l'email è registrata, riceverai un link per reimpostare la password. Controlla anche lo spam.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* RICHIEDI SCUOLA */}
      {mRichiediScuola && (
        <div className="overlay" onClick={e => { if (e.target === e.currentTarget) setMRichiediScuola(false); }}>
          <div className="modal">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h2 style={{ fontSize: 20, fontWeight: 800 }}>Richiedi la tua scuola</h2>
              <button style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: "var(--muted)" }} onClick={() => setMRichiediScuola(false)}>×</button>
            </div>
            {richiestaOk ? (
              <div style={{ textAlign: "center", padding: "16px 0" }}>
                <div style={{ fontSize: 52, marginBottom: 16 }}>🎉</div>
                <h3 style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>Richiesta inviata!</h3>
                <p style={{ color: "var(--muted)", fontSize: 14, marginBottom: 20, lineHeight: 1.7 }}>Esamineremo la richiesta e ti contatteremo via email entro qualche giorno lavorativo.</p>
                <button className="btn" style={{ background: "var(--accent)", color: "#fff", padding: "11px 24px", fontWeight: 700 }} onClick={() => setMRichiediScuola(false)}>Chiudi</button>
              </div>
            ) : (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
                  <div style={{ gridColumn: "1/-1" }}><label className="lbl">Nome scuola</label><input className="inp" value={richiesta.nome} onChange={e => setRichiesta(p => ({ ...p, nome: e.target.value }))} /></div>
                  <div>
                    <label className="lbl">Tipo</label>
                    <select className="inp" value={richiesta.tipo} onChange={e => setRichiesta(p => ({ ...p, tipo: e.target.value }))}>
                      {["media", "liceo", "tecnico", "professionale", "altro"].map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div><label className="lbl">Città</label><input className="inp" value={richiesta.citta} onChange={e => setRichiesta(p => ({ ...p, citta: e.target.value }))} /></div>
                  <div><label className="lbl">Provincia</label><input className="inp" maxLength={2} value={richiesta.provincia} onChange={e => setRichiesta(p => ({ ...p, provincia: e.target.value.toUpperCase() }))} /></div>
                  <div><label className="lbl">Cod. meccanografico</label><input className="inp" placeholder="Opzionale" value={richiesta.codice_meccanografico} onChange={e => setRichiesta(p => ({ ...p, codice_meccanografico: e.target.value }))} /></div>
                </div>
                <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14, marginBottom: 14 }}>
                  <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 12 }}>Chi fa la richiesta:</p>
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    <div><label className="lbl">Il tuo nome</label><input className="inp" value={richiesta.richiedente_nome} onChange={e => setRichiesta(p => ({ ...p, richiedente_nome: e.target.value }))} /></div>
                    <div><label className="lbl">La tua email</label><input className="inp" type="email" value={richiesta.richiedente_email} onChange={e => setRichiesta(p => ({ ...p, richiedente_email: e.target.value }))} /></div>
                    <div>
                      <label className="lbl">Il tuo ruolo nella scuola</label>
                      <select className="inp" value={richiesta.richiedente_ruolo} onChange={e => setRichiesta(p => ({ ...p, richiedente_ruolo: e.target.value }))}>
                        <option value="docente">Docente</option>
                        <option value="dirigente">Dirigente scolastico</option>
                        <option value="personale_ata">Personale ATA</option>
                      </select>
                    </div>
                  </div>
                </div>
                <div style={{ marginBottom: 20 }}>
                  <label className="lbl">Perché vuoi attivare il blog? (min 30 caratteri)</label>
                  <textarea className="inp" rows={3} value={richiesta.motivazione} onChange={e => setRichiesta(p => ({ ...p, motivazione: e.target.value }))} style={{ resize: "vertical" }} />
                </div>
                <button className="btn" style={{ background: "var(--accent)", color: "#fff", width: "100%", padding: "13px", fontSize: 15, fontWeight: 700 }} onClick={doRichiediScuola} disabled={richiestaLoad}>
                  {richiestaLoad ? "⏳ Invio…" : "📤 Invia richiesta"}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
