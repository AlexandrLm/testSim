import React, { createContext, useState, useEffect } from 'react';
import axios from 'axios';

// Создаем контекст
export const AuthContext = createContext();

// Базовый URL для API
const API_URL = 'http://localhost:5000/api';

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Установка токена в заголовки запросов
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      localStorage.setItem('token', token);
      setIsAuthenticated(true);
    } else {
      delete axios.defaults.headers.common['Authorization'];
      localStorage.removeItem('token');
      setIsAuthenticated(false);
      setUser(null);
    }
  }, [token]);

  // Загрузка пользователя при наличии токена
  useEffect(() => {
    const loadUser = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const res = await axios.get(`${API_URL}/auth/user`);
        setUser(res.data.user);
        setIsAuthenticated(true);
        setLoading(false);
      } catch (err) {
        console.error('Failed to load user:', err);
        setToken(null);
        setIsAuthenticated(false);
        setUser(null);
        setLoading(false);
      }
    };

    loadUser();
  }, [token]);

  // Регистрация пользователя
  const register = async (userData) => {
    setError(null);
    try {
      const res = await axios.post(`${API_URL}/auth/register`, userData);
      return res.data;
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to register');
      throw err;
    }
  };

  // Вход в аккаунт
  const login = async (email, password) => {
    setError(null);
    try {
      const res = await axios.post(`${API_URL}/auth/login`, { email, password });
      const { token: authToken, user: userData } = res.data;
      
      setToken(authToken);
      setUser(userData);
      return res.data;
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid credentials');
      throw err;
    }
  };

  // Выход из аккаунта
  const logout = async () => {
    try {
      await axios.post(`${API_URL}/auth/logout`);
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setToken(null);
      setUser(null);
      setIsAuthenticated(false);
    }
  };

  // Обновление данных пользователя
  const updateUserProfile = async (userData) => {
    setError(null);
    try {
      const res = await axios.put(`${API_URL}/auth/user`, userData);
      setUser({ ...user, ...res.data.user });
      return res.data;
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile');
      throw err;
    }
  };

  // Смена пароля
  const changePassword = async (currentPassword, newPassword) => {
    setError(null);
    try {
      const res = await axios.post(`${API_URL}/auth/change-password`, {
        currentPassword,
        newPassword
      });
      return res.data;
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to change password');
      throw err;
    }
  };

  // Запрос на сброс пароля
  const requestPasswordReset = async (email) => {
    setError(null);
    try {
      const res = await axios.post(`${API_URL}/auth/forgot-password`, { email });
      return res.data;
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to request password reset');
      throw err;
    }
  };

  // Сброс пароля
  const resetPassword = async (token, password) => {
    setError(null);
    try {
      const res = await axios.post(`${API_URL}/auth/reset-password/${token}`, { password });
      return res.data;
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reset password');
      throw err;
    }
  };

  // Проверка роли пользователя
  const hasRole = (roles) => {
    if (!user || !user.role) return false;
    
    const roleArray = Array.isArray(roles) ? roles : [roles];
    return roleArray.includes(user.role);
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        user,
        loading,
        error,
        register,
        login,
        logout,
        updateUserProfile,
        changePassword,
        requestPasswordReset,
        resetPassword,
        hasRole
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// Хук для использования контекста аутентификации
export const useAuth = () => React.useContext(AuthContext); 