import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTransactions } from '../context/TransactionContext';
import { EXPENSE_CATEGORIES } from '../constants/categories';
import { DEFAULT_WALLETS, WALLET_TYPES, getWalletInfo } from '../constants/wallets';
import { COLORS, FONT_SIZE, RADIUS, SHADOW, SPACING } from '../constants/theme';
import { formatCurrency, parseAmountInput } from '../utils/formatters';

const DEFAULT_WALLET_IDS = DEFAULT_WALLETS.map((w) => w.id);

// Màn hình Cài đặt: Hạn mức tháng + Cảnh báo, Quản lý nguồn tiền, Khoản định kỳ hằng tháng, Khôi phục dữ liệu mẫu
export default function SettingsScreen() {
  const {
    wallets,
    walletBalances,
    recurringItems,
    monthlyBudget,
    warningThreshold,
    updateBudgetSettings,
    addWallet,
    deleteWallet,
    addRecurringItem,
    toggleRecurringItem,
    deleteRecurringItem,
    triggerRecurringItemNow,
    resetSeedData,
  } = useTransactions();

  // State cài đặt hạn mức & ngưỡng cảnh báo
  const [budgetInput, setBudgetInput] = useState(String(monthlyBudget));
  const [thresholdInput, setThresholdInput] = useState(String(warningThreshold));

  // State thêm nguồn tiền mới
  const [showWalletForm, setShowWalletForm] = useState(false);
  const [walletName, setWalletName] = useState('');
  const [walletType, setWalletType] = useState('cash');
  const [walletInitialText, setWalletInitialText] = useState('0');

  // State thêm khoản định kỳ hằng tháng
  const [showRecurringForm, setShowRecurringForm] = useState(false);
  const [recTitle, setRecTitle] = useState('');
  const [recAmountText, setRecAmountText] = useState('');
  const [recCategory, setRecCategory] = useState('Nhà ở & Hóa đơn');
  const [recWalletId, setRecWalletId] = useState('bank');
  const [recDayText, setRecDayText] = useState('1');
  const [recNote, setRecNote] = useState('');

  // Đồng bộ lại ô nhập khi dữ liệu trong Context thay đổi (ví dụ sau khi khôi phục mẫu)
  useEffect(() => {
    setBudgetInput(String(monthlyBudget));
    setThresholdInput(String(warningThreshold));
  }, [monthlyBudget, warningThreshold]);

  // Lưu hạn mức chi tiêu tháng và ngưỡng phần trăm cảnh báo xuống AsyncStorage
  const handleSaveBudget = async () => {
    const parsedBudget = parseAmountInput(budgetInput);
    const parsedThreshold = Number(thresholdInput.replace(/[^0-9]/g, ''));

    if (!Number.isFinite(parsedBudget) || parsedBudget <= 0) {
      Alert.alert('Hạn mức không hợp lệ', 'Vui lòng nhập số tiền lớn hơn 0.');
      return;
    }
    if (
      !Number.isFinite(parsedThreshold) ||
      parsedThreshold < 50 ||
      parsedThreshold > 99
    ) {
      Alert.alert(
        'Ngưỡng cảnh báo không hợp lệ',
        'Vui lòng nhập phần trăm cảnh báo từ 50 đến 99.'
      );
      return;
    }

    await updateBudgetSettings(parsedBudget, parsedThreshold);
    Alert.alert(
      'Đã lưu cài đặt',
      `Hạn mức tháng: ${formatCurrency(parsedBudget)} (cảnh báo khi đạt ${parsedThreshold}%).`
    );
  };

  // Thêm một nguồn tiền mới
  const handleAddWallet = async () => {
    const trimmedName = walletName.trim();
    if (!trimmedName) {
      Alert.alert('Thiếu tên nguồn tiền', 'Vui lòng nhập tên nguồn tiền.');
      return;
    }

    const parsedInitial =
      walletInitialText.trim() === '' ? 0 : parseAmountInput(walletInitialText);
    const safeInitial = Number.isFinite(parsedInitial) ? parsedInitial : 0;
    const typeMeta =
      WALLET_TYPES.find((t) => t.type === walletType) || WALLET_TYPES[0];

    await addWallet({
      name: trimmedName,
      type: typeMeta.type,
      icon: typeMeta.icon,
      color: typeMeta.color,
      initialBalance: safeInitial,
    });

    setWalletName('');
    setWalletInitialText('0');
    setShowWalletForm(false);
    Alert.alert('Thành công', `Đã thêm nguồn tiền "${trimmedName}".`);
  };

  // Xóa nguồn tiền do người dùng tự thêm
  const handleDeleteWallet = (wallet) => {
    Alert.alert(
      'Xóa nguồn tiền',
      `Bạn có chắc muốn xóa nguồn tiền "${wallet.name}"?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: () => deleteWallet(wallet.id),
        },
      ]
    );
  };

  // Thêm khoản định kỳ hằng tháng mới (ví dụ: tiền trọ, tiền mạng, tiền gửi xe...)
  const handleAddRecurring = async () => {
    const trimmedTitle = recTitle.trim();
    const parsedAmount = parseAmountInput(recAmountText);
    const parsedDay = Number(recDayText.replace(/[^0-9]/g, ''));

    if (!trimmedTitle) {
      Alert.alert('Thiếu tên khoản định kỳ', 'Vui lòng nhập tên khoản chi.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      Alert.alert('Số tiền không hợp lệ', 'Vui lòng nhập số tiền lớn hơn 0.');
      return;
    }
    if (!Number.isFinite(parsedDay) || parsedDay < 1 || parsedDay > 28) {
      Alert.alert('Ngày không hợp lệ', 'Vui lòng nhập ngày trong tháng từ 1 đến 28.');
      return;
    }

    const { generatedCount } = await addRecurringItem({
      title: trimmedTitle,
      amount: parsedAmount,
      type: 'expense',
      category: recCategory,
      walletId: recWalletId,
      dayOfMonth: parsedDay,
      note: recNote.trim(),
    });

    setRecTitle('');
    setRecAmountText('');
    setRecDayText('1');
    setRecNote('');
    setShowRecurringForm(false);

    Alert.alert(
      'Đã thêm khoản định kỳ',
      generatedCount > 0
        ? `Đã thêm "${trimmedTitle}" và tự động tạo ngay giao dịch cho tháng này.`
        : `Đã lưu "${trimmedTitle}". Ứng dụng sẽ tự tạo vào ngày ${parsedDay} hằng tháng.`
    );
  };

  // Cho phép tạo ngay 1 giao dịch từ khoản định kỳ để kiểm thử hoặc ghi nhận sớm
  const handleTriggerRecurringNow = (item) => {
    Alert.alert(
      'Tạo giao dịch định kỳ',
      `Tạo ngay giao dịch "${item.title}" (${formatCurrency(item.amount)}) cho tháng này?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Tạo ngay',
          onPress: async () => {
            await triggerRecurringItemNow(item);
            Alert.alert(
              'Đã tạo giao dịch',
              `Đã thêm khoản "${item.title}" vào danh sách giao dịch.`
            );
          },
        },
      ]
    );
  };

  // Xóa khoản định kỳ hằng tháng
  const handleDeleteRecurring = (item) => {
    Alert.alert(
      'Xóa khoản định kỳ',
      `Ngừng và xóa khoản định kỳ "${item.title}"?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: () => deleteRecurringItem(item.id),
        },
      ]
    );
  };

  // Khôi phục toàn bộ dữ liệu về 12 giao dịch mẫu ban đầu
  const handleResetSeed = () => {
    Alert.alert(
      'Khôi phục dữ liệu mẫu',
      'Thao tác này sẽ đưa danh sách về đúng 12 giao dịch mẫu, 3 nguồn tiền và 2 khoản định kỳ ban đầu. Bạn có chắc muốn tiếp tục?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Khôi phục',
          style: 'destructive',
          onPress: async () => {
            await resetSeedData();
            Alert.alert('Hoàn tất', 'Đã khôi phục bộ dữ liệu mẫu thành công.');
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.screenTitle}>Cài đặt</Text>

          {/* 1. Hạn mức chi tiêu tháng & Cảnh báo sắp vượt mức */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons
                name="shield-checkmark-outline"
                size={20}
                color={COLORS.primary}
              />
              <Text style={styles.cardTitle}>
                Hạn mức chi tiêu tháng & Cảnh báo
              </Text>
            </View>

            <Text style={styles.fieldLabel}>Hạn mức chi tiêu tháng (VND)</Text>
            <TextInput
              style={styles.input}
              value={budgetInput}
              onChangeText={setBudgetInput}
              keyboardType="numeric"
              placeholder="Ví dụ: 4000000"
              placeholderTextColor={COLORS.textMuted}
            />

            <Text style={styles.fieldLabel}>
              Cảnh báo khi đạt ngưỡng (%) (50% - 99%)
            </Text>
            <TextInput
              style={styles.input}
              value={thresholdInput}
              onChangeText={setThresholdInput}
              keyboardType="numeric"
              maxLength={2}
              placeholder="80"
              placeholderTextColor={COLORS.textMuted}
            />

            <TouchableOpacity
              style={styles.primaryButton}
              activeOpacity={0.85}
              onPress={handleSaveBudget}
            >
              <Text style={styles.primaryButtonText}>Lưu cài đặt hạn mức</Text>
            </TouchableOpacity>
          </View>

          {/* 2. Quản lý nhiều nguồn tiền */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardHeader}>
                <Ionicons
                  name="wallet-outline"
                  size={20}
                  color={COLORS.primary}
                />
                <Text style={styles.cardTitle}>Nguồn tiền ({wallets.length})</Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowWalletForm((prev) => !prev)}
              >
                <Text style={styles.linkText}>
                  {showWalletForm ? 'Đóng' : '+ Thêm nguồn'}
                </Text>
              </TouchableOpacity>
            </View>

            {walletBalances.map((wallet) => {
              const isDefault = DEFAULT_WALLET_IDS.includes(wallet.id);
              return (
                <View key={wallet.id} style={styles.itemRow}>
                  <View
                    style={[
                      styles.smallIconBox,
                      { backgroundColor: `${wallet.color}18` },
                    ]}
                  >
                    <Ionicons
                      name={wallet.icon}
                      size={18}
                      color={wallet.color}
                    />
                  </View>
                  <View style={styles.itemInfo}>
                    <Text
                      style={styles.itemTitle}
                      numberOfLines={1}
                      ellipsizeMode="tail"
                    >
                      {wallet.name}
                    </Text>
                    <Text style={styles.itemSubtitle}>
                      Số dư: {formatCurrency(wallet.balance)}
                    </Text>
                  </View>
                  {!isDefault ? (
                    <TouchableOpacity
                      style={styles.iconActionBtn}
                      onPress={() => handleDeleteWallet(wallet)}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={18}
                        color={COLORS.expense}
                      />
                    </TouchableOpacity>
                  ) : (
                    <Text style={styles.defaultTag}>Mặc định</Text>
                  )}
                </View>
              );
            })}

            {showWalletForm ? (
              <View style={styles.inlineForm}>
                <Text style={styles.fieldLabel}>Tên nguồn tiền mới</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ví dụ: MoMo, Vietcombank..."
                  placeholderTextColor={COLORS.textMuted}
                  value={walletName}
                  onChangeText={setWalletName}
                />

                <Text style={styles.fieldLabel}>Phân loại nguồn tiền</Text>
                <View style={styles.chipsWrap}>
                  {WALLET_TYPES.map((t) => {
                    const active = walletType === t.type;
                    return (
                      <TouchableOpacity
                        key={t.type}
                        style={[styles.chip, active && styles.chipActive]}
                        onPress={() => setWalletType(t.type)}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextActive,
                          ]}
                        >
                          {t.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={styles.fieldLabel}>Số dư ban đầu (VND)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0"
                  placeholderTextColor={COLORS.textMuted}
                  value={walletInitialText}
                  onChangeText={setWalletInitialText}
                  keyboardType="numeric"
                />

                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={handleAddWallet}
                >
                  <Text style={styles.primaryButtonText}>Thêm nguồn tiền</Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </View>

          {/* 3. Tự tạo khoản định kỳ hằng tháng (tiền trọ, mạng...) */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardHeader}>
                <Ionicons
                  name="repeat-outline"
                  size={20}
                  color={COLORS.primary}
                />
                <Text style={styles.cardTitle}>
                  Khoản định kỳ hằng tháng ({recurringItems.length})
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowRecurringForm((prev) => !prev)}
              >
                <Text style={styles.linkText}>
                  {showRecurringForm ? 'Đóng' : '+ Thêm mới'}
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionHint}>
              Tự động sinh giao dịch hằng tháng khi đến ngày đã hẹn (tiền trọ,
              mạng, 4G...).
            </Text>

            {recurringItems.length === 0 ? (
              <Text style={styles.emptyText}>Chưa có khoản định kỳ nào.</Text>
            ) : (
              recurringItems.map((item) => {
                const walletInfo = getWalletInfo(wallets, item.walletId);
                return (
                  <View key={item.id} style={styles.recurringRow}>
                    <View style={styles.recurringTop}>
                      <View style={styles.itemInfo}>
                        <Text
                          style={styles.itemTitle}
                          numberOfLines={1}
                          ellipsizeMode="tail"
                        >
                          {item.title}
                        </Text>
                        <Text
                          style={styles.itemSubtitle}
                          numberOfLines={1}
                          ellipsizeMode="tail"
                        >
                          {formatCurrency(item.amount)} • Ngày {item.dayOfMonth}{' '}
                          hằng tháng • {walletInfo.name}
                        </Text>
                      </View>
                      <Switch
                        value={Boolean(item.active)}
                        onValueChange={() => toggleRecurringItem(item.id)}
                        trackColor={{
                          false: COLORS.border,
                          true: COLORS.primaryLight,
                        }}
                        thumbColor={
                          item.active ? COLORS.primary : COLORS.textMuted
                        }
                      />
                    </View>

                    <View style={styles.recurringActions}>
                      <TouchableOpacity
                        style={styles.smallActionBtn}
                        onPress={() => handleTriggerRecurringNow(item)}
                      >
                        <Ionicons
                          name="flash-outline"
                          size={14}
                          color={COLORS.primary}
                        />
                        <Text style={styles.smallActionText}>
                          Tạo tháng này
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.smallActionBtn, styles.smallDeleteBtn]}
                        onPress={() => handleDeleteRecurring(item)}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={14}
                          color={COLORS.expense}
                        />
                        <Text
                          style={[
                            styles.smallActionText,
                            { color: COLORS.expense },
                          ]}
                        >
                          Xóa
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })
            )}

            {showRecurringForm ? (
              <View style={styles.inlineForm}>
                <Text style={styles.fieldLabel}>Tên khoản định kỳ *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ví dụ: Tiền trọ, Tiền mạng WiFi..."
                  placeholderTextColor={COLORS.textMuted}
                  value={recTitle}
                  onChangeText={setRecTitle}
                />

                <Text style={styles.fieldLabel}>Số tiền (VND) *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ví dụ: 2200000"
                  placeholderTextColor={COLORS.textMuted}
                  value={recAmountText}
                  onChangeText={setRecAmountText}
                  keyboardType="numeric"
                />

                <Text style={styles.fieldLabel}>
                  Ngày tự tạo trong tháng (1 - 28) *
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="1"
                  placeholderTextColor={COLORS.textMuted}
                  value={recDayText}
                  onChangeText={setRecDayText}
                  keyboardType="numeric"
                  maxLength={2}
                />

                <Text style={styles.fieldLabel}>Nguồn tiền thanh toán</Text>
                <View style={styles.chipsWrap}>
                  {wallets.map((w) => {
                    const active = recWalletId === w.id;
                    return (
                      <TouchableOpacity
                        key={w.id}
                        style={[styles.chip, active && styles.chipActive]}
                        onPress={() => setRecWalletId(w.id)}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextActive,
                          ]}
                        >
                          {w.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={styles.fieldLabel}>Danh mục</Text>
                <View style={styles.chipsWrap}>
                  {EXPENSE_CATEGORIES.map((cat) => {
                    const active = recCategory === cat.name;
                    return (
                      <TouchableOpacity
                        key={cat.name}
                        style={[styles.chip, active && styles.chipActive]}
                        onPress={() => setRecCategory(cat.name)}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextActive,
                          ]}
                        >
                          {cat.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={styles.fieldLabel}>Ghi chú</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ghi chú thêm (không bắt buộc)"
                  placeholderTextColor={COLORS.textMuted}
                  value={recNote}
                  onChangeText={setRecNote}
                />

                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={handleAddRecurring}
                >
                  <Text style={styles.primaryButtonText}>
                    Lưu khoản định kỳ
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </View>

          {/* 4. Dữ liệu & Khôi phục dữ liệu mẫu */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons
                name="refresh-circle-outline"
                size={20}
                color={COLORS.expense}
              />
              <Text style={styles.cardTitle}>Dữ liệu ứng dụng</Text>
            </View>
            <Text style={styles.sectionHint}>
              Khôi phục lại đúng 12 giao dịch mẫu, 3 nguồn tiền và 2 khoản định
              kỳ ban đầu để kiểm thử hoặc trình bày demo.
            </Text>
            <TouchableOpacity
              style={styles.dangerButton}
              activeOpacity={0.85}
              onPress={handleResetSeed}
            >
              <Ionicons
                name="refresh-outline"
                size={18}
                color={COLORS.expense}
              />
              <Text style={styles.dangerButtonText}>Khôi phục dữ liệu mẫu</Text>
            </TouchableOpacity>
          </View>

          {/* 5. Thông tin đồ án */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons
                name="information-circle-outline"
                size={20}
                color={COLORS.primary}
              />
              <Text style={styles.cardTitle}>Thông tin ứng dụng</Text>
            </View>
            <View style={styles.aboutRow}>
              <Text style={styles.aboutLabel}>Tên ứng dụng</Text>
              <Text style={styles.aboutValue}>Quản Lý Chi Tiêu Cá Nhân</Text>
            </View>
            <View style={styles.aboutRow}>
              <Text style={styles.aboutLabel}>Phiên bản</Text>
              <Text style={styles.aboutValue}>1.0.0</Text>
            </View>
            <View style={styles.aboutRow}>
              <Text style={styles.aboutLabel}>Công nghệ</Text>
              <Text style={styles.aboutValue}>
                React Native (Expo), AsyncStorage, React Navigation, Expo Image
                Picker
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: 36,
  },
  screenTitle: {
    fontSize: FONT_SIZE.xl,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.card,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  cardTitle: {
    marginLeft: 8,
    fontSize: FONT_SIZE.md,
    fontWeight: '700',
    color: COLORS.text,
  },
  linkText: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    color: COLORS.primary,
  },
  sectionHint: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
    lineHeight: 18,
    marginBottom: SPACING.sm,
  },
  fieldLabel: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
    marginBottom: 5,
  },
  input: {
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    fontSize: FONT_SIZE.sm,
    color: COLORS.text,
  },
  primaryButton: {
    marginTop: SPACING.md,
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: COLORS.white,
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
  },
  dangerButton: {
    marginTop: SPACING.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.expenseLight,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    paddingVertical: 12,
    borderRadius: RADIUS.md,
  },
  dangerButtonText: {
    marginLeft: 6,
    color: COLORS.expense,
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  smallIconBox: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
  },
  itemInfo: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  itemTitle: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    color: COLORS.text,
  },
  itemSubtitle: {
    marginTop: 2,
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
  },
  defaultTag: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
    backgroundColor: COLORS.background,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  iconActionBtn: {
    padding: 6,
  },
  inlineForm: {
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: COLORS.white,
  },
  recurringRow: {
    paddingVertical: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  recurringTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  recurringActions: {
    flexDirection: 'row',
    marginTop: SPACING.sm,
    gap: SPACING.sm,
  },
  smallActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.primaryLight,
  },
  smallDeleteBtn: {
    backgroundColor: COLORS.expenseLight,
  },
  smallActionText: {
    marginLeft: 4,
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
    color: COLORS.primaryDark,
  },
  emptyText: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
    textAlign: 'center',
    paddingVertical: SPACING.sm,
  },
  aboutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: SPACING.md,
  },
  aboutLabel: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
  },
  aboutValue: {
    flex: 1,
    textAlign: 'right',
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
    color: COLORS.text,
  },
});
