const BASE = import.meta.env.VITE_API_URL;

function getToken() { return localStorage.getItem("hs_token"); }
function headers(auth = false) {
  const h = { "Content-Type": "application/json" };
  if (auth) h["Authorization"] = `Bearer ${getToken()}`;
  return h;
}
async function handle(res) {
  let data;
  try { data = await res.json(); } catch { throw new Error(`Errore di rete (${res.status})`); }
  if (res.status === 403 && data?.errore?.includes("bloccato")) { localStorage.clear(); window.location.reload(); }
  if (!res.ok) throw new Error(data.errore ?? JSON.stringify(data));
  return data;
}

// AUTH
export const registra = (d) => fetch(`${BASE}/api/auth/registra`, { method: "POST", headers: headers(), body: JSON.stringify(d) }).then(handle);
export const login = (d) => fetch(`${BASE}/api/auth/login`, { method: "POST", headers: headers(), body: JSON.stringify(d) }).then(handle);
export const verificaEmail = (token) => fetch(`${BASE}/api/auth/verifica-email?token=${encodeURIComponent(token)}`, { headers: headers() }).then(handle);
export const resendVerifica = (email) => fetch(`${BASE}/api/auth/resend-verifica`, { method: "POST", headers: headers(), body: JSON.stringify({ email }) }).then(handle);
export const setupReferente = (token) => fetch(`${BASE}/api/auth/setup-referente?token=${encodeURIComponent(token)}`, { headers: headers() }).then(handle);
export const completaReferente = (d) => fetch(`${BASE}/api/auth/completa-referente`, { method: "POST", headers: headers(), body: JSON.stringify(d) }).then(handle);
export const aggiornaPrivacy = (d) => fetch(`${BASE}/api/auth/privacy`, { method: "PATCH", headers: headers(true), body: JSON.stringify(d) }).then(handle);

// SCUOLE
export const getScuole = () => fetch(`${BASE}/api/scuole`, { headers: headers() }).then(handle);
export const richiediScuola = (d) => fetch(`${BASE}/api/scuole/richiedi`, { method: "POST", headers: headers(), body: JSON.stringify(d) }).then(handle);

// ARGOMENTI
export const getArgomenti = (scuola_id) => fetch(`${BASE}/api/argomenti/${scuola_id}`, { headers: headers() }).then(handle);

// POST
export const getPost = (scuola_id, argomento_id = "") => {
  const url = `${BASE}/api/post/${scuola_id}${argomento_id ? `?argomento_id=${argomento_id}` : ""}`;
  return fetch(url, { headers: headers() }).then(handle);
};
export const creaPost = (d) => fetch(`${BASE}/api/post`, { method: "POST", headers: headers(true), body: JSON.stringify(d) }).then(handle);
export const votaPost = (id) => fetch(`${BASE}/api/post/${id}/vota`, { method: "POST", headers: headers(true) }).then(handle);
export const eliminaPost = (id) => fetch(`${BASE}/api/post/${id}`, { method: "DELETE", headers: headers(true) }).then(handle);

// COMMENTI
export const getCommenti = (post_id) => fetch(`${BASE}/api/commenti/${post_id}`, { headers: headers() }).then(handle);
export const creaCommento = (post_id, testo) => fetch(`${BASE}/api/commenti/${post_id}`, { method: "POST", headers: headers(true), body: JSON.stringify({ testo }) }).then(handle);
export const eliminaCommento = (id) => fetch(`${BASE}/api/commenti/${id}`, { method: "DELETE", headers: headers(true) }).then(handle);

// PASSWORD
export const recuperaPassword = (email) => fetch(`${BASE}/api/password/recupera`, { method: "POST", headers: headers(), body: JSON.stringify({ email }) }).then(handle);
export const verificaToken = (token) => fetch(`${BASE}/api/password/verifica-token`, { method: "POST", headers: headers(), body: JSON.stringify({ token }) }).then(handle);
export const resetPassword = (d) => fetch(`${BASE}/api/password/reset`, { method: "POST", headers: headers(), body: JSON.stringify(d) }).then(handle);

