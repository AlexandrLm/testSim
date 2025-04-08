/**
 * Планировщик для регулярной проверки аномалий
 * Упрощенная версия - только логирование
 */

const AnomalyDetector = require('../utils/anomalyDetector');
const AlertSystem = require('../utils/alertSystem');
const logger = require('../config/logger');

/**
 * Класс для планирования задач мониторинга аномалий
 */
class AnomalyMonitoringScheduler {
  constructor() {
    this.intervalIds = {};
    this.isRunning = false;
    this.checkingNow = false;
  }

  /**
   * Запускает планировщик задач мониторинга
   */
  start() {
    if (this.isRunning) {
      logger.warn('Планировщик мониторинга аномалий уже запущен');
      return;
    }

    logger.info('Запуск планировщика мониторинга аномалий...');
    this.isRunning = true;

    // Регулярная проверка аномалий (каждый час)
    this.intervalIds.regularCheck = setInterval(() => {
      this.performAnomalyCheck();
    }, 60 * 60 * 1000);

    // Первоначальная проверка при запуске
    setTimeout(() => {
      this.performAnomalyCheck();
    }, 5000); // 5 секунд после запуска

    logger.info('Планировщик мониторинга аномалий запущен успешно');
  }

  /**
   * Останавливает планировщик задач
   */
  stop() {
    if (!this.isRunning) {
      logger.warn('Планировщик мониторинга аномалий не запущен');
      return;
    }

    logger.info('Остановка планировщика мониторинга аномалий...');

    // Очистка всех интервалов
    Object.values(this.intervalIds).forEach(intervalId => {
      clearInterval(intervalId);
    });

    this.intervalIds = {};
    this.isRunning = false;
    logger.info('Планировщик мониторинга аномалий остановлен');
  }

  /**
   * Выполняет проверку на аномалии
   */
  async performAnomalyCheck() {
    // Проверка, не выполняется ли уже проверка
    if (this.checkingNow) {
      logger.warn('Предыдущая проверка аномалий еще не завершена, пропускаем');
      return;
    }

    this.checkingNow = true;
    logger.info('Выполняется проверка аномалий...');

    try {
      // Настройки проверки
      const threshold = 2.5;
      const timeWindow = 30;
      const loginAttempts = 3;
      const loginTimeWindow = 5;

      // Проверка всех типов аномалий параллельно
      const [
        userAnomalies,
        responseTimeAnomalies,
        orderAnomalies,
        loginAttacks
      ] = await Promise.all([
        AnomalyDetector.findUserActionAnomalies(threshold, timeWindow),
        AnomalyDetector.findResponseTimeAnomalies(threshold, timeWindow),
        AnomalyDetector.findAnomalousOrders(threshold),
        AnomalyDetector.findLoginAttacks(loginAttempts, loginTimeWindow)
      ]);

      // Формирование отчета и отправка оповещений
      this.processDetectedAnomalies({
        userActivity: userAnomalies,
        responseTimes: responseTimeAnomalies,
        orders: orderAnomalies,
        loginAttempts: loginAttacks
      });

      logger.info('Проверка аномалий завершена');
    } catch (error) {
      logger.error('Ошибка при проверке аномалий:', error);
    } finally {
      this.checkingNow = false;
    }
  }

  /**
   * Обрабатывает обнаруженные аномалии
   * @param {Object} anomalies - Объект с различными типами аномалий
   */
  async processDetectedAnomalies(anomalies) {
    const anomalyCount = {
      userActivity: anomalies.userActivity.length,
      responseTimes: anomalies.responseTimes.length,
      orders: anomalies.orders.length,
      loginAttempts: anomalies.loginAttempts.length
    };

    const totalCount = Object.values(anomalyCount).reduce((sum, count) => sum + count, 0);
    logger.info(`Обнаружено аномалий: ${totalCount}`);

    // Если обнаружены аномалии, отправляем оповещения
    if (totalCount > 0) {
      // Отправка оповещений о критических аномалиях
      await this.sendAnomalyAlerts(anomalies);
    }
  }

  /**
   * Отправляет оповещения о критических аномалиях
   * @param {Object} anomalies - Объект с различными типами аномалий
   */
  async sendAnomalyAlerts(anomalies) {
    try {
      // Отправка оповещений о попытках входа (высокий приоритет)
      if (anomalies.loginAttempts.length > 0) {
        await AlertSystem.sendAlert(
          'login-attempts',
          {
            count: anomalies.loginAttempts.length
          },
          'high'
        );
      }

      // Отправка оповещений о аномальной активности пользователей (средний приоритет)
      if (anomalies.userActivity.length > 0) {
        await AlertSystem.sendAlert(
          'user-activity',
          {
            count: anomalies.userActivity.length
          },
          'medium'
        );
      }

      // Отправка оповещений о аномальных заказах (средний приоритет)
      if (anomalies.orders.length > 0) {
        await AlertSystem.sendAlert(
          'anomalous-orders',
          {
            count: anomalies.orders.length
          },
          'medium'
        );
      }

      // Отправка оповещений о времени отклика (низкий приоритет)
      if (anomalies.responseTimes.length > 0) {
        await AlertSystem.sendAlert(
          'response-time',
          {
            count: anomalies.responseTimes.length
          },
          'low'
        );
      }
    } catch (error) {
      logger.error('Ошибка при отправке оповещений об аномалиях:', error);
    }
  }
}

// Экспорт экземпляра планировщика
const scheduler = new AnomalyMonitoringScheduler();

module.exports = scheduler; 