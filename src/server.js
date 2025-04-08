require('dotenv').config(); // Load environment variables
const express = require('express');
const logger = require('./server/config/logger'); // Import logger
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs');

// Создание Express-приложения
const app = express();
const PORT = process.env.PORT || 5000;

// Промежуточное ПО
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Создание директории базы данных, если она не существует
const dbDir = path.join(__dirname, 'db');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// Импорт маршрутов
const productRoutes = require('./server/routes/productRoutes');
const actionRoutes = require('./server/routes/actionRoutes');
const authRoutes = require('./server/routes/authRoutes');
const anomalyRoutes = require('./server/routes/anomalyRoutes');

// Импорт промежуточного ПО
const auditMiddleware = require('./server/middleware/auditMiddleware');

// Применение аудит-мидлвара ко всем маршрутам (для отслеживания действий админов)
app.use(auditMiddleware);

// Применение маршрутов
app.use('/api/products', productRoutes);
app.use('/api/actions', actionRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/anomalies', anomalyRoutes);

// Обслуживание статических файлов из React-приложения в production-режиме
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, 'client/build')));
  
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'client/build', 'index.html'));
  });
}

// Импорт и запуск инициализатора базы данных
// require('./server/utils/seedDatabase'); // Removed: Seeding should be a separate script

// Запуск планировщика мониторинга аномалий
const anomalyScheduler = require('./server/scheduler/anomalyMonitoringScheduler');
anomalyScheduler.start();

// Запуск сервера
app.listen(PORT, () => {
  logger.info(`Сервер запущен на порту ${PORT}`); // Use logger
});

// Обработка остановки процесса для корректного завершения работы планировщика
process.on('SIGTERM', () => {
  logger.info('Получен сигнал SIGTERM, корректное завершение работы'); // Use logger
  anomalyScheduler.stop();
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('Получен сигнал SIGINT, корректное завершение работы'); // Use logger
  anomalyScheduler.stop();
  process.exit(0);
}); 