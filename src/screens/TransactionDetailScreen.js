import React from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTransactions } from '../context/TransactionContext';
import EmptyState from '../components/EmptyState';
import { getCategoryInfo } from '../constants/categories';
import { getWalletInfo } from '../constants/wallets';
import { COLORS, FONT_SIZE, RADIUS, SHADOW, SPACING } from '../constants/theme';
import { formatDateDisplay, formatSignedCurrency } from '../utils/formatters';

// Màn hình Xem chi tiết giao dịch: tra cứu mới nhất từ Context bằng transactionId, hiển thị ảnh hóa đơn và Sửa/Xóa
export default function TransactionDetailScreen({ navigation, route }) {
  const { transactionId } = route.params || {};
  const { transactions, wallets, deleteTransaction } = useTransactions();

  // Tra cứu giao dịch mới nhất trong Context để tự động cập nhật ngay khi bấm Sửa rồi quay lại
  const transaction = transactions.find((item) => item.id === transactionId);

  if (!transaction) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <EmptyState
          icon="alert-circle-outline"
          title="Không tìm thấy giao dịch"
          subtitle="Giao dịch này có thể đã bị xóa trước đó."
          actionLabel="Quay lại"
          onActionPress={() => navigation.goBack()}
        />
      </SafeAreaView>
    );
  }

  const isIncome = transaction.type === 'income';
  const categoryInfo = getCategoryInfo(transaction.category);
  const walletInfo = getWalletInfo(wallets, transaction.walletId);

  // Mở hộp thoại xác nhận trước khi xóa giao dịch
  const handleDelete = () => {
    Alert.alert(
      'Xác nhận xóa',
      `Bạn có chắc chắn muốn xóa giao dịch "${transaction.title}" không?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            await deleteTransaction(transaction.id);
            navigation.goBack();
          },
        },
      ]
    );
  };

  // Chuyển sang màn hình Form ở chế độ chỉnh sửa
  const handleEdit = () => {
    navigation.navigate('TransactionForm', {
      mode: 'edit',
      transaction,
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Thẻ nổi bật hiển thị Số tiền và Tiêu đề */}
        <View style={styles.heroCard}>
          <View
            style={[
              styles.typeBadge,
              {
                backgroundColor: isIncome
                  ? COLORS.incomeLight
                  : COLORS.expenseLight,
              },
            ]}
          >
            <Text
              style={[
                styles.typeBadgeText,
                { color: isIncome ? COLORS.income : COLORS.expense },
              ]}
            >
              {isIncome ? 'Thu nhập' : 'Chi tiêu'}
            </Text>
          </View>

          <Text
            style={[
              styles.amount,
              { color: isIncome ? COLORS.income : COLORS.expense },
            ]}
          >
            {formatSignedCurrency(transaction.amount, transaction.type)}
          </Text>

          <Text style={styles.title}>{transaction.title}</Text>

          {transaction.isRecurring ? (
            <View style={styles.recurringTag}>
              <Ionicons
                name="repeat-outline"
                size={14}
                color={COLORS.primary}
              />
              <Text style={styles.recurringTagText}>
                Khoản định kỳ hằng tháng
              </Text>
            </View>
          ) : null}
        </View>

        {/* Bảng thông tin chi tiết */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Danh mục</Text>
            <View style={styles.infoValueBadge}>
              <Ionicons
                name={categoryInfo.icon}
                size={16}
                color={categoryInfo.color}
              />
              <Text style={styles.infoValueText}>{transaction.category}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Nguồn tiền</Text>
            <View style={styles.infoValueBadge}>
              <Ionicons
                name={walletInfo.icon}
                size={16}
                color={walletInfo.color}
              />
              <Text style={styles.infoValueText}>{walletInfo.name}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Ngày giao dịch</Text>
            <Text style={styles.infoValue}>
              {formatDateDisplay(transaction.date)}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.noteBlock}>
            <Text style={styles.infoLabel}>Ghi chú</Text>
            <Text style={styles.noteText}>
              {transaction.note && transaction.note.trim().length > 0
                ? transaction.note
                : 'Không có ghi chú'}
            </Text>
          </View>
        </View>

        {/* Ảnh hóa đơn đính kèm (nếu có) */}
        <View style={styles.infoCard}>
          <Text style={styles.receiptTitle}>Ảnh hóa đơn đính kèm</Text>
          {transaction.receiptUri ? (
            <Image
              source={{ uri: transaction.receiptUri }}
              style={styles.receiptImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.noReceiptBox}>
              <Ionicons
                name="image-outline"
                size={28}
                color={COLORS.textMuted}
              />
              <Text style={styles.noReceiptText}>
                Chưa có ảnh hóa đơn đính kèm
              </Text>
            </View>
          )}
        </View>

        {/* Hai nút hành động Sửa và Xóa */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.actionButton, styles.editButton]}
            activeOpacity={0.85}
            onPress={handleEdit}
          >
            <Ionicons name="create-outline" size={18} color={COLORS.white} />
            <Text style={styles.editButtonText}>Sửa</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.deleteButton]}
            activeOpacity={0.85}
            onPress={handleDelete}
          >
            <Ionicons name="trash-outline" size={18} color={COLORS.expense} />
            <Text style={styles.deleteButtonText}>Xóa</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: 32,
  },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.card,
  },
  typeBadge: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    marginBottom: SPACING.sm,
  },
  typeBadgeText: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '700',
  },
  amount: {
    fontSize: 30,
    fontWeight: '800',
    marginVertical: 4,
  },
  title: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
    marginTop: 4,
  },
  recurringTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    marginTop: SPACING.sm,
  },
  recurringTagText: {
    marginLeft: 4,
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
    color: COLORS.primaryDark,
  },
  infoCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginTop: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.card,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  infoLabel: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    color: COLORS.text,
  },
  infoValueBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoValueText: {
    marginLeft: 6,
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    color: COLORS.text,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: SPACING.sm,
  },
  noteBlock: {
    paddingTop: 4,
  },
  noteText: {
    marginTop: 6,
    fontSize: FONT_SIZE.sm,
    color: COLORS.text,
    lineHeight: 20,
  },
  receiptTitle: {
    fontSize: FONT_SIZE.md,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  receiptImage: {
    width: '100%',
    height: 240,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
  },
  noReceiptBox: {
    height: 100,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  noReceiptText: {
    marginTop: 6,
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
  },
  actionsRow: {
    flexDirection: 'row',
    marginTop: SPACING.lg,
    gap: SPACING.md,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: RADIUS.md,
  },
  editButton: {
    backgroundColor: COLORS.primary,
  },
  editButtonText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: FONT_SIZE.md,
    marginLeft: 6,
  },
  deleteButton: {
    backgroundColor: COLORS.expenseLight,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  deleteButtonText: {
    color: COLORS.expense,
    fontWeight: '700',
    fontSize: FONT_SIZE.md,
    marginLeft: 6,
  },
});
