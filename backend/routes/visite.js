const express = require("express");
const supabase = require("../services/supabase");
const router = express.Router();

router.post("/home", async (req, res) => {
  const { session_id } = req.body;
  if (!session_id) return res.status(400).json({ errore: "session_id obbligatorio" });
  const { data: esistente } = await supabase.from("visite_home").select("id").eq("session_id", session_id).single();
  if (!esistente) {
    await supabase.from("visite_home").insert({ session_id });
  }
  res.json({ ok: true });
});

module.exports = router;
