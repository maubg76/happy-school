const { Resend } = require("resend");
const resend = new Resend(process.env.RESEND_API_KEY);

const LOGO = `<div style="text-align:center;margin-bottom:32px;">
  <h1 style="font-size:26px;color:#1a56db;margin-bottom:4px;">🏫 Happy School</h1>
  <p style="color:#6b7280;font-size:13px;letter-spacing:2px;text-transform:uppercase;">Il blog della tua scuola</p>
</div>`;

const FOOTER = `<hr style="border:none;border-top:1px solid #e5e7eb;margin:28px 0 16px;">
<p style="color:#9ca3af;font-size:12px;text-align:center;">Happy School — Blog scolastico italiano</p>`;

async function send(options) {
  const { error } = await resend.emails.send(options);
  if (error) throw new Error(error.message ?? JSON.stringify(error));
}

async function inviaEmailVerifica({ nome, email, link }) {
  try {
    await send({
      from: process.env.EMAIL_FROM,
      to: email,
      subject: "✅ Verifica la tua email — Happy School",
      html: `<div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;padding:40px 20px;">
        ${LOGO}
        <p style="color:#111827;font-size:15px;line-height:1.8;">Ciao <strong>${nome}</strong>,</p>
        <p style="color:#111827;font-size:15px;line-height:1.8;margin-bottom:28px;">Grazie per esserti iscritto/a! Clicca il pulsante qui sotto per attivare il tuo account.</p>
        <div style="text-align:center;margin:32px 0;">
          <a href="${link}" style="background:#1a56db;color:#fff;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:700;font-size:15px;display:inline-block;">✅ Verifica email e accedi</a>
        </div>
        <p style="color:#6b7280;font-size:12px;margin-top:20px;">Il link scade dopo 24 ore. Se non hai creato un account su Happy School, ignora questa email.</p>
        ${FOOTER}
      </div>`,
    });
  } catch (err) {
    console.error("Errore invio email verifica:", err?.message);
  }
}

async function inviaEmailConfermaRichiesta({ nome, email, nome_scuola }) {
  try {
    await send({
      from: process.env.EMAIL_FROM,
      to: email,
      subject: "📬 Richiesta ricevuta — Happy School",
      html: `<div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;padding:40px 20px;">
        ${LOGO}
        <p style="color:#111827;font-size:15px;line-height:1.8;">Ciao <strong>${nome}</strong>,</p>
        <p style="color:#111827;font-size:15px;line-height:1.8;">Abbiamo ricevuto la richiesta di attivazione del blog per <strong>${nome_scuola}</strong>.</p>
        <p style="color:#111827;font-size:15px;line-height:1.8;">Il nostro team la esaminerà e ti contatteremo entro qualche giorno lavorativo con una risposta.</p>
        ${FOOTER}
      </div>`,
    });
  } catch (err) {
    console.error("Errore invio email conferma richiesta:", err?.message);
  }
}

async function notificaAdminNuovaScuola({ nome_scuola, tipo, citta, richiedente_nome, richiedente_email, richiedente_ruolo, motivazione }) {
  try {
    await send({
      from: process.env.EMAIL_FROM,
      to: process.env.CONTACT_EMAIL,
      subject: `🏫 Nuova richiesta scuola — ${nome_scuola}`,
      html: `<div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;padding:40px 20px;">
        ${LOGO}
        <p style="color:#111827;font-size:15px;">È arrivata una nuova richiesta di attivazione blog.</p>
        <table style="width:100%;border-collapse:collapse;margin:20px 0;font-size:14px;">
          <tr><td style="padding:7px 0;color:#6b7280;width:140px;">Scuola</td><td style="padding:7px 0;color:#111827;font-weight:bold;">${nome_scuola}</td></tr>
          <tr><td style="padding:7px 0;color:#6b7280;">Tipo</td><td style="padding:7px 0;color:#111827;">${tipo}</td></tr>
          <tr><td style="padding:7px 0;color:#6b7280;">Città</td><td style="padding:7px 0;color:#111827;">${citta}</td></tr>
          <tr><td style="padding:7px 0;color:#6b7280;">Richiedente</td><td style="padding:7px 0;color:#111827;">${richiedente_nome} (${richiedente_ruolo})</td></tr>
          <tr><td style="padding:7px 0;color:#6b7280;">Email</td><td style="padding:7px 0;color:#111827;">${richiedente_email}</td></tr>
          <tr><td style="padding:7px 0;color:#6b7280;vertical-align:top;">Motivazione</td><td style="padding:7px 0;color:#111827;">${motivazione}</td></tr>
        </table>
        <p style="color:#6b7280;font-size:13px;">Accedi alla dashboard admin per approvare o rifiutare la richiesta.</p>
        ${FOOTER}
      </div>`,
    });
  } catch (err) {
    console.error("Errore notifica admin nuova scuola:", err?.message);
  }
}

