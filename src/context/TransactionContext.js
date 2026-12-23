import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { SEED_TRANSACTIONS } from '../data/seedTransactions';
import { SEED_RECURRING_ITEMS } from '../data/seedRecurring';
import { DEFAULT_WALLETS } from '../constants/wallets';
import {
  DEFAULT_MONTHLY_BUDGET,
  DEFAULT_WARNING_THRESHOLD,
  loadMonthlyBudget,
  loadRecurringItems,
  loadTransactions,
  loadWallets,
  loadWarningThreshold,
  resetAllSeedData,
  saveMonthlyBudget,
  saveRecurringItems,
  saveTransactions,
  saveWallets,
  saveWarningThreshold,
} from '../storage/transactionStorage';
import { buildDateInMonth, getMonthKey } from '../utils/formatters';

const TransactionContext = createContext(null);

// Tạo các giao dịch tự động cho những khoản định kỳ đã đến hạn trong tháng hiện tại
function buildDueRecurringTransactions(recurringList, forceAllActive = false) {
  const now = new Date();
  const currentMonth = getMonthKey();
  const currentDay = now.getDate();
  const createdTransactions = [];
  let hasChanged = false;

  const updatedRecurring = recurringList.map((item) => {
    if (!item.active) return item;
    const alreadyCreatedThisMonth = item.lastGeneratedMonth === currentMonth;
    if (alreadyCreatedThisMonth) return item;

    const isDue = forceAllActive || currentDay >= (Number(item.dayOfMonth) || 1);
    if (!isDue) return item;

    hasChanged = true;
    const monthNumber = Number(currentMonth.split('-')[1]);
    createdTransactions.push({
      id: `tx_rec_${item.id}_${currentMonth}_${Date.now()}_${createdTransactions.length}`,
      title: `${item.title} tháng ${monthNumber}`,
      amount: Number(item.amount) || 0,
      type: item.type || 'expense',
      category: item.category || 'Nhà ở & Hóa đơn',
      walletId: item.walletId || 'bank',
      date: buildDateInMonth(currentMonth, item.dayOfMonth),
      note: item.note || 'Tự động tạo từ khoản định kỳ hằng tháng',
      receiptUri: null,
      isRecurring: true,
    });

    return {
      ...item,
      lastGeneratedMonth: currentMonth,
    };
  });

  return { createdTransactions, updatedRecurring, hasChanged };
}

