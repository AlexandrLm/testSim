const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticate, authorize } = require('../middleware/auth');

// Публичные маршруты
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/logout', authController.logout);
router.post('/forgot-password', authController.requestPasswordReset);
router.post('/reset-password/:token', authController.resetPassword);
router.get('/verify/:token', authController.verifyEmail);

// Защищенные маршруты (требуют аутентификации)
router.get('/user', authenticate, authController.getCurrentUser);
router.put('/user', authenticate, authController.updateUser);
router.post('/change-password', authenticate, authController.changePassword);

// Маршруты для администраторов
router.get('/admin', authenticate, authorize('admin'), (req, res) => {
  res.json({ message: 'Доступ администратора предоставлен', user: req.user });
});

module.exports = router; 