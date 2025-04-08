import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

/**
 * Компонент для защиты маршрутов, требующих аутентификации
 * @param {Object} props
 * @param {React.ReactNode} props.children - Дочерние компоненты
 * @param {string|string[]} [props.roles] - Роли, имеющие доступ к маршруту
 * @returns {React.ReactNode}
 */
const PrivateRoute = ({ children, roles }) => {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  // Если идет загрузка пользователя, показываем спиннер
  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh' 
      }}>
        <div className="loading-spinner"></div>
      </div>
    );
  }

  // Если пользователь не аутентифицирован, перенаправляем на страницу входа
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Если указаны роли для доступа, проверяем роль пользователя
  if (roles) {
    const allowedRoles = Array.isArray(roles) ? roles : [roles];
    
    if (!user || !allowedRoles.includes(user.role)) {
      // Если роль не подходит, перенаправляем на страницу ошибки доступа
      return <Navigate to="/access-denied" replace />;
    }
  }

  // Если пользователь аутентифицирован и имеет подходящую роль, отображаем защищенный контент
  return children;
};

export default PrivateRoute; 