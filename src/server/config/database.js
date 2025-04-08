const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') }); // Ensure correct path for .env
const logger = require('./logger'); // Import logger
const sqlite3 = require('sqlite3').verbose();

// Connect to SQLite database using environment variable
const dbPath = path.resolve(__dirname, '../..', process.env.DATABASE_PATH || 'db/shop.db'); // Use env variable with fallback
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    logger.error('Error connecting to database:', err.message); // Use logger.error
  } else {
    logger.info('Connected to the SQLite database'); // Use logger.info
    initDatabase();
  }
});

// Initialize database with tables if they don't exist
function initDatabase() {
  db.serialize(() => {
    // Create products table
    db.run(`CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      category TEXT,
      image TEXT,
      stock INTEGER DEFAULT 100,
      discount REAL DEFAULT 0,
      brand TEXT,
      weight REAL,
      dimensions TEXT,
      color TEXT,
      rating REAL DEFAULT 0,
      reviews_count INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      last_updated TEXT DEFAULT CURRENT_TIMESTAMP
    )`);

    // Create actions table
    db.run(`CREATE TABLE IF NOT EXISTS actions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      product_id INTEGER,
      price REAL,
      timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
      action TEXT NOT NULL,
      session_id TEXT,
      ip_address TEXT,
      device_type TEXT,
      browser TEXT,
      os TEXT,
      country TEXT,
      city TEXT,
      quantity INTEGER DEFAULT 1,
      referrer TEXT,
      page_url TEXT,
      response_time REAL
    )`);

    // Add indexes for actions table
    db.run(`CREATE INDEX IF NOT EXISTS idx_actions_user_id ON actions (user_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_actions_product_id ON actions (product_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_actions_timestamp ON actions (timestamp)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_actions_action ON actions (action)`);

    // Create detected_anomalies table
    db.run(`CREATE TABLE IF NOT EXISTS detected_anomalies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      anomaly_type TEXT NOT NULL, -- e.g., 'user_activity', 'response_time', 'anomalous_order', 'login_attack', 'suspicious_admin'
      severity TEXT NOT NULL, -- 'high', 'medium', 'low'
      details TEXT, -- JSON string with details about the anomaly (user_id, action_count, ip_address, etc.)
      timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
      ai_comment TEXT -- Add column for AI generated comment
    )`);

    // Attempt to add the ai_comment column if it doesn't exist
    db.run(`ALTER TABLE detected_anomalies ADD COLUMN ai_comment TEXT`, (err) => {
      if (err && !err.message.includes('duplicate column name')) {
        // Log error only if it's not about the column already existing
        logger.error('Error adding ai_comment column:', err.message);
      } else if (!err) {
        logger.info('Column ai_comment added to detected_anomalies table.');
      }
    });

    // Add index for detected_anomalies table
    db.run(`CREATE INDEX IF NOT EXISTS idx_anomalies_timestamp ON detected_anomalies (timestamp)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_anomalies_type ON detected_anomalies (anomaly_type)`);

    logger.info('Database tables initialized'); // Use logger.info
  });
}

module.exports = db; 