/**
 * Упрощенная версия детектора аномалий
 * (заглушка для тестирования и разработки)
 */

const db = require('../config/database');
const logger = require('../config/logger');
require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });

// --- Configuration from Environment Variables ---
const USER_THRESHOLD = parseFloat(process.env.ANOMALY_USER_THRESHOLD) || 2.5;
const USER_WINDOW_MIN = parseInt(process.env.ANOMALY_USER_WINDOW_MIN) || 60;
const RESP_TIME_THRESHOLD = parseFloat(process.env.ANOMALY_RESP_TIME_THRESHOLD) || 3.0;
const RESP_TIME_WINDOW_MIN = parseInt(process.env.ANOMALY_RESP_TIME_WINDOW_MIN) || 60;
const ORDER_WINDOW_MIN = parseInt(process.env.ANOMALY_ORDER_WINDOW_MIN) || 1440;
const ORDER_USER_HISTORY_THRESHOLD = parseFloat(process.env.ANOMALY_ORDER_USER_HISTORY_THRESHOLD) || 3.0;
const MIN_DATA_POINTS_USER = parseInt(process.env.ANOMALY_MIN_DATA_POINTS_USER) || 10;
const MIN_DATA_POINTS_RESP = parseInt(process.env.ANOMALY_MIN_DATA_POINTS_RESP) || 10;
const MIN_DATA_POINTS_ORDER = parseInt(process.env.ANOMALY_MIN_DATA_POINTS_ORDER) || 5;
const MIN_DATA_POINTS_LOGIN = parseInt(process.env.ANOMALY_MIN_DATA_POINTS_LOGIN) || 5;
const LOGIN_ATTACK_THRESHOLD = parseInt(process.env.LOGIN_ATTACK_THRESHOLD) || 5;
const LOGIN_ATTACK_WINDOW_MIN = parseInt(process.env.LOGIN_ATTACK_WINDOW_MIN) || 10;
// --- End Configuration ---

// Helper function to calculate mean and standard deviation (robust)
const calculateZScoreStats = (data) => {
  if (!data || data.length === 0) {
    return { mean: 0, stdDev: 0, count: 0 };
  }
  const count = data.length;
  const sum = data.reduce((acc, val) => acc + val, 0);
  const mean = sum / count;
  if (count < 2) {
      return { mean, stdDev: 0, count }; // Cannot calculate std dev for < 2 points
  }
  const variance = data.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / (count - 1); // Use sample variance (n-1)
  const stdDev = Math.sqrt(variance);
  return { mean, stdDev, count };
};

// Helper function to calculate IQR stats
const calculateIQRStats = (data) => {
  if (!data || data.length < 4) { // Need at least 4 points for meaningful IQR
    return { q1: 0, q3: 0, iqr: 0, lowerBound: -Infinity, upperBound: Infinity, count: data.length || 0 };
  }
  const sortedData = [...data].sort((a, b) => a - b);
  const count = sortedData.length;
  
  const q1Index = Math.floor(count * 0.25);
  const q3Index = Math.floor(count * 0.75);
  
  const q1 = sortedData[q1Index];
  const q3 = sortedData[q3Index];
  const iqr = q3 - q1;
  
  const lowerBound = q1 - ORDER_IQR_MULTIPLIER * iqr;
  const upperBound = q3 + ORDER_IQR_MULTIPLIER * iqr;
  
  return { q1, q3, iqr, lowerBound, upperBound, count };
};

