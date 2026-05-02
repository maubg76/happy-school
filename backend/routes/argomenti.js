const express = require("express");
const supabase = require("../services/supabase");
const router = express.Router();

// GET /api/argomenti/:scuola_id — argomenti attivi di una scuola (pubblica)
router.get("/:scuola_id", async (req, res) => {
  const { data, error } = await supabase
    .from("argomenti")
    .select("id, nome, emoji, colore, ordine")
    .eq("scuola_id", req.params.scuola_id)
    .eq("attivo", true)
    .order("ordine");
  if (error) return res.status(500).json({ errore: "Errore caricamento argomenti" });
  res.json(data);
});

module.exports = router;
