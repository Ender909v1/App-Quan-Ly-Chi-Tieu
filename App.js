import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { TransactionProvider } from './src/context/TransactionContext';
import AppNavigator from './src/navigation/AppNavigator';

// Điểm vào chính của ứng dụng: bọc SafeAreaProvider, TransactionProvider và NavigationContainer
export default function App() {
  return (
    <SafeAreaProvider>
      <TransactionProvider>
        <NavigationContainer>
          <StatusBar style="dark" />
          <AppNavigator />
        </NavigationContainer>
      </TransactionProvider>
    </SafeAreaProvider>
  );
}
