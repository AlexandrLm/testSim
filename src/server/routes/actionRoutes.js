const express = require('express');
const router = express.Router();
const actionController = require('../controllers/actionController');

// Записать новое действие
router.post('/', actionController.logAction);

// Получить все действия
router.get('/', actionController.getAllActions);

// Получить действия пользователя
router.get('/user/:userId', actionController.getActionsByUser);

// Получить действия по типу
router.get('/type/:type', actionController.getActionsByType);

// Экспорт в CSV
router.get('/export/csv', actionController.exportActionsToCSV);

// Симуляция действий
router.get('/simulate', actionController.simulateActions);

module.exports = router; 