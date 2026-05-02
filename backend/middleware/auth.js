const jwt = require("jsonwebtoken");
const supabase = require("../services/supabase");

module.exports = async function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ errore: "Non autenticato" });
  }
  try {
    const payload = jwt.verify(header.split(" ")[1], process.env.JWT_SECRET);
    const { data: utente } = await supabase
      .from("utenti").select("id, bloccato").eq("id", payload.id).single();
    if (!utente) return res.status(401).json({ errore: "Utente non trovato" });
    if (utente.bloccato) return res.status(403).json({ errore: "Account bloccato. Contatta il referente scolastico." });
    req.utente = payload;
    next();
  } catch {
    return res.status(401).json({ errore: "Token non valido" });
  }
};
