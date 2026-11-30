import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("health.db");

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT, 
    value1 REAL, 
    value2 REAL, 
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    notes TEXT
  );

  CREATE TABLE IF NOT EXISTS symptoms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    description TEXT,
    prediction TEXT,
    risk_level TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS appointments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    doctor_name TEXT,
    specialty TEXT,
    hospital TEXT,
    date TEXT,
    time TEXT,
    status TEXT DEFAULT 'Scheduled'
  );

  CREATE TABLE IF NOT EXISTS medications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    dosage TEXT,
    frequency TEXT,
    next_dose DATETIME
  );

  CREATE TABLE IF NOT EXISTS specialists (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE,
    specialty TEXT,
    hospital TEXT,
    expertise_score REAL,
    availability TEXT
  );

  -- Seed some specialists if empty
  INSERT OR IGNORE INTO specialists (name, specialty, hospital, expertise_score, availability) VALUES 
  ('Dr. Sarah Chen', 'Cardiologist', 'Green Valley Clinic', 4.9, 'Mon, Wed, Fri'),
  ('Dr. James Wilson', 'Endocrinologist', 'Metro Health Center', 4.7, 'Tue, Thu'),
  ('Dr. Elena Rodriguez', 'Dermatologist', 'Bayview Specialty Hospital', 4.8, 'Mon-Fri'),
  ('Dr. Michael Chang', 'Neurologist', 'Hilltop Medical', 4.6, 'Wed, Sat');
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  // Existing Health Logs
  app.get("/api/logs", (req, res) => {
    const logs = db.prepare("SELECT * FROM logs ORDER BY timestamp DESC LIMIT 100").all();
    res.json(logs);
  });

  app.post("/api/logs", (req, res) => {
    const { type, value1, value2, notes } = req.body;
    const info = db.prepare("INSERT INTO logs (type, value1, value2, notes) VALUES (?, ?, ?, ?)")
      .run(type, value1, value2, notes);
    res.json({ id: info.lastInsertRowid });
  });

  // Symptoms & Predictions
  app.get("/api/symptoms", (req, res) => {
    const symptoms = db.prepare("SELECT * FROM symptoms ORDER BY timestamp DESC").all();
    res.json(symptoms);
  });

  app.post("/api/symptoms", (req, res) => {
    const { description, prediction, risk_level } = req.body;
    const info = db.prepare("INSERT INTO symptoms (description, prediction, risk_level) VALUES (?, ?, ?)")
      .run(description, prediction, risk_level);
    res.json({ id: info.lastInsertRowid });
  });

  // Appointments
  app.get("/api/appointments", (req, res) => {
    const appointments = db.prepare("SELECT * FROM appointments ORDER BY date ASC, time ASC").all();
    res.json(appointments);
  });

  app.post("/api/appointments", (req, res) => {
    const { doctor_name, specialty, hospital, date, time } = req.body;
    const info = db.prepare("INSERT INTO appointments (doctor_name, specialty, hospital, date, time) VALUES (?, ?, ?, ?, ?)")
      .run(doctor_name, specialty, hospital, date, time);
    res.json({ id: info.lastInsertRowid });
  });

  // Medications
  app.get("/api/medications", (req, res) => {
    const medications = db.prepare("SELECT * FROM medications").all();
    res.json(medications);
  });

  app.post("/api/medications", (req, res) => {
    const { name, dosage, frequency, next_dose } = req.body;
    const info = db.prepare("INSERT INTO medications (name, dosage, frequency, next_dose) VALUES (?, ?, ?, ?)")
      .run(name, dosage, frequency, next_dose);
    res.json({ id: info.lastInsertRowid });
  });

  // Specialists
  app.get("/api/specialists", (req, res) => {
    const specialists = db.prepare("SELECT * FROM specialists").all();
    res.json(specialists);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
    app.get("*", (req, res) => {
      res.sendFile(path.resolve(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
