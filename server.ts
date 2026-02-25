import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("expenses.db");

// Initialize database tables
db.exec(`
  CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    description TEXT NOT NULL,
    amount REAL NOT NULL,
    category TEXT NOT NULL,
    subcategory TEXT DEFAULT 'Geral',
    date TEXT NOT NULL,
    project TEXT NOT NULL,
    paid INTEGER DEFAULT 0,
    payment_method TEXT DEFAULT 'Pix',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS deleted_expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    original_id INTEGER,
    description TEXT NOT NULL,
    amount REAL NOT NULL,
    category TEXT NOT NULL,
    subcategory TEXT DEFAULT 'Geral',
    date TEXT NOT NULL,
    project TEXT NOT NULL,
    paid INTEGER DEFAULT 0,
    payment_method TEXT DEFAULT 'Pix',
    deletion_reason TEXT,
    deleted_by TEXT,
    deletedAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    city TEXT NOT NULL,
    project_code TEXT UNIQUE NOT NULL,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS deleted_projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    original_id INTEGER,
    name TEXT NOT NULL,
    city TEXT NOT NULL,
    project_code TEXT NOT NULL,
    deletion_reason TEXT,
    deleted_by TEXT,
    deletedAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Migration: Add 'paid' column if it doesn't exist (for existing databases)
try {
  db.exec("ALTER TABLE expenses ADD COLUMN paid INTEGER DEFAULT 0");
} catch (e) {}
try {
  db.exec("ALTER TABLE deleted_expenses ADD COLUMN paid INTEGER DEFAULT 0");
} catch (e) {}

// Migration: Add 'payment_method' column if it doesn't exist
try {
  db.exec("ALTER TABLE expenses ADD COLUMN payment_method TEXT DEFAULT 'Pix'");
} catch (e) {}
try {
  db.exec("ALTER TABLE deleted_expenses ADD COLUMN payment_method TEXT DEFAULT 'Pix'");
} catch (e) {}

// Migration: Add 'subcategory' column if it doesn't exist
try {
  db.exec("ALTER TABLE expenses ADD COLUMN subcategory TEXT DEFAULT 'Geral'");
} catch (e) {}
try {
  db.exec("ALTER TABLE deleted_expenses ADD COLUMN subcategory TEXT DEFAULT 'Geral'");
} catch (e) {}

// Migration: Add 'deletion_reason' and 'deleted_by' columns
try {
  db.exec("ALTER TABLE deleted_expenses ADD COLUMN deletion_reason TEXT");
} catch (e) {}
try {
  db.exec("ALTER TABLE deleted_expenses ADD COLUMN deleted_by TEXT");
} catch (e) {}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/expenses", (req, res) => {
    const expenses = db.prepare("SELECT * FROM expenses ORDER BY date DESC").all();
    res.json(expenses);
  });

  app.post("/api/expenses", (req, res) => {
    const { description, amount, category, subcategory, date, project, paid, payment_method } = req.body;
    const info = db.prepare(
      "INSERT INTO expenses (description, amount, category, subcategory, date, project, paid, payment_method) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    ).run(description, amount, category, subcategory || 'Geral', date, project, paid ? 1 : 0, payment_method || 'Pix');
    res.json({ id: info.lastInsertRowid });
  });

  app.put("/api/expenses/:id", (req, res) => {
    const { id } = req.params;
    const { description, amount, category, subcategory, date, project, paid, payment_method } = req.body;
    db.prepare(
      "UPDATE expenses SET description = ?, amount = ?, category = ?, subcategory = ?, date = ?, project = ?, paid = ?, payment_method = ? WHERE id = ?"
    ).run(description, amount, category, subcategory || 'Geral', date, project, paid ? 1 : 0, payment_method || 'Pix', id);
    res.json({ success: true });
  });

  app.delete("/api/expenses/:id", (req, res) => {
    const { id } = req.params;
    const { reason, user } = req.body;
    
    // Move to deleted_expenses
    const expense = db.prepare("SELECT * FROM expenses WHERE id = ?").get(id);
    if (expense) {
      db.prepare(`
        INSERT INTO deleted_expenses (original_id, description, amount, category, subcategory, date, project, paid, payment_method, deletion_reason, deleted_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        expense.id, 
        expense.description, 
        expense.amount, 
        expense.category, 
        expense.subcategory || 'Geral',
        expense.date, 
        expense.project, 
        expense.paid, 
        expense.payment_method,
        reason || 'Não informado',
        user || 'Sistema'
      );
      
      // Delete from active expenses
      db.prepare("DELETE FROM expenses WHERE id = ?").run(id);
      res.json({ success: true });
    } else {
      res.status(404).json({ error: "Expense not found" });
    }
  });

  app.get("/api/deleted-expenses", (req, res) => {
    const deleted = db.prepare("SELECT * FROM deleted_expenses ORDER BY deletedAt DESC").all();
    res.json(deleted);
  });

  // Projects API
  app.get("/api/projects", (req, res) => {
    const projects = db.prepare("SELECT * FROM projects ORDER BY createdAt DESC").all();
    res.json(projects);
  });

  app.get("/api/deleted-projects", (req, res) => {
    const deleted = db.prepare("SELECT * FROM deleted_projects ORDER BY deletedAt DESC").all();
    res.json(deleted);
  });

  app.get("/api/projects/next-code", (req, res) => {
    const lastProject = db.prepare("SELECT id FROM projects ORDER BY id DESC LIMIT 1").get();
    const nextId = lastProject ? (lastProject as any).id + 1 : 1;
    const project_code = `OB-${nextId.toString().padStart(3, '0')}`;
    res.json({ project_code });
  });

  app.post("/api/projects", (req, res) => {
    const { name, city } = req.body;
    
    // Generate project code (e.g., OB-001)
    const lastProject = db.prepare("SELECT id FROM projects ORDER BY id DESC LIMIT 1").get();
    const nextId = lastProject ? (lastProject as any).id + 1 : 1;
    const project_code = `OB-${nextId.toString().padStart(3, '0')}`;

    try {
      const info = db.prepare(
        "INSERT INTO projects (name, city, project_code) VALUES (?, ?, ?)"
      ).run(name, city, project_code);
      res.json({ id: info.lastInsertRowid, project_code });
    } catch (err) {
      res.status(400).json({ error: "Erro ao cadastrar obra" });
    }
  });

  app.delete("/api/projects/:id", (req, res) => {
    const { id } = req.params;
    const { reason, user } = req.body;

    const project = db.prepare("SELECT * FROM projects WHERE id = ?").get(id);
    if (project) {
      db.prepare(`
        INSERT INTO deleted_projects (original_id, name, city, project_code, deletion_reason, deleted_by)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        project.id,
        project.name,
        project.city,
        project.project_code,
        reason || 'Exclusão direta',
        user || 'Sistema'
      );

      db.prepare("DELETE FROM projects WHERE id = ?").run(id);
      res.json({ success: true });
    } else {
      res.status(404).json({ error: "Project not found" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
