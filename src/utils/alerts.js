import { Alert, Platform } from 'react-native';

// Hiển thị hộp thoại thông báo tương thích cả Android, iOS và Web
export function showAlert(title, message, onOk) {
  if (Platform.OS === 'web') {
    const content = message ? `${title}\n\n${message}` : title;
    if (typeof window !== 'undefined' && typeof window.alert === 'function') {
      window.alert(content);
    }
    if (onOk) onOk();
    return;
  }

  Alert.alert(
    title,
    message,
    onOk ? [{ text: 'Đã hiểu', onPress: onOk }] : [{ text: 'OK' }]
  );
}

// Hiển thị hộp thoại xác nhận (Hủy / Đồng ý) tương thích cả Mobile và Web
export function showConfirm(
  title,
  message,
  onConfirm,
  confirmText = 'Đồng ý',
  destructive = false
) {
  if (Platform.OS === 'web') {
    const content = message ? `${title}\n\n${message}` : title;
    const accepted =
      typeof window !== 'undefined' && typeof window.confirm === 'function'
        ? window.confirm(content)
        : true;
    if (accepted && onConfirm) {
      onConfirm();
    }
    return;
  }

  Alert.alert(title, message, [
    { text: 'Hủy', style: 'cancel' },
    {
      text: confirmText,
      style: destructive ? 'destructive' : 'default',
      onPress: onConfirm,
    },
  ]);
}
