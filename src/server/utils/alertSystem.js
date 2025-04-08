/**
 * Упрощенная система оповещений (только логирование в консоль)
 */

const logger = require('../config/logger'); // Import logger
const db = require('../config/database'); // Correct path
const fetch = require('node-fetch'); // Use node-fetch if node version < 18

const OLLAMA_API_URL = 'http://localhost:11434/api/generate'; // Default Ollama API endpoint
const OLLAMA_MODEL = 'gemma3:latest'; // Or the specific Gemma model you are using

/**
 * Класс для регистрации оповещений об аномалиях
 */
class AlertSystem {
  /**
   * Регистрирует оповещение о обнаруженной аномалии
   * @param {string} anomalyType - Тип аномалии
   * @param {Object} data - Данные об аномалии
   * @param {string} severity - Уровень важности (high, medium, low)
   * @returns {Promise<boolean>} Результат логирования
   */
  static async sendAlert(anomalyType, data, severity = 'medium') {
    try {
      // Log alert message
      const logMessage = `[АНОМАЛИЯ] Тип: ${anomalyType}, Важность: ${this.getSeverityText(severity)}, Данные: ${JSON.stringify(data)}`;
      
      // Log with appropriate level based on severity
      switch (severity.toLowerCase()) {
        case 'high':
          logger.error(logMessage); // Use logger.error for high severity
          break;
        case 'medium':
          logger.warn(logMessage); // Use logger.warn for medium severity
          break;
        case 'low':
          logger.info(logMessage); // Use logger.info for low severity
          break;
        default:
          logger.info(logMessage);
      }
      
      // Save anomaly to database initially without AI comment
      const anomalyId = await this.saveAnomalyToDB(anomalyType, severity, data, null);
      
      // Asynchronously get and update AI comment
      if (anomalyId) {
        this.generateAndUpdateAIComment(anomalyId, anomalyType, severity, data).catch(err => {
          logger.error(`Failed to generate/update AI comment for anomaly ID ${anomalyId}:`, err);
        });
      }
      
      // TODO: Implement actual alert sending mechanisms (email, Slack, etc.)
      // Example: if (severity === 'high') { sendEmailAlert(anomalyType, data); }
      
      return true;
    } catch (error) {
      logger.error('Ошибка отправки/логирования/сохранения оповещения:', error); // Update error message
      return false;
    }
  }

  /**
   * Saves detected anomaly details to the database.
   */
  static async saveAnomalyToDB(anomalyType, severity, details, aiComment) {
    return new Promise((resolve, reject) => {
      const sql = `INSERT INTO detected_anomalies (anomaly_type, severity, details, ai_comment) VALUES (?, ?, ?, ?)`;
      const params = [anomalyType, severity, JSON.stringify(details), aiComment];

      db.run(sql, params, function(err) {
        if (err) {
          logger.error('Failed to save anomaly to database:', { anomalyType, severity, error: err.message });
          reject(err);
        } else {
          logger.info(`Anomaly saved to DB (initial): Type=${anomalyType}, Severity=${severity}, ID=${this.lastID}`);
          resolve(this.lastID);
        }
      });
    });
  }

