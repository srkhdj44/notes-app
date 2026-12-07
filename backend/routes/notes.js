import { Router } from "express";
import db from "../db.js";

const router = Router();

// Check the title and content sent by the user
function validate(body) {
  const { title, content = "" } = body ?? {};
  if (typeof title !== "string" || title.trim() === "") {
    return { error: "Title is required" };
  }
  if (typeof content !== "string") {
    return { error: "Content must be text" };
  }
  return { title: title.trim(), content };
}

// GET /api/notes: all notes, most recently updated first
router.get("/", (req, res) => {
  const notes = db.prepare("SELECT * FROM notes ORDER BY updated_at DESC").all();
  res.json(notes);
});

// GET /api/notes/:id: one note
router.get("/:id", (req, res) => {
  const note = db.prepare("SELECT * FROM notes WHERE id = ?").get(req.params.id);
  if (!note) return res.status(404).json({ error: "Note not found" });
  res.json(note);
});

// POST /api/notes: create a note
router.post("/", (req, res) => {
  const input = validate(req.body);
  if (input.error) return res.status(400).json({ error: input.error });

  const result = db
    .prepare("INSERT INTO notes (title, content) VALUES (?, ?)")
    .run(input.title, input.content);

  const note = db.prepare("SELECT * FROM notes WHERE id = ?").get(result.lastInsertRowid);
  res.status(201).json(note);
});

// PUT /api/notes/:id: update a note
router.put("/:id", (req, res) => {
  const input = validate(req.body);
  if (input.error) return res.status(400).json({ error: input.error });

  const result = db
    .prepare("UPDATE notes SET title = ?, content = ?, updated_at = datetime('now') WHERE id = ?")
    .run(input.title, input.content, req.params.id);

  if (result.changes === 0) return res.status(404).json({ error: "Note not found" });

  const note = db.prepare("SELECT * FROM notes WHERE id = ?").get(req.params.id);
  res.json(note);
});

// DELETE /api/notes/:id: delete a note
router.delete("/:id", (req, res) => {
  const result = db.prepare("DELETE FROM notes WHERE id = ?").run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: "Note not found" });
  res.status(204).end();
});

export default router;