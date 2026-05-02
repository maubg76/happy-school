const jwt = require("jsonwebtoken");

module.exports = function authOptional(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) { req.utente = null; return next(); }
  try { req.utente = jwt.verify(header.split(" ")[1], process.env.JWT_SECRET); }
  catch { req.utente = null; }
  next();
};
