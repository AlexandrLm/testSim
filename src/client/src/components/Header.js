import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useCart } from '../hooks/useCart';
import { useAuth } from '../contexts/AuthContext';
import styles from './Header.module.css';

const Header = () => {
  const { getCartItemCount } = useCart();
  const { isAuthenticated, user, logout } = useAuth();
  const cartItemCount = getCartItemCount();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  // Handle scroll effects
  useEffect(() => {
    const handleScroll = () => {
      const offset = window.scrollY;
      if (offset > 50) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };

    window.addEventListener('scroll', handleScroll);
    
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // Close mobile menu when route changes
  useEffect(() => {
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
  }, [location]);

  const toggleMobileMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen);
    if (userMenuOpen) setUserMenuOpen(false);
  };

  const toggleUserMenu = () => {
    setUserMenuOpen(!userMenuOpen);
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  // Получаем имя пользователя для отображения
  const getUserDisplayName = () => {
    if (!user) return '';
    
    if (user.firstName) {
      return user.firstName;
    }
    
    return user.email.split('@')[0];
  };

  return (
    <header className={styles.header}>
      <div className={styles.headerContainer}>
        <Link to="/" className={styles.logo}>
          <span>🛍️</span>
          <span>ShopSimulator</span>
        </Link>
        
        <button 
          className={styles.mobileMenuButton} 
          onClick={toggleMobileMenu}
          aria-label="Toggle menu"
        >
          <span>☰</span>
        </button>
        
        <nav className={styles.nav}>
          <ul className={mobileMenuOpen ? styles.navListMobile : styles.navList}>
            <li className={styles.navItem}>
              <Link to="/" className={location.pathname === '/' ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink}>
                <span>🏠</span>
                <span>Home</span>
              </Link>
            </li>
            
            {/* Показываем админские пункты только администраторам */}
            {isAuthenticated && user?.role === 'admin' && (
              <>
                <li className={styles.navItem}>
                  <Link 
                    to="/simulator" 
                    className={location.pathname === '/simulator' ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink}
                  >
                    <span>🤖</span>
                    <span>Simulator</span>
                  </Link>
                </li>
                {/* Add Anomalies Link for Admins */}
                <li className={styles.navItem}>
                  <Link 
                    to="/admin/anomalies" 
                    className={location.pathname === '/admin/anomalies' ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink}
                  >
                    <span>⚠️</span>
                    <span>Anomalies</span>
                  </Link>
                </li>
              </>
            )}
            
            <li className={styles.navItem}>
              <Link 
                to="/cart" 
                className={location.pathname === '/cart' ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink}
              >
                <span>🛒</span>
                <span>Cart</span>
                {cartItemCount > 0 && (
                  <span className={styles.badge}>{cartItemCount}</span>
                )}
              </Link>
            </li>
          </ul>
        </nav>
        
        {/* Меню пользователя */}
        <div className={styles.actions}>
          {isAuthenticated ? (
            <div className={styles.userMenuContainer}>
              <button 
                className={styles.userButton} 
                onClick={toggleUserMenu}
                aria-label="User menu"
              >
                <span className={styles.userAvatar}>
                  {user?.firstName?.charAt(0) || user?.email?.charAt(0) || 'U'}
                </span>
                <span className={styles.userName}>{getUserDisplayName()}</span>
              </button>
              
              {userMenuOpen && (
                <div className={styles.userMenu}>
                  <Link to="/profile" className={styles.userMenuItem}>Profile</Link>
                  <Link to="/orders" className={styles.userMenuItem}>My Orders</Link>
                  <button 
                    className={styles.userMenuItem} 
                    onClick={handleLogout}
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className={styles.authButtons}>
              <Link 
                to="/login" 
                className={`${styles.authButton} ${styles.loginButton}`}
              >
                Login
              </Link>
              <Link 
                to="/register" 
                className={`${styles.authButton} ${styles.registerButton}`}
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header; 