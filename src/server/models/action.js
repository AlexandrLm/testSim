const db = require('../config/database');

class Action {
  static logAction(actionData, callback) {
    const {
      user_id,
      product_id,
      price,
      action,
      session_id,
      ip_address,
      device_type,
      browser,
      os,
      country,
      city,
      quantity,
      referrer,
      page_url,
      response_time
    } = actionData;

    const sql = `INSERT INTO actions (
      user_id, product_id, price, action, session_id, ip_address,
      device_type, browser, os, country, city, quantity, referrer,
      page_url, response_time, timestamp
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`;

    const params = [
      user_id,
      product_id,
      price,
      action,
      session_id,
      ip_address,
      device_type,
      browser,
      os,
      country,
      city,
      quantity || 1,
      referrer,
      page_url,
      response_time
    ];

    db.run(sql, params, function(err) {
      if (err) {
        return callback(err, null);
      }
      callback(null, this.lastID);
    });
  }

  static getAll(callback) {
    const sql = 'SELECT * FROM actions ORDER BY timestamp DESC';
    db.all(sql, [], (err, rows) => {
      if (err) {
        return callback(err, null);
      }
      callback(null, rows);
    });
  }

  static getByUser(userId, callback) {
    const sql = 'SELECT * FROM actions WHERE user_id = ? ORDER BY timestamp DESC';
    db.all(sql, [userId], (err, rows) => {
      if (err) {
        return callback(err, null);
      }
      callback(null, rows);
    });
  }

  static getByAction(actionType, callback) {
    const sql = 'SELECT * FROM actions WHERE action = ? ORDER BY timestamp DESC';
    db.all(sql, [actionType], (err, rows) => {
      if (err) {
        return callback(err, null);
      }
      callback(null, rows);
    });
  }

  static exportToCSV(callback) {
    const sql = 'SELECT * FROM actions ORDER BY timestamp';
    db.all(sql, [], (err, rows) => {
      if (err) {
        return callback(err, null);
      }
      
      if (rows.length === 0) {
        return callback(null, '');
      }
      
      // Create CSV header
      const headers = Object.keys(rows[0]);
      let csv = headers.join(',') + '\n';
      
      // Add data rows
      rows.forEach(row => {
        const values = headers.map(header => {
          const value = row[header];
          // Escape values with commas
          return value !== null && value !== undefined 
            ? `"${String(value).replace(/"/g, '""')}"` 
            : '';
        });
        csv += values.join(',') + '\n';
      });
      
      callback(null, csv);
    });
  }
}

module.exports = Action; 