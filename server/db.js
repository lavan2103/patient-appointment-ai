const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_FILE = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'appointments.sqlite');
const dir = path.dirname(DB_FILE);
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

let SQL;
let db;

function ensure() {
  if (db) return;
  throw new Error('DB not initialized yet');
}

async function init() {
  SQL = await initSqlJs();
  let filebuffer = null;
  try { filebuffer = fs.readFileSync(DB_FILE); } catch (e) { filebuffer = null }
  db = filebuffer ? new SQL.Database(filebuffer) : new SQL.Database();

  // ensure table
  db.run(`CREATE TABLE IF NOT EXISTS appointments (
    id TEXT PRIMARY KEY,
    patient_name TEXT NOT NULL,
    datetime TEXT NOT NULL,
    type TEXT NOT NULL,
    previous_missed INTEGER DEFAULT 0,
    confirmed INTEGER DEFAULT 0,
    risk_level TEXT,
    risk_explanation TEXT,
    suggested_action TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`);
  save();
}

function save() {
  ensure();
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_FILE, buffer);
}

function all(sql, params = []) {
  ensure();
  const stmt = db.prepare(sql);
  if (params && params.length) stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

function get(sql, params = []) { ensure(); const rows = all(sql, params); return rows[0] || null; }

module.exports = {
  init,
  getAll() { return all('SELECT * FROM appointments ORDER BY datetime(datetime) ASC'); },
  getById(id) { return get('SELECT * FROM appointments WHERE id = ?', [id]); },
  insert(appt) {
    db.run('INSERT INTO appointments (id, patient_name, datetime, type, previous_missed, confirmed, risk_level, risk_explanation, suggested_action) VALUES (?,?,?,?,?,?,?,?,?)', [appt.id, appt.patient_name, appt.datetime, appt.type, appt.previous_missed, appt.confirmed ? 1 : 0, appt.risk_level, appt.risk_explanation, appt.suggested_action]);
    save();
  },
  update(appt) {
    db.run('UPDATE appointments SET patient_name=?, datetime=?, type=?, previous_missed=?, confirmed=?, risk_level=?, risk_explanation=?, suggested_action=? WHERE id=?', [appt.patient_name, appt.datetime, appt.type, appt.previous_missed, appt.confirmed ? 1 : 0, appt.risk_level, appt.risk_explanation, appt.suggested_action, appt.id]);
    save();
  },
  delete(id) { db.run('DELETE FROM appointments WHERE id=?', [id]); save(); },
  query({ search, confirmation, risk }) {
    let q = 'SELECT * FROM appointments WHERE 1=1';
    const params = [];
    if (search) {
      q += ' AND (patient_name LIKE ? OR type LIKE ?)';
      params.push('%' + search + '%', '%' + search + '%');
    }
    if (confirmation === 'confirmed') q += ' AND confirmed=1';
    else if (confirmation === 'unconfirmed') q += ' AND confirmed=0';
    if (risk) { q += ' AND risk_level = ?'; params.push(risk); }
    q += ' ORDER BY datetime(datetime) ASC';
    return all(q, params);
  },
  getStats() {
    const total = get('SELECT COUNT(*) as c FROM appointments').c || 0;
    const confirmed = get('SELECT COUNT(*) as c FROM appointments WHERE confirmed=1').c || 0;
    const unconfirmed = get('SELECT COUNT(*) as c FROM appointments WHERE confirmed=0').c || 0;
    const highRisk = get("SELECT COUNT(*) as c FROM appointments WHERE risk_level='High'").c || 0;
    return { total, confirmed, unconfirmed, highRisk };
  }
};