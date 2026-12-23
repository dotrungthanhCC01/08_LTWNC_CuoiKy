import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { useAuthStore } from '../features/auth/store/useAuthStore';
import { restoreSession } from '../features/auth/utils/session';
import SplashScreen from '../features/auth/screens/SplashScreen';
import AuthNavigator from './AuthNavigator';
import ClientNavigator from './ClientNavigator';
import LandlordNavigator from './LandlordNavigator';
import { useRealtime } from './useRealtime';

const RootNavigator = () => {
  const user = useAuthStore(state => state.user);
  const isBooting = useAuthStore(state => state.isBooting);

  useEffect(() => {
    restoreSession();
  }, []);

  useRealtime(isBooting ? undefined : user?.id);

  if (isBooting) {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer>
      {!user ? (
        <AuthNavigator />
      ) : user.role === 'LANDLORD' ? (
        <LandlordNavigator />
      ) : (
        <ClientNavigator />
      )}
    </NavigationContainer>
  );
};

export default RootNavigator;
