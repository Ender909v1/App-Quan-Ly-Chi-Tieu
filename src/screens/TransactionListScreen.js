import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTransactions } from '../context/TransactionContext';
import FilterBar from '../components/FilterBar';
import TransactionItem from '../components/TransactionItem';
import EmptyState from '../components/EmptyState';
import MonthYearPickerModal from '../components/MonthYearPickerModal';
import { getCategoriesByType } from '../constants/categories';
import { COLORS, FONT_SIZE, RADIUS, SHADOW, SPACING } from '../constants/theme';
import {
  formatCurrency,
  getDateDaysAgoString,
  getMonthKey,
  getTodayDateString,
  isValidDateString,
  shiftMonthKey,
} from '../utils/formatters';

// Màn hình Danh sách giao dịch: FlatList tách Component + Tìm kiếm + Lọc theo Loại, Thời gian, Nguồn tiền, Danh mục
export default function TransactionListScreen({ navigation, route }) {
  const { transactions, wallets, deleteTransactionsByMonths } = useTransactions();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedWalletId, setSelectedWalletId] = useState('all');
  const [selectedTimeRange, setSelectedTimeRange] = useState('all');
  const [selectedMonthKey, setSelectedMonthKey] = useState(getMonthKey());
  const [showMonthModal, setShowMonthModal] = useState(false);
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  // Nhận tham số lọc nhanh theo nguồn tiền khi người dùng bấm thẻ ví từ màn hình Tổng quan
  useEffect(() => {
    if (route.params?.initialWalletId) {
      setSelectedWalletId(route.params.initialWalletId);
    }
  }, [route.params?.initialWalletId]);

  // Xử lý đổi bộ lọc loại giao dịch và tự đặt lại danh mục nếu không còn phù hợp
  const handleChangeType = (nextType) => {
    setSelectedType(nextType);
    if (selectedCategory !== 'all') {
      const validNames = getCategoriesByType(nextType).map((c) => c.name);
      if (!validNames.includes(selectedCategory)) {
        setSelectedCategory('all');
      }
    }
  };

  // Đặt lại toàn bộ bộ lọc về mặc định
  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedType('all');
    setSelectedCategory('all');
    setSelectedWalletId('all');
    setSelectedTimeRange('all');
    setSelectedMonthKey(getMonthKey());
    setCustomStartDate('');
    setCustomEndDate('');
  };

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedType !== 'all' ||
    selectedCategory !== 'all' ||
    selectedWalletId !== 'all' ||
    selectedTimeRange !== 'all';

  // Lọc và sắp xếp danh sách giao dịch mới nhất lên đầu bằng useMemo để tối ưu hiệu năng
  const filteredTransactions = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();
    const todayStr = getTodayDateString();
    const sevenDaysAgoStr = getDateDaysAgoString(6);
    const currentMonthKey = getMonthKey();
    const lastMonthKey = shiftMonthKey(currentMonthKey, -1);
    const validStart = isValidDateString(customStartDate)
      ? customStartDate.trim()
      : null;
    const validEnd = isValidDateString(customEndDate)
      ? customEndDate.trim()
      : null;

    return transactions
      .filter((item) => {
        // Lọc theo từ khóa tiêu đề và ghi chú (không phân biệt hoa/thường)
        if (keyword) {
          const inTitle = (item.title || '').toLowerCase().includes(keyword);
          const inNote = (item.note || '').toLowerCase().includes(keyword);
          if (!inTitle && !inNote) return false;
        }

        // Lọc theo loại Thu/Chi
        if (selectedType !== 'all' && item.type !== selectedType) {
          return false;
        }

        // Lọc theo danh mục
        if (selectedCategory !== 'all' && item.category !== selectedCategory) {
          return false;
        }

        // Lọc theo nguồn tiền
        if (
          selectedWalletId !== 'all' &&
          (item.walletId || 'cash') !== selectedWalletId
        ) {
          return false;
        }

        // Lọc theo khoảng thời gian
        const txDate = item.date || '';
        if (selectedTimeRange === 'today' && txDate !== todayStr) {
          return false;
        }
        if (
          selectedTimeRange === '7days' &&
          (txDate < sevenDaysAgoStr || txDate > todayStr)
        ) {
          return false;
        }
        if (
          selectedTimeRange === 'thisMonth' &&
          getMonthKey(txDate) !== currentMonthKey
        ) {
          return false;
        }
        if (
          selectedTimeRange === 'lastMonth' &&
          getMonthKey(txDate) !== lastMonthKey
        ) {
          return false;
        }
        if (
          selectedTimeRange === 'month' &&
          selectedMonthKey &&
          getMonthKey(txDate) !== selectedMonthKey
        ) {
          return false;
        }
        if (selectedTimeRange === 'custom') {
          if (validStart && txDate < validStart) return false;
          if (validEnd && txDate > validEnd) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const dateCompare = (b.date || '').localeCompare(a.date || '');
        if (dateCompare !== 0) return dateCompare;
        return String(b.id).localeCompare(String(a.id));
      });
  }, [
    transactions,
    searchQuery,
    selectedType,
    selectedCategory,
    selectedWalletId,
    selectedTimeRange,
    selectedMonthKey,
    customStartDate,
    customEndDate,
  ]);

  // Tính nhanh tổng Thu/Chi trên tập kết quả đang lọc
  const filteredTotals = useMemo(() => {
    let income = 0;
    let expense = 0;
    filteredTransactions.forEach((tx) => {
      const amount = Number(tx.amount) || 0;
      if (tx.type === 'income') income += amount;
      else expense += amount;
    });
    return { income, expense };
  }, [filteredTransactions]);

  // Mở màn hình Chi tiết giao dịch kèm tham số transactionId
  const handlePressItem = useCallback(
    (item) => {
      navigation.navigate('TransactionDetail', { transactionId: item.id });
    },
    [navigation]
  );

  // Hàm render từng dòng cho FlatList dùng component tách riêng TransactionItem
  const renderItem = useCallback(
    ({ item }) => (
      <TransactionItem
        item={item}
        wallets={wallets}
        onPress={handlePressItem}
      />
    ),
    [wallets, handlePressItem]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Tiêu đề màn hình */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Danh sách giao dịch</Text>
        <Text style={styles.headerCount}>
          {filteredTransactions.length} giao dịch
        </Text>
      </View>

      {/* Thanh tìm kiếm và bộ lọc đa điều kiện */}
      <FilterBar
        searchQuery={searchQuery}
        onChangeSearch={setSearchQuery}
        selectedType={selectedType}
        onChangeType={handleChangeType}
        selectedCategory={selectedCategory}
        onChangeCategory={setSelectedCategory}
        selectedWalletId={selectedWalletId}
        onChangeWalletId={setSelectedWalletId}
        wallets={wallets}
        selectedTimeRange={selectedTimeRange}
        onChangeTimeRange={setSelectedTimeRange}
        selectedMonthKey={selectedMonthKey}
        onOpenMonthPicker={() => setShowMonthModal(true)}
        customStartDate={customStartDate}
        onChangeCustomStartDate={setCustomStartDate}
        customEndDate={customEndDate}
        onChangeCustomEndDate={setCustomEndDate}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={handleResetFilters}
      />

      {/* Dòng tóm tắt Thu/Chi của kết quả lọc hiện tại */}
      <View style={styles.summaryStrip}>
        <Text style={[styles.summaryItem, { color: COLORS.income }]}>
          Thu: +{formatCurrency(filteredTotals.income)}
        </Text>
        <Text style={[styles.summaryItem, { color: COLORS.expense }]}>
          Chi: -{formatCurrency(filteredTotals.expense)}
        </Text>
      </View>

      {/* Danh sách giao dịch bằng FlatList */}
      <FlatList
        data={filteredTransactions}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState
            icon={hasActiveFilters ? 'search-outline' : 'receipt-outline'}
            title={
              hasActiveFilters
                ? 'Không tìm thấy giao dịch phù hợp'
                : 'Chưa có giao dịch nào'
            }
            subtitle={
              hasActiveFilters
                ? 'Thử thay đổi từ khóa, khoảng thời gian hoặc đặt lại bộ lọc.'
                : 'Bấm nút + ở góc dưới phải để thêm khoản thu chi đầu tiên.'
            }
            actionLabel={hasActiveFilters ? 'Đặt lại bộ lọc' : undefined}
            onActionPress={hasActiveFilters ? handleResetFilters : undefined}
          />
        }
      />

      {/* Nút nổi (+) mở màn hình Thêm mới giao dịch */}
      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.85}
        onPress={() => navigation.navigate('TransactionForm', { mode: 'create' })}
      >
        <Ionicons name="add" size={28} color={COLORS.white} />
      </TouchableOpacity>

      {/* Hộp thoại lịch tháng/năm để lọc nhanh theo tháng hoặc xóa tháng không mong muốn */}
      <MonthYearPickerModal
        visible={showMonthModal}
        onClose={() => setShowMonthModal(false)}
        selectedMonth={selectedMonthKey}
        isAllTime={selectedTimeRange === 'all'}
        onSelectMonth={(monthKey) => {
          setSelectedMonthKey(monthKey);
          setSelectedTimeRange('month');
        }}
        onSelectAllTime={() => setSelectedTimeRange('all')}
        transactions={transactions}
        onDeleteMonths={deleteTransactionsByMonths}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  headerTitle: {
    fontSize: FONT_SIZE.xl,
    fontWeight: '800',
    color: COLORS.text,
  },
  headerCount: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
    color: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  summaryStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.background,
  },
  summaryItem: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: 96,
    flexGrow: 1,
  },
  fab: {
    position: 'absolute',
    right: SPACING.xl,
    bottom: SPACING.xl,
    width: 56,
    height: 56,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.card,
    elevation: 5,
  },
});
