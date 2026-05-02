const express = require("express");
const supabase = require("../services/supabase");
const referenteAuth = require("../middleware/referenteAuth");
const router = express.Router();

router.use(referenteAuth);

// GET /api/referente/stats
router.get("/stats", async (req, res) => {
  const sid = req.scuola_id;
  const [utenti, post, commenti] = await Promise.all([
    supabase.from("utenti").select("ruolo").eq("scuola_id", sid),
    supabase.from("post").select("id", { count: "exact", head: true }).eq("scuola_id", sid),
    supabase.from("commenti").select("post_id, post!inner(scuola_id)").eq("post.scuola_id", sid),
  ]);
  res.json({
    totale_utenti: utenti.data?.length ?? 0,
    studenti: utenti.data?.filter(u => u.ruolo === "studente").length ?? 0,
    docenti: utenti.data?.filter(u => u.ruolo === "docente").length ?? 0,
    totale_post: post.count ?? 0,
    totale_commenti: commenti.data?.length ?? 0,
  });
});

// GET /api/referente/utenti
router.get("/utenti", async (req, res) => {
  const { data, error } = await supabase.from("utenti")
    .select("id, nome, pseudonimo, mostra_nome, email, ruolo, bloccato, verificato, data_iscrizione")
    .eq("scuola_id", req.scuola_id)
    .order("data_iscrizione", { ascending: false });
  if (error) return res.status(500).json({ errore: "Errore" });
  res.json(data);
});

// PATCH /api/referente/utenti/:id/blocca
router.patch("/utenti/:id/blocca", async (req, res) => {
  const { data: u } = await supabase.from("utenti").select("bloccato, scuola_id, ruolo").eq("id", req.params.id).single();
  if (!u || u.scuola_id !== req.scuola_id) return res.status(404).json({ errore: "Utente non trovato" });
  if (u.ruolo === "referente" || u.ruolo === "admin") return res.status(403).json({ errore: "Non puoi bloccare questo utente" });
  await supabase.from("utenti").update({ bloccato: !u.bloccato }).eq("id", req.params.id);
  res.json({ ok: true, bloccato: !u.bloccato });
});

// GET /api/referente/post
router.get("/post", async (req, res) => {
  const { data, error } = await supabase.from("post")
    .select("id, titolo, testo, autore_nome, voti, stato, bloccato, created_at, argomento_id, argomenti(nome, emoji)")
    .eq("scuola_id", req.scuola_id)
    .order("created_at", { ascending: false });
  if (error) return res.status(500).json({ errore: "Errore" });
  res.json(data);
});

// DELETE /api/referente/post/:id
router.delete("/post/:id", async (req, res) => {
  const { data: post } = await supabase.from("post").select("scuola_id").eq("id", req.params.id).single();
  if (!post || post.scuola_id !== req.scuola_id) return res.status(404).json({ errore: "Post non trovato" });
  await supabase.from("post").delete().eq("id", req.params.id);
  res.json({ ok: true });
});

// PATCH /api/referente/post/:id/blocca — blocca/sblocca commenti
router.patch("/post/:id/blocca", async (req, res) => {
  const { data: post } = await supabase.from("post").select("scuola_id, bloccato").eq("id", req.params.id).single();
  if (!post || post.scuola_id !== req.scuola_id) return res.status(404).json({ errore: "Post non trovato" });
  await supabase.from("post").update({ bloccato: !post.bloccato }).eq("id", req.params.id);
  res.json({ ok: true, bloccato: !post.bloccato });
});

// GET /api/referente/commenti
router.get("/commenti", async (req, res) => {
  const { data, error } = await supabase.from("commenti")
    .select("id, testo, autore_nome, created_at, post_id, post!inner(titolo, scuola_id)")
    .eq("post.scuola_id", req.scuola_id)
    .order("created_at", { ascending: false });
  if (error) return res.status(500).json({ errore: "Errore" });
  res.json(data);
});

// DELETE /api/referente/commenti/:id
router.delete("/commenti/:id", async (req, res) => {
  const { data: c } = await supabase.from("commenti").select("post_id").eq("id", req.params.id).single();
  if (!c) return res.status(404).json({ errore: "Commento non trovato" });
  const { data: post } = await supabase.from("post").select("scuola_id").eq("id", c.post_id).single();
  if (!post || post.scuola_id !== req.scuola_id) return res.status(403).json({ errore: "Non autorizzato" });
  await supabase.from("commenti").delete().eq("id", req.params.id);
  res.json({ ok: true });
});

// GET /api/referente/argomenti
router.get("/argomenti", async (req, res) => {
  const { data, error } = await supabase.from("argomenti")
    .select("id, nome, emoji, colore, attivo, ordine")
    .eq("scuola_id", req.scuola_id)
    .order("ordine");
  if (error) return res.status(500).json({ errore: "Errore" });
  res.json(data);
});

// POST /api/referente/argomenti
router.post("/argomenti", async (req, res) => {
  const { nome, emoji = "📝", colore = "#3b82f6" } = req.body;
  if (!nome?.trim()) return res.status(400).json({ errore: "Nome obbligatorio" });

  const { count } = await supabase.from("argomenti").select("id", { count: "exact", head: true }).eq("scuola_id", req.scuola_id);
  if (count >= 12) return res.status(400).json({ errore: "Massimo 12 argomenti per scuola" });

  const { data, error } = await supabase.from("argomenti")
    .insert({ scuola_id: req.scuola_id, nome: nome.trim(), emoji, colore, ordine: count ?? 0 })
    .select().single();
  if (error) return res.status(500).json({ errore: "Errore" });
  res.status(201).json(data);
});

// PATCH /api/referente/argomenti/:id
router.patch("/argomenti/:id", async (req, res) => {
  const { nome, emoji, colore, attivo } = req.body;
  const { data: arg } = await supabase.from("argomenti").select("scuola_id").eq("id", req.params.id).single();
  if (!arg || arg.scuola_id !== req.scuola_id) return res.status(404).json({ errore: "Argomento non trovato" });

  const update = {};
  if (nome !== undefined) update.nome = nome.trim();
  if (emoji !== undefined) update.emoji = emoji;
  if (colore !== undefined) update.colore = colore;
  if (attivo !== undefined) update.attivo = attivo;

  const { data, error } = await supabase.from("argomenti").update(update).eq("id", req.params.id).select().single();
  if (error) return res.status(500).json({ errore: "Errore" });
  res.json(data);
});

module.exports = router;
