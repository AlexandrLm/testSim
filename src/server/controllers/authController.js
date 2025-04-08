const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const config = require('../config/auth');

// Секретный ключ для JWT
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
// Срок действия токена (24 часа)
const JWT_EXPIRES_IN = '24h';

// Регистрация нового пользователя
const register = async (req, res) => {
  try {
    const { email, password, firstName, lastName, adminCode } = req.body;
    
    // Проверка обязательных полей
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }
    
    // Проверка, существует ли пользователь с таким email
    const existingUser = await User.getUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }
    
    // Генерация токена верификации
    const verificationToken = crypto.randomBytes(32).toString('hex');
    
    // Проверка админ-кода (можно задать любой секретный код)
    const role = adminCode === 'secret-admin-code-123' ? 'admin' : 'customer';
    
    // Создание нового пользователя
    const newUser = await User.createUser({
      email,
      password,
      firstName,
      lastName,
      role,
      verificationToken
    });
    
    // Отправка email с верификацией (заглушка)
    // TODO: Реализовать отправку email
    console.log(`Verification link: /verify/${verificationToken}`);
    
    res.status(201).json({
      message: 'User registered successfully. Please check your email to verify your account.',
      user: {
        id: newUser.id,
        email: newUser.email,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        role: newUser.role
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Registration failed', error: error.message });
  }
};

// Вход в аккаунт
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Проверка обязательных полей
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }
    
    // Поиск пользователя по email
    const user = await User.getUserByEmail(email);
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    // Проверка пароля
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    // Опционально: проверка верификации email
    if (user.isEmailVerified === 0) {
      return res.status(401).json({ message: 'Please verify your email before logging in' });
    }
    
    // Создание JWT токена
    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );
    
    // Вычисление времени истечения токена
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24); // 24 часа с текущего времени
    
    // Сохранение сессии в базе данных
    await User.createSession(user.id, token, expiresAt.toISOString());
    
    // Отправка токена клиенту
    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Login failed', error: error.message });
  }
};

// Выход из аккаунта (завершение сессии)
const logout = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(400).json({ message: 'Token is required' });
    }
    
    // Удаление сессии из базы данных
    await User.deleteSession(token);
    
    res.json({ message: 'Logout successful' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ message: 'Logout failed', error: error.message });
  }
};

// Получение данных текущего пользователя
const getCurrentUser = async (req, res) => {
  try {
    const userId = req.user.userId;
    
    // Получение данных пользователя из базы
    const user = await User.getUserById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        phone: user.phone,
        address: user.address,
        avatar: user.avatar,
        isEmailVerified: user.isEmailVerified
      }
    });
  } catch (error) {
    console.error('Get current user error:', error);
    res.status(500).json({ message: 'Failed to retrieve user data', error: error.message });
  }
};

// Обновление данных пользователя
const updateUser = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { firstName, lastName, phone, address, avatar } = req.body;
    
    // Обновление данных пользователя
    const updatedUser = await User.updateUser(userId, {
      firstName,
      lastName,
      phone,
      address,
      avatar
    });
    
    res.json({
      message: 'User updated successfully',
      user: updatedUser
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ message: 'Failed to update user', error: error.message });
  }
};

// Изменение пароля
const changePassword = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { currentPassword, newPassword } = req.body;
    
    // Проверка обязательных полей
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current password and new password are required' });
    }
    
    // Получение данных пользователя
    const user = await User.getUserByEmail(req.user.email);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Проверка текущего пароля
    const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }
    
    // Обновление пароля
    await User.updatePassword(userId, newPassword);
    
    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ message: 'Failed to change password', error: error.message });
  }
};

// Верификация аккаунта
const verifyEmail = async (req, res) => {
  try {
    const { token } = req.params;
    
    // Верификация пользователя
    await User.verifyUser(token);
    
    res.json({ message: 'Email verified successfully' });
  } catch (error) {
    console.error('Email verification error:', error);
    res.status(400).json({ message: 'Invalid or expired verification token', error: error.message });
  }
};

// Отправка запроса на сброс пароля
const requestPasswordReset = async (req, res) => {
  try {
    const { email } = req.body;
    
    // Проверка существования пользователя
    const user = await User.getUserByEmail(email);
    if (!user) {
      // По соображениям безопасности не сообщаем, что пользователь не существует
      return res.json({ message: 'If your email is registered, you will receive a reset link shortly' });
    }
    
    // Генерация токена для сброса пароля
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpires = new Date();
    resetTokenExpires.setHours(resetTokenExpires.getHours() + 1); // Токен действителен 1 час
    
    // Сохранение токена в базе данных
    await User.saveResetToken(user.id, resetToken, resetTokenExpires.toISOString());
    
    // Отправка email с ссылкой для сброса пароля (заглушка)
    // TODO: Реализовать отправку email
    console.log(`Password reset link: /reset-password/${resetToken}`);
    
    res.json({ message: 'If your email is registered, you will receive a reset link shortly' });
  } catch (error) {
    console.error('Password reset request error:', error);
    res.status(500).json({ message: 'Failed to process password reset request', error: error.message });
  }
};

// Сброс пароля
const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    
    // Проверка обязательных полей
    if (!token || !newPassword) {
      return res.status(400).json({ message: 'Token and new password are required' });
    }
    
    // Проверка и обновление пароля
    await User.resetPassword(token, newPassword);
    
    res.json({ message: 'Password has been reset successfully' });
  } catch (error) {
    console.error('Password reset error:', error);
    res.status(400).json({ message: 'Invalid or expired reset token', error: error.message });
  }
};

// Проверка JWT токена
const verifyToken = (req, res) => {
  const token = req.headers['x-access-token'] || req.headers['authorization'];
  
  if (!token) {
    return res.status(403).json({ error: 'No token provided' });
  }
  
  // Remove Bearer prefix if present
  const tokenValue = token.startsWith('Bearer ') ? token.slice(7) : token;
  
  // Verify token
  jwt.verify(tokenValue, config.secret, (err, decoded) => {
    if (err) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    
    res.json({ 
      valid: true, 
      user: {
        id: decoded.id,
        email: decoded.email,
        role: decoded.role
      } 
    });
  });
};

// Экспорт контроллеров
module.exports = {
  register,
  login,
  logout,
  getCurrentUser,
  updateUser,
  changePassword,
  verifyEmail,
  requestPasswordReset,
  resetPassword,
  verifyToken
}; 