async function inviaEmailScuolaApprovata({ nome, email, nome_scuola, setup_link }) {
  try {
    await send({
      from: process.env.EMAIL_FROM,
      to: email,
      subject: `🎉 ${nome_scuola} è su Happy School!`,
      html: `<div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;padding:40px 20px;">
        ${LOGO}
        <p style="color:#111827;font-size:15px;line-height:1.8;">Ciao <strong>${nome}</strong>,</p>
        <p style="color:#111827;font-size:15px;line-height:1.8;">La richiesta per <strong>${nome_scuola}</strong> è stata <strong style="color:#059669;">approvata</strong>!</p>
        <p style="color:#111827;font-size:15px;line-height:1.8;margin-bottom:8px;">Clicca il pulsante qui sotto per creare il tuo account da referente e iniziare a gestire il blog della tua scuola.</p>
        <div style="text-align:center;margin:32px 0;">
          <a href="${setup_link}" style="background:#1a56db;color:#fff;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:700;font-size:15px;display:inline-block;">🚀 Configura il tuo account</a>
        </div>
        <p style="color:#6b7280;font-size:12px;">Il link è valido per 72 ore. Dopo potrai far iscrivere studenti e docenti della tua scuola.</p>
        ${FOOTER}
      </div>`,
    });
  } catch (err) {
    console.error("Errore invio email scuola approvata:", err?.message);
  }
}

async function inviaEmailScuolaRifiutata({ nome, email, nome_scuola, motivo }) {
  try {
    await send({
      from: process.env.EMAIL_FROM,
      to: email,
      subject: `Aggiornamento sulla tua richiesta — Happy School`,
      html: `<div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;padding:40px 20px;">
        ${LOGO}
        <p style="color:#111827;font-size:15px;line-height:1.8;">Ciao <strong>${nome}</strong>,</p>
        <p style="color:#111827;font-size:15px;line-height:1.8;">Purtroppo la richiesta per <strong>${nome_scuola}</strong> non è stata approvata.</p>
        ${motivo ? `<div style="background:#fef2f2;border-left:4px solid #ef4444;padding:12px 16px;border-radius:0 8px 8px 0;margin:20px 0;">
          <p style="color:#991b1b;font-size:14px;margin:0;">${motivo}</p>
        </div>` : ""}
        <p style="color:#111827;font-size:14px;line-height:1.8;">Per maggiori informazioni puoi contattarci tramite il modulo sul sito.</p>
        ${FOOTER}
      </div>`,
    });
  } catch (err) {
    console.error("Errore invio email scuola rifiutata:", err?.message);
  }
}