// Provider quản lý state dùng chung cho toàn bộ ứng dụng và đồng bộ với AsyncStorage
export function TransactionProvider({ children }) {
  const [transactions, setTransactions] = useState([]);
  const [wallets, setWallets] = useState(DEFAULT_WALLETS);
  const [recurringItems, setRecurringItems] = useState([]);
  const [monthlyBudget, setMonthlyBudget] = useState(DEFAULT_MONTHLY_BUDGET);
  const [warningThreshold, setWarningThreshold] = useState(DEFAULT_WARNING_THRESHOLD);
  const [isLoading, setIsLoading] = useState(true);

  // Nạp toàn bộ dữ liệu từ AsyncStorage khi mở ứng dụng và tự động tạo khoản định kỳ nếu đến hạn
  useEffect(() => {
    let isMounted = true;

    async function initData() {
      const [
        storedTransactions,
        storedWallets,
        storedRecurring,
        storedBudget,
        storedThreshold,
      ] = await Promise.all([
        loadTransactions(),
        loadWallets(),
        loadRecurringItems(),
        loadMonthlyBudget(),
        loadWarningThreshold(),
      ]);

      const { createdTransactions, updatedRecurring, hasChanged } =
        buildDueRecurringTransactions(storedRecurring, false);

      let finalTransactions = storedTransactions;
      let finalRecurring = storedRecurring;

      if (hasChanged && createdTransactions.length > 0) {
        finalTransactions = [...createdTransactions, ...storedTransactions];
        finalRecurring = updatedRecurring;
        await Promise.all([
          saveTransactions(finalTransactions),
          saveRecurringItems(finalRecurring),
        ]);
      }

      if (isMounted) {
        setTransactions(finalTransactions);
        setWallets(storedWallets);
        setRecurringItems(finalRecurring);
        setMonthlyBudget(storedBudget);
        setWarningThreshold(storedThreshold);
        setIsLoading(false);
      }
    }

    initData();

    return () => {
      isMounted = false;
    };
  }, []);

  // Thêm mới một giao dịch và lưu ngay vào AsyncStorage
  const addTransaction = async (newData) => {
    const newItem = {
      ...newData,
      id: `tx_${Date.now()}`,
      walletId: newData.walletId || 'cash',
      receiptUri: newData.receiptUri || null,
      note: newData.note || '',
    };
    const updatedList = [newItem, ...transactions];
    setTransactions(updatedList);
    await saveTransactions(updatedList);
    return newItem;
  };

  // Cập nhật một giao dịch theo id và lưu ngay vào AsyncStorage
  const updateTransaction = async (id, updatedFields) => {
    const updatedList = transactions.map((item) =>
      item.id === id ? { ...item, ...updatedFields, id } : item
    );
    setTransactions(updatedList);
    await saveTransactions(updatedList);
  };

  // Xóa một giao dịch theo id và lưu ngay vào AsyncStorage
  const deleteTransaction = async (id) => {
    const updatedList = transactions.filter((item) => item.id !== id);
    setTransactions(updatedList);
    await saveTransactions(updatedList);
  };

  // Xóa toàn bộ giao dịch thuộc một hoặc nhiều tháng (mảng khóa YYYY-MM)
  const deleteTransactionsByMonths = async (monthKeys) => {
    if (!Array.isArray(monthKeys) || monthKeys.length === 0) return 0;
    const targetSet = new Set(monthKeys);
    const remaining = transactions.filter(
      (item) => !targetSet.has(getMonthKey(item.date))
    );
    const removedCount = transactions.length - remaining.length;
    setTransactions(remaining);
    await saveTransactions(remaining);
    return removedCount;
  };

  // Xóa toàn bộ giao dịch trong một tháng cụ thể (YYYY-MM)
  const deleteTransactionsByMonth = async (monthKey) => {
    return deleteTransactionsByMonths([monthKey]);
  };

  // Cập nhật hạn mức chi tiêu tháng và ngưỡng cảnh báo sắp vượt mức
  const updateBudgetSettings = async (newBudget, newThreshold) => {
    setMonthlyBudget(newBudget);
    setWarningThreshold(newThreshold);
    await Promise.all([
      saveMonthlyBudget(newBudget),
      saveWarningThreshold(newThreshold),
    ]);
  };

  // Thêm một nguồn tiền mới (tiền mặt, ngân hàng hoặc ví điện tử)
  const addWallet = async (walletData) => {
    const newWallet = {
      id: `wallet_${Date.now()}`,
      name: walletData.name.trim(),
      type: walletData.type || 'cash',
      icon: walletData.icon || 'wallet-outline',
      color: walletData.color || '#2563EB',
      initialBalance: Number(walletData.initialBalance) || 0,
    };
    const updatedWallets = [...wallets, newWallet];
    setWallets(updatedWallets);
    await saveWallets(updatedWallets);
    return newWallet;
  };

  // Cập nhật số dư ban đầu của một nguồn tiền
  const updateWalletInitialBalance = async (walletId, initialBalance) => {
    const updatedWallets = wallets.map((w) =>
      w.id === walletId ? { ...w, initialBalance: Number(initialBalance) || 0 } : w
    );
    setWallets(updatedWallets);
    await saveWallets(updatedWallets);
  };

  // Xóa nguồn tiền do người dùng tự thêm (giữ lại 3 nguồn mặc định)
  const deleteWallet = async (walletId) => {
    const updatedWallets = wallets.filter((w) => w.id !== walletId);
    setWallets(updatedWallets);
    await saveWallets(updatedWallets);
  };

  // Thêm khoản định kỳ hằng tháng mới và tự tạo luôn cho tháng hiện tại nếu đã tới ngày
  const addRecurringItem = async (itemData) => {
    const newRecurring = {
      id: `rec_${Date.now()}`,
      title: itemData.title.trim(),
      amount: Number(itemData.amount) || 0,
      type: itemData.type || 'expense',
      category: itemData.category || 'Nhà ở & Hóa đơn',
      walletId: itemData.walletId || 'bank',
      dayOfMonth: Math.min(Math.max(1, Number(itemData.dayOfMonth) || 1), 28),
      note: itemData.note || '',
      active: true,
      lastGeneratedMonth: null,
    };

    const nextRecurring = [newRecurring, ...recurringItems];
    const { createdTransactions, updatedRecurring, hasChanged } =
      buildDueRecurringTransactions(nextRecurring, false);

    if (hasChanged && createdTransactions.length > 0) {
      const updatedTransactions = [...createdTransactions, ...transactions];
      setTransactions(updatedTransactions);
      setRecurringItems(updatedRecurring);
      await Promise.all([
        saveTransactions(updatedTransactions),
        saveRecurringItems(updatedRecurring),
      ]);
      return { item: updatedRecurring[0], generatedCount: createdTransactions.length };
    }

    setRecurringItems(nextRecurring);
    await saveRecurringItems(nextRecurring);
    return { item: newRecurring, generatedCount: 0 };
  };

  // Bật hoặc tắt trạng thái hoạt động của khoản định kỳ
  const toggleRecurringItem = async (id) => {
    const updated = recurringItems.map((item) =>
      item.id === id ? { ...item, active: !item.active } : item
    );
    setRecurringItems(updated);
    await saveRecurringItems(updated);
  };

  // Xóa một khoản định kỳ hằng tháng
  const deleteRecurringItem = async (id) => {
    const updated = recurringItems.filter((item) => item.id !== id);
    setRecurringItems(updated);
    await saveRecurringItems(updated);
  };

  // Tạo thủ công một giao dịch ngay từ khoản định kỳ (phục vụ kiểm thử hoặc tạo sớm)
  const triggerRecurringItemNow = async (recurringItem) => {
    const currentMonth = getMonthKey();
    const monthNumber = Number(currentMonth.split('-')[1]);
    const newTx = {
      id: `tx_rec_${recurringItem.id}_${Date.now()}`,
      title: `${recurringItem.title} tháng ${monthNumber}`,
      amount: Number(recurringItem.amount) || 0,
      type: recurringItem.type || 'expense',
      category: recurringItem.category || 'Nhà ở & Hóa đơn',
      walletId: recurringItem.walletId || 'bank',
      date: buildDateInMonth(currentMonth, recurringItem.dayOfMonth),
      note: recurringItem.note || 'Tạo từ khoản định kỳ hằng tháng',
      receiptUri: null,
      isRecurring: true,
    };

    const updatedTransactions = [newTx, ...transactions];
    const updatedRecurring = recurringItems.map((item) =>
      item.id === recurringItem.id
        ? { ...item, lastGeneratedMonth: currentMonth }
        : item
    );

    setTransactions(updatedTransactions);
    setRecurringItems(updatedRecurring);
    await Promise.all([
      saveTransactions(updatedTransactions),
      saveRecurringItems(updatedRecurring),
    ]);
    return newTx;
  };

  // Khôi phục toàn bộ dữ liệu về 12 giao dịch mẫu, 3 nguồn tiền và 2 khoản định kỳ ban đầu
  const resetSeedData = async () => {
    setTransactions(SEED_TRANSACTIONS);
    setWallets(DEFAULT_WALLETS);
    setRecurringItems(SEED_RECURRING_ITEMS);
    setMonthlyBudget(DEFAULT_MONTHLY_BUDGET);
    setWarningThreshold(DEFAULT_WARNING_THRESHOLD);
    await resetAllSeedData();
  };

  // Tính số dư hiện tại của từng nguồn tiền dựa trên số dư ban đầu và các giao dịch
  const walletBalances = useMemo(() => {
    const balanceMap = {};
    wallets.forEach((w) => {
      balanceMap[w.id] = Number(w.initialBalance) || 0;
    });

    transactions.forEach((tx) => {
      const targetWalletId = tx.walletId || 'cash';
      if (balanceMap[targetWalletId] === undefined) {
        balanceMap[targetWalletId] = 0;
      }
      const amount = Number(tx.amount) || 0;
      if (tx.type === 'income') {
        balanceMap[targetWalletId] += amount;
      } else {
        balanceMap[targetWalletId] -= amount;
      }
    });

    return wallets.map((w) => ({
      ...w,
      balance: balanceMap[w.id] || 0,
    }));
  }, [wallets, transactions]);

  const value = useMemo(
    () => ({
      transactions,
      wallets,
      walletBalances,
      recurringItems,
      monthlyBudget,
      warningThreshold,
      isLoading,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      deleteTransactionsByMonth,
      deleteTransactionsByMonths,
      updateBudgetSettings,
      addWallet,
      updateWalletInitialBalance,
      deleteWallet,
      addRecurringItem,
      toggleRecurringItem,
      deleteRecurringItem,
      triggerRecurringItemNow,
      resetSeedData,
    }),
    [
      transactions,
      wallets,
      walletBalances,
      recurringItems,
      monthlyBudget,
      warningThreshold,
      isLoading,
    ]
  );

  return (
    <TransactionContext.Provider value={value}>
      {children}
    </TransactionContext.Provider>
  );
}

// Custom hook để truy cập nhanh TransactionContext ở mọi màn hình
export function useTransactions() {
  const context = useContext(TransactionContext);
  if (!context) {
    throw new Error('useTransactions phải được dùng bên trong TransactionProvider');
  }
  return context;
}
