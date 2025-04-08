/**
 * Middleware для аудита действий пользователей
 */

const db = require('../config/database');
const AlertSystem = require('../utils/alertSystem');
const logger = require('../config/logger');
const NodeCache = require('node-cache');

// Initialize cache (e.g., cache admin action counts for 1 minute)
const auditCache = new NodeCache({ stdTTL: 60 });

/**
 * Записывает действие администратора в лог
 * @param {Object} data - Данные о действии
 * @returns {Promise<number>} ID записи в логе
 */
const logAdminAction = (data) => {
  return new Promise((resolve, reject) => {
    const sql = `
      INSERT INTO admin_audit_log (
        user_id, action, route, method, ip_address, params, timestamp
      ) VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
    `;

    const params = [
      data.userId,
      data.action,
      data.route,
      data.method,
      data.ip,
      JSON.stringify(data.params || {})
    ];

    db.run(sql, params, function(err) {
      if (err) {
        logger.error('Ошибка записи в лог аудита:', err);
        reject(err);
      } else {
        resolve(this.lastID);
      }
    });
  });
};

/**
 * Проверяет действие на аномальность
 * @param {Object} data - Данные о действии 
 * @returns {boolean} Является ли действие аномальным
 */
const isAnomalousAdminAction = async (data) => {
  // Проверка на подозрительные действия, такие как:
  // 1. Действия в необычное время
  const hour = new Date().getHours();
  const isNonBusinessHour = hour < 8 || hour > 20;
  
  // 2. Действия с критическими данными
  const isCriticalRoute = 
    data.route.includes('/users') || 
    data.route.includes('/admin') || 
    data.route.includes('/config') ||
    data.route.includes('/logs') ||
    data.route.includes('/backup');
  
  // 3. Действия, связанные с удалением
  const isDeletionAction = 
    data.method === 'DELETE' || 
    (data.method === 'POST' && data.action?.toLowerCase().includes('delete'));
  
  // 4. Множественные действия от одного пользователя
  const recentActionCount = await countRecentAdminActions(data.userId);
  const isHighFrequency = recentActionCount > 15; // Больше 15 действий за 5 минут
  
  // Определение аномалии на основе комбинации факторов
  const isAnomaly = 
    (isNonBusinessHour && isCriticalRoute) ||
    (isNonBusinessHour && isDeletionAction) ||
    (isDeletionAction && isCriticalRoute) ||
    isHighFrequency;
  
  return isAnomaly;
};

/**
 * Подсчитывает количество действий администратора за последние n минут
 * @param {number|string} userId - ID пользователя
 * @param {number} minutes - Количество минут
 * @returns {Promise<number>} Количество действий
 */
const countRecentAdminActions = (userId, minutes = 5) => {
  const cacheKey = `admin_actions_${userId}`;
  const cachedCount = auditCache.get(cacheKey);

  if (cachedCount !== undefined) {
    logger.debug(`Cache hit for admin action count: ${userId}`);
    return Promise.resolve(cachedCount);
  }

  logger.debug(`Cache miss for admin action count: ${userId}. Querying DB.`);
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT COUNT(*) as count 
      FROM admin_audit_log 
      WHERE user_id = ? 
      AND timestamp > datetime('now', '-${minutes} minutes')
    `;

    db.get(sql, [userId], (err, row) => {
      if (err) {
        logger.error('Ошибка подсчета недавних действий:', err);
        reject(err);
      } else {
        const count = row?.count || 0;
        auditCache.set(cacheKey, count);
        resolve(count);
      }
    });
  });
};

/**
 * Инициализирует таблицу логов аудита, если она не существует
 */
const initAuditTable = () => {
  const sql = `
    CREATE TABLE IF NOT EXISTS admin_audit_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      action TEXT,
      route TEXT,
      method TEXT,
      ip_address TEXT,
      params TEXT,
      timestamp TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `;

  db.run(sql, (err) => {
    if (err) {
      logger.error('Ошибка создания таблицы логов аудита:', err);
    } else {
      logger.info('Таблица логов аудита успешно инициализирована');
      // Add indexes for admin_audit_log table
      db.run(`CREATE INDEX IF NOT EXISTS idx_admin_audit_log_user_id ON admin_audit_log (user_id)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_admin_audit_log_timestamp ON admin_audit_log (timestamp)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_admin_audit_log_action ON admin_audit_log (action)`);
    }
  });
};

// Инициализация таблицы при первой загрузке модуля
initAuditTable();

/**
 * Middleware для аудита действий администраторов
 */
const auditMiddleware = (req, res, next) => {
  // Проверяем, является ли пользователь администратором
  if (req.user && req.user.role === 'admin') {
    const logData = {
      userId: req.user.userId,
      action: req.body.action || 'access',
      route: req.originalUrl,
      method: req.method,
      ip: req.ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress,
      params: {
        query: req.query,
        body: req.method === 'GET' ? undefined : sanitizeBody(req.body)
      }
    };
    
    // Асинхронно записываем в лог без блокировки запроса
    (async () => {
      try {
        // Записываем действие в лог
        await logAdminAction(logData);
        
        // Проверяем на аномалии
        const isAnomaly = await isAnomalousAdminAction(logData);
        
        // Если действие аномальное, отправляем уведомление
        if (isAnomaly) {
          AlertSystem.sendAlert(
            'suspicious-admin-action',
            {
              ...logData,
              timestamp: new Date().toISOString()
            },
            'high'
          );
        }
      } catch (error) {
        logger.error('Ошибка аудита действий администратора:', error);
      }
    })();
  }
  
  next();
};

/**
 * Очищает тело запроса от конфиденциальных данных перед логированием
 * @param {Object} body - Тело запроса
 * @returns {Object} Очищенное тело запроса
 */
const sanitizeBody = (body) => {
  const sanitized = { ...body };
  
  // Удаляем конфиденциальные поля
  const sensitiveFields = [
    'password', 'password_confirmation', 'passwordConfirmation', 'newPassword',
    'token', 'secret', 'apiKey', 'api_key', 'key', 'credit_card', 'creditCard'
  ];
  
  sensitiveFields.forEach(field => {
    if (sanitized[field]) {
      sanitized[field] = '[REDACTED]';
    }
  });
  
  return sanitized;
};

module.exports = auditMiddleware; 