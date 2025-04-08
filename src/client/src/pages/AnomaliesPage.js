import React, { useState, useEffect, useCallback } from 'react';
import anomalyService from '../services/anomalyService';
import './AnomaliesPage.css';

function AnomaliesPage() {
  const [anomalies, setAnomalies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [limit] = useState(25);
  const [stats, setStats] = useState({
    total: 0,
    high: 0,
    medium: 0,
    low: 0
  });

  const fetchAnomalies = useCallback(async (page) => {
    setLoading(true);
    setError(null);
    try {
      const data = await anomalyService.getAnomalies(page, limit);
      setAnomalies(data.anomalies);
      setCurrentPage(data.currentPage);
      setTotalPages(data.totalPages);
      
      // Calculate statistics
      const newStats = {
        total: data.anomalies.length,
        high: data.anomalies.filter(a => a.severity.toLowerCase() === 'high').length,
        medium: data.anomalies.filter(a => a.severity.toLowerCase() === 'medium').length,
        low: data.anomalies.filter(a => a.severity.toLowerCase() === 'low').length
      };
      setStats(newStats);
    } catch (err) {
      setError('Не удалось загрузить список аномалий. Убедитесь, что вы вошли в систему как администратор.');
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    fetchAnomalies(currentPage);
  }, [fetchAnomalies, currentPage]);

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(prev => prev - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(prev => prev + 1);
    }
  };

  const renderSeverityBadge = (severity) => {
    const severityClass = `severity-badge severity-${severity.toLowerCase()}`;
    return <span className={severityClass}>{severity}</span>;
  };

  const formatTimestamp = (timestamp) => {
    try {
      const date = new Date(timestamp.replace(' ', 'T') + 'Z');
      return date.toLocaleString('ru-RU');
    } catch {
      return timestamp;
    }
  };

  return (
    <div className="anomalies-page">
      <div className="anomalies-header">
        <h2>Обнаруженные аномалии</h2>
        <button 
          className="anomalies-refresh"
          onClick={() => fetchAnomalies(currentPage)}
          disabled={loading}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M23 4v6h-6M1 20v-6h6"/>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
          </svg>
          Обновить
        </button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="anomalies-stats">
        <div className="stat-card">
          <h3>Всего аномалий</h3>
          <div className="stat-number">{stats.total}</div>
        </div>
        <div className="stat-card">
          <h3>Высокая важность</h3>
          <div className="stat-number severity-high">{stats.high}</div>
        </div>
        <div className="stat-card">
          <h3>Средняя важность</h3>
          <div className="stat-number severity-medium">{stats.medium}</div>
        </div>
        <div className="stat-card">
          <h3>Низкая важность</h3>
          <div className="stat-number severity-low">{stats.low}</div>
        </div>
      </div>

      {loading ? (
        <div className="loading-spinner">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
          </svg>
        </div>
      ) : (
        <>
          <div className="anomalies-table">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Тип</th>
                  <th>Важность</th>
                  <th>Детали</th>
                  <th>Время обнаружения</th>
                  <th>Комментарий ИИ</th>
                </tr>
              </thead>
              <tbody>
                {anomalies.length > 0 ? (
                  anomalies.map((anomaly) => (
                    <tr key={anomaly.id}>
                      <td>{anomaly.id}</td>
                      <td>{anomaly.anomaly_type}</td>
                      <td>{renderSeverityBadge(anomaly.severity)}</td>
                      <td>
                        <pre>
                          {JSON.stringify(anomaly.details, null, 2)}
                        </pre>
                      </td>
                      <td>{formatTimestamp(anomaly.timestamp)}</td>
                      <td className="ai-comment">{anomaly.ai_comment || '-'}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="empty-state">
                      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                      </svg>
                      <h3>Аномалий не найдено</h3>
                      <p>Все системы работают в штатном режиме</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="pagination">
              <button
                className="pagination-btn"
                onClick={handlePreviousPage}
                disabled={currentPage === 1}
              >
                Предыдущая
              </button>
              <span className="pagination-status">
                Страница {currentPage} из {totalPages}
              </span>
              <button
                className="pagination-btn"
                onClick={handleNextPage}
                disabled={currentPage === totalPages}
              >
                Следующая
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default AnomaliesPage; 