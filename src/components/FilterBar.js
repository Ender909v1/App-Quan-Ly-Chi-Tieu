import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getCategoriesByType } from '../constants/categories';
import { COLORS, FONT_SIZE, RADIUS, SPACING } from '../constants/theme';
import { formatMonthLabel } from '../utils/formatters';

const TYPE_OPTIONS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'expense', label: 'Chi tiêu' },
  { key: 'income', label: 'Thu nhập' },
];

const TIME_OPTIONS = [
  { key: 'all', label: 'Mọi lúc' },
  { key: 'today', label: 'Hôm nay' },
  { key: '7days', label: '7 ngày qua' },
  { key: 'thisMonth', label: 'Tháng này' },
  { key: 'lastMonth', label: 'Tháng trước' },
  { key: 'custom', label: 'Tùy chọn' },
];

// Thanh tìm kiếm và lọc giao dịch theo Loại, Thời gian, Nguồn tiền và Danh mục
export default function FilterBar({
  searchQuery,
  onChangeSearch,
  selectedType,
  onChangeType,
  selectedCategory,
  onChangeCategory,
  selectedWalletId,
  onChangeWalletId,
  wallets,
  selectedTimeRange,
  onChangeTimeRange,
  selectedMonthKey,
  onOpenMonthPicker,
  customStartDate,
  onChangeCustomStartDate,
  customEndDate,
  onChangeCustomEndDate,
  hasActiveFilters,
  onResetFilters,
}) {
  const categories = getCategoriesByType(selectedType);

  return (
    <View style={styles.container}>
      {/* Ô tìm kiếm realtime theo tiêu đề và ghi chú */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm theo tiêu đề hoặc ghi chú..."
            placeholderTextColor={COLORS.textMuted}
            value={searchQuery}
            onChangeText={onChangeSearch}
            returnKeyType="search"
          />
          {searchQuery.length > 0 ? (
            <TouchableOpacity onPress={() => onChangeSearch('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        {hasActiveFilters ? (
          <TouchableOpacity style={styles.resetButton} onPress={onResetFilters}>
            <Ionicons name="refresh-outline" size={18} color={COLORS.primary} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* 3 nút lọc loại: Tất cả / Chi tiêu / Thu nhập */}
      <View style={styles.typeRow}>
        {TYPE_OPTIONS.map((option) => {
          const isActive = selectedType === option.key;
          return (
            <TouchableOpacity
              key={option.key}
              style={[styles.typeButton, isActive && styles.typeButtonActive]}
              onPress={() => onChangeType(option.key)}
              activeOpacity={0.75}
            >
              <Text
                style={[
                  styles.typeButtonText,
                  isActive && styles.typeButtonTextActive,
                ]}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Thanh cuộn ngang lọc theo thời gian + nút mở lịch tháng/năm nhanh */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        <View style={styles.rowTag}>
          <Ionicons name="calendar-outline" size={13} color={COLORS.textMuted} />
        </View>
        {onOpenMonthPicker ? (
          <TouchableOpacity
            style={[
              styles.chip,
              selectedTimeRange === 'month' && styles.chipActive,
              styles.calendarQuickChip,
            ]}
            onPress={onOpenMonthPicker}
          >
            <Ionicons
              name="calendar-number-outline"
              size={13}
              color={
                selectedTimeRange === 'month'
                  ? COLORS.primaryDark
                  : COLORS.primary
              }
            />
            <Text
              style={[
                styles.chipText,
                styles.calendarQuickChipText,
                selectedTimeRange === 'month' && styles.chipTextActive,
              ]}
            >
              {selectedTimeRange === 'month' && selectedMonthKey
                ? formatMonthLabel(selectedMonthKey)
                : 'Lịch tháng/năm'}
            </Text>
          </TouchableOpacity>
        ) : null}
        {TIME_OPTIONS.map((option) => {
          const isActive = selectedTimeRange === option.key;
          return (
            <TouchableOpacity
              key={option.key}
              style={[styles.chip, isActive && styles.chipActive]}
              onPress={() => onChangeTimeRange(option.key)}
            >
              <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Ô nhập khoảng ngày tùy chọn khi người dùng chọn Lọc thời gian: Tùy chọn */}
      {selectedTimeRange === 'custom' ? (
        <View style={styles.customDateRow}>
          <TextInput
            style={styles.dateInput}
            placeholder="Từ YYYY-MM-DD"
            placeholderTextColor={COLORS.textMuted}
            value={customStartDate}
            onChangeText={onChangeCustomStartDate}
            maxLength={10}
          />
          <Text style={styles.dateSeparator}>đến</Text>
          <TextInput
            style={styles.dateInput}
            placeholder="Đến YYYY-MM-DD"
            placeholderTextColor={COLORS.textMuted}
            value={customEndDate}
            onChangeText={onChangeCustomEndDate}
            maxLength={10}
          />
        </View>
      ) : null}

      {/* Thanh cuộn ngang lọc theo nguồn tiền */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        <View style={styles.rowTag}>
          <Ionicons name="wallet-outline" size={13} color={COLORS.textMuted} />
        </View>
        <TouchableOpacity
          style={[styles.chip, selectedWalletId === 'all' && styles.chipActive]}
          onPress={() => onChangeWalletId('all')}
        >
          <Text
            style={[
              styles.chipText,
              selectedWalletId === 'all' && styles.chipTextActive,
            ]}
          >
            Tất cả nguồn
          </Text>
        </TouchableOpacity>
        {wallets.map((wallet) => {
          const isActive = selectedWalletId === wallet.id;
          return (
            <TouchableOpacity
              key={wallet.id}
              style={[styles.chip, isActive && styles.chipActive]}
              onPress={() => onChangeWalletId(wallet.id)}
            >
              <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                {wallet.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Thanh cuộn ngang lọc theo danh mục */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        <View style={styles.rowTag}>
          <Ionicons name="pricetag-outline" size={13} color={COLORS.textMuted} />
        </View>
        <TouchableOpacity
          style={[styles.chip, selectedCategory === 'all' && styles.chipActive]}
          onPress={() => onChangeCategory('all')}
        >
          <Text
            style={[
              styles.chipText,
              selectedCategory === 'all' && styles.chipTextActive,
            ]}
          >
            Tất cả danh mục
          </Text>
        </TouchableOpacity>
        {categories.map((cat) => {
          const isActive = selectedCategory === cat.name;
          return (
            <TouchableOpacity
              key={cat.name}
              style={[styles.chip, isActive && styles.chipActive]}
              onPress={() => onChangeCategory(cat.name)}
            >
              <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                {cat.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    height: 40,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: {
    flex: 1,
    marginLeft: SPACING.sm,
    fontSize: FONT_SIZE.sm,
    color: COLORS.text,
  },
  resetButton: {
    marginLeft: SPACING.sm,
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: 3,
    marginBottom: SPACING.sm,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
  },
  typeButtonActive: {
    backgroundColor: COLORS.primary,
  },
  typeButtonText: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  typeButtonTextActive: {
    color: COLORS.white,
  },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
  },
  rowTag: {
    marginRight: 6,
    width: 18,
    alignItems: 'center',
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 6,
  },
  chipActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  chipTextActive: {
    color: COLORS.primaryDark,
    fontWeight: '700',
  },
  calendarQuickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: '#93C5FD',
    backgroundColor: '#EFF6FF',
  },
  calendarQuickChipText: {
    marginLeft: 4,
    color: COLORS.primaryDark,
    fontWeight: '600',
  },
  customDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 4,
  },
  dateInput: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 6,
    fontSize: FONT_SIZE.xs,
    color: COLORS.text,
  },
  dateSeparator: {
    marginHorizontal: SPACING.sm,
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
  },
});
