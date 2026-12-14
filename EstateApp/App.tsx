import React from 'react';
import './global.css';
import { cssInterop } from 'nativewind';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import RootNavigator from './src/navigation/RootNavigator';

// SafeAreaView là component bên ngoài → phải đăng ký để dùng được className.
// Đăng ký 1 lần ở đây là dùng được ở mọi màn hình.
cssInterop(SafeAreaView, { className: 'style' });

const App = () => {
  return (
    <SafeAreaProvider>
      <RootNavigator />
    </SafeAreaProvider>
  );
};

export default App;
