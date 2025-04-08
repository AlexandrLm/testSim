const db = require('../config/database');

class Product {
  static getAll(callback) {
    const sql = 'SELECT * FROM products';
    db.all(sql, [], (err, rows) => {
      if (err) {
        return callback(err, null);
      }
      callback(null, rows);
    });
  }

  static getById(id, callback) {
    const sql = 'SELECT * FROM products WHERE id = ?';
    db.get(sql, [id], (err, row) => {
      if (err) {
        return callback(err, null);
      }
      callback(null, row);
    });
  }

  static create(product, callback) {
    const {
      name, description, price, category, image, stock, discount,
      brand, weight, dimensions, color
    } = product;
    
    const sql = `INSERT INTO products (
      name, description, price, category, image, stock, discount,
      brand, weight, dimensions, color
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    
    const params = [
      name, description, price, category, image, stock || 100, discount || 0,
      brand, weight, dimensions, color
    ];
    
    db.run(sql, params, function(err) {
      if (err) {
        return callback(err, null);
      }
      callback(null, this.lastID);
    });
  }

  static update(id, product, callback) {
    const {
      name, description, price, category, image, stock, discount,
      brand, weight, dimensions, color, rating, reviews_count
    } = product;
    
    const sql = `UPDATE products 
      SET name = ?, description = ?, price = ?, category = ?, image = ?, 
          stock = ?, discount = ?, brand = ?, weight = ?, dimensions = ?, 
          color = ?, rating = ?, reviews_count = ?, last_updated = CURRENT_TIMESTAMP
      WHERE id = ?`;
    
    const params = [
      name, description, price, category, image, stock, discount,
      brand, weight, dimensions, color, rating, reviews_count, id
    ];
    
    db.run(sql, params, function(err) {
      if (err) {
        return callback(err, null);
      }
      callback(null, this.changes);
    });
  }

  static delete(id, callback) {
    const sql = 'DELETE FROM products WHERE id = ?';
    db.run(sql, [id], function(err) {
      if (err) {
        return callback(err, null);
      }
      callback(null, this.changes);
    });
  }
}

module.exports = Product; 