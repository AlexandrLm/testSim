/**
 * Middleware для проверки аутентификации пользователей
 */

const jwt = require('jsonwebtoken');
const config = require('../config/auth');

/**
 * Middleware для проверки JWT токена
 * @param {Object} req - Объект запроса Express
 * @param {Object} res - Объект ответа Express
 * @param {Function} next - Функция для продолжения выполнения
 */
const authMiddleware = (req, res, next) => {
  // Получение токена из заголовка Authorization
  const token = req.headers['x-access-token'] || req.headers['authorization'];
  
  // Если токен отсутствует, возвращаем ошибку
  if (!token) {
    return res.status(401).json({ 
      success: false, 
      message: 'Authentication token is required' 
    });
  }
  
  try {
    // Удаление префикса Bearer, если он присутствует
    const tokenValue = token.startsWith('Bearer ') ? token.slice(7) : token;
    
    // Верификация токена
    const decoded = jwt.verify(tokenValue, config.secret);
    
    // Добавление данных пользователя к запросу
    req.user = decoded;
    
    // Продолжение выполнения запроса
    next();
  } catch (error) {
    // В случае ошибки верификации
    return res.status(401).json({ 
      success: false, 
      message: 'Invalid or expired token' 
    });
  }
};

module.exports = authMiddleware; 