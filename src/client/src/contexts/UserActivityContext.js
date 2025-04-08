import React, { createContext, useState, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';

export const UserActivityContext = createContext();

export const UserActivityProvider = ({ children }) => {
  const [userId, setUserId] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [deviceInfo, setDeviceInfo] = useState({
    deviceType: 'unknown',
    browser: 'unknown',
    os: 'unknown'
  });

  // Initialize user and session IDs
  useEffect(() => {
    // Get or create user ID
    let storedUserId = localStorage.getItem('userId');
    if (!storedUserId) {
      storedUserId = uuidv4();
      localStorage.setItem('userId', storedUserId);
    }
    setUserId(storedUserId);

    // Create new session ID
    const newSessionId = uuidv4();
    setSessionId(newSessionId);

    // Detect device info
    const detectDeviceInfo = () => {
      const userAgent = navigator.userAgent;
      
      // Detect device type
      let deviceType = 'desktop';
      if (/Mobi|Android|iPhone|iPad|iPod/i.test(userAgent)) {
        deviceType = 'mobile';
        if (/iPad|Tablet|Android(?!.*Mobile)/i.test(userAgent)) {
          deviceType = 'tablet';
        }
      }
      
      // Detect browser
      let browser = 'unknown';
      if (userAgent.includes('Chrome')) browser = 'Chrome';
      else if (userAgent.includes('Firefox')) browser = 'Firefox';
      else if (userAgent.includes('Safari')) browser = 'Safari';
      else if (userAgent.includes('Edge')) browser = 'Edge';
      else if (userAgent.includes('MSIE') || userAgent.includes('Trident/')) browser = 'IE';
      
      // Detect OS
      let os = 'unknown';
      if (userAgent.includes('Windows')) os = 'Windows';
      else if (userAgent.includes('Mac OS')) os = 'macOS';
      else if (userAgent.includes('Android')) os = 'Android';
      else if (userAgent.includes('iPhone') || userAgent.includes('iPad')) os = 'iOS';
      else if (userAgent.includes('Linux')) os = 'Linux';
      
      return { deviceType, browser, os };
    };
    
    setDeviceInfo(detectDeviceInfo());
    
    // Track page view on load
    logActivity('view', null);
    
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Log user activity
  const logActivity = async (action, productData = null) => {
    try {
      const startTime = performance.now();
      
      const activityData = {
        user_id: userId,
        product_id: productData?.id,
        price: productData?.price,
        action,
        session_id: sessionId,
        device_type: deviceInfo.deviceType,
        browser: deviceInfo.browser,
        os: deviceInfo.os,
        referrer: document.referrer,
        page_url: window.location.pathname,
        quantity: productData?.quantity || 1,
        response_time: 0
      };
      
      const response = await fetch('/api/actions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(activityData)
      });
      
      const endTime = performance.now();
      activityData.response_time = endTime - startTime;
      
      if (!response.ok) {
        console.error('Failed to log activity:', response.statusText);
      }
      
      return response.ok;
    } catch (error) {
      console.error('Error logging activity:', error);
      return false;
    }
  };

  return (
    <UserActivityContext.Provider value={{
      userId,
      sessionId,
      deviceInfo,
      logActivity
    }}>
      {children}
    </UserActivityContext.Provider>
  );
}; 