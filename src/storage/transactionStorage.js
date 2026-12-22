import AsyncStorage from '@react-native-async-storage/async-storage';
import { SEED_TRANSACTIONS } from '../data/seedTransactions';
import { SEED_RECURRING_ITEMS } from '../data/seedRecurring';
import { DEFAULT_WALLETS } from '../constants/wallets';

export const STORAGE_KEYS = {
  TRANSACTIONS: '@transactions_data',
  MONTHLY_BUDGET: '@monthly_budget',
  WARNING_THRESHOLD: '@warning_threshold',
  WALLETS: '@wallets_data',
  RECURRING_ITEMS: '@recurring_items',
};

export const DEFAULT_MONTHLY_BUDGET = 4000000;
export const DEFAULT_WARNING_THRESHOLD = 80;

// Đọc danh sách giao dịch từ AsyncStorage; nếu chưa từng tồn tại (null) thì nạp 12 giao dịch mẫu
export async function loadTransactions() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
    if (raw === null) {
      await AsyncStorage.setItem(
        STORAGE_KEYS.TRANSACTIONS,
        JSON.stringify(SEED_TRANSACTIONS)
      );
      return SEED_TRANSACTIONS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Bảo đảm dữ liệu cũ thiếu walletId vẫn tự gán mặc định về tiền mặt
    return parsed.map((item) => ({
      ...item,
      walletId: item.walletId || 'cash',
    }));
  } catch (error) {
    console.error('Lỗi khi đọc danh sách giao dịch từ AsyncStorage:', error);
    return SEED_TRANSACTIONS;
  }
}

// Lưu toàn bộ mảng giao dịch xuống AsyncStorage dưới dạng JSON
export async function saveTransactions(transactions) {
  try {
    await AsyncStorage.setItem(
      STORAGE_KEYS.TRANSACTIONS,
      JSON.stringify(transactions)
    );
  } catch (error) {
    console.error('Lỗi khi lưu danh sách giao dịch vào AsyncStorage:', error);
  }
}

// Đọc hạn mức chi tiêu tháng từ AsyncStorage (mặc định 4.000.000 đ)
export async function loadMonthlyBudget() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.MONTHLY_BUDGET);
    if (raw === null) {
      await AsyncStorage.setItem(
        STORAGE_KEYS.MONTHLY_BUDGET,
        String(DEFAULT_MONTHLY_BUDGET)
      );
      return DEFAULT_MONTHLY_BUDGET;
    }
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_MONTHLY_BUDGET;
  } catch (error) {
    console.error('Lỗi khi đọc hạn mức chi tiêu tháng:', error);
    return DEFAULT_MONTHLY_BUDGET;
  }
}

// Lưu hạn mức chi tiêu tháng xuống AsyncStorage
export async function saveMonthlyBudget(budget) {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.MONTHLY_BUDGET, String(budget));
  } catch (error) {
    console.error('Lỗi khi lưu hạn mức chi tiêu tháng:', error);
  }
}

// Đọc ngưỡng phần trăm cảnh báo sắp vượt mức (mặc định 80%)
export async function loadWarningThreshold() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.WARNING_THRESHOLD);
    if (raw === null) {
      await AsyncStorage.setItem(
        STORAGE_KEYS.WARNING_THRESHOLD,
        String(DEFAULT_WARNING_THRESHOLD)
      );
      return DEFAULT_WARNING_THRESHOLD;
    }
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 50 && parsed <= 99
      ? parsed
      : DEFAULT_WARNING_THRESHOLD;
  } catch (error) {
    console.error('Lỗi khi đọc ngưỡng cảnh báo:', error);
    return DEFAULT_WARNING_THRESHOLD;
  }
}

// Lưu ngưỡng phần trăm cảnh báo sắp vượt mức xuống AsyncStorage
export async function saveWarningThreshold(threshold) {
  try {
    await AsyncStorage.setItem(
      STORAGE_KEYS.WARNING_THRESHOLD,
      String(threshold)
    );
  } catch (error) {
    console.error('Lỗi khi lưu ngưỡng cảnh báo:', error);
  }
}

// Đọc danh sách nguồn tiền từ AsyncStorage (mặc định 3 nguồn: Tiền mặt, Ngân hàng, Ví điện tử)
export async function loadWallets() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.WALLETS);
    if (raw === null) {
      await AsyncStorage.setItem(
        STORAGE_KEYS.WALLETS,
        JSON.stringify(DEFAULT_WALLETS)
      );
      return DEFAULT_WALLETS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_WALLETS;
  } catch (error) {
    console.error('Lỗi khi đọc danh sách nguồn tiền:', error);
    return DEFAULT_WALLETS;
  }
}

// Lưu danh sách nguồn tiền xuống AsyncStorage
export async function saveWallets(wallets) {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.WALLETS, JSON.stringify(wallets));
  } catch (error) {
    console.error('Lỗi khi lưu danh sách nguồn tiền:', error);
  }
}

// Đọc danh sách khoản định kỳ hằng tháng từ AsyncStorage
export async function loadRecurringItems() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.RECURRING_ITEMS);
    if (raw === null) {
      await AsyncStorage.setItem(
        STORAGE_KEYS.RECURRING_ITEMS,
        JSON.stringify(SEED_RECURRING_ITEMS)
      );
      return SEED_RECURRING_ITEMS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('Lỗi khi đọc danh sách khoản định kỳ:', error);
    return SEED_RECURRING_ITEMS;
  }
}

// Lưu danh sách khoản định kỳ xuống AsyncStorage
export async function saveRecurringItems(items) {
  try {
    await AsyncStorage.setItem(
      STORAGE_KEYS.RECURRING_ITEMS,
      JSON.stringify(items)
    );
  } catch (error) {
    console.error('Lỗi khi lưu danh sách khoản định kỳ:', error);
  }
}

// Khôi phục toàn bộ dữ liệu về bộ dữ liệu mẫu ban đầu (giao dịch, nguồn tiền, khoản định kỳ, hạn mức)
export async function resetAllSeedData() {
  try {
    await AsyncStorage.multiSet([
      [STORAGE_KEYS.TRANSACTIONS, JSON.stringify(SEED_TRANSACTIONS)],
      [STORAGE_KEYS.WALLETS, JSON.stringify(DEFAULT_WALLETS)],
      [STORAGE_KEYS.RECURRING_ITEMS, JSON.stringify(SEED_RECURRING_ITEMS)],
      [STORAGE_KEYS.MONTHLY_BUDGET, String(DEFAULT_MONTHLY_BUDGET)],
      [STORAGE_KEYS.WARNING_THRESHOLD, String(DEFAULT_WARNING_THRESHOLD)],
    ]);
  } catch (error) {
    console.error('Lỗi khi khôi phục dữ liệu mẫu:', error);
  }
}
