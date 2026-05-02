const express = require("express");
const { Resend } = require("resend");
const supabase = require("../services/supabase");
const { inviaOtpContatto } = require("../services/email");
const authOptional = require("../middleware/authOptional");
const router = express.Router();
const resend = new Resend(process.env.RESEND_API_KEY);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

router.post("/otp", async (req, res) => {
  const { email } = req.body;
  const emailTrim = email?.trim() || "";
  if (!emailTrim || !EMAIL_RE.test(emailTrim)) return res.status(400).json({ errore: "Email non valida" });

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const scadenza = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  const { error } = await supabase.from("otp_contatti").insert({ email: emailTrim.toLowerCase(), otp, scadenza });
  if (error) return res.status(500).json({ errore: "Errore nell'invio del codice." });

  try {
    await inviaOtpContatto({ email: emailTrim, otp });
  } catch (err) {
    const msg = err?.message ?? String(err);
    console.error("Errore invio OTP:", msg);
    await supabase.from("otp_contatti").delete().eq("email", emailTrim.toLowerCase()).eq("otp", otp);
    return res.status(500).json({ errore: `Errore invio OTP: ${msg}` });
  }

  res.json({ ok: true });
});

router.post("/", authOptional, async (req, res) => {
  const { nome, email, messaggio, otp } = req.body;
  const utenteLoggato = req.utente;

  const mittenteName = utenteLoggato ? utenteLoggato.nome : nome?.trim();
  const mittenteEmail = utenteLoggato ? utenteLoggato.email : email?.trim() || "";

  if (!mittenteName) return res.status(400).json({ errore: "Il nome è obbligatorio" });
  if (!utenteLoggato && (!mittenteEmail || !EMAIL_RE.test(mittenteEmail))) return res.status(400).json({ errore: "Email non valida" });
  if (!messaggio?.trim()) return res.status(400).json({ errore: "Il messaggio è obbligatorio" });
  if (messaggio.trim().length < 10) return res.status(400).json({ errore: "Messaggio troppo breve (minimo 10 caratteri)" });
  if (messaggio.trim().length > 2000) return res.status(400).json({ errore: "Messaggio troppo lungo (massimo 2000 caratteri)" });

  if (!utenteLoggato) {
    if (!otp) return res.status(400).json({ errore: "Codice di verifica obbligatorio" });
    const { data: otpRecord } = await supabase.from("otp_contatti").select("id")
      .eq("email", mittenteEmail.toLowerCase()).eq("otp", otp.trim()).eq("usato", false)
      .gte("scadenza", new Date().toISOString()).order("scadenza", { ascending: false }).limit(1).single();
    if (!otpRecord) return res.status(401).json({ errore: "Codice non valido o scaduto" });
    await supabase.from("otp_contatti").update({ usato: true }).eq("id", otpRecord.id);
  }

  try {
    const { error } = await resend.emails.send({
      from: process.env.EMAIL_FROM,
      to: process.env.CONTACT_EMAIL,
      reply_to: mittenteEmail || undefined,
      subject: `[Happy School] Messaggio da ${mittenteName}`,
      html: `<div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;padding:40px 20px;">
        <h2 style="color:#1a56db;">Nuovo messaggio di contatto</h2>
        <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
          <tr><td style="padding:6px 0;color:#6b7280;width:80px;">Da</td><td style="padding:6px 0;font-weight:bold;">${mittenteName}</td></tr>
          <tr><td style="padding:6px 0;color:#6b7280;">Email</td><td style="padding:6px 0;">${mittenteEmail}</td></tr>
          ${utenteLoggato?.scuola_nome ? `<tr><td style="padding:6px 0;color:#6b7280;">Scuola</td><td style="padding:6px 0;">${utenteLoggato.scuola_nome}</td></tr>` : ""}
          ${utenteLoggato?.ruolo ? `<tr><td style="padding:6px 0;color:#6b7280;">Ruolo</td><td style="padding:6px 0;">${utenteLoggato.ruolo}</td></tr>` : ""}
        </table>
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:0 0 20px;">
        <p style="white-space:pre-wrap;line-height:1.7;">${messaggio.trim()}</p>
      </div>`,
    });
    if (error) throw new Error(error.message ?? JSON.stringify(error));
  } catch (err) {
    console.error("Errore invio email contatto:", err);
    return res.status(500).json({ errore: "Errore nell'invio del messaggio. Riprova." });
  }

  res.json({ ok: true });
});

module.exports = router;
