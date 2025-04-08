import React, { useState, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import styles from './ProfilePage.module.css';

const ProfilePage = () => {
  const { user, updateUserProfile, changePassword, error: authError } = useAuth();
  
  const [activeTab, setActiveTab] = useState('profile');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [error, setError] = useState('');
  
  // Форма профиля
  const [profileForm, setProfileForm] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    phone: user?.phone || '',
    address: user?.address || ''
  });
  
  // Форма смены пароля
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  
  const fileInputRef = useRef(null);

  // Обработчик изменения полей формы профиля
  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setProfileForm({
      ...profileForm,
      [name]: value
    });
  };

  // Обработчик изменения полей формы пароля
  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordForm({
      ...passwordForm,
      [name]: value
    });
  };

  // Отправка формы профиля
  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    
    setSuccessMessage('');
    setError('');
    
    try {
      setIsSubmitting(true);
      await updateUserProfile(profileForm);
      setSuccessMessage('Profile updated successfully');
    } catch (err) {
      setError(authError || 'Failed to update profile');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Отправка формы смены пароля
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    
    setSuccessMessage('');
    setError('');
    
    // Валидация
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    
    if (passwordForm.newPassword.length < 6) {
      setError('New password must be at least 6 characters');
      return;
    }
    
    try {
      setIsSubmitting(true);
      await changePassword(passwordForm.currentPassword, passwordForm.newPassword);
      setSuccessMessage('Password changed successfully');
      
      // Сброс формы
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
    } catch (err) {
      setError(authError || 'Failed to change password');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Открытие диалога выбора файла
  const handleAvatarClick = () => {
    fileInputRef.current.click();
  };

  // Загрузка аватара
  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    // В реальном приложении здесь должна быть загрузка файла на сервер
    // и обновление URL аватара в профиле пользователя
    console.log('Selected file:', file);
    
    // Пример преобразования файла в base64 для демонстрации
    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        // Здесь должен быть запрос на обновление аватара
        // await updateUserProfile({ ...profileForm, avatar: reader.result });
        console.log('Avatar preview:', reader.result);
      } catch (error) {
        console.error('Error uploading avatar:', error);
      }
    };
    reader.readAsDataURL(file);
  };

  // Отображение аватара пользователя
  const renderAvatar = () => {
    if (user?.avatar) {
      return <img src={user.avatar} alt="User Avatar" className={styles.avatar} />;
    }
    
    // Если аватар не задан, отображаем инициалы
    const initials = user ? 
      `${user.firstName?.charAt(0) || ''}${user.lastName?.charAt(0) || ''}` : 
      'U';
    
    return (
      <div className={styles.defaultAvatar}>
        {initials}
      </div>
    );
  };

  return (
    <div className={styles.profileContainer}>
      <div className={styles.profileHeader}>
        <div className={styles.avatarContainer}>
          {renderAvatar()}
          <div className={styles.uploadButton} onClick={handleAvatarClick}>
            📷
          </div>
          <input
            type="file"
            ref={fileInputRef}
            className={styles.uploadInput}
            accept="image/*"
            onChange={handleAvatarChange}
          />
        </div>
        
        <div className={styles.profileInfo}>
          <h1 className={styles.profileName}>
            {user?.firstName} {user?.lastName}
          </h1>
          <div className={styles.profileEmail}>{user?.email}</div>
          <div className={styles.profileRole}>{user?.role}</div>
        </div>
      </div>
      
      <div className={styles.tabsContainer}>
        <ul className={styles.tabList}>
          <li 
            className={`${styles.tabItem} ${activeTab === 'profile' ? styles.tabItemActive : ''}`}
            onClick={() => setActiveTab('profile')}
          >
            Profile
          </li>
          <li 
            className={`${styles.tabItem} ${activeTab === 'security' ? styles.tabItemActive : ''}`}
            onClick={() => setActiveTab('security')}
          >
            Security
          </li>
        </ul>
        
        {activeTab === 'profile' && (
          <form className={styles.form} onSubmit={handleProfileSubmit}>
            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label htmlFor="firstName" className={styles.label}>First Name</label>
                <input
                  type="text"
                  id="firstName"
                  name="firstName"
                  className={styles.input}
                  value={profileForm.firstName}
                  onChange={handleProfileChange}
                />
              </div>
              
              <div className={styles.formGroup}>
                <label htmlFor="lastName" className={styles.label}>Last Name</label>
                <input
                  type="text"
                  id="lastName"
                  name="lastName"
                  className={styles.input}
                  value={profileForm.lastName}
                  onChange={handleProfileChange}
                />
              </div>
            </div>
            
            <div className={styles.formGroup}>
              <label htmlFor="phone" className={styles.label}>Phone</label>
              <input
                type="tel"
                id="phone"
                name="phone"
                className={styles.input}
                value={profileForm.phone}
                onChange={handleProfileChange}
              />
            </div>
            
            <div className={styles.formGroup}>
              <label htmlFor="address" className={styles.label}>Address</label>
              <input
                type="text"
                id="address"
                name="address"
                className={styles.input}
                value={profileForm.address}
                onChange={handleProfileChange}
              />
            </div>
            
            {successMessage && <div className={styles.success}>{successMessage}</div>}
            {error && <div className={styles.error}>{error}</div>}
            
            <div className={styles.actionButtons}>
              <button
                type="submit"
                className={`${styles.button} ${styles.saveButton}`}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
        
        {activeTab === 'security' && (
          <form className={styles.form} onSubmit={handlePasswordSubmit}>
            <div className={styles.formGroup}>
              <label htmlFor="currentPassword" className={styles.label}>Current Password</label>
              <input
                type="password"
                id="currentPassword"
                name="currentPassword"
                className={styles.input}
                value={passwordForm.currentPassword}
                onChange={handlePasswordChange}
              />
            </div>
            
            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label htmlFor="newPassword" className={styles.label}>New Password</label>
                <input
                  type="password"
                  id="newPassword"
                  name="newPassword"
                  className={styles.input}
                  value={passwordForm.newPassword}
                  onChange={handlePasswordChange}
                />
              </div>
              
              <div className={styles.formGroup}>
                <label htmlFor="confirmPassword" className={styles.label}>Confirm Password</label>
                <input
                  type="password"
                  id="confirmPassword"
                  name="confirmPassword"
                  className={styles.input}
                  value={passwordForm.confirmPassword}
                  onChange={handlePasswordChange}
                />
              </div>
            </div>
            
            {successMessage && <div className={styles.success}>{successMessage}</div>}
            {error && <div className={styles.error}>{error}</div>}
            
            <div className={styles.actionButtons}>
              <button
                type="submit"
                className={`${styles.button} ${styles.saveButton}`}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Changing...' : 'Change Password'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default ProfilePage; 