  /**
   * Generates a comment using Ollama and updates the anomaly record in the DB.
   */
  static async generateAndUpdateAIComment(anomalyId, anomalyType, severity, details) {
    logger.debug(`Generating AI comment for anomaly ID: ${anomalyId}`);
    try {
      const prompt = this.createPromptForGemma(anomalyType, severity, details);
      
      const response = await fetch(OLLAMA_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: OLLAMA_MODEL,
          prompt: prompt,
          stream: false, // Get the full response at once
          options: {
            temperature: 0.5, // Adjust generation parameters as needed
          }
        }),
      });

      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`Ollama API request failed with status ${response.status}: ${errorBody}`);
      }

      const result = await response.json();
      const aiComment = result.response?.trim() || 'Не удалось сгенерировать комментарий.';
      
      logger.info(`AI comment generated for anomaly ID ${anomalyId}: ${aiComment.substring(0, 100)}...`);

      // Update the database record with the AI comment
      await this.updateAICommentInDB(anomalyId, aiComment);

    } catch (error) {
      logger.error(`Error during AI comment generation/update for anomaly ID ${anomalyId}:`, error);
      // Optionally update DB with an error message?
      // await this.updateAICommentInDB(anomalyId, 'Ошибка генерации комментария ИИ.');
    }
  }

  /**
   * Updates the ai_comment field for a specific anomaly ID.
   */
  static async updateAICommentInDB(anomalyId, aiComment) {
    return new Promise((resolve, reject) => {
      const sql = `UPDATE detected_anomalies SET ai_comment = ? WHERE id = ?`;
      db.run(sql, [aiComment, anomalyId], function(err) {
        if (err) {
          logger.error(`Failed to update AI comment in DB for ID ${anomalyId}:`, err);
          reject(err);
        } else {
          if (this.changes > 0) {
             logger.info(`AI comment updated in DB for anomaly ID: ${anomalyId}`);
          } else {
             logger.warn(`Failed to find anomaly ID ${anomalyId} to update AI comment.`);
          }
          resolve();
        }
      });
    });
  }

  /**
   * Creates a prompt for the Gemma model based on anomaly data.
   */
  static createPromptForGemma(anomalyType, severity, details) {
    const detailsString = JSON.stringify(details, null, 2);
    
    // --- Even More Improved Prompt --- 
    const promptLines = [
      `Ты — ИИ-ассистент, анализирующий аномалии в системе мониторинга симулятора ИНТЕРНЕТ-МАГАЗИНА.`,
      `Твоя задача — кратко описать НАИБОЛЕЕ ВЕРОЯТНУЮ ПРИЧИНУ обнаруженной аномалии в контексте ЭЛЕКТРОННОЙ КОММЕРЦИИ. Ответ должен быть на русском языке (1-3 предложения).`,
      `\n--- КОНТЕКСТ ИНТЕРНЕТ-МАГАЗИНА ---`,
      `- Пользователи: Просматривают товары ('view'), добавляют в корзину ('add_to_cart'), оформляют ЗАКАЗЫ ('purchase').`,
      `- Администраторы: Управляют системой (логи их действий 'suspicious_admin_action' анализируются отдельно).`,
      `- Мониторинг: Отслеживается активность пользователей ('user_activity'), время отклика сервера ('response_time'), аномальные заказы ('anomalous_order'), попытки взлома ('login_attack').`,
      `- Цены: Обычно товары стоят от 10 до 1000 у.е. Заказы редко превышают 2000 у.е.`,
      `- Время отклика: Нормальное время отклика сервера < 1000 мс. Время > 3000 мс считается медленным.`,
      `- Поле 'action': Обозначает действие пользователя ('view', 'purchase', etc.) или системы.`,
      `- Поле 'details': Содержит JSON с параметрами, специфичными для типа аномалии.`,
      `--- КОНЕЦ КОНТЕКСТА ---`, 
      `\nПроанализируй следующую аномалию:`, 
      `\nОбнаружена аномалия:`,
      `- Тип: ${anomalyType}`,
      `- Важность: ${severity}`,
      `- Детали:`, 
      '```json', // Start JSON block
      detailsString,
      '```', // End JSON block
      `\n--- АНАЛИЗ ---`, 
      // Provide specific guidance based on anomaly type and context
    ];

    // Add specific hints based on type
    switch (anomalyType) {
      case 'user_activity':
        promptLines.push(`Анализ: Высокая активность пользователя ('action_count': ${details.action_count}).`);
        promptLines.push(`Подсказка: Если 'action_count' > 50-100 за короткое время, это может быть бот или скрипт.`);
        break;
      case 'response_time':
        promptLines.push(`Анализ: Медленный ответ сервера ('response_time': ${details.response_time} мс) для действия '${details.action}' на странице '${details.page_url}'.`);
        promptLines.push(`Подсказка: Если время > 3000 мс, вероятна проблема производительности сервера, базы данных или сети.`);
        break;
      case 'anomalous_order':
        // Explicitly state that 'order' means purchase
        promptLines.push(`Анализ: Аномальный ЗАКАЗ (ПОКУПКА). Сумма ('total_value': ${details.total_value}), цена ('price': ${details.price}), количество ('quantity': ${details.quantity}).`);
        promptLines.push(`Подсказка: Если 'total_value' ЗНАЧИТЕЛЬНО выше средней (> 2000-5000 у.е.) или 'quantity' нереалистично велико, это может быть тест, системная ошибка или мошенничество.`);
        break;
      case 'login_attack':
        promptLines.push(`Анализ: Множественные неудачные попытки входа ('failure_count': ${details.failure_count}) с IP-адреса '${details.ip_address}'.`);
        promptLines.push(`Подсказка: Если 'failure_count' > 5-10 за короткий период, это атака подбора пароля (brute-force).`);
        break;
      case 'suspicious_admin_action':
        promptLines.push(`Анализ: Подозрительное действие администратора ('${details.action}') по маршруту '${details.route}' (${details.method}) с IP '${details.ip}'.`);
        promptLines.push(`Подсказка: Оцени критичность действия (удаление, изменение настроек) и контекст (время суток, IP-адрес).`);
        break;
      default:
        promptLines.push(`Анализ: Неизвестный тип аномалии. Требуется ручной анализ деталей.`);
        break; // Ensure break is here
    }
    
    promptLines.push(`\n--- ВОЗМОЖНАЯ ПРИЧИНА (1-3 предложения) ---`);
    // --- End of Improved Prompt ---

    // Join the lines into a single string prompt
    return promptLines.join('\n');
  }

  /**
   * Возвращает текстовое описание уровня важности
   * @param {string} severity - Уровень важности
   * @returns {string} Текстовое описание
   */
  static getSeverityText(severity) {
    switch (severity.toLowerCase()) {
      case 'high':
        return 'Высокий';
      case 'medium':
        return 'Средний';
      case 'low':
        return 'Низкий';
      default:
        return 'Неопределенный';
    }
  }

  /**
   * Регистрирует ежедневный отчет о всех аномалиях
   * @param {Array} anomalies - Массив аномалий
   * @returns {Promise<boolean>} Результат логирования
   */
  static async sendDailyReport(anomalies) {
    try {
      if (!anomalies || anomalies.length === 0) {
        logger.info('Нет аномалий для ежедневного отчета'); // Use logger.info
        return true;
      }
      
      const reportSummary = `[ЕЖЕДНЕВНЫЙ ОТЧЕТ] Обнаружено аномалий: ${anomalies.length}`;
      logger.info(reportSummary); // Use logger.info
      
      // TODO: Implement sending the actual report content
      // Example: sendEmailReport(this.groupAnomaliesByType(anomalies));
      
      return true;
    } catch (error) {
      logger.error('Ошибка логирования ежедневного отчета:', error); // Use logger.error
      return false;
    }
  }

  /**
   * Группирует аномалии по типам
   * @param {Array} anomalies - Массив аномалий
   * @returns {Object} Сгруппированные аномалии
   */
  static groupAnomaliesByType(anomalies) {
    const groups = {};
    
    anomalies.forEach(anomaly => {
      const type = anomaly.type || 'Неопределенный тип';
      
      if (!groups[type]) {
        groups[type] = [];
      }
      
      groups[type].push(anomaly);
    });
    
    return groups;
  }
}

module.exports = AlertSystem; 