import { useContext } from 'react';
import { UserActivityContext } from '../contexts/UserActivityContext';

export const useUserActivity = () => {
  const context = useContext(UserActivityContext);
  
  if (!context) {
    throw new Error('useUserActivity must be used within a UserActivityProvider');
  }
  
  return context;
}; 