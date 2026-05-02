const jwt = require("jsonwebtoken");

module.exports = function referenteAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ errore: "Non autenticato" });
  }
  try {
    const payload = jwt.verify(header.split(" ")[1], process.env.JWT_SECRET);
    if (payload.ruolo !== "referente") {
      return res.status(403).json({ errore: "Accesso riservato al referente scolastico" });
    }
    req.utente = payload;
    req.scuola_id = payload.scuola_id;
    next();
  } catch {
    return res.status(401).json({ errore: "Token non valido" });
  }
};
