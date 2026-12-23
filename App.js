import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { TransactionProvider } from './src/context/TransactionContext';
import AppNavigator from './src/navigation/AppNavigator';
import { COLORS } from './src/constants/theme';

// Điểm vào chính của ứng dụng: bọc SafeAreaProvider, TransactionProvider và NavigationContainer
export default function App() {
  const appContent = (
    <SafeAreaProvider>
      <TransactionProvider>
        <NavigationContainer>
          <StatusBar style="dark" />
          <AppNavigator />
        </NavigationContainer>
      </TransactionProvider>
    </SafeAreaProvider>
  );

  // Trên trình duyệt web máy tính, căn giữa giao diện theo khung dọc giống điện thoại để dễ kiểm thử
  if (Platform.OS === 'web') {
    return (
      <View style={styles.webShell}>
        <View style={styles.webFrame}>{appContent}</View>
      </View>
    );
  }

  return appContent;
}

const styles = StyleSheet.create({
  webShell: {
    flex: 1,
    width: '100%',
    height: Platform.OS === 'web' ? '100vh' : '100%',
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
  },
  webFrame: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    height: '100%',
    minHeight: 0,
    backgroundColor: COLORS.background,
    overflow: 'hidden',
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: COLORS.border,
  },
});
