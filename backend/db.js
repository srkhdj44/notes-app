import { DatabaseSync } from "node:sqlite";

const db = new DatabaseSync(process.env.DB_PATH || "notes.db");

db.exec(`
  CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    content TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )
`);

// Add the color column to databases created before it existed
const columns = db.prepare("PRAGMA table_info(notes)").all();
if (!columns.some((col) => col.name === "color")) {
  db.exec("ALTER TABLE notes ADD COLUMN color TEXT NOT NULL DEFAULT 'yellow'");
}

export default db;