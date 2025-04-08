/**
 * Конфигурация для отправки email-уведомлений
 */

module.exports = {
  // Настройки SMTP-сервера
  host: process.env.EMAIL_HOST || 'smtp.example.com',
  port: process.env.EMAIL_PORT || 587,
  secure: process.env.EMAIL_SECURE === 'true' || false, // true для 465 порта, false для других
  
  // Учетные данные
  user: process.env.EMAIL_USER || 'notification@example.com',
  password: process.env.EMAIL_PASSWORD || 'your-email-password',
  
  // Email администратора сайта
  adminEmail: process.env.ADMIN_EMAIL || 'admin@example.com',
  
  // Получатели уведомлений о аномалиях по уровням важности
  alertRecipients: {
    high: [
      'admin@example.com',
      'security@example.com',
    ],
    medium: [
      'admin@example.com',
    ],
    low: [
      'monitoring@example.com',
    ]
  },
  
  // Получатели ежедневных отчетов
  reportRecipients: [
    'admin@example.com',
    'analytics@example.com',
  ],
  
  // Шаблоны уведомлений
  templates: {
    anomalyDetected: 'anomaly-alert.html',
    dailyReport: 'daily-report.html',
  },
  
  // Настройки отчетов
  reports: {
    dailyReportTime: '00:00', // Время отправки ежедневного отчета (UTC)
    weeklyReportDay: 1, // День недели для еженедельного отчета (1 - понедельник)
  }
}; 