async function notificaAdminViolazionePost({ utente_nome, scuola_nome, argomento, titolo, testo, motivazione }) {
  try {
    await send({
      from: process.env.EMAIL_FROM,
      to: process.env.CONTACT_EMAIL,
      subject: `⚠️ Post bloccato — ${scuola_nome}`,
      html: `<div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;padding:40px 20px;">
        ${LOGO}
        <p style="color:#111827;font-size:15px;">Un post è stato <strong>bloccato automaticamente</strong> dal moderatore AI.</p>
        <table style="width:100%;border-collapse:collapse;margin:20px 0;font-size:14px;">
          <tr><td style="padding:7px 0;color:#6b7280;width:120px;">Utente</td><td style="padding:7px 0;color:#111827;font-weight:bold;">${utente_nome}</td></tr>
          <tr><td style="padding:7px 0;color:#6b7280;">Scuola</td><td style="padding:7px 0;color:#111827;">${scuola_nome}</td></tr>
          <tr><td style="padding:7px 0;color:#6b7280;">Argomento</td><td style="padding:7px 0;color:#111827;">${argomento}</td></tr>
          <tr><td style="padding:7px 0;color:#6b7280;">Titolo</td><td style="padding:7px 0;color:#111827;">${titolo}</td></tr>
        </table>
        <div style="background:#fef3c7;border-left:3px solid #f59e0b;padding:12px 16px;margin-bottom:14px;border-radius:0 6px 6px 0;">
          <div style="color:#92400e;font-size:12px;margin-bottom:5px;">TESTO POST</div>
          <div style="color:#111827;font-size:14px;">${testo.slice(0, 300)}${testo.length > 300 ? "…" : ""}</div>
        </div>
        <div style="background:#eff6ff;border-left:3px solid #3b82f6;padding:12px 16px;border-radius:0 6px 6px 0;">
          <div style="color:#1e40af;font-size:12px;margin-bottom:5px;">MOTIVAZIONE AI</div>
          <div style="color:#111827;font-size:14px;">${motivazione}</div>
        </div>
        ${FOOTER}
      </div>`,
    });
  } catch (err) {
    console.error("Errore notifica admin violazione post:", err?.message);
  }
}

async function notificaAdminViolazioneCommento({ utente_nome, scuola_nome, testo_post, testo_commento, motivazione }) {
  try {
    await send({
      from: process.env.EMAIL_FROM,
      to: process.env.CONTACT_EMAIL,
      subject: `⚠️ Commento bloccato — ${scuola_nome}`,
      html: `<div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;padding:40px 20px;">
        ${LOGO}
        <p style="color:#111827;font-size:15px;">Un commento è stato <strong>bloccato automaticamente</strong> dal moderatore AI.</p>
        <table style="width:100%;border-collapse:collapse;margin:20px 0;font-size:14px;">
          <tr><td style="padding:7px 0;color:#6b7280;width:120px;">Utente</td><td style="padding:7px 0;color:#111827;font-weight:bold;">${utente_nome}</td></tr>
          <tr><td style="padding:7px 0;color:#6b7280;">Scuola</td><td style="padding:7px 0;color:#111827;">${scuola_nome}</td></tr>
        </table>
        <div style="background:#fdf6ee;border-left:3px solid #f59e0b;padding:12px 16px;margin-bottom:14px;border-radius:0 6px 6px 0;">
          <div style="color:#92400e;font-size:12px;margin-bottom:5px;">POST ORIGINALE</div>
          <div style="color:#111827;font-size:14px;">${testo_post.slice(0, 200)}${testo_post.length > 200 ? "…" : ""}</div>
        </div>
        <div style="background:#fef2f2;border-left:3px solid #ef4444;padding:12px 16px;margin-bottom:14px;border-radius:0 6px 6px 0;">
          <div style="color:#991b1b;font-size:12px;margin-bottom:5px;">COMMENTO BLOCCATO</div>
          <div style="color:#111827;font-size:14px;">${testo_commento}</div>
        </div>
        <div style="background:#eff6ff;border-left:3px solid #3b82f6;padding:12px 16px;border-radius:0 6px 6px 0;">
          <div style="color:#1e40af;font-size:12px;margin-bottom:5px;">MOTIVAZIONE AI</div>
          <div style="color:#111827;font-size:14px;">${motivazione}</div>
        </div>
        ${FOOTER}
      </div>`,
    });
  } catch (err) {
    console.error("Errore notifica admin violazione commento:", err?.message);
  }
}

