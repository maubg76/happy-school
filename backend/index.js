require("dotenv").config();
const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/auth",      require("./routes/auth"));
app.use("/api/scuole",    require("./routes/scuole"));
app.use("/api/post",      require("./routes/post"));
app.use("/api/commenti",  require("./routes/commenti"));
app.use("/api/argomenti", require("./routes/argomenti"));
app.use("/api/password",  require("./routes/password"));
app.use("/api/contatti",  require("./routes/contatti"));
app.use("/api/visite",    require("./routes/visite"));
app.use("/api/admin",     require("./routes/admin"));
app.use("/api/referente", require("./routes/referente"));

app.get("/api/health", (_, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Happy School backend on :${PORT}`));

module.exports = app;
