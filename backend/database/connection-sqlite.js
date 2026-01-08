const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Create database directory if it doesn't exist
const dbDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = path.join(dbDir, 'rf_platform.db');

// Create SQLite database
const db = new Database(dbPath, { verbose: console.log });

// Enable foreign keys
db.pragma('foreign_keys = ON');

console.log('✅ Connected to SQLite database:', dbPath);

// Helper function to run queries
const query = (sql, params = []) => {
  try {
    const stmt = db.prepare(sql);
    
    // Check if it's a SELECT query
    if (sql.trim().toLowerCase().startsWith('select')) {
      const rows = stmt.all(params);
      return { rows, rowCount: rows.length };
    } else {
      const info = stmt.run(params);
      return { rowCount: info.changes, lastID: info.lastInsertRowid };
    }
  } catch (error) {
    console.error('Database query error:', error.message);
    throw error;
  }
};

// Transaction helper
const transaction = (callback) => {
  const runTransaction = db.transaction(callback);
  return runTransaction();
};

module.exports = {
  db,
  query,
  transaction
};
