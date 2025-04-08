const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Секретный ключ для JWT (должен совпадать с ключом в authController)
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

/**
 * Middleware для проверки аутентификации
 * Проверяет наличие и валидность JWT токена
 */
const authenticate = async (req, res, next) => {
  try {
    // Получение токена из заголовка
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentication required' });
    }
    
    const token = authHeader.split(' ')[1];
    
    // Проверка сессии в базе данных
    const session = await User.validateSession(token);
    if (!session) {
      return res.status(401).json({ message: 'Invalid or expired token' });
    }
    
    // Верификация JWT токена
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Добавление данных пользователя в объект запроса
    req.user = decoded;
    
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Invalid or expired token' });
    }
    console.error('Authentication error:', error);
    res.status(500).json({ message: 'Authentication failed', error: error.message });
  }
};

/**
 * Middleware для проверки роли пользователя
 * Используется после middleware authenticate
 * @param {string|string[]} roles - Роль или массив ролей, имеющих доступ
 */
const authorize = (roles) => {
  return (req, res, next) => {
    // Проверяем, что пользователь аутентифицирован
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }
    
    // Преобразуем roles в массив, если передана строка
    const allowedRoles = Array.isArray(roles) ? roles : [roles];
    
    // Проверяем, имеет ли пользователь требуемую роль
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Access forbidden: insufficient permissions' });
    }
    
    next();
  };
};

module.exports = {
  authenticate,
  authorize
}; 