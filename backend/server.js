import express from "express";
import cors from "cors";
import notesRouter from "./routes/notes.js";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
app.use("/api/notes", notesRouter);
  res.json({ status: "ok" });
});

app.use("/api/notes", notesRouter);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});