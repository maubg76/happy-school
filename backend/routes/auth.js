const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const supabase = require("../services/supabase");
const { inviaEmailVerifica } = require("../services/email");
const auth = require("../middleware/auth");
const router = express.Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function isAdmin(email) {
  const hash = crypto.createHash("sha256").update(email.toLowerCase()).digest("hex");
  return hash === process.env.ADMIN_EMAIL_HASH;
}

function generaToken(utente) {
  return jwt.sign({
    id: utente.id,
    nome: utente.nome,
    email: utente.email,
    ruolo: utente.ruolo,
    scuola_id: utente.scuola_id ?? null,
    scuola_nome: utente.scuola_nome ?? null,
    is_admin: isAdmin(utente.email),
    mostra_nome: utente.mostra_nome ?? true,
    pseudonimo: utente.pseudonimo ?? null,
    data_iscrizione: utente.data_iscrizione,
  }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

function utentePublic(u) {
  return {
    id: u.id, nome: u.nome, email: u.email, ruolo: u.ruolo,
    scuola_id: u.scuola_id ?? null, scuola_nome: u.scuola_nome ?? null,
    is_admin: isAdmin(u.email), mostra_nome: u.mostra_nome ?? true,
    pseudonimo: u.pseudonimo ?? null, data_iscrizione: u.data_iscrizione,
  };
}

// POST /api/auth/registra
router.post("/registra", async (req, res) => {
  const { nome, email, password, scuola_id, ruolo, mostra_nome = true, pseudonimo = "" } = req.body;

  if (!nome?.trim() || !email || !password || !scuola_id || !ruolo) {
    return res.status(400).json({ errore: "Tutti i campi sono obbligatori" });
  }
  if (!["studente", "docente"].includes(ruolo)) {
    return res.status(400).json({ errore: "Ruolo non valido" });
  }
  if (!EMAIL_RE.test(email)) {
    return res.status(400).json({ errore: "Email non valida" });
  }
  if (password.length < 8) {
    return res.status(400).json({ errore: "La password deve avere almeno 8 caratteri" });
  }
  if (!mostra_nome) {
    if (!pseudonimo || pseudonimo.trim().length < 2) return res.status(400).json({ errore: "Inserisci uno pseudonimo (minimo 2 caratteri)" });
    if (pseudonimo.trim().length > 30) return res.status(400).json({ errore: "Lo pseudonimo non può superare i 30 caratteri" });
  }

  const { data: scuola } = await supabase.from("scuole").select("id, nome, stato").eq("id", scuola_id).single();
  if (!scuola || scuola.stato !== "approvata") {
    return res.status(400).json({ errore: "Scuola non trovata o non ancora attiva" });
  }

  const { data: emailEsiste } = await supabase.from("utenti").select("id").eq("email", email.toLowerCase()).single();
  if (emailEsiste) return res.status(409).json({ errore: "Email già registrata" });

  const password_hash = await bcrypt.hash(password, 12);
  const token_verifica = crypto.randomBytes(32).toString("hex");

  const { data: nuovo, error } = await supabase.from("utenti")
    .insert({ nome: nome.trim(), email: email.toLowerCase(), password_hash, scuola_id, ruolo, mostra_nome: !!mostra_nome, pseudonimo: mostra_nome ? null : pseudonimo.trim(), verificato: false, token_verifica })
    .select().single();

  if (error) {
    console.error(error);
    return res.status(500).json({ errore: "Errore durante la registrazione" });
  }

  const link = `${process.env.FRONTEND_URL}/verifica-email?token=${token_verifica}`;
  await inviaEmailVerifica({ nome: nuovo.nome, email: nuovo.email, link });

  res.status(201).json({ da_verificare: true });
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ errore: "Email e password obbligatori" });

  const { data: utente } = await supabase
    .from("utenti")
    .select("*, scuole(nome)")
    .eq("email", email.toLowerCase())
    .single();

  if (!utente) return res.status(401).json({ errore: "Credenziali errate" });
  const ok = await bcrypt.compare(password, utente.password_hash);
  if (!ok) return res.status(401).json({ errore: "Credenziali errate" });
  if (utente.bloccato) return res.status(403).json({ errore: "Account bloccato. Contatta il referente scolastico." });
  if (!utente.verificato) return res.status(401).json({ errore: "Devi verificare la tua email prima di accedere.", da_verificare: true });

  const utenteConScuola = { ...utente, scuola_nome: utente.scuole?.nome ?? null };
  const token = generaToken(utenteConScuola);
  res.json({ token, utente: utentePublic(utenteConScuola) });
});

