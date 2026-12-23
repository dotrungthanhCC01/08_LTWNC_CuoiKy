import React from 'react';
import './global.css';
import { cssInterop } from 'nativewind';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import RootNavigator from './src/navigation/RootNavigator';
import AppErrorBoundary from './src/shared/components/AppErrorBoundary';
import { AppDialogHost } from './src/shared/components/AppDialog';

cssInterop(SafeAreaView, { className: 'style' });

const App = () => {
  return (
    <SafeAreaProvider>
      <AppErrorBoundary>
        <RootNavigator />
        <AppDialogHost />
      </AppErrorBoundary>
    </SafeAreaProvider>
  );
};

export default App;
