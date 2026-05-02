const express = require("express");
const supabase = require("../services/supabase");
const { inviaEmailConfermaRichiesta, notificaAdminNuovaScuola } = require("../services/email");
const router = express.Router();

const TIPI_SCUOLA = ["media", "liceo", "tecnico", "professionale", "altro"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// GET /api/scuole — lista scuole approvate (pubblica)
router.get("/", async (req, res) => {
  const { data, error } = await supabase
    .from("scuole")
    .select("id, nome, tipo, citta, provincia")
    .eq("stato", "approvata")
    .order("nome");
  if (error) return res.status(500).json({ errore: "Errore caricamento scuole" });
  res.json(data);
});

// POST /api/scuole/richiedi — richiesta nuova scuola (pubblica)
router.post("/richiedi", async (req, res) => {
  const { nome, tipo, citta, provincia, indirizzo, codice_meccanografico, richiedente_nome, richiedente_email, richiedente_ruolo, motivazione } = req.body;

  if (!nome?.trim() || !tipo || !citta?.trim() || !provincia?.trim() || !richiedente_nome?.trim() || !richiedente_email || !richiedente_ruolo) {
    return res.status(400).json({ errore: "Tutti i campi obbligatori devono essere compilati" });
  }
  if (!TIPI_SCUOLA.includes(tipo)) return res.status(400).json({ errore: "Tipo scuola non valido" });
  if (!EMAIL_RE.test(richiedente_email)) return res.status(400).json({ errore: "Email non valida" });
  if (!["docente", "dirigente", "personale_ata"].includes(richiedente_ruolo)) {
    return res.status(400).json({ errore: "Ruolo richiedente non valido" });
  }
  if (!motivazione || motivazione.trim().length < 30) {
    return res.status(400).json({ errore: "Scrivi una motivazione di almeno 30 caratteri" });
  }

  const { error } = await supabase.from("scuole").insert({
    nome: nome.trim(), tipo, citta: citta.trim(), provincia: provincia.trim().toUpperCase(),
    indirizzo: indirizzo?.trim() || null, codice_meccanografico: codice_meccanografico?.trim() || null,
    richiedente_nome: richiedente_nome.trim(), richiedente_email: richiedente_email.toLowerCase(),
    richiedente_ruolo, motivazione: motivazione.trim(), stato: "in_attesa",
  });

  if (error) {
    console.error(error);
    return res.status(500).json({ errore: "Errore durante l'invio della richiesta" });
  }

  await inviaEmailConfermaRichiesta({ nome: richiedente_nome.trim(), email: richiedente_email, nome_scuola: nome.trim() });
  await notificaAdminNuovaScuola({ nome_scuola: nome.trim(), tipo, citta: citta.trim(), richiedente_nome: richiedente_nome.trim(), richiedente_email, richiedente_ruolo, motivazione: motivazione.trim() });

  res.json({ ok: true });
});

module.exports = router;
