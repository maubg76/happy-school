const express = require("express");
const crypto = require("crypto");
const supabase = require("../services/supabase");
const adminAuth = require("../middleware/adminAuth");
const { inviaEmailScuolaApprovata, inviaEmailScuolaRifiutata } = require("../services/email");
const router = express.Router();

const ARGOMENTI_DEFAULT = [
  { nome: "Vita scolastica", emoji: "🏫", colore: "#3b82f6", ordine: 0 },
  { nome: "Sport e attività", emoji: "⚽", colore: "#22c55e", ordine: 1 },
  { nome: "Cultura e arte", emoji: "🎨", colore: "#8b5cf6", ordine: 2 },
  { nome: "Ambiente e sostenibilità", emoji: "🌿", colore: "#10b981", ordine: 3 },
  { nome: "Progetti e iniziative", emoji: "💡", colore: "#f59e0b", ordine: 4 },
  { nome: "Opinioni e proposte", emoji: "💬", colore: "#ef4444", ordine: 5 },
];

router.use(adminAuth);

// GET /api/admin/stats
router.get("/stats", async (req, res) => {
  const [scuole, utenti, post, commenti] = await Promise.all([
    supabase.from("scuole").select("stato"),
    supabase.from("utenti").select("ruolo"),
    supabase.from("post").select("id", { count: "exact", head: true }),
    supabase.from("commenti").select("id", { count: "exact", head: true }),
  ]);
  res.json({
    scuole_approvate: scuole.data?.filter(s => s.stato === "approvata").length ?? 0,
    scuole_in_attesa: scuole.data?.filter(s => s.stato === "in_attesa").length ?? 0,
    totale_utenti: utenti.data?.length ?? 0,
    totale_post: post.count ?? 0,
    totale_commenti: commenti.count ?? 0,
  });
});

// GET /api/admin/scuole
router.get("/scuole", async (req, res) => {
  const { stato } = req.query;
  let query = supabase.from("scuole").select("*").order("created_at", { ascending: false });
  if (stato) query = query.eq("stato", stato);
  const { data, error } = await query;
  if (error) return res.status(500).json({ errore: "Errore" });
  res.json(data);
});

// PATCH /api/admin/scuole/:id/approva
router.patch("/scuole/:id/approva", async (req, res) => {
  const { data: scuola } = await supabase.from("scuole").select("*").eq("id", req.params.id).single();
  if (!scuola) return res.status(404).json({ errore: "Scuola non trovata" });

  const setup_token = crypto.randomBytes(32).toString("hex");
  const setup_token_scadenza = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();

  await supabase.from("scuole").update({ stato: "approvata", approvata_at: new Date().toISOString(), setup_token, setup_token_scadenza }).eq("id", req.params.id);

  // Crea argomenti default
  await supabase.from("argomenti").insert(ARGOMENTI_DEFAULT.map(a => ({ ...a, scuola_id: req.params.id })));

  const setup_link = `${process.env.FRONTEND_URL}/setup-referente?token=${setup_token}`;
  await inviaEmailScuolaApprovata({ nome: scuola.richiedente_nome, email: scuola.richiedente_email, nome_scuola: scuola.nome, setup_link });

  res.json({ ok: true });
});

// PATCH /api/admin/scuole/:id/rifiuta
router.patch("/scuole/:id/rifiuta", async (req, res) => {
  const { motivo = "" } = req.body;
  const { data: scuola } = await supabase.from("scuole").select("*").eq("id", req.params.id).single();
  if (!scuola) return res.status(404).json({ errore: "Scuola non trovata" });

  await supabase.from("scuole").update({ stato: "rifiutata" }).eq("id", req.params.id);
  await inviaEmailScuolaRifiutata({ nome: scuola.richiedente_nome, email: scuola.richiedente_email, nome_scuola: scuola.nome, motivo });

  res.json({ ok: true });
});

// DELETE /api/admin/scuole/:id
router.delete("/scuole/:id", async (req, res) => {
  await supabase.from("scuole").delete().eq("id", req.params.id);
  res.json({ ok: true });
});

// GET /api/admin/utenti
router.get("/utenti", async (req, res) => {
  const { data, error } = await supabase.from("utenti")
    .select("id, nome, email, ruolo, bloccato, verificato, data_iscrizione, scuola_id, scuole(nome)")
    .order("data_iscrizione", { ascending: false });
  if (error) return res.status(500).json({ errore: "Errore" });
  res.json(data);
});

// PATCH /api/admin/utenti/:id/blocca
router.patch("/utenti/:id/blocca", async (req, res) => {
  const { data: u } = await supabase.from("utenti").select("bloccato").eq("id", req.params.id).single();
  if (!u) return res.status(404).json({ errore: "Utente non trovato" });
  await supabase.from("utenti").update({ bloccato: !u.bloccato }).eq("id", req.params.id);
  res.json({ ok: true, bloccato: !u.bloccato });
});

// DELETE /api/admin/utenti/:id
router.delete("/utenti/:id", async (req, res) => {
  await supabase.from("utenti").delete().eq("id", req.params.id);
  res.json({ ok: true });
});

// GET /api/admin/post
router.get("/post", async (req, res) => {
  const { data, error } = await supabase.from("post")
    .select("id, titolo, testo, autore_nome, voti, stato, created_at, scuola_id, scuole(nome), argomento_id, argomenti(nome)")
    .order("created_at", { ascending: false });
  if (error) return res.status(500).json({ errore: "Errore" });
  res.json(data);
});

// DELETE /api/admin/post/:id
router.delete("/post/:id", async (req, res) => {
  await supabase.from("post").delete().eq("id", req.params.id);
  res.json({ ok: true });
});

// GET /api/admin/commenti
router.get("/commenti", async (req, res) => {
  const { data, error } = await supabase.from("commenti")
    .select("id, testo, autore_nome, created_at, post_id, post(titolo, scuola_id, scuole(nome))")
    .order("created_at", { ascending: false });
  if (error) return res.status(500).json({ errore: "Errore" });
  res.json(data);
});

// DELETE /api/admin/commenti/:id
router.delete("/commenti/:id", async (req, res) => {
  await supabase.from("commenti").delete().eq("id", req.params.id);
  res.json({ ok: true });
});

// GET /api/admin/visite
router.get("/visite", async (req, res) => {
  const oggi = new Date(); oggi.setHours(0, 0, 0, 0);
  const sette = new Date(oggi); sette.setDate(sette.getDate() - 7);
  const trenta = new Date(oggi); trenta.setDate(trenta.getDate() - 30);

  const { data: visite } = await supabase.from("visite_home").select("created_at, device, browser, os");
  if (!visite) return res.json({ totale: 0, oggi: 0, ultimi_7: 0, ultimi_30: 0 });

  res.json({
    totale: visite.length,
    oggi: visite.filter(v => new Date(v.created_at) >= oggi).length,
    ultimi_7: visite.filter(v => new Date(v.created_at) >= sette).length,
    ultimi_30: visite.filter(v => new Date(v.created_at) >= trenta).length,
  });
});

module.exports = router;
