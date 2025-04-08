import React from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import ProductPage from './pages/ProductPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import SimulatorPage from './pages/SimulatorPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ProfilePage from './pages/profile/ProfilePage';
import AnomaliesPage from './pages/AnomaliesPage';
import PrivateRoute from './components/auth/PrivateRoute';
import { CartProvider } from './contexts/CartContext';
import { UserActivityProvider } from './contexts/UserActivityContext';
import { AuthProvider } from './contexts/AuthContext';
import styles from './App.module.css';

function App() {
  return (
    <AuthProvider>
      <UserActivityProvider>
        <CartProvider>
          <Router>
            <div className={styles.app}>
              <Header />
              <main className={styles.mainContent}>
                <Routes>
                  {/* Публичные маршруты */}
                  <Route path="/" element={<HomePage />} />
                  <Route path="/product/:id" element={<ProductPage />} />
                  <Route path="/cart" element={<CartPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  
                  {/* Защищенные маршруты (требуют аутентификации) */}
                  <Route 
                    path="/checkout" 
                    element={
                      <PrivateRoute>
                        <CheckoutPage />
                      </PrivateRoute>
                    } 
                  />
                  <Route 
                    path="/profile" 
                    element={
                      <PrivateRoute>
                        <ProfilePage />
                      </PrivateRoute>
                    } 
                  />
                  
                  {/* Маршруты только для администраторов */}
                  <Route 
                    path="/simulator" 
                    element={
                      <PrivateRoute roles={['admin']}>
                        <SimulatorPage />
                      </PrivateRoute>
                    } 
                  />
                  <Route 
                    path="/admin/anomalies" 
                    element={
                      <PrivateRoute roles={['admin']}>
                        <AnomaliesPage />
                      </PrivateRoute>
                    } 
                  />
                </Routes>
              </main>
              <Footer />
            </div>
          </Router>
        </CartProvider>
      </UserActivityProvider>
    </AuthProvider>
  );
}

export default App; 