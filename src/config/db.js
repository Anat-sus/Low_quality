const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const databaseDirectory = path.resolve(__dirname, '../../data');
const databasePath = path.join(databaseDirectory, 'master_db.sqlite');

fs.mkdirSync(databaseDirectory, { recursive: true });

const db = new sqlite3.Database(databasePath);

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS master_university_calendar (
      id INTEGER PRIMARY KEY,
      uni_name TEXT NOT NULL,
      event_type TEXT NOT NULL CHECK (event_type IN ('midterm', 'final', 'commencement')),
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      UNIQUE (uni_name, event_type, start_date, end_date)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS sales_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      menu_name TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
      unit_price REAL NOT NULL CHECK (unit_price >= 0),
      unit_cost REAL NOT NULL DEFAULT 0 CHECK (unit_cost >= 0),
      sold_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    )
  `);
});

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (error, rows) => {
      if (error) reject(error);
      else resolve(rows);
    });
  });
}

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function onRun(error) {
      if (error) reject(error);
      else resolve({ changes: this.changes, lastID: this.lastID });
    });
  });
}

module.exports = {
  db,
  databasePath,
  all,
  run
};
