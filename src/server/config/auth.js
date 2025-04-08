/**
 * Конфигурация аутентификации и JWT
 */

module.exports = {
  // Секретный ключ для подписи JWT токенов
  secret: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
  
  // Срок действия токена (в секундах)
  expiresIn: process.env.JWT_EXPIRES_IN || '24h',
  
  // Настройки сброса пароля
  passwordReset: {
    // Срок действия токена для сброса пароля (в секундах)
    expiresIn: 3600, // 1 час
    
    // URL для сброса пароля на фронтенде (относительный)
    url: '/reset-password',
  },
  
  // Настройки верификации email
  emailVerification: {
    // Срок действия токена для верификации email (в секундах)
    expiresIn: 86400, // 24 часа
    
    // URL для верификации на фронтенде (относительный)
    url: '/verify-email',
  },
  
  // Минимальная длина пароля
  minPasswordLength: 8,
  
  // Список разрешенных ролей пользователей
  roles: ['user', 'admin'],
  
  // Настройки доступа
  access: {
    // Пути, доступные без аутентификации
    publicRoutes: [
      '/api/auth/login',
      '/api/auth/register',
      '/api/auth/verify-email',
      '/api/auth/request-password-reset',
      '/api/auth/reset-password',
      '/api/products'
    ]
  }
}; 