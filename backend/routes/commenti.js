const express = require("express");
const supabase = require("../services/supabase");
const auth = require("../middleware/auth");
const { moderaCommento } = require("../services/claude");
const { notificaAdminViolazioneCommento } = require("../services/email");
const router = express.Router();

// GET /api/commenti/:post_id
router.get("/:post_id", async (req, res) => {
  const { data, error } = await supabase
    .from("commenti")
    .select("id, testo, autore_nome, created_at")
    .eq("post_id", req.params.post_id)
    .order("created_at");
  if (error) return res.status(500).json({ errore: "Errore caricamento commenti" });
  res.json(data);
});

// POST /api/commenti/:post_id
router.post("/:post_id", auth, async (req, res) => {
  const { testo } = req.body;
  const { nome, mostra_nome, pseudonimo, scuola_nome } = req.utente;

  if (!testo?.trim() || testo.trim().length < 10) return res.status(400).json({ errore: "Commento troppo breve (minimo 10 caratteri)" });
  if (testo.trim().length > 500) return res.status(400).json({ errore: "Commento troppo lungo (massimo 500 caratteri)" });

  const { data: post } = await supabase.from("post").select("id, testo, bloccato, scuola_id").eq("id", req.params.post_id).single();
  if (!post) return res.status(404).json({ errore: "Post non trovato" });
  if (post.bloccato) return res.status(403).json({ errore: "I commenti per questo post sono stati chiusi" });

  const autore_nome = mostra_nome ? nome : (pseudonimo || "Anonimo");

  const moderazione = await moderaCommento({ scuola_nome, testo_post: post.testo, testo_commento: testo.trim() });

  if (moderazione.decisione === "rifiutato") {
    await notificaAdminViolazioneCommento({ utente_nome: nome, scuola_nome, testo_post: post.testo, testo_commento: testo.trim(), motivazione: moderazione.motivazione });
    return res.status(422).json({ rifiutato: true, motivazione: moderazione.motivazione });
  }

  const { data: commento, error } = await supabase.from("commenti")
    .insert({ post_id: req.params.post_id, autore_id: req.utente.id, autore_nome, testo: testo.trim() })
    .select("id, testo, autore_nome, created_at").single();

  if (error) {
    console.error(error);
    return res.status(500).json({ errore: "Errore durante la pubblicazione del commento" });
  }

  res.status(201).json(commento);
});

// DELETE /api/commenti/:id
router.delete("/:id", auth, async (req, res) => {
  const { data: commento } = await supabase
    .from("commenti").select("autore_id, post_id").eq("id", req.params.id).single();
  if (!commento) return res.status(404).json({ errore: "Commento non trovato" });

  const { data: post } = await supabase.from("post").select("scuola_id").eq("id", commento.post_id).single();
  const isAutore = commento.autore_id === req.utente.id;
  const isReferente = req.utente.ruolo === "referente" && post?.scuola_id === req.utente.scuola_id;
  const isAdmin = req.utente.is_admin;

  if (!isAutore && !isReferente && !isAdmin) return res.status(403).json({ errore: "Non autorizzato" });

  await supabase.from("commenti").delete().eq("id", req.params.id);
  res.json({ ok: true });
});

module.exports = router;
