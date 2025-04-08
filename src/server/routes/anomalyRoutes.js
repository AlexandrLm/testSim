const express = require('express');
const router = express.Router();
const AnomalyDetector = require('../utils/anomalyDetector');
const authMiddleware = require('../middleware/authMiddleware');
const anomalyController = require('../controllers/anomalyController');
const { authenticate, authorize, isAdmin } = require('../middleware/auth');
const logger = require('../utils/logger');

// Получение всех типов аномалий
// Защищено middleware для администраторов
router.get('/', authenticate, authorize('admin'), anomalyController.getAnomalies);

// Получение аномалий активности пользователей
router.get('/user-activity', authMiddleware, isAdmin, async (req, res) => {
  try {
    const threshold = parseFloat(req.query.threshold) || 3;
    const timeWindow = parseInt(req.query.timeWindow) || 60;
    
    const anomalies = await AnomalyDetector.findUserActionAnomalies(threshold, timeWindow);
    
    res.json({
      timestamp: new Date(),
      count: anomalies.length,
      items: anomalies
    });
  } catch (error) {
    logger.error('Error detecting user activity anomalies:', error);
    res.status(500).json({ error: 'Failed to detect user activity anomalies' });
  }
});

// Получение аномалий времени отклика
router.get('/response-times', authMiddleware, isAdmin, async (req, res) => {
  try {
    const threshold = parseFloat(req.query.threshold) || 3;
    const timeWindow = parseInt(req.query.timeWindow) || 60;
    
    const anomalies = await AnomalyDetector.findResponseTimeAnomalies(threshold, timeWindow);
    
    res.json({
      timestamp: new Date(),
      count: anomalies.length,
      items: anomalies
    });
  } catch (error) {
    logger.error('Error detecting response time anomalies:', error);
    res.status(500).json({ error: 'Failed to detect response time anomalies' });
  }
});

// Получение аномальных заказов
router.get('/orders', authMiddleware, isAdmin, async (req, res) => {
  try {
    const timeWindow = parseInt(req.query.timeWindow) || 1440;
    const threshold = parseFloat(req.query.threshold) || 3;
    
    const anomalies = await AnomalyDetector.findAnomalousOrders(timeWindow, threshold);
    
    res.json({
      timestamp: new Date(),
      count: anomalies.length,
      items: anomalies
    });
  } catch (error) {
    logger.error('Error detecting order anomalies:', error);
    res.status(500).json({ error: 'Failed to detect order anomalies' });
  }
});

// Получение подозрительных попыток входа
router.get('/login-attempts', authMiddleware, isAdmin, async (req, res) => {
  try {
    const timeWindow = parseInt(req.query.timeWindow) || 10;
    const threshold = parseInt(req.query.threshold) || 5;
    
    const anomalies = await AnomalyDetector.findLoginAttacks(timeWindow, threshold);
    
    res.json({
      timestamp: new Date(),
      count: anomalies.length,
      items: anomalies
    });
  } catch (error) {
    logger.error('Error detecting login attempt anomalies:', error);
    res.status(500).json({ error: 'Failed to detect login attempt anomalies' });
  }
});

// Новые эндпоинты для улучшенного обнаружения аномалий

// Получение аномалий в паттернах поведения
router.get('/behavior-patterns', authMiddleware, isAdmin, async (req, res) => {
  try {
    const timeWindow = parseInt(req.query.timeWindow) || 1440;
    
    const anomalies = await AnomalyDetector.findBehaviorPatternAnomalies(timeWindow);
    
    res.json({
      timestamp: new Date(),
      count: anomalies.length,
      items: anomalies
    });
  } catch (error) {
    logger.error('Error detecting behavior pattern anomalies:', error);
    res.status(500).json({ error: 'Failed to detect behavior pattern anomalies' });
  }
});

// Получение аномалий в последовательностях действий
router.get('/action-sequences', authMiddleware, isAdmin, async (req, res) => {
  try {
    const timeWindow = parseInt(req.query.timeWindow) || 60;
    
    const anomalies = await AnomalyDetector.findActionSequenceAnomalies(timeWindow);
    
    res.json({
      timestamp: new Date(),
      count: anomalies.length,
      items: anomalies
    });
  } catch (error) {
    logger.error('Error detecting action sequence anomalies:', error);
    res.status(500).json({ error: 'Failed to detect action sequence anomalies' });
  }
});

// Получение аномалий в геолокации
router.get('/geolocation', authMiddleware, isAdmin, async (req, res) => {
  try {
    const timeWindow = parseInt(req.query.timeWindow) || 30;
    
    const anomalies = await AnomalyDetector.findGeolocationAnomalies(timeWindow);
    
    res.json({
      timestamp: new Date(),
      count: anomalies.length,
      items: anomalies
    });
  } catch (error) {
    logger.error('Error detecting geolocation anomalies:', error);
    res.status(500).json({ error: 'Failed to detect geolocation anomalies' });
  }
});

// Получение всех типов аномалий
router.get('/all', authMiddleware, isAdmin, async (req, res) => {
  try {
    const timeWindow = parseInt(req.query.timeWindow) || 60;
    const threshold = parseFloat(req.query.threshold) || 3;
    
    const [
      userActivity,
      responseTimes,
      orders,
      loginAttempts,
      behaviorPatterns,
      actionSequences,
      geolocation
    ] = await Promise.all([
      AnomalyDetector.findUserActionAnomalies(threshold, timeWindow),
      AnomalyDetector.findResponseTimeAnomalies(threshold, timeWindow),
      AnomalyDetector.findAnomalousOrders(timeWindow, threshold),
      AnomalyDetector.findLoginAttacks(timeWindow, threshold),
      AnomalyDetector.findBehaviorPatternAnomalies(timeWindow),
      AnomalyDetector.findActionSequenceAnomalies(timeWindow),
      AnomalyDetector.findGeolocationAnomalies(timeWindow)
    ]);
    
    res.json({
      timestamp: new Date(),
      user_activity: {
        count: userActivity.length,
        items: userActivity
      },
      response_times: {
        count: responseTimes.length,
        items: responseTimes
      },
      orders: {
        count: orders.length,
        items: orders
      },
      login_attempts: {
        count: loginAttempts.length,
        items: loginAttempts
      },
      behavior_patterns: {
        count: behaviorPatterns.length,
        items: behaviorPatterns
      },
      action_sequences: {
        count: actionSequences.length,
        items: actionSequences
      },
      geolocation: {
        count: geolocation.length,
        items: geolocation
      }
    });
  } catch (error) {
    logger.error('Error detecting all anomalies:', error);
    res.status(500).json({ error: 'Failed to detect anomalies' });
  }
});

module.exports = router; 