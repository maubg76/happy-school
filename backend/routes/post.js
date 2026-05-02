const express = require("express");
const supabase = require("../services/supabase");
const auth = require("../middleware/auth");
const { moderaPost } = require("../services/claude");
const { notificaAdminViolazionePost } = require("../services/email");
const router = express.Router();

// GET /api/post/:scuola_id — feed pubblico
router.get("/:scuola_id", async (req, res) => {
  const { scuola_id } = req.params;
  const { argomento_id } = req.query;

  let query = supabase
    .from("post")
    .select("id, titolo, testo, autore_nome, voti, created_at, argomento_id, argomenti(nome, emoji, colore)")
    .eq("scuola_id", scuola_id)
    .eq("stato", "approvato")
    .order("created_at", { ascending: false });

  if (argomento_id) query = query.eq("argomento_id", argomento_id);

  const { data, error } = await query;
  if (error) return res.status(500).json({ errore: "Errore caricamento post" });
  res.json(data);
});

// POST /api/post — crea post con moderazione AI
router.post("/", auth, async (req, res) => {
  const { argomento_id, titolo, testo } = req.body;
  const { scuola_id, scuola_nome, nome, mostra_nome, pseudonimo } = req.utente;

  if (!argomento_id) return res.status(400).json({ errore: "Argomento obbligatorio" });
  if (!titolo?.trim() || titolo.trim().length < 5) return res.status(400).json({ errore: "Titolo troppo breve (minimo 5 caratteri)" });
  if (titolo.trim().length > 150) return res.status(400).json({ errore: "Titolo troppo lungo (massimo 150 caratteri)" });
  if (!testo?.trim() || testo.trim().length < 30) return res.status(400).json({ errore: "Testo troppo breve (minimo 30 caratteri)" });
  if (testo.trim().length > 3000) return res.status(400).json({ errore: "Testo troppo lungo (massimo 3000 caratteri)" });

  const { data: argomento } = await supabase.from("argomenti").select("nome").eq("id", argomento_id).eq("scuola_id", scuola_id).single();
  if (!argomento) return res.status(400).json({ errore: "Argomento non valido" });

  const autore_nome = mostra_nome ? nome : (pseudonimo || "Anonimo");

  const moderazione = await moderaPost({ scuola_nome, argomento: argomento.nome, titolo: titolo.trim(), testo: testo.trim() });

  if (moderazione.decisione === "rifiutato") {
    await notificaAdminViolazionePost({ utente_nome: nome, scuola_nome, argomento: argomento.nome, titolo: titolo.trim(), testo: testo.trim(), motivazione: moderazione.motivazione });
    return res.status(422).json({ rifiutato: true, motivazione: moderazione.motivazione });
  }

  const { data: post, error } = await supabase.from("post")
    .insert({ scuola_id, argomento_id, autore_id: req.utente.id, autore_nome, titolo: titolo.trim(), testo: testo.trim() })
    .select("id, titolo, testo, autore_nome, voti, created_at, argomento_id, argomenti(nome, emoji, colore)")
    .single();

  if (error) {
    console.error(error);
    return res.status(500).json({ errore: "Errore durante la pubblicazione" });
  }

  res.status(201).json(post);
});

// POST /api/post/:id/vota
router.post("/:id/vota", auth, async (req, res) => {
  const { id } = req.params;
  const utente_id = req.utente.id;

  const { data: esistente } = await supabase.from("voti_post").select("id").eq("utente_id", utente_id).eq("post_id", id).single();

  if (esistente) {
    await supabase.from("voti_post").delete().eq("id", esistente.id);
    await supabase.from("post").update({ voti: supabase.rpc ? undefined : undefined }).eq("id", id);
    await supabase.rpc("decrementa_voti_post", { post_id: id }).catch(() => {});
    // fallback manuale
    const { data: post } = await supabase.from("post").select("voti").eq("id", id).single();
    if (post) await supabase.from("post").update({ voti: Math.max(0, post.voti - 1) }).eq("id", id);
    return res.json({ voto: false });
  }

  await supabase.from("voti_post").insert({ utente_id, post_id: id });
  const { data: post } = await supabase.from("post").select("voti").eq("id", id).single();
  if (post) await supabase.from("post").update({ voti: post.voti + 1 }).eq("id", id);
  res.json({ voto: true });
});

// DELETE /api/post/:id
router.delete("/:id", auth, async (req, res) => {
  const { data: post } = await supabase.from("post").select("autore_id, scuola_id").eq("id", req.params.id).single();
  if (!post) return res.status(404).json({ errore: "Post non trovato" });

  const isAutore = post.autore_id === req.utente.id;
  const isReferente = req.utente.ruolo === "referente" && post.scuola_id === req.utente.scuola_id;
  const isAdmin = req.utente.is_admin;

  if (!isAutore && !isReferente && !isAdmin) {
    return res.status(403).json({ errore: "Non autorizzato" });
  }

  await supabase.from("post").delete().eq("id", req.params.id);
  res.json({ ok: true });
});

module.exports = router;
