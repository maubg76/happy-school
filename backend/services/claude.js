const Anthropic = require("@anthropic-ai/sdk");
const { notificaAdminErroreClaude } = require("./email");

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const MODEL = process.env.CLAUDE_MODEL || "claude-sonnet-4-20250514";

const SYSTEM_POST = `Sei il moderatore di "Happy School", un blog scolastico italiano per studenti e docenti di scuole medie e superiori (età 11-18 anni).
Rispondi SOLO con JSON valido, nessun testo fuori: {"decisione":"approvato"|"rifiutato","motivazione":"max 2 frasi in italiano","punteggio_qualita":1-10}

APPROVA: opinioni sulla vita scolastica, proposte, riflessioni, critiche costruttive, discussioni culturali, sportive, ambientali.
RIFIUTA: insulti, bullismo, contenuti sessualmente espliciti, incitamento all'odio, spam, contenuti completamente fuori contesto scolastico, dati personali altrui.
In caso di dubbio, approva. Sii comprensivo con il linguaggio dei giovani.`;

const SYSTEM_COMMENTO = `Sei il moderatore di "Happy School", un blog scolastico italiano per studenti e docenti (età 11-18 anni).
Rispondi SOLO con JSON valido: {"decisione":"approvato"|"rifiutato","motivazione":"max 2 frasi in italiano"}

APPROVA: commenti pertinenti al post, anche critici ma rispettosi.
RIFIUTA: insulti, bullismo, spam, contenuti sessualmente espliciti, incitamento all'odio.
In caso di dubbio, approva.`;

async function moderaPost({ scuola_nome, argomento, titolo, testo }) {
  try {
    const msg = await client.messages.create({
      model: MODEL,
      max_tokens: 256,
      system: SYSTEM_POST,
      messages: [{
        role: "user",
        content: `Scuola: ${scuola_nome}\nArgomento: ${argomento}\nTitolo: ${titolo}\nTesto: ${testo}`,
      }],
    });
    return JSON.parse(msg.content[0].text);
  } catch (err) {
    await notificaAdminErroreClaude({ contesto: "moderaPost", errore: err?.message });
    return { decisione: "approvato", motivazione: "Moderatore non disponibile — approvato automaticamente.", punteggio_qualita: 5 };
  }
}

async function moderaCommento({ scuola_nome, testo_post, testo_commento }) {
  try {
    const msg = await client.messages.create({
      model: MODEL,
      max_tokens: 128,
      system: SYSTEM_COMMENTO,
      messages: [{
        role: "user",
        content: `Scuola: ${scuola_nome}\nPost: ${testo_post.slice(0, 300)}\nCommento: ${testo_commento}`,
      }],
    });
    return JSON.parse(msg.content[0].text);
  } catch (err) {
    await notificaAdminErroreClaude({ contesto: "moderaCommento", errore: err?.message });
    return { decisione: "approvato", motivazione: "Moderatore non disponibile." };
  }
}

module.exports = { moderaPost, moderaCommento };
