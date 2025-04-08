const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const db = new sqlite3.Database(path.join(__dirname, '../../db/shop.db'));

// Инициализация таблицы пользователей
const initUserTable = () => {
  return new Promise((resolve, reject) => {
    const sql = `
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        firstName TEXT,
        lastName TEXT,
        role TEXT DEFAULT 'customer',
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
        updatedAt TEXT DEFAULT CURRENT_TIMESTAMP,
        avatar TEXT,
        phone TEXT,
        address TEXT,
        isEmailVerified INTEGER DEFAULT 0,
        verificationToken TEXT,
        resetPasswordToken TEXT,
        resetPasswordExpires TEXT
      )
    `;
    
    db.run(sql, (err) => {
      if (err) {
        reject(err);
      } else {
        resolve();
      }
    });
  });
};

// Инициализация таблицы сессий
const initSessionTable = () => {
  return new Promise((resolve, reject) => {
    const sql = `
      CREATE TABLE IF NOT EXISTS sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        userId INTEGER NOT NULL,
        token TEXT NOT NULL,
        expiresAt TEXT NOT NULL,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (userId) REFERENCES users (id)
      )
    `;
    
    db.run(sql, (err) => {
      if (err) {
        reject(err);
      } else {
        resolve();
      }
    });
  });
};

// Создаем пользователя
const createUser = (userData) => {
  return new Promise(async (resolve, reject) => {
    try {
      // Хешируем пароль
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(userData.password, salt);
      
      const sql = `
        INSERT INTO users (email, password, firstName, lastName, role, phone, address, verificationToken)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `;
      
      db.run(
        sql, 
        [
          userData.email, 
          hashedPassword, 
          userData.firstName || '', 
          userData.lastName || '', 
          userData.role || 'customer',
          userData.phone || '',
          userData.address || '',
          userData.verificationToken || null
        ], 
        function(err) {
          if (err) {
            reject(err);
          } else {
            resolve({ id: this.lastID, ...userData, password: undefined });
          }
      });
    } catch (error) {
      reject(error);
    }
  });
};

// Получаем пользователя по email
const getUserByEmail = (email) => {
  return new Promise((resolve, reject) => {
    const sql = `SELECT * FROM users WHERE email = ?`;
    
    db.get(sql, [email], (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row);
      }
    });
  });
};

// Получаем пользователя по ID
const getUserById = (id) => {
  return new Promise((resolve, reject) => {
    const sql = `SELECT id, email, firstName, lastName, role, createdAt, updatedAt, avatar, phone, address, isEmailVerified FROM users WHERE id = ?`;
    
    db.get(sql, [id], (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row);
      }
    });
  });
};

// Обновляем пользователя
const updateUser = (id, userData) => {
  return new Promise((resolve, reject) => {
    const { firstName, lastName, phone, address, avatar } = userData;
    const sql = `
      UPDATE users 
      SET firstName = ?, lastName = ?, phone = ?, address = ?, avatar = ?, updatedAt = CURRENT_TIMESTAMP
      WHERE id = ?
    `;
    
    db.run(sql, [firstName, lastName, phone, address, avatar, id], function(err) {
      if (err) {
        reject(err);
      } else {
        if (this.changes > 0) {
          resolve({ id, ...userData });
        } else {
          reject(new Error('User not found'));
        }
      }
    });
  });
};

// Обновляем пароль пользователя
const updatePassword = (id, password) => {
  return new Promise(async (resolve, reject) => {
    try {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);
      
      const sql = `
        UPDATE users 
        SET password = ?, updatedAt = CURRENT_TIMESTAMP
        WHERE id = ?
      `;
      
      db.run(sql, [hashedPassword, id], function(err) {
        if (err) {
          reject(err);
        } else {
          if (this.changes > 0) {
            resolve(true);
          } else {
            reject(new Error('User not found'));
          }
        }
      });
    } catch (error) {
      reject(error);
    }
  });
};

// Создаем сессию
const createSession = (userId, token, expiresAt) => {
  return new Promise((resolve, reject) => {
    const sql = `
      INSERT INTO sessions (userId, token, expiresAt)
      VALUES (?, ?, ?)
    `;
    
    db.run(sql, [userId, token, expiresAt], function(err) {
      if (err) {
        reject(err);
      } else {
        resolve({ id: this.lastID, userId, token, expiresAt });
      }
    });
  });
};

// Проверяем валидность сессии
const validateSession = (token) => {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT * FROM sessions 
      WHERE token = ? AND expiresAt > CURRENT_TIMESTAMP
    `;
    
    db.get(sql, [token], (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row);
      }
    });
  });
};

// Удаляем сессию (логаут)
const deleteSession = (token) => {
  return new Promise((resolve, reject) => {
    const sql = `DELETE FROM sessions WHERE token = ?`;
    
    db.run(sql, [token], function(err) {
      if (err) {
        reject(err);
      } else {
        resolve(this.changes > 0);
      }
    });
  });
};

// Верификация пользователя (подтверждение email)
const verifyUser = (token) => {
  return new Promise((resolve, reject) => {
    const sql = `
      UPDATE users 
      SET isEmailVerified = 1, verificationToken = NULL
      WHERE verificationToken = ?
    `;
    
    db.run(sql, [token], function(err) {
      if (err) {
        reject(err);
      } else {
        if (this.changes > 0) {
          resolve(true);
        } else {
          reject(new Error('Invalid verification token'));
        }
      }
    });
  });
};

// Сохраняем токен сброса пароля
const setResetPasswordToken = (email, token, expires) => {
  return new Promise((resolve, reject) => {
    const sql = `
      UPDATE users 
      SET resetPasswordToken = ?, resetPasswordExpires = ?
      WHERE email = ?
    `;
    
    db.run(sql, [token, expires, email], function(err) {
      if (err) {
        reject(err);
      } else {
        if (this.changes > 0) {
          resolve(true);
        } else {
          reject(new Error('User not found'));
        }
      }
    });
  });
};

// Получаем пользователя по токену сброса пароля
const getUserByResetToken = (token) => {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT * FROM users 
      WHERE resetPasswordToken = ? AND resetPasswordExpires > CURRENT_TIMESTAMP
    `;
    
    db.get(sql, [token], (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row);
      }
    });
  });
};

// Инициализация таблиц при запуске
const initTables = async () => {
  try {
    await initUserTable();
    await initSessionTable();
    console.log('User database tables initialized successfully');
  } catch (error) {
    console.error('Error initializing user database tables:', error);
  }
};

// Вызываем инициализацию при импорте модуля
initTables();

module.exports = {
  createUser,
  getUserByEmail,
  getUserById,
  updateUser,
  updatePassword,
  createSession,
  validateSession,
  deleteSession,
  verifyUser,
  setResetPasswordToken,
  getUserByResetToken
}; 