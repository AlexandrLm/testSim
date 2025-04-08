import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './AnomalyDashboardPage.css';

const API_URL = process.env.REACT_APP_API_URL || '';

const AnomalyDashboardPage = () => {
  const [anomalies, setAnomalies] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [settings, setSettings] = useState({
    threshold: 3,
    timeWindow: 60,
    loginAttempts: 5,
    loginTimeWindow: 10
  });
  
  const navigate = useNavigate();
  
  // Проверка авторизации пользователя
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
    }
    
    // Проверка прав администратора можно реализовать здесь
  }, [navigate]);

  // Загрузка данных об аномалиях
  useEffect(() => {
    fetchAnomalies();
    
    // Установка интервала для автоматического обновления данных
    const intervalId = setInterval(fetchAnomalies, 60000); // Каждую минуту
    
    // Очистка интервала при размонтировании компонента
    return () => clearInterval(intervalId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings]);

  // Функция для получения данных об аномалиях
  const fetchAnomalies = async () => {
    try {
      setLoading(true);
      
      const token = localStorage.getItem('token');
      
      if (!token) {
        throw new Error('Не авторизован');
      }
      
      const response = await axios.get(`${API_URL}/api/anomalies`, {
        headers: {
          'Authorization': `Bearer ${token}`
        },
        params: {
          threshold: settings.threshold,
          timeWindow: settings.timeWindow,
          loginAttempts: settings.loginAttempts,
          loginTimeWindow: settings.loginTimeWindow
        }
      });
      
      setAnomalies(response.data);
      setError(null);
    } catch (err) {
      console.error('Ошибка при получении данных об аномалиях:', err);
      setError('Не удалось загрузить данные об аномалиях');
      
      // Если ошибка связана с авторизацией, перенаправляем на страницу входа
      if (err.response && (err.response.status === 401 || err.response.status === 403)) {
        navigate('/login');
      }
    } finally {
      setLoading(false);
    }
  };

  // Обработчик изменения настроек
  const handleSettingChange = (e) => {
    const { name, value } = e.target;
    setSettings(prev => ({
      ...prev,
      [name]: parseFloat(value)
    }));
  };

  // Форматирование даты
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  if (loading && !anomalies) {
    return (
      <div className="anomaly-dashboard loading">
        <h1>Загрузка данных...</h1>
      </div>
    );
  }

  if (error && !anomalies) {
    return (
      <div className="anomaly-dashboard error">
        <h1>Мониторинг аномалий</h1>
        <div className="error-message">{error}</div>
        <button onClick={fetchAnomalies}>Повторить</button>
      </div>
    );
  }

  return (
    <div className="anomaly-dashboard">
      <h1>Мониторинг аномалий</h1>
      
      <div className="dashboard-settings">
        <h2>Настройки</h2>
        <div className="settings-grid">
          <div className="setting-item">
            <label htmlFor="threshold">Пороговое значение (Z-score)</label>
            <input
              type="number"
              id="threshold"
              name="threshold"
              value={settings.threshold}
              onChange={handleSettingChange}
              min="1"
              max="10"
              step="0.1"
            />
            <small>Чем выше, тем меньше аномалий будет обнаружено</small>
          </div>
          
          <div className="setting-item">
            <label htmlFor="timeWindow">Временное окно (минуты)</label>
            <input
              type="number"
              id="timeWindow"
              name="timeWindow"
              value={settings.timeWindow}
              onChange={handleSettingChange}
              min="10"
              max="1440"
            />
            <small>Период времени для анализа</small>
          </div>
          
          <div className="setting-item">
            <label htmlFor="loginAttempts">Макс. попыток входа</label>
            <input
              type="number"
              id="loginAttempts"
              name="loginAttempts"
              value={settings.loginAttempts}
              onChange={handleSettingChange}
              min="2"
              max="20"
            />
            <small>Количество неудачных попыток входа</small>
          </div>
          
          <div className="setting-item">
            <label htmlFor="loginTimeWindow">Окно для входа (минуты)</label>
            <input
              type="number"
              id="loginTimeWindow"
              name="loginTimeWindow"
              value={settings.loginTimeWindow}
              onChange={handleSettingChange}
              min="1"
              max="60"
            />
            <small>Период для попыток входа</small>
          </div>
        </div>
        
        <button className="refresh-button" onClick={fetchAnomalies}>
          Обновить данные
        </button>
      </div>
      
      {anomalies && (
        <div className="dashboard-content">
          <div className="dashboard-header">
            <h3>Данные по состоянию на: {formatDate(anomalies.timestamp)}</h3>
          </div>
          
          <div className="anomaly-summary">
            <div className="summary-card">
              <h3>Активность пользователей</h3>
              <div className="summary-count">
                {anomalies.anomalies.userActivity.count}
              </div>
              <div className="summary-label">аномалий</div>
            </div>
            
            <div className="summary-card">
              <h3>Время отклика</h3>
              <div className="summary-count">
                {anomalies.anomalies.responseTimes.count}
              </div>
              <div className="summary-label">аномалий</div>
            </div>
            
            <div className="summary-card">
              <h3>Заказы</h3>
              <div className="summary-count">
                {anomalies.anomalies.orders.count}
              </div>
              <div className="summary-label">аномалий</div>
            </div>
            
            <div className="summary-card warning">
              <h3>Попытки входа</h3>
              <div className="summary-count">
                {anomalies.anomalies.loginAttempts.count}
              </div>
              <div className="summary-label">подозрительных IP</div>
            </div>
          </div>
          
          {/* Таблица аномалий пользовательской активности */}
          <div className="anomaly-section">
            <h3>Аномалии активности пользователей</h3>
            {anomalies.anomalies.userActivity.count > 0 ? (
              <table className="anomaly-table">
                <thead>
                  <tr>
                    <th>ID пользователя</th>
                    <th>Количество действий</th>
                  </tr>
                </thead>
                <tbody>
                  {anomalies.anomalies.userActivity.items.map((item, index) => (
                    <tr key={index}>
                      <td>{item.user_id}</td>
                      <td>{item.action_count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="no-data">Аномалий не обнаружено</p>
            )}
          </div>
          
          {/* Таблица аномалий времени отклика */}
          <div className="anomaly-section">
            <h3>Аномалии времени отклика</h3>
            {anomalies.anomalies.responseTimes.count > 0 ? (
              <table className="anomaly-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Пользователь</th>
                    <th>Действие</th>
                    <th>URL</th>
                    <th>Время отклика (мс)</th>
                  </tr>
                </thead>
                <tbody>
                  {anomalies.anomalies.responseTimes.items.map((item, index) => (
                    <tr key={index}>
                      <td>{item.id}</td>
                      <td>{item.user_id}</td>
                      <td>{item.action}</td>
                      <td>{item.page_url}</td>
                      <td>{item.response_time.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="no-data">Аномалий не обнаружено</p>
            )}
          </div>
          
          {/* Таблица аномальных заказов */}
          <div className="anomaly-section">
            <h3>Аномальные заказы</h3>
            {anomalies.anomalies.orders.count > 0 ? (
              <table className="anomaly-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Пользователь</th>
                    <th>Цена</th>
                    <th>Количество</th>
                    <th>Общая сумма</th>
                  </tr>
                </thead>
                <tbody>
                  {anomalies.anomalies.orders.items.map((item, index) => (
                    <tr key={index}>
                      <td>{item.id}</td>
                      <td>{item.user_id}</td>
                      <td>${item.price.toFixed(2)}</td>
                      <td>{item.quantity}</td>
                      <td>${item.total_value.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="no-data">Аномалий не обнаружено</p>
            )}
          </div>
          
          {/* Таблица подозрительных попыток входа */}
          <div className="anomaly-section">
            <h3>Подозрительные попытки входа</h3>
            {anomalies.anomalies.loginAttempts.count > 0 ? (
              <table className="anomaly-table">
                <thead>
                  <tr>
                    <th>IP-адрес</th>
                    <th>Количество попыток</th>
                  </tr>
                </thead>
                <tbody>
                  {anomalies.anomalies.loginAttempts.items.map((item, index) => (
                    <tr key={index}>
                      <td>{item.ip_address}</td>
                      <td>{item.failure_count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="no-data">Подозрительных попыток не обнаружено</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AnomalyDashboardPage; 