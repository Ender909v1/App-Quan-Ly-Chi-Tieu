import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT_SIZE, RADIUS, SHADOW, SPACING } from '../constants/theme';
import { showAlert, showConfirm } from '../utils/alerts';
import {
  formatCurrency,
  formatMonthLabel,
  getMonthKey,
} from '../utils/formatters';

const MONTH_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

// Hộp thoại lịch tháng/năm giúp chuyển nhanh đến bất kỳ tháng nào và xóa 1 hoặc nhiều tháng không mong muốn
export default function MonthYearPickerModal({
  visible,
  onClose,
  selectedMonth,
  isAllTime = false,
  onSelectMonth,
  onSelectAllTime,
  transactions,
  onDeleteMonths,
}) {
  const currentMonthKey = getMonthKey();
  const currentYear = Number(currentMonthKey.split('-')[0]);
  const initialYear = selectedMonth
    ? Number(selectedMonth.split('-')[0]) || currentYear
    : currentYear;

  const [viewingYear, setViewingYear] = useState(initialYear);
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [checkedMonths, setCheckedMonths] = useState([]);

  // Đồng bộ lại năm hiển thị và đặt lại chế độ chọn xóa mỗi khi mở hộp thoại
  useEffect(() => {
    if (visible) {
      const targetYear = selectedMonth
        ? Number(selectedMonth.split('-')[0]) || currentYear
        : currentYear;
      setViewingYear(targetYear);
      setMultiSelectMode(false);
      setCheckedMonths([]);
    }
  }, [visible, selectedMonth, currentYear]);

  // Gom nhóm toàn bộ giao dịch theo từng khóa YYYY-MM để hiển thị nhanh số lượng và tổng Thu/Chi
  const { monthSummaryMap, activeMonthsList, availableYears } = useMemo(() => {
    const map = {};
    const yearSet = new Set([currentYear, viewingYear]);

    transactions.forEach((tx) => {
      const key = getMonthKey(tx.date);
      if (!key) return;
      const year = Number(key.split('-')[0]);
      if (Number.isFinite(year)) yearSet.add(year);

      if (!map[key]) {
        map[key] = {
          monthKey: key,
          count: 0,
          income: 0,
          expense: 0,
        };
      }
      map[key].count += 1;
      const amount = Number(tx.amount) || 0;
      if (tx.type === 'income') map[key].income += amount;
      else map[key].expense += amount;
    });

    const list = Object.values(map).sort((a, b) =>
      b.monthKey.localeCompare(a.monthKey)
    );
    const years = Array.from(yearSet).sort((a, b) => b - a);

    return {
      monthSummaryMap: map,
      activeMonthsList: list,
      availableYears: years,
    };
  }, [transactions, currentYear, viewingYear]);

  // Bật/tắt chọn một tháng khi ở chế độ xóa nhiều tháng
  const toggleCheckMonth = (monthKey) => {
    setCheckedMonths((prev) =>
      prev.includes(monthKey)
        ? prev.filter((k) => k !== monthKey)
        : [...prev, monthKey]
    );
  };

  // Chọn hoặc bỏ chọn toàn bộ các tháng đang có dữ liệu
  const handleToggleSelectAll = () => {
    if (checkedMonths.length === activeMonthsList.length) {
      setCheckedMonths([]);
    } else {
      setCheckedMonths(activeMonthsList.map((m) => m.monthKey));
    }
  };

  // Xóa toàn bộ giao dịch của một tháng cụ thể sau khi người dùng xác nhận
  const handleDeleteSingleMonth = (item) => {
    showConfirm(
      'Xóa dữ liệu tháng',
      `Xóa toàn bộ ${item.count} giao dịch trong ${formatMonthLabel(item.monthKey)}? Thao tác này không thể hoàn tác.`,
      async () => {
        await onDeleteMonths([item.monthKey]);
        setCheckedMonths((prev) => prev.filter((k) => k !== item.monthKey));
      },
      'Xóa tháng này',
      true
    );
  };

  // Xóa đồng loạt nhiều tháng đã đánh dấu (khi lỡ thêm quá nhiều tháng)
  const handleDeleteCheckedMonths = () => {
    if (checkedMonths.length === 0) {
      showAlert('Chưa chọn tháng', 'Vui lòng chọn ít nhất 1 tháng để xóa.');
      return;
    }

    const totalTx = checkedMonths.reduce(
      (sum, key) => sum + (monthSummaryMap[key]?.count || 0),
      0
    );

    showConfirm(
      'Xóa nhiều tháng đã chọn',
      `Xóa toàn bộ ${totalTx} giao dịch thuộc ${checkedMonths.length} tháng đã chọn? Thao tác này không thể hoàn tác.`,
      async () => {
        const targets = [...checkedMonths];
        await onDeleteMonths(targets);
        setCheckedMonths([]);
        setMultiSelectMode(false);
      },
      `Xóa ${checkedMonths.length} tháng`,
      true
    );
  };

  // Chọn nhanh một tháng trên lịch hoặc danh sách và đóng hộp thoại
  const handlePickMonth = (monthKey) => {
    if (onSelectMonth) {
      onSelectMonth(monthKey);
    }
    onClose();
  };

  const checkedTotalTransactions = checkedMonths.reduce(
    (sum, key) => sum + (monthSummaryMap[key]?.count || 0),
    0
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          {/* Thanh tiêu đề hộp thoại */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Ionicons
                name="calendar-outline"
                size={20}
                color={COLORS.primary}
              />
              <Text style={styles.headerTitle}>Lịch Tháng / Năm</Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Ionicons name="close" size={22} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Thanh nút truy cập nhanh: Tháng hiện tại & Tất cả thời gian */}
          <View style={styles.quickBar}>
            <TouchableOpacity
              style={styles.quickBtn}
              onPress={() => handlePickMonth(currentMonthKey)}
            >
              <Ionicons
                name="today-outline"
                size={15}
                color={COLORS.primary}
              />
              <Text style={styles.quickBtnText}>
                Tháng này ({formatMonthLabel(currentMonthKey)})
              </Text>
            </TouchableOpacity>

            {onSelectAllTime ? (
              <TouchableOpacity
                style={[
                  styles.quickBtn,
                  isAllTime && styles.quickBtnActive,
                ]}
                onPress={() => {
                  onSelectAllTime();
                  onClose();
                }}
              >
                <Text
                  style={[
                    styles.quickBtnText,
                    isAllTime && styles.quickBtnTextActive,
                  ]}
                >
                  Tất cả
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Bộ chọn năm nhanh + Lưới lịch 12 tháng */}
            <View style={styles.sectionBox}>
              <View style={styles.yearRow}>
                <TouchableOpacity
                  style={styles.yearArrowBtn}
                  onPress={() => setViewingYear((y) => y - 1)}
                >
                  <Ionicons
                    name="chevron-back"
                    size={18}
                    color={COLORS.text}
                  />
                </TouchableOpacity>

                <Text style={styles.yearTitle}>Năm {viewingYear}</Text>

                <TouchableOpacity
                  style={styles.yearArrowBtn}
                  onPress={() => setViewingYear((y) => y + 1)}
                >
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={COLORS.text}
                  />
                </TouchableOpacity>
              </View>

              {/* Chip chọn nhanh các năm đang có dữ liệu */}
              {availableYears.length > 1 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.yearChipsRow}
                >
                  {availableYears.map((yr) => {
                    const active = yr === viewingYear;
                    return (
                      <TouchableOpacity
                        key={yr}
                        style={[
                          styles.yearChip,
                          active && styles.yearChipActive,
                        ]}
                        onPress={() => setViewingYear(yr)}
                      >
                        <Text
                          style={[
                            styles.yearChipText,
                            active && styles.yearChipTextActive,
                          ]}
                        >
                          {yr}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              ) : null}

              {/* Lưới 12 tháng trong năm */}
              <View style={styles.monthGrid}>
                {MONTH_NUMBERS.map((m) => {
                  const key = `${viewingYear}-${String(m).padStart(2, '0')}`;
                  const info = monthSummaryMap[key];
                  const isSelected = !isAllTime && selectedMonth === key;
                  const isCurrent = key === currentMonthKey;

                  return (
                    <TouchableOpacity
                      key={key}
                      style={[
                        styles.monthCell,
                        info && styles.monthCellHasData,
                        isSelected && styles.monthCellSelected,
                      ]}
                      activeOpacity={0.75}
                      onPress={() => handlePickMonth(key)}
                    >
                      <Text
                        style={[
                          styles.monthCellTitle,
                          isSelected && styles.monthCellTitleSelected,
                        ]}
                      >
                        Tháng {m}
                      </Text>
                      <Text
                        style={[
                          styles.monthCellSub,
                          isSelected && styles.monthCellSubSelected,
                        ]}
                        numberOfLines={1}
                      >
                        {info
                          ? `${info.count} GD`
                          : isCurrent
                            ? 'Hiện tại'
                            : 'Trống'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Danh sách các tháng đang có dữ liệu để nhảy nhanh hoặc xóa tháng thừa */}
            <View style={styles.sectionBox}>
              <View style={styles.listHeaderRow}>
                <Text style={styles.sectionTitle}>
                  Tháng có dữ liệu ({activeMonthsList.length})
                </Text>

                {activeMonthsList.length > 0 ? (
                  <TouchableOpacity
                    style={[
                      styles.multiBtn,
                      multiSelectMode && styles.multiBtnActive,
                    ]}
                    onPress={() => {
                      setMultiSelectMode((prev) => !prev);
                      setCheckedMonths([]);
                    }}
                  >
                    <Ionicons
                      name={
                        multiSelectMode
                          ? 'close-circle-outline'
                          : 'checkbox-outline'
                      }
                      size={14}
                      color={
                        multiSelectMode ? COLORS.expense : COLORS.primaryDark
                      }
                    />
                    <Text
                      style={[
                        styles.multiBtnText,
                        multiSelectMode && { color: COLORS.expense },
                      ]}
                    >
                      {multiSelectMode ? 'Hủy chọn' : 'Chọn xóa nhiều'}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>

              {multiSelectMode && activeMonthsList.length > 0 ? (
                <View style={styles.selectAllRow}>
                  <TouchableOpacity
                    style={styles.selectAllBtn}
                    onPress={handleToggleSelectAll}
                  >
                    <Ionicons
                      name={
                        checkedMonths.length === activeMonthsList.length
                          ? 'checkbox'
                          : 'square-outline'
                      }
                      size={18}
                      color={COLORS.primary}
                    />
                    <Text style={styles.selectAllText}>
                      {checkedMonths.length === activeMonthsList.length
                        ? 'Bỏ chọn tất cả'
                        : 'Chọn tất cả các tháng'}
                    </Text>
                  </TouchableOpacity>
                  <Text style={styles.checkedCountText}>
                    Đã chọn {checkedMonths.length}
                  </Text>
                </View>
              ) : null}

              {activeMonthsList.length === 0 ? (
                <Text style={styles.emptyText}>
                  Chưa có giao dịch ở tháng nào.
                </Text>
              ) : (
                activeMonthsList.map((item) => {
                  const isSelected = !isAllTime && selectedMonth === item.monthKey;
                  const isChecked = checkedMonths.includes(item.monthKey);

                  return (
                    <View
                      key={item.monthKey}
                      style={[
                        styles.monthListRow,
                        isSelected && styles.monthListRowActive,
                      ]}
                    >
                      <TouchableOpacity
                        style={styles.monthListMain}
                        activeOpacity={0.75}
                        onPress={() => {
                          if (multiSelectMode) {
                            toggleCheckMonth(item.monthKey);
                          } else {
                            handlePickMonth(item.monthKey);
                          }
                        }}
                      >
                        {multiSelectMode ? (
                          <Ionicons
                            name={isChecked ? 'checkbox' : 'square-outline'}
                            size={20}
                            color={
                              isChecked ? COLORS.primary : COLORS.textMuted
                            }
                            style={{ marginRight: 10 }}
                          />
                        ) : null}

                        <View style={styles.monthListInfo}>
                          <View style={styles.monthListTopLine}>
                            <Text
                              style={[
                                styles.monthListTitle,
                                isSelected && { color: COLORS.primaryDark },
                              ]}
                              numberOfLines={1}
                            >
                              {formatMonthLabel(item.monthKey)}
                            </Text>
                            <Text style={styles.countBadge}>
                              {item.count} GD
                            </Text>
                          </View>

                          <Text
                            style={styles.monthListStats}
                            numberOfLines={1}
                            ellipsizeMode="tail"
                          >
                            Thu: +{formatCurrency(item.income)} • Chi: -
                            {formatCurrency(item.expense)}
                          </Text>
                        </View>
                      </TouchableOpacity>

                      {!multiSelectMode ? (
                        <TouchableOpacity
                          style={styles.deleteMonthBtn}
                          onPress={() => handleDeleteSingleMonth(item)}
                        >
                          <Ionicons
                            name="trash-outline"
                            size={17}
                            color={COLORS.expense}
                          />
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  );
                })
              )}
            </View>
          </ScrollView>

          {/* Thanh xác nhận xóa nhiều tháng khi đang ở chế độ chọn nhiều */}
          {multiSelectMode ? (
            <View style={styles.footerBar}>
              <TouchableOpacity
                style={[
                  styles.bulkDeleteBtn,
                  checkedMonths.length === 0 && styles.bulkDeleteBtnDisabled,
                ]}
                disabled={checkedMonths.length === 0}
                onPress={handleDeleteCheckedMonths}
              >
                <Ionicons name="trash-outline" size={18} color={COLORS.white} />
                <Text style={styles.bulkDeleteBtnText}>
                  Xóa {checkedMonths.length} tháng ({checkedTotalTransactions}{' '}
                  giao dịch)
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    maxHeight: Platform.OS === 'web' ? '88%' : '85%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    ...SHADOW.card,
    elevation: 6,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    marginLeft: 8,
    fontSize: FONT_SIZE.lg,
    fontWeight: '800',
    color: COLORS.text,
  },
  closeBtn: {
    padding: 4,
  },
  quickBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.surfaceMuted,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 8,
  },
  quickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  quickBtnActive: {
    backgroundColor: COLORS.primary,
  },
  quickBtnText: {
    marginLeft: 4,
    fontSize: FONT_SIZE.xs,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  quickBtnTextActive: {
    color: COLORS.white,
  },
  scrollArea: {
    flexGrow: 0,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xl,
  },
  sectionBox: {
    marginBottom: SPACING.lg,
  },
  yearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  yearArrowBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  yearTitle: {
    fontSize: FONT_SIZE.md,
    fontWeight: '800',
    color: COLORS.text,
  },
  yearChipsRow: {
    paddingBottom: SPACING.sm,
    gap: 6,
  },
  yearChip: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 6,
  },
  yearChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  yearChipText: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  yearChipTextActive: {
    color: COLORS.white,
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  monthCell: {
    width: '31%',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  monthCellHasData: {
    backgroundColor: '#EFF6FF',
    borderColor: '#93C5FD',
  },
  monthCellSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  monthCellTitle: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '700',
    color: COLORS.text,
  },
  monthCellTitleSelected: {
    color: COLORS.white,
  },
  monthCellSub: {
    marginTop: 2,
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  monthCellSubSelected: {
    color: '#DBEAFE',
  },
  listHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    fontSize: FONT_SIZE.md,
    fontWeight: '700',
    color: COLORS.text,
  },
  multiBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  multiBtnActive: {
    backgroundColor: COLORS.expenseLight,
  },
  multiBtnText: {
    marginLeft: 4,
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  selectAllRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
    paddingVertical: 4,
  },
  selectAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectAllText: {
    marginLeft: 6,
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
    color: COLORS.text,
  },
  checkedCountText: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '700',
    color: COLORS.primary,
  },
  emptyText: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
    textAlign: 'center',
    paddingVertical: SPACING.md,
  },
  monthListRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    marginBottom: SPACING.sm,
  },
  monthListRowActive: {
    borderColor: COLORS.primary,
    backgroundColor: '#EFF6FF',
  },
  monthListMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  monthListInfo: {
    flex: 1,
  },
  monthListTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthListTitle: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    color: COLORS.text,
  },
  countBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primaryDark,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  monthListStats: {
    marginTop: 3,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  deleteMonthBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.expenseLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerBar: {
    padding: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  bulkDeleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.expense,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
  },
  bulkDeleteBtnDisabled: {
    opacity: 0.45,
  },
  bulkDeleteBtnText: {
    marginLeft: 6,
    color: COLORS.white,
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
  },
});
