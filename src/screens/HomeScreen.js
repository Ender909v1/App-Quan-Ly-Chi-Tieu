import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTransactions } from '../context/TransactionContext';
import SummaryCard from '../components/SummaryCard';
import TransactionItem from '../components/TransactionItem';
import EmptyState from '../components/EmptyState';
import MonthYearPickerModal from '../components/MonthYearPickerModal';
import { getCategoryInfo } from '../constants/categories';
import { COLORS, FONT_SIZE, RADIUS, SHADOW, SPACING } from '../constants/theme';
import {
  formatCurrency,
  formatMonthLabel,
  getMonthKey,
  shiftMonthKey,
} from '../utils/formatters';

// Màn hình Tổng quan: Số dư, Nguồn tiền, Cảnh báo hạn mức, Thống kê % danh mục và 5 giao dịch gần nhất
export default function HomeScreen({ navigation }) {
  const {
    transactions,
    wallets,
    walletBalances,
    monthlyBudget,
    warningThreshold,
    isLoading,
    deleteTransactionsByMonths,
  } = useTransactions();

  const [selectedMonth, setSelectedMonth] = useState(getMonthKey());
  const [viewAllTime, setViewAllTime] = useState(false);
  const [showMonthModal, setShowMonthModal] = useState(false);

  // Lọc danh sách giao dịch theo kỳ đang chọn (tháng hiện tại hoặc toàn bộ)
  const periodTransactions = useMemo(() => {
    if (viewAllTime) return transactions;
    return transactions.filter((item) => getMonthKey(item.date) === selectedMonth);
  }, [transactions, selectedMonth, viewAllTime]);

  // Tính Tổng Thu, Tổng Chi, Số dư cho kỳ đang chọn và Tổng chi của tháng để so với hạn mức
  const summary = useMemo(() => {
    let totalIncome = 0;
    let totalExpense = 0;

    periodTransactions.forEach((item) => {
      const amount = Number(item.amount) || 0;
      if (item.type === 'income') {
        totalIncome += amount;
      } else {
        totalExpense += amount;
      }
    });

    const initialWalletTotal = viewAllTime
      ? wallets.reduce((acc, w) => acc + (Number(w.initialBalance) || 0), 0)
      : 0;

    const monthlyExpense = transactions
      .filter(
        (item) =>
          item.type === 'expense' && getMonthKey(item.date) === selectedMonth
      )
      .reduce((acc, item) => acc + (Number(item.amount) || 0), 0);

    return {
      totalIncome,
      totalExpense,
      balance: initialWalletTotal + totalIncome - totalExpense,
      monthlyExpense,
    };
  }, [periodTransactions, transactions, selectedMonth, viewAllTime, wallets]);

  // Thống kê tỷ lệ phần trăm chi tiêu theo từng danh mục (sắp xếp từ cao xuống thấp)
  const categoryStats = useMemo(() => {
    const expenseMap = {};
    let totalExpense = 0;

    periodTransactions.forEach((item) => {
      if (item.type !== 'expense') return;
      const amount = Number(item.amount) || 0;
      totalExpense += amount;
      expenseMap[item.category] = (expenseMap[item.category] || 0) + amount;
    });

    if (totalExpense <= 0) return [];

    return Object.entries(expenseMap)
      .map(([category, amount]) => {
        const info = getCategoryInfo(category);
        const percent = (amount / totalExpense) * 100;
        return {
          category,
          amount,
          percent,
          icon: info.icon,
          color: info.color,
        };
      })
      .sort((a, b) => b.amount - a.amount);
  }, [periodTransactions]);

  // Lấy 5 giao dịch gần nhất trên toàn bộ dữ liệu
  const recentTransactions = useMemo(() => {
    return [...transactions]
      .sort((a, b) => {
        const dateCompare = (b.date || '').localeCompare(a.date || '');
        if (dateCompare !== 0) return dateCompare;
        return String(b.id).localeCompare(String(a.id));
      })
      .slice(0, 5);
  }, [transactions]);

  // Tính trạng thái cảnh báo hạn mức chi tiêu tháng (an toàn / sắp vượt / đã vượt)
  const budgetRatio =
    monthlyBudget > 0 ? (summary.monthlyExpense / monthlyBudget) * 100 : 0;
  const clampedRatio = Math.min(budgetRatio, 100);
  const isOverBudget = budgetRatio >= 100;
  const isNearBudget = !isOverBudget && budgetRatio >= warningThreshold;

  const progressColor = isOverBudget
    ? COLORS.expense
    : isNearBudget
      ? COLORS.warning
      : COLORS.income;

  // Điều hướng nhanh sang màn hình Chi tiết giao dịch kèm transactionId
  const handlePressTransaction = useCallback(
    (item) => {
      navigation.navigate('TransactionsTab', {
        screen: 'TransactionDetail',
        params: { transactionId: item.id },
        initial: false,
      });
    },
    [navigation]
  );

  // Điều hướng nhanh sang màn hình Thêm giao dịch mới
  const handleQuickAdd = () => {
    navigation.navigate('TransactionsTab', {
      screen: 'TransactionForm',
      params: { mode: 'create' },
      initial: false,
    });
  };

  // Khi bấm vào một nguồn tiền, chuyển sang Tab Giao dịch và lọc theo nguồn tiền đó
  const handlePressWallet = (walletId) => {
    navigation.navigate('TransactionsTab', {
      screen: 'TransactionList',
      params: { initialWalletId: walletId },
    });
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Đang tải dữ liệu...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Tiêu đề màn hình và nút thêm nhanh */}
        <View style={styles.header}>
          <View style={styles.headerTextBox}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Quản Lý Chi Tiêu
            </Text>
            <Text style={styles.headerSubtitle}>
              Theo dõi thu chi cá nhân hằng ngày
            </Text>
          </View>
          <TouchableOpacity
            style={styles.quickAddButton}
            activeOpacity={0.85}
            onPress={handleQuickAdd}
          >
            <Ionicons name="add" size={18} color={COLORS.white} />
            <Text style={styles.quickAddText}>Thêm</Text>
          </TouchableOpacity>
        </View>

        {/* Thanh chọn tháng/năm nhanh (bấm vào nhãn tháng để mở lịch & quản lý xóa tháng) */}
        <View style={styles.periodBar}>
          <View style={styles.monthStepper}>
            <TouchableOpacity
              style={styles.monthArrow}
              onPress={() => {
                setViewAllTime(false);
                setSelectedMonth((prev) => shiftMonthKey(prev, -1));
              }}
            >
              <Ionicons name="chevron-back" size={18} color={COLORS.text} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.monthLabelBtn}
              activeOpacity={0.75}
              onPress={() => setShowMonthModal(true)}
            >
              <Ionicons
                name="calendar-outline"
                size={15}
                color={COLORS.primary}
              />
              <Text style={styles.monthLabel}>
                {viewAllTime ? 'Tất cả thời gian' : formatMonthLabel(selectedMonth)}
              </Text>
              <Ionicons
                name="chevron-down"
                size={14}
                color={COLORS.textMuted}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.monthArrow}
              onPress={() => {
                setViewAllTime(false);
                setSelectedMonth((prev) => shiftMonthKey(prev, 1));
              }}
            >
              <Ionicons name="chevron-forward" size={18} color={COLORS.text} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.allTimeChip, viewAllTime && styles.allTimeChipActive]}
            onPress={() => setViewAllTime((prev) => !prev)}
          >
            <Text
              style={[
                styles.allTimeChipText,
                viewAllTime && styles.allTimeChipTextActive,
              ]}
            >
              Tất cả
            </Text>
          </TouchableOpacity>
        </View>

        {/* Thẻ Tổng quan Số dư / Tổng Thu / Tổng Chi */}
        <SummaryCard
          balance={summary.balance}
          totalIncome={summary.totalIncome}
          totalExpense={summary.totalExpense}
          periodLabel={
            viewAllTime ? 'Tất cả' : formatMonthLabel(selectedMonth)
          }
        />

        {/* Danh sách nguồn tiền (Tiền mặt, Tài khoản ngân hàng, Ví điện tử) */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Nguồn tiền</Text>
            <TouchableOpacity onPress={() => navigation.navigate('SettingsTab')}>
              <Text style={styles.linkText}>Quản lý</Text>
            </TouchableOpacity>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.walletsRow}
          >
            {walletBalances.map((wallet) => (
              <TouchableOpacity
                key={wallet.id}
                style={styles.walletCard}
                activeOpacity={0.8}
                onPress={() => handlePressWallet(wallet.id)}
              >
                <View
                  style={[
                    styles.walletIconBox,
                    { backgroundColor: `${wallet.color}18` },
                  ]}
                >
                  <Ionicons name={wallet.icon} size={18} color={wallet.color} />
                </View>
                <Text
                  style={styles.walletName}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {wallet.name}
                </Text>
                <Text
                  style={[
                    styles.walletBalance,
                    {
                      color:
                        wallet.balance >= 0 ? COLORS.text : COLORS.expense,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {formatCurrency(wallet.balance)}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Thẻ Hạn mức chi tiêu tháng & Cảnh báo khi sắp vượt / đã vượt mức */}
        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Text style={styles.cardTitle}>
              Hạn mức {formatMonthLabel(selectedMonth)}
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('SettingsTab')}>
              <Text style={styles.linkText}>Điều chỉnh</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.budgetValuesRow}>
            <Text style={styles.budgetSpent}>
              Đã chi:{' '}
              <Text style={[styles.boldText, { color: progressColor }]}>
                {formatCurrency(summary.monthlyExpense)}
              </Text>
            </Text>
            <Text style={styles.budgetLimit}>
              / {formatCurrency(monthlyBudget)} ({Math.round(budgetRatio)}%)
            </Text>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${clampedRatio}%`,
                  backgroundColor: progressColor,
                },
              ]}
            />
          </View>

          {isOverBudget ? (
            <View style={[styles.alertBanner, styles.alertBannerDanger]}>
              <Ionicons
                name="alert-circle"
                size={18}
                color={COLORS.expense}
              />
              <Text style={[styles.alertText, { color: COLORS.expense }]}>
                Đã vượt hạn mức tháng{' '}
                {formatCurrency(summary.monthlyExpense - monthlyBudget)}!
              </Text>
            </View>
          ) : isNearBudget ? (
            <View style={[styles.alertBanner, styles.alertBannerWarning]}>
              <Ionicons name="warning" size={18} color={COLORS.warning} />
              <Text style={[styles.alertText, { color: COLORS.warning }]}>
                Sắp vượt hạn mức chi tiêu (đã dùng {Math.round(budgetRatio)}% /
                ngưỡng {warningThreshold}%). Còn lại{' '}
                {formatCurrency(monthlyBudget - summary.monthlyExpense)}.
              </Text>
            </View>
          ) : (
            <Text style={styles.safeHintText}>
              Còn lại {formatCurrency(Math.max(0, monthlyBudget - summary.monthlyExpense))}{' '}
              trong hạn mức tháng (cảnh báo từ {warningThreshold}%).
            </Text>
          )}
        </View>

        {/* Thống kê tỷ lệ phần trăm chi tiêu theo danh mục */}
        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Text style={styles.cardTitle}>
              Tỷ lệ chi tiêu theo danh mục
            </Text>
            <Text style={styles.mutedSmall}>
              {categoryStats.length} danh mục
            </Text>
          </View>

          {categoryStats.length === 0 ? (
            <Text style={styles.emptyCategoryText}>
              Chưa có khoản chi tiêu nào trong kỳ này.
            </Text>
          ) : (
            <>
              {/* Thanh phân bố tỷ lệ tổng hợp theo màu từng danh mục */}
              <View style={styles.stackedBar}>
                {categoryStats.map((stat) => (
                  <View
                    key={stat.category}
                    style={{
                      flex: stat.amount,
                      backgroundColor: stat.color,
                      height: '100%',
                    }}
                  />
                ))}
              </View>

              {categoryStats.map((stat) => (
                <View key={stat.category} style={styles.categoryStatRow}>
                  <View style={styles.categoryStatHeader}>
                    <View style={styles.categoryLabelBox}>
                      <View
                        style={[
                          styles.categoryDot,
                          { backgroundColor: stat.color },
                        ]}
                      />
                      <Ionicons
                        name={stat.icon}
                        size={15}
                        color={stat.color}
                        style={{ marginRight: 6 }}
                      />
                      <Text
                        style={styles.categoryName}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                      >
                        {stat.category}
                      </Text>
                    </View>
                    <Text style={styles.categoryAmount}>
                      {formatCurrency(stat.amount)}{' '}
                      <Text style={styles.categoryPercent}>
                        ({stat.percent.toFixed(1)}%)
                      </Text>
                    </Text>
                  </View>

                  <View style={styles.categoryTrack}>
                    <View
                      style={[
                        styles.categoryFill,
                        {
                          width: `${Math.min(stat.percent, 100)}%`,
                          backgroundColor: stat.color,
                        },
                      ]}
                    />
                  </View>
                </View>
              ))}
            </>
          )}
        </View>

        {/* 5 giao dịch gần nhất */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>5 giao dịch gần nhất</Text>
            <TouchableOpacity
              onPress={() =>
                navigation.navigate('TransactionsTab', {
                  screen: 'TransactionList',
                })
              }
            >
              <Text style={styles.linkText}>Xem tất cả</Text>
            </TouchableOpacity>
          </View>

          {recentTransactions.length === 0 ? (
            <EmptyState
              title="Chưa có giao dịch"
              subtitle="Thêm giao dịch đầu tiên để theo dõi thu chi của bạn."
              actionLabel="+ Thêm giao dịch"
              onActionPress={handleQuickAdd}
            />
          ) : (
            recentTransactions.map((item) => (
              <TransactionItem
                key={item.id}
                item={item}
                wallets={wallets}
                onPress={handlePressTransaction}
              />
            ))
          )}
        </View>

        {/* Nút thêm nhanh ở cuối màn hình */}
        <TouchableOpacity
          style={styles.bottomAddButton}
          activeOpacity={0.85}
          onPress={handleQuickAdd}
        >
          <Ionicons name="add-circle-outline" size={20} color={COLORS.white} />
          <Text style={styles.bottomAddText}>+ Thêm giao dịch mới</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Hộp thoại lịch tháng/năm & xóa tháng thừa */}
      <MonthYearPickerModal
        visible={showMonthModal}
        onClose={() => setShowMonthModal(false)}
        selectedMonth={selectedMonth}
        isAllTime={viewAllTime}
        onSelectMonth={(monthKey) => {
          setViewAllTime(false);
          setSelectedMonth(monthKey);
        }}
        onSelectAllTime={() => setViewAllTime(true)}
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
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  loadingText: {
    marginTop: SPACING.sm,
    color: COLORS.textSecondary,
    fontSize: FONT_SIZE.sm,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  headerTextBox: {
    flex: 1,
    marginRight: SPACING.md,
  },
  headerTitle: {
    fontSize: FONT_SIZE.xl,
    fontWeight: '800',
    color: COLORS.text,
  },
  headerSubtitle: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  quickAddButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.full,
  },
  quickAddText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: FONT_SIZE.sm,
    marginLeft: 4,
  },
  periodBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  monthStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  monthArrow: {
    padding: 4,
  },
  monthLabelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  monthLabel: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    color: COLORS.text,
    marginHorizontal: 6,
  },
  allTimeChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  allTimeChipActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  allTimeChipText: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  allTimeChipTextActive: {
    color: COLORS.primaryDark,
  },
  section: {
    marginTop: SPACING.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
    color: COLORS.text,
  },
  linkText: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.primary,
  },
  walletsRow: {
    paddingBottom: 4,
  },
  walletCard: {
    width: 146,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginRight: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.card,
  },
  walletIconBox: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  walletName: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  walletBalance: {
    marginTop: 4,
    fontSize: FONT_SIZE.md,
    fontWeight: '700',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginTop: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.card,
  },
  cardTitle: {
    fontSize: FONT_SIZE.md,
    fontWeight: '700',
    color: COLORS.text,
  },
  mutedSmall: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
  },
  budgetValuesRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    marginBottom: SPACING.sm,
  },
  budgetSpent: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
  },
  boldText: {
    fontWeight: '700',
  },
  budgetLimit: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
    marginLeft: 4,
  },
  progressTrack: {
    height: 10,
    backgroundColor: COLORS.border,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: RADIUS.full,
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.sm + 2,
    borderRadius: RADIUS.sm,
    marginTop: SPACING.md,
  },
  alertBannerWarning: {
    backgroundColor: COLORS.warningLight,
  },
  alertBannerDanger: {
    backgroundColor: COLORS.expenseLight,
  },
  alertText: {
    flex: 1,
    marginLeft: SPACING.sm,
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
    lineHeight: 18,
  },
  safeHintText: {
    marginTop: SPACING.sm,
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
  },
  emptyCategoryText: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textMuted,
    textAlign: 'center',
    paddingVertical: SPACING.md,
  },
  stackedBar: {
    flexDirection: 'row',
    height: 10,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
    backgroundColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  categoryStatRow: {
    marginBottom: SPACING.md,
  },
  categoryStatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  categoryLabelBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  categoryDot: {
    width: 8,
    height: 8,
    borderRadius: RADIUS.full,
    marginRight: 6,
  },
  categoryName: {
    flex: 1,
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  categoryAmount: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '700',
    color: COLORS.text,
  },
  categoryPercent: {
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  categoryTrack: {
    height: 6,
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
  },
  categoryFill: {
    height: '100%',
    borderRadius: RADIUS.full,
  },
  bottomAddButton: {
    marginTop: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: RADIUS.md,
  },
  bottomAddText: {
    color: COLORS.white,
    fontSize: FONT_SIZE.md,
    fontWeight: '700',
    marginLeft: 6,
  },
});