async function notificaAdminErroreClaude({ contesto, errore }) {
  try {
    await send({
      from: process.env.EMAIL_FROM,
      to: process.env.CONTACT_EMAIL,
      subject: "⛔ Moderatore AI non disponibile — Happy School",
      html: `<div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;padding:40px 20px;">
        ${LOGO}
        <div style="background:#fef2f2;border-left:4px solid #ef4444;padding:14px 18px;border-radius:0 8px 8px 0;margin-bottom:20px;">
          <p style="color:#991b1b;font-size:15px;margin:0;font-weight:bold;">Il moderatore AI non è riuscito a elaborare una richiesta.</p>
        </div>
        <table style="width:100%;border-collapse:collapse;margin-bottom:20px;font-size:14px;">
          <tr><td style="padding:7px 0;color:#6b7280;width:100px;">Contesto</td><td style="padding:7px 0;color:#111827;">${contesto}</td></tr>
          <tr><td style="padding:7px 0;color:#6b7280;vertical-align:top;">Errore</td><td style="padding:7px 0;color:#ef4444;font-family:monospace;font-size:12px;word-break:break-all;">${errore}</td></tr>
        </table>
        ${FOOTER}
      </div>`,
    });
  } catch (err) {
    console.error("Errore notifica admin Claude:", err?.message);
  }
}

async function inviaOtpContatto({ email, otp }) {
  const { error } = await resend.emails.send({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: `${otp} — Codice di verifica · Happy School`,
    html: `<div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;padding:40px 20px;">
      ${LOGO}
      <p style="color:#111827;font-size:15px;line-height:1.8;margin-bottom:24px;">Usa il codice seguente per verificare la tua email e inviare il messaggio:</p>
      <div style="text-align:center;margin:28px 0;">
        <div style="display:inline-block;background:#eff6ff;border:2px solid #1a56db;border-radius:8px;padding:18px 36px;">
          <span style="font-family:monospace;font-size:36px;font-weight:700;color:#1e3a8a;letter-spacing:8px;">${otp}</span>
        </div>
      </div>
      <p style="color:#6b7280;font-size:13px;text-align:center;margin-top:20px;">Il codice è valido per 15 minuti.</p>
      ${FOOTER}
    </div>`,
  });
  if (error) throw new Error(error.message ?? JSON.stringify(error));
}

async function inviaEmailRecuperoPassword({ email, link }) {
  try {
    await send({
      from: process.env.EMAIL_FROM,
      to: email,
      subject: "🔑 Recupero password — Happy School",
      html: `<div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;padding:40px 20px;">
        ${LOGO}
        <p style="color:#111827;font-size:15px;line-height:1.8;margin-bottom:28px;">Hai richiesto il recupero della password. Clicca il pulsante qui sotto per impostarne una nuova:</p>
        <div style="text-align:center;margin:32px 0;">
          <a href="${link}" style="background:#1a56db;color:#fff;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:700;font-size:15px;display:inline-block;">🔑 Reimposta password</a>
        </div>
        <p style="color:#6b7280;font-size:12px;margin-top:20px;">Il link scade dopo 1 ora. Se non hai richiesto il recupero password, ignora questa email.</p>
        ${FOOTER}
      </div>`,
    });
  } catch (err) {
    console.error("Errore invio email recupero password:", err?.message);
  }
}

module.exports = {
  inviaEmailVerifica,
  inviaEmailConfermaRichiesta,
  notificaAdminNuovaScuola,
  inviaEmailScuolaApprovata,
  inviaEmailScuolaRifiutata,
  notificaAdminViolazionePost,
  notificaAdminViolazioneCommento,
  notificaAdminErroreClaude,
  inviaOtpContatto,
  inviaEmailRecuperoPassword,
};
