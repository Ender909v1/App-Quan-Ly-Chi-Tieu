import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import TransactionListScreen from '../screens/TransactionListScreen';
import TransactionDetailScreen from '../screens/TransactionDetailScreen';
import TransactionFormScreen from '../screens/TransactionFormScreen';
import { COLORS } from '../constants/theme';

const Stack = createNativeStackNavigator();

// Stack lồng trong Tab Giao dịch: Danh sách -> Chi tiết (truyền transactionId) -> Thêm/Sửa (truyền mode)
export default function TransactionStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.surface },
        headerTintColor: COLORS.text,
        headerTitleStyle: { fontWeight: '700' },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen
        name="TransactionList"
        component={TransactionListScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="TransactionDetail"
        component={TransactionDetailScreen}
        options={{ title: 'Chi tiết giao dịch' }}
      />
      <Stack.Screen
        name="TransactionForm"
        component={TransactionFormScreen}
        options={{ title: 'Thêm giao dịch' }}
      />
    </Stack.Navigator>
  );
}
