const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const db = new sqlite3.Database(path.join(__dirname, 'master_db.sqlite'));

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
});

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (error, rows) => error ? reject(error) : resolve(rows));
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

module.exports = { db, all, run };