// GET /api/auth/verifica-email?token=xxx
router.get("/verifica-email", async (req, res) => {
  const { token } = req.query;
  if (!token) return res.status(400).json({ errore: "Token mancante" });

  const { data: utente } = await supabase
    .from("utenti").select("*, scuole(nome)")
    .eq("token_verifica", token).eq("verificato", false).single();

  if (!utente) return res.status(400).json({ errore: "Link non valido o già utilizzato" });

  await supabase.from("utenti").update({ verificato: true, token_verifica: null }).eq("id", utente.id);

  const utenteConScuola = { ...utente, verificato: true, token_verifica: null, scuola_nome: utente.scuole?.nome ?? null };
  const jwt_token = generaToken(utenteConScuola);
  res.json({ token: jwt_token, utente: utentePublic(utenteConScuola) });
});

// POST /api/auth/resend-verifica
router.post("/resend-verifica", async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ errore: "Email obbligatoria" });

  const { data: utente } = await supabase.from("utenti")
    .select("id, nome, email, verificato").eq("email", email.toLowerCase()).eq("verificato", false).single();

  if (!utente) return res.json({ ok: true });

  const token_verifica = crypto.randomBytes(32).toString("hex");
  await supabase.from("utenti").update({ token_verifica }).eq("id", utente.id);
  const link = `${process.env.FRONTEND_URL}/verifica-email?token=${token_verifica}`;
  await inviaEmailVerifica({ nome: utente.nome, email: utente.email, link });
  res.json({ ok: true });
});

// GET /api/auth/setup-referente?token=xxx — valida il token di setup
router.get("/setup-referente", async (req, res) => {
  const { token } = req.query;
  if (!token) return res.status(400).json({ errore: "Token mancante" });

  const { data: scuola } = await supabase.from("scuole")
    .select("id, nome, tipo, citta")
    .eq("setup_token", token)
    .gte("setup_token_scadenza", new Date().toISOString())
    .single();

  if (!scuola) return res.status(400).json({ errore: "Link non valido o scaduto" });
  res.json({ valido: true, scuola: { id: scuola.id, nome: scuola.nome, tipo: scuola.tipo, citta: scuola.citta } });
});

// POST /api/auth/completa-referente — crea l'account referente
router.post("/completa-referente", async (req, res) => {
  const { token, nome, email, password, mostra_nome = true, pseudonimo = "" } = req.body;
  if (!token || !nome?.trim() || !email || !password) {
    return res.status(400).json({ errore: "Tutti i campi sono obbligatori" });
  }
  if (!EMAIL_RE.test(email)) return res.status(400).json({ errore: "Email non valida" });
  if (password.length < 8) return res.status(400).json({ errore: "La password deve avere almeno 8 caratteri" });

  const { data: scuola } = await supabase.from("scuole")
    .select("id, nome").eq("setup_token", token)
    .gte("setup_token_scadenza", new Date().toISOString()).single();

  if (!scuola) return res.status(400).json({ errore: "Link non valido o scaduto" });

  const { data: emailEsiste } = await supabase.from("utenti").select("id").eq("email", email.toLowerCase()).single();
  if (emailEsiste) return res.status(409).json({ errore: "Email già registrata" });

  const password_hash = await bcrypt.hash(password, 12);
  const { data: utente, error } = await supabase.from("utenti")
    .insert({ nome: nome.trim(), email: email.toLowerCase(), password_hash, scuola_id: scuola.id, ruolo: "referente", mostra_nome: !!mostra_nome, pseudonimo: mostra_nome ? null : pseudonimo.trim(), verificato: true })
    .select().single();

  if (error) {
    console.error(error);
    return res.status(500).json({ errore: "Errore durante la creazione dell'account" });
  }

  await supabase.from("scuole").update({ setup_token: null, setup_token_scadenza: null }).eq("id", scuola.id);

  const utenteConScuola = { ...utente, scuola_nome: scuola.nome };
  const jwt_token = generaToken(utenteConScuola);
  res.status(201).json({ token: jwt_token, utente: utentePublic(utenteConScuola) });
});

// PATCH /api/auth/privacy
router.patch("/privacy", auth, async (req, res) => {
  const { mostra_nome, pseudonimo = "" } = req.body;
  if (typeof mostra_nome !== "boolean") return res.status(400).json({ errore: "mostra_nome deve essere true o false" });
  if (!mostra_nome) {
    if (!pseudonimo || pseudonimo.trim().length < 2) return res.status(400).json({ errore: "Inserisci uno pseudonimo (minimo 2 caratteri)" });
    if (pseudonimo.trim().length > 30) return res.status(400).json({ errore: "Lo pseudonimo non può superare i 30 caratteri" });
  }

  const { data: utente, error } = await supabase.from("utenti")
    .update({ mostra_nome, pseudonimo: mostra_nome ? null : pseudonimo.trim() })
    .eq("id", req.utente.id).select("*, scuole(nome)").single();

  if (error) return res.status(500).json({ errore: "Errore aggiornamento" });
  const utenteConScuola = { ...utente, scuola_nome: utente.scuole?.nome ?? null };
  const token = generaToken(utenteConScuola);
  res.json({ token, utente: utentePublic(utenteConScuola) });
});

module.exports = router;