class AnomalyDetector {
  /**
   * Находит аномалии в количестве действий пользователей (Z-Score).
   */
  static async findUserActionAnomalies(threshold = USER_THRESHOLD, timeWindowMinutes = USER_WINDOW_MIN) {
    logger.debug(`Searching for user action anomalies (Z-Score threshold: ${threshold}, window: ${timeWindowMinutes} min)`);
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT user_id, COUNT(*) as action_count
        FROM actions
        WHERE timestamp > datetime('now', '-${timeWindowMinutes} minutes')
        GROUP BY user_id
      `;

      db.all(sql, [], (err, rows) => {
        if (err) {
          logger.error('Error fetching user actions for anomaly detection:', err);
          return reject(err);
        }

        const actionCounts = rows.map(row => row.action_count);
        const { mean, stdDev, count } = calculateZScoreStats(actionCounts);

        if (count < MIN_DATA_POINTS_USER) {
            logger.debug(`Not enough user action data (${count} < ${MIN_DATA_POINTS_USER}) for anomaly detection.`);
            return resolve([]);
        }
        
        if (stdDev === 0) {
            logger.debug('User action count standard deviation is zero, cannot detect anomalies via Z-score.');
            // Optionally: Could flag users with the mean count if it's unusually high?
            return resolve([]); 
        }

        const anomalies = rows.filter(row => {
          const zScore = (row.action_count - mean) / stdDev;
          return Math.abs(zScore) > threshold;
        });

        logger.debug(`User action anomalies found: ${anomalies.length} / ${count} users`);
        resolve(anomalies);
      });
    });
  }

  /**
   * Находит аномалии во времени отклика (Z-Score, КОНТЕКСТНЫЙ по типу действия).
   */
  static async findResponseTimeAnomalies(threshold = RESP_TIME_THRESHOLD, timeWindowMinutes = RESP_TIME_WINDOW_MIN) {
    logger.debug(`Searching for response time anomalies (Contextual Z-Score threshold: ${threshold}, window: ${timeWindowMinutes} min)`);
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT id, user_id, action, page_url, response_time
        FROM actions
        WHERE timestamp > datetime('now', '-${timeWindowMinutes} minutes')
        AND response_time IS NOT NULL
        AND action IS NOT NULL
      `;

      db.all(sql, [], (err, rows) => {
        if (err) {
          logger.error('Error fetching response times for contextual anomaly detection:', err);
          return reject(err);
        }

        // Group rows by action type
        const groupedActions = rows.reduce((acc, row) => {
          if (!acc[row.action]) {
            acc[row.action] = [];
          }
          acc[row.action].push(row);
          return acc;
        }, {});

        let allAnomalies = [];
        let totalChecked = 0;

        // Analyze each group
        for (const actionType in groupedActions) {
          const group = groupedActions[actionType];
          const responseTimes = group.map(row => row.response_time);
          const { mean, stdDev, count } = calculateZScoreStats(responseTimes);
          totalChecked += count;

          if (count < MIN_DATA_POINTS_RESP) {
            logger.debug(`Skipping response time analysis for action '${actionType}': not enough data (${count} < ${MIN_DATA_POINTS_RESP})`);
            continue; // Skip group if not enough data
          }

          if (stdDev === 0) {
            // If stdDev is 0, all times are the same. No Z-score anomaly unless mean itself is high?
            // For now, we skip if stdDev is 0 as Z-score is undefined/infinity.
            logger.debug(`Skipping response time analysis for action '${actionType}': standard deviation is zero.`);
            continue; 
          }

          const groupAnomalies = group.filter(row => {
            const zScore = (row.response_time - mean) / stdDev;
            return zScore > threshold; // Interested in high response times
          });
          
          if (groupAnomalies.length > 0) {
              logger.debug(`Found ${groupAnomalies.length} response time anomalies for action '${actionType}'`);
              allAnomalies = allAnomalies.concat(groupAnomalies);
          }
        }

        logger.debug(`Total response time anomalies found: ${allAnomalies.length} / ${totalChecked} actions checked across ${Object.keys(groupedActions).length} types`);
        resolve(allAnomalies);
      });
    });
  }

  /**
   * Обнаружение аномальных заказов (Z-Score относительно ИСТОРИИ ПОЛЬЗОВАТЕЛЯ).
   */
  static async findAnomalousOrders(timeWindowMinutes = ORDER_WINDOW_MIN, userHistoryThreshold = ORDER_USER_HISTORY_THRESHOLD) {
    logger.debug(`Searching for anomalous orders (window: ${timeWindowMinutes} min)`);
    
    return new Promise(async (resolve, reject) => {
      try {
        const recentOrders = await new Promise((res, rej) => {
          db.all(`
            SELECT id, user_id, price, quantity, (price * quantity) as total_value
            FROM actions
            WHERE timestamp > datetime('now', '-${timeWindowMinutes} minutes')
              AND action = 'purchase'
              AND price IS NOT NULL
              AND quantity IS NOT NULL
              AND total_value > 0
          `, [], (err, rows) => err ? rej(err) : res(rows));
        });

        if (!recentOrders || recentOrders.length === 0) {
          return resolve([]);
        }

        let anomalies = [];

        for (const order of recentOrders) {
          const userHistory = await new Promise((res, rej) => {
            db.all(`
              SELECT (price * quantity) as total_value
              FROM actions
              WHERE user_id = ?
                AND action = 'purchase'
                AND timestamp < (SELECT timestamp FROM actions WHERE id = ?)
                AND price IS NOT NULL
                AND quantity IS NOT NULL
                AND total_value > 0
              ORDER BY timestamp DESC
              LIMIT 50
            `, [order.user_id, order.id], (err, rows) => err ? rej(err) : res(rows));
          });

          const historicalValues = userHistory.map(h => h.total_value);
          
          if (historicalValues.length < MIN_DATA_POINTS_ORDER) {
            continue;
          }

          // Z-score анализ
          const { mean, stdDev } = calculateZScoreStats(historicalValues);
          const zScore = stdDev === 0 ? 0 : (order.total_value - mean) / stdDev;

          // IQR анализ
          const { lower, upper } = this.calculateIQR(historicalValues);
          const isIQRAnomaly = order.total_value < lower || order.total_value > upper;

          // Комбинированная проверка
          if (Math.abs(zScore) > userHistoryThreshold || isIQRAnomaly) {
            anomalies.push({
              ...order,
              detection_method: isIQRAnomaly ? 'IQR' : 'Z-score',
              z_score: zScore,
              iqr_range: { lower, upper }
            });
          }
        }

        resolve(anomalies);
      } catch (err) {
        logger.error('Error in improved order anomaly detection:', err);
        reject(err);
      }
    });
  }

  /**
   * Обнаружение множественных неудачных попыток входа (Структура).
   * Требует реальной функции getRecentFailedLogins.
   */
  static async findLoginAttacks(timeWindowMinutes = LOGIN_ATTACK_WINDOW_MIN, maxFailedAttempts = LOGIN_ATTACK_THRESHOLD) {
    logger.debug(`Searching for login attacks (Threshold: ${maxFailedAttempts} failures, window: ${timeWindowMinutes} min)`);
    
    // --- Placeholder: Replace with actual data fetching --- 
    const getRecentFailedLogins = async (windowMin) => {
        // In a real scenario, this would query a 'login_attempts' table or logs.
        // Example: SELECT ip_address, username, timestamp FROM login_attempts WHERE success = 0 AND timestamp > ...
        logger.warn('findLoginAttacks: getRecentFailedLogins is a placeholder and returns mock data!');
        // Return mock data for demonstration
        const mockTime = new Date();
        const pastTime = new Date(mockTime.getTime() - windowMin * 60000).toISOString();
    return [
            { ip_address: '1.2.3.4', username: 'userA', timestamp: new Date(mockTime.getTime() - 10000).toISOString() },
            { ip_address: '1.2.3.4', username: 'userB', timestamp: new Date(mockTime.getTime() - 20000).toISOString() },
            { ip_address: '1.2.3.4', username: 'userC', timestamp: new Date(mockTime.getTime() - 30000).toISOString() },
            { ip_address: '1.2.3.4', username: 'userD', timestamp: new Date(mockTime.getTime() - 40000).toISOString() },
            { ip_address: '1.2.3.4', username: 'userE', timestamp: new Date(mockTime.getTime() - 50000).toISOString() }, // 5 attempts from 1.2.3.4
            { ip_address: '5.6.7.8', username: 'admin', timestamp: new Date(mockTime.getTime() - 15000).toISOString() },
            { ip_address: '5.6.7.8', username: 'admin', timestamp: new Date(mockTime.getTime() - 25000).toISOString() },
        ].filter(log => log.timestamp > pastTime);
    };
    // --- End Placeholder --- 

    try {
        const failedLogins = await getRecentFailedLogins(timeWindowMinutes);
        
        if (!failedLogins || failedLogins.length < MIN_DATA_POINTS_LOGIN) {
             logger.debug(`Not enough failed login data (${failedLogins?.length || 0} < ${MIN_DATA_POINTS_LOGIN}) for attack detection.`);
             return [];
        }

        const failuresByIp = failedLogins.reduce((acc, log) => {
            acc[log.ip_address] = (acc[log.ip_address] || 0) + 1;
            return acc;
        }, {});

        const failuresByUser = failedLogins.reduce((acc, log) => {
            if(log.username) { // Only count if username is available
                acc[log.username] = (acc[log.username] || 0) + 1;
            }
            return acc;
        }, {});

        let anomalies = [];

        // Check IPs
        for (const ip in failuresByIp) {
            if (failuresByIp[ip] >= maxFailedAttempts) {
                logger.info(`Login attack detected: IP ${ip} exceeded threshold (${failuresByIp[ip]} >= ${maxFailedAttempts})`);
                anomalies.push({ 
                    type: 'ip_bruteforce', 
                    ip_address: ip, 
                    failure_count: failuresByIp[ip],
                    details: `Detected ${failuresByIp[ip]} failed logins from IP ${ip} within ${timeWindowMinutes} minutes.`
                 });
            }
        }

        // Check Usernames (can overlap with IP)
        for (const username in failuresByUser) {
             if (failuresByUser[username] >= maxFailedAttempts) {
                 logger.info(`Login attack detected: User ${username} exceeded threshold (${failuresByUser[username]} >= ${maxFailedAttempts})`);
                 // Avoid duplicating if IP already caught it, but add user context
                 let existing = anomalies.find(a => a.username === username);
                 if (!existing) {
                     // Find one IP associated with this user's failures for context
                     const relatedIp = failedLogins.find(l => l.username === username)?.ip_address || 'unknown';
                     anomalies.push({ 
                         type: 'user_bruteforce', 
                         username: username, 
                         ip_address: relatedIp, // Include an associated IP
                         failure_count: failuresByUser[username],
                         details: `Detected ${failuresByUser[username]} failed logins for user ${username} within ${timeWindowMinutes} minutes.`
                      });
                 }
            }
        }
        
        logger.debug(`Login attack anomalies found: ${anomalies.length}`);
        return anomalies;
        
    } catch(error) {
        logger.error('Error during login attack detection:', error);
        return []; // Return empty on error
    }
  }

  /**
   * Обнаружение аномалий с использованием метода IQR (Interquartile Range)
   * Более устойчив к выбросам, чем Z-score
   */
  static calculateIQR(data) {
    if (!data || data.length < 4) return { lower: 0, upper: 0 };
    
    const sorted = [...data].sort((a, b) => a - b);
    const q1 = sorted[Math.floor(sorted.length * 0.25)];
    const q3 = sorted[Math.floor(sorted.length * 0.75)];
    const iqr = q3 - q1;
    
    return {
      lower: q1 - 1.5 * iqr,
      upper: q3 + 1.5 * iqr
    };
  }

  /**
   * Обнаружение аномалий в паттернах поведения пользователей
   * Использует анализ временных рядов и сезонность
   */
  static async findBehaviorPatternAnomalies(timeWindowMinutes = 1440) {
    logger.debug(`Searching for behavior pattern anomalies (window: ${timeWindowMinutes} min)`);
    
    return new Promise((resolve, reject) => {
      const sql = `
        WITH user_activity AS (
          SELECT 
            user_id,
            strftime('%H', timestamp) as hour,
            COUNT(*) as action_count
          FROM actions
          WHERE timestamp > datetime('now', '-${timeWindowMinutes} minutes')
          GROUP BY user_id, hour
        ),
        user_patterns AS (
          SELECT 
            user_id,
            hour,
            action_count,
            AVG(action_count) OVER (PARTITION BY user_id) as avg_actions,
            STDDEV(action_count) OVER (PARTITION BY user_id) as std_actions
          FROM user_activity
        )
        SELECT 
          user_id,
          hour,
          action_count,
          avg_actions,
          std_actions,
          CASE 
            WHEN action_count > avg_actions + 2 * std_actions THEN 'high'
            WHEN action_count < avg_actions - 2 * std_actions THEN 'low'
            ELSE 'normal'
          END as deviation_type
        FROM user_patterns
        WHERE action_count > avg_actions + 2 * std_actions
           OR action_count < avg_actions - 2 * std_actions
      `;

      db.all(sql, [], (err, rows) => {
        if (err) {
          logger.error('Error detecting behavior pattern anomalies:', err);
          return reject(err);
        }

        const anomalies = rows.map(row => ({
          user_id: row.user_id,
          hour: row.hour,
          action_count: row.action_count,
          expected_range: {
            lower: row.avg_actions - 2 * row.std_actions,
            upper: row.avg_actions + 2 * row.std_actions
          },
          deviation_type: row.deviation_type
        }));

        resolve(anomalies);
      });
    });
  }

  /**
   * Обнаружение аномалий в последовательностях действий
   * Использует анализ марковских цепей
   */
  static async findActionSequenceAnomalies(timeWindowMinutes = 60) {
    logger.debug(`Searching for action sequence anomalies (window: ${timeWindowMinutes} min)`);
    
    return new Promise((resolve, reject) => {
      const sql = `
        WITH user_sequences AS (
          SELECT 
            user_id,
            action,
            LAG(action) OVER (PARTITION BY user_id ORDER BY timestamp) as prev_action,
            COUNT(*) OVER (PARTITION BY user_id) as total_actions
          FROM actions
          WHERE timestamp > datetime('now', '-${timeWindowMinutes} minutes')
        ),
        transition_counts AS (
          SELECT 
            user_id,
            prev_action,
            action,
            COUNT(*) as transition_count
          FROM user_sequences
          WHERE prev_action IS NOT NULL
          GROUP BY user_id, prev_action, action
        ),
        transition_probs AS (
          SELECT 
            user_id,
            prev_action,
            action,
            transition_count,
            transition_count * 1.0 / SUM(transition_count) OVER (PARTITION BY user_id, prev_action) as probability
          FROM transition_counts
        )
        SELECT 
          user_id,
          prev_action,
          action,
          probability
        FROM transition_probs
        WHERE probability < 0.01  -- Редкие переходы
        ORDER BY probability ASC
      `;

      db.all(sql, [], (err, rows) => {
        if (err) {
          logger.error('Error detecting action sequence anomalies:', err);
          return reject(err);
        }

        const anomalies = rows.map(row => ({
          user_id: row.user_id,
          sequence: `${row.prev_action} -> ${row.action}`,
          probability: row.probability
        }));

        resolve(anomalies);
      });
    });
  }

  /**
   * Обнаружение аномалий в геолокации
   * Проверяет подозрительные изменения местоположения
   */
  static async findGeolocationAnomalies(timeWindowMinutes = 30) {
    logger.debug(`Searching for geolocation anomalies (window: ${timeWindowMinutes} min)`);
    
    return new Promise((resolve, reject) => {
      const sql = `
        WITH user_locations AS (
          SELECT 
            user_id,
            ip_address,
            timestamp,
            LAG(ip_address) OVER (PARTITION BY user_id ORDER BY timestamp) as prev_ip,
            LAG(timestamp) OVER (PARTITION BY user_id ORDER BY timestamp) as prev_timestamp
          FROM actions
          WHERE timestamp > datetime('now', '-${timeWindowMinutes} minutes')
            AND ip_address IS NOT NULL
        )
        SELECT 
          user_id,
          ip_address,
          prev_ip,
          timestamp,
          prev_timestamp
        FROM user_locations
        WHERE ip_address != prev_ip
          AND julianday(timestamp) - julianday(prev_timestamp) < 0.000694  -- Менее 1 минуты между запросами
      `;

      db.all(sql, [], (err, rows) => {
        if (err) {
          logger.error('Error detecting geolocation anomalies:', err);
          return reject(err);
        }

        const anomalies = rows.map(row => ({
          user_id: row.user_id,
          location_change: {
            from: row.prev_ip,
            to: row.ip_address,
            time_diff: (new Date(row.timestamp) - new Date(row.prev_timestamp)) / 1000
          }
        }));

        resolve(anomalies);
      });
    });
  }
}

module.exports = AnomalyDetector; 