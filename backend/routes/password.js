const express = require("express");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const supabase = require("../services/supabase");
const { inviaEmailRecuperoPassword } = require("../services/email");
const router = express.Router();

router.post("/recupera", async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ errore: "Email obbligatoria" });

  const { data: utente } = await supabase.from("utenti").select("id, nome, email").eq("email", email.toLowerCase()).single();
  if (!utente) return res.json({ ok: true });

  const token = crypto.randomBytes(32).toString("hex");
  const scadenza = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  await supabase.from("password_reset_tokens").insert({ utente_id: utente.id, token, scadenza });

  const link = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;
  await inviaEmailRecuperoPassword({ email: utente.email, link });
  res.json({ ok: true });
});

router.post("/verifica-token", async (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ errore: "Token mancante" });
  const { data } = await supabase.from("password_reset_tokens")
    .select("id").eq("token", token).eq("usato", false).gte("scadenza", new Date().toISOString()).single();
  if (!data) return res.status(400).json({ errore: "Link non valido o scaduto" });
  res.json({ valido: true });
});

router.post("/reset", async (req, res) => {
  const { token, nuova_password } = req.body;
  if (!token || !nuova_password) return res.status(400).json({ errore: "Dati mancanti" });
  if (nuova_password.length < 8) return res.status(400).json({ errore: "La password deve avere almeno 8 caratteri" });

  const { data: reset } = await supabase.from("password_reset_tokens")
    .select("id, utente_id").eq("token", token).eq("usato", false).gte("scadenza", new Date().toISOString()).single();
  if (!reset) return res.status(400).json({ errore: "Link non valido o scaduto" });

  const password_hash = await bcrypt.hash(nuova_password, 12);
  await supabase.from("utenti").update({ password_hash }).eq("id", reset.utente_id);
  await supabase.from("password_reset_tokens").update({ usato: true }).eq("id", reset.id);
  res.json({ ok: true });
});

module.exports = router;
