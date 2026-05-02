const jwt = require("jsonwebtoken");

module.exports = function adminAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ errore: "Non autenticato" });
  }
  try {
    const payload = jwt.verify(header.split(" ")[1], process.env.JWT_SECRET);
    if (!payload.is_admin) return res.status(403).json({ errore: "Accesso riservato all'amministratore" });
    req.utente = payload;
    next();
  } catch {
    return res.status(401).json({ errore: "Token non valido" });
  }
};