// CONTATTI
export const inviaOtpContatto = (email) => fetch(`${BASE}/api/contatti/otp`, { method: "POST", headers: headers(), body: JSON.stringify({ email }) }).then(handle);
export const inviaContatto = (d) => {
  const token = getToken();
  return fetch(`${BASE}/api/contatti`, { method: "POST", headers: token ? headers(true) : headers(), body: JSON.stringify(d) }).then(handle);
};

// VISITE
export const registraVisita = (session_id) => fetch(`${BASE}/api/visite/home`, { method: "POST", headers: headers(), body: JSON.stringify({ session_id }) }).then(handle);

// ADMIN
export const getAdminStats = () => fetch(`${BASE}/api/admin/stats`, { headers: headers(true) }).then(handle);
export const getAdminScuole = (stato = "") => fetch(`${BASE}/api/admin/scuole${stato ? `?stato=${stato}` : ""}`, { headers: headers(true) }).then(handle);
export const approvaScuola = (id) => fetch(`${BASE}/api/admin/scuole/${id}/approva`, { method: "PATCH", headers: headers(true) }).then(handle);
export const rifiutaScuola = (id, motivo = "") => fetch(`${BASE}/api/admin/scuole/${id}/rifiuta`, { method: "PATCH", headers: headers(true), body: JSON.stringify({ motivo }) }).then(handle);
export const deleteAdminScuola = (id) => fetch(`${BASE}/api/admin/scuole/${id}`, { method: "DELETE", headers: headers(true) }).then(handle);
export const getAdminUtenti = () => fetch(`${BASE}/api/admin/utenti`, { headers: headers(true) }).then(handle);
export const bloccaAdminUtente = (id) => fetch(`${BASE}/api/admin/utenti/${id}/blocca`, { method: "PATCH", headers: headers(true) }).then(handle);
export const deleteAdminUtente = (id) => fetch(`${BASE}/api/admin/utenti/${id}`, { method: "DELETE", headers: headers(true) }).then(handle);
export const getAdminPost = () => fetch(`${BASE}/api/admin/post`, { headers: headers(true) }).then(handle);
export const deleteAdminPost = (id) => fetch(`${BASE}/api/admin/post/${id}`, { method: "DELETE", headers: headers(true) }).then(handle);
export const getAdminCommenti = () => fetch(`${BASE}/api/admin/commenti`, { headers: headers(true) }).then(handle);
export const deleteAdminCommento = (id) => fetch(`${BASE}/api/admin/commenti/${id}`, { method: "DELETE", headers: headers(true) }).then(handle);
export const getAdminVisite = () => fetch(`${BASE}/api/admin/visite`, { headers: headers(true) }).then(handle);

// REFERENTE
export const getRefStats = () => fetch(`${BASE}/api/referente/stats`, { headers: headers(true) }).then(handle);
export const getRefUtenti = () => fetch(`${BASE}/api/referente/utenti`, { headers: headers(true) }).then(handle);
export const bloccaRefUtente = (id) => fetch(`${BASE}/api/referente/utenti/${id}/blocca`, { method: "PATCH", headers: headers(true) }).then(handle);
export const getRefPost = () => fetch(`${BASE}/api/referente/post`, { headers: headers(true) }).then(handle);
export const deleteRefPost = (id) => fetch(`${BASE}/api/referente/post/${id}`, { method: "DELETE", headers: headers(true) }).then(handle);
export const bloccaRefPost = (id) => fetch(`${BASE}/api/referente/post/${id}/blocca`, { method: "PATCH", headers: headers(true) }).then(handle);
export const getRefCommenti = () => fetch(`${BASE}/api/referente/commenti`, { headers: headers(true) }).then(handle);
export const deleteRefCommento = (id) => fetch(`${BASE}/api/referente/commenti/${id}`, { method: "DELETE", headers: headers(true) }).then(handle);
export const getRefArgomenti = () => fetch(`${BASE}/api/referente/argomenti`, { headers: headers(true) }).then(handle);
export const creaArgomento = (d) => fetch(`${BASE}/api/referente/argomenti`, { method: "POST", headers: headers(true), body: JSON.stringify(d) }).then(handle);
export const aggiornaArgomento = (id, d) => fetch(`${BASE}/api/referente/argomenti/${id}`, { method: "PATCH", headers: headers(true), body: JSON.stringify(d) }).then(handle);
