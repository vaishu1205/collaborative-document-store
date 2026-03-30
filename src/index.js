require("dotenv").config();
const express = require("express");
const { connect } = require("./config/database");
const { seed } = require("./utils/seed");

const documentsRouter = require("./routes/documents");
const searchRouter = require("./routes/search");
const analyticsRouter = require("./routes/analytics");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "10mb" }));

app.use("/api/documents", documentsRouter);
app.use("/api/search", searchRouter);
app.use("/api/analytics", analyticsRouter);

app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: "Internal server error" });
});

async function start() {
  try {
    await connect();
    await seed();
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
}

start();
