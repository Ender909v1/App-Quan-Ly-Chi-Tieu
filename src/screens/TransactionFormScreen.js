import React, { useLayoutEffect, useRef, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useTransactions } from '../context/TransactionContext';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  getCategoriesByType,
} from '../constants/categories';
import { COLORS, FONT_SIZE, RADIUS, SPACING } from '../constants/theme';
import { showAlert } from '../utils/alerts';
import {
  buildDateFromParts,
  formatCurrency,
  formatDateDisplay,
  getMonthKey,
  getTodayDateString,
  isFutureDateString,
  isValidDateString,
  parseAmountInput,
  splitDateParts,
} from '../utils/formatters';

// Màn hình Thêm mới / Chỉnh sửa giao dịch có tích hợp chọn nguồn tiền và chụp/chọn ảnh hóa đơn
export default function TransactionFormScreen({ navigation, route }) {
  const { mode = 'create', transaction = null } = route.params || {};
  const isEdit = mode === 'edit' && Boolean(transaction);

  const {
    transactions,
    wallets,
    monthlyBudget,
    warningThreshold,
    addTransaction,
    updateTransaction,
  } = useTransactions();

  const [type, setType] = useState(transaction?.type || 'expense');
  const [title, setTitle] = useState(transaction?.title || '');
  const [amountText, setAmountText] = useState(
    transaction?.amount ? String(transaction.amount) : ''
  );
  const [category, setCategory] = useState(
    transaction?.category || EXPENSE_CATEGORIES[0].name
  );
  const [walletId, setWalletId] = useState(
    transaction?.walletId || (wallets[0]?.id || 'cash')
  );
  const initialDateParts = splitDateParts(
    transaction?.date || getTodayDateString()
  );
  const [dayText, setDayText] = useState(initialDateParts.day);
  const [monthText, setMonthText] = useState(initialDateParts.month);
  const [yearText, setYearText] = useState(initialDateParts.year);
  const [note, setNote] = useState(transaction?.note || '');
  const [receiptUri, setReceiptUri] = useState(transaction?.receiptUri || null);
  const [isSaving, setIsSaving] = useState(false);

  const monthInputRef = useRef(null);
  const yearInputRef = useRef(null);

  // Điền nhanh ngày hiện tại vào 3 ô Ngày / Tháng / Năm
  const handleFillToday = () => {
    const todayParts = splitDateParts(getTodayDateString());
    setDayText(todayParts.day);
    setMonthText(todayParts.month);
    setYearText(todayParts.year);
  };

  // Xử lý nhập ô Ngày: chỉ giữ chữ số và tự chuyển sang ô Tháng khi nhập đủ 2 số
  const handleChangeDay = (value) => {
    const digits = value.replace(/[^0-9]/g, '').slice(0, 2);
    setDayText(digits);
    if (digits.length === 2) {
      monthInputRef.current?.focus();
    }
  };

  // Xử lý nhập ô Tháng: chỉ giữ chữ số và tự chuyển sang ô Năm khi nhập đủ 2 số
  const handleChangeMonth = (value) => {
    const digits = value.replace(/[^0-9]/g, '').slice(0, 2);
    setMonthText(digits);
    if (digits.length === 2) {
      yearInputRef.current?.focus();
    }
  };

  // Xử lý nhập ô Năm: chỉ giữ tối đa 4 chữ số
  const handleChangeYear = (value) => {
    const digits = value.replace(/[^0-9]/g, '').slice(0, 4);
    setYearText(digits);
  };

  // Đặt tiêu đề thanh điều hướng động theo chế độ Thêm mới hay Chỉnh sửa
  useLayoutEffect(() => {
    navigation.setOptions({
      title: isEdit ? 'Chỉnh sửa giao dịch' : 'Thêm giao dịch mới',
    });
  }, [navigation, isEdit]);

  const availableCategories = getCategoriesByType(type);
  const parsedPreviewAmount = parseAmountInput(amountText);

  // Đổi loại Thu/Chi và tự động cập nhật danh mục hợp lệ tương ứng
  const handleSelectType = (nextType) => {
    setType(nextType);
    const list =
      nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    const stillValid = list.some((c) => c.name === category);
    if (!stillValid) {
      setCategory(list[0].name);
    }
  };

  // Xin quyền Camera và chụp ảnh hóa đơn bằng expo-image-picker
  const handleTakePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        showAlert(
          'Chưa cấp quyền Camera',
          'Bạn đã từ chối quyền Camera. Vui lòng bật quyền Camera trong Cài đặt của điện thoại để chụp ảnh hóa đơn.'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.7,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setReceiptUri(result.assets[0].uri);
      }
    } catch (error) {
      showAlert(
        'Không thể mở Camera',
        'Thiết bị hiện tại không hỗ trợ Camera hoặc đang gặp sự cố. Bạn có thể chọn ảnh từ thư viện.'
      );
    }
  };

  // Xin quyền Thư viện ảnh và chọn ảnh hóa đơn bằng expo-image-picker
  const handlePickImage = async () => {
    try {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        showAlert(
          'Chưa cấp quyền Thư viện ảnh',
          'Bạn đã từ chối quyền Thư viện ảnh. Vui lòng bật quyền trong Cài đặt để chọn ảnh hóa đơn.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.7,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setReceiptUri(result.assets[0].uri);
      }
    } catch (error) {
      showAlert('Lỗi chọn ảnh', 'Không thể mở thư viện ảnh trên thiết bị.');
    }
  };

  // Kiểm tra cảnh báo hạn mức sau khi lưu một khoản chi tiêu trong tháng hiện tại
  const checkBudgetWarningMessage = (savedAmount, savedDate, savedType) => {
    if (savedType !== 'expense' || monthlyBudget <= 0) return null;
    const targetMonth = getMonthKey(savedDate);
    if (targetMonth !== getMonthKey()) return null;

    const existingMonthlyExpense = transactions
      .filter(
        (tx) =>
          tx.type === 'expense' &&
          getMonthKey(tx.date) === targetMonth &&
          (!isEdit || tx.id !== transaction.id)
      )
      .reduce((acc, tx) => acc + (Number(tx.amount) || 0), 0);

    const projectedExpense = existingMonthlyExpense + savedAmount;
    const ratio = (projectedExpense / monthlyBudget) * 100;

    if (ratio >= 100) {
      return `Tổng chi tháng này đã đạt ${formatCurrency(projectedExpense)} (${Math.round(ratio)}% hạn mức ${formatCurrency(monthlyBudget)}). Bạn đã vượt hạn mức chi tiêu tháng!`;
    }
    if (ratio >= warningThreshold) {
      return `Tổng chi tháng này đã đạt ${formatCurrency(projectedExpense)} (${Math.round(ratio)}% hạn mức). Bạn sắp vượt hạn mức chi tiêu tháng!`;
    }
    return null;
  };

  // Kiểm tra dữ liệu hợp lệ và lưu giao dịch vào TransactionContext + AsyncStorage
  const handleSave = async () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      showAlert('Thiếu thông tin', 'Vui lòng nhập tiêu đề giao dịch.');
      return;
    }

    const numericAmount = parseAmountInput(amountText);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      showAlert('Số tiền không hợp lệ', 'Vui lòng nhập số tiền lớn hơn 0.');
      return;
    }

    const trimmedDate = buildDateFromParts(dayText, monthText, yearText);
    if (!isValidDateString(trimmedDate)) {
      showAlert(
        'Ngày không hợp lệ',
        'Vui lòng nhập đúng Ngày / Tháng / Năm hợp lệ (ví dụ: 28 / 12 / 2026).'
      );
      return;
    }

    if (isFutureDateString(trimmedDate)) {
      showAlert(
        'Không thể chọn ngày tương lai',
        `Ngày giao dịch không được sau hôm nay (${formatDateDisplay(getTodayDateString())}). Nếu muốn hẹn khoản chi tháng sau, hãy tạo trong mục Khoản định kỳ ở Cài đặt.`
      );
      return;
    }

    const payload = {
      title: trimmedTitle,
      amount: numericAmount,
      type,
      category,
      walletId,
      date: trimmedDate,
      note: note.trim(),
      receiptUri,
    };

    setIsSaving(true);
    try {
      if (isEdit) {
        await updateTransaction(transaction.id, payload);
      } else {
        await addTransaction(payload);
      }

      const warningMessage = checkBudgetWarningMessage(
        numericAmount,
        trimmedDate,
        type
      );

      if (warningMessage) {
        showAlert('Cảnh báo hạn mức chi tiêu', warningMessage, () =>
          navigation.goBack()
        );
      } else {
        navigation.goBack();
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 20}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Chọn Loại giao dịch: Chi tiêu / Thu nhập */}
          <Text style={styles.label}>Loại giao dịch</Text>
          <View style={styles.typeToggleRow}>
            <TouchableOpacity
              style={[
                styles.typeToggleButton,
                type === 'expense' && styles.typeExpenseActive,
              ]}
              onPress={() => handleSelectType('expense')}
            >
              <Ionicons
                name="arrow-down-circle-outline"
                size={18}
                color={type === 'expense' ? COLORS.white : COLORS.expense}
              />
              <Text
                style={[
                  styles.typeToggleText,
                  type === 'expense' && styles.typeToggleTextActive,
                ]}
              >
                Chi tiêu
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.typeToggleButton,
                type === 'income' && styles.typeIncomeActive,
              ]}
              onPress={() => handleSelectType('income')}
            >
              <Ionicons
                name="arrow-up-circle-outline"
                size={18}
                color={type === 'income' ? COLORS.white : COLORS.income}
              />
              <Text
                style={[
                  styles.typeToggleText,
                  type === 'income' && styles.typeToggleTextActive,
                ]}
              >
                Thu nhập
              </Text>
            </TouchableOpacity>
          </View>

          {/* Nhập Tiêu đề */}
          <Text style={styles.label}>Tiêu đề *</Text>
          <TextInput
            style={styles.input}
            placeholder="Ví dụ: Cơm trưa văn phòng, Đổ xăng..."
            placeholderTextColor={COLORS.textMuted}
            value={title}
            onChangeText={setTitle}
            maxLength={100}
          />

          {/* Nhập Số tiền */}
          <Text style={styles.label}>Số tiền (VND) *</Text>
          <TextInput
            style={styles.input}
            placeholder="Ví dụ: 45000"
            placeholderTextColor={COLORS.textMuted}
            value={amountText}
            onChangeText={setAmountText}
            keyboardType="numeric"
          />
          {Number.isFinite(parsedPreviewAmount) && parsedPreviewAmount > 0 ? (
            <Text style={styles.amountPreview}>
              Hiển thị: {formatCurrency(parsedPreviewAmount)}
            </Text>
          ) : null}

          {/* Chọn Nguồn tiền */}
          <Text style={styles.label}>Nguồn tiền</Text>
          <View style={styles.chipsWrap}>
            {wallets.map((w) => {
              const isSelected = walletId === w.id;
              return (
                <TouchableOpacity
                  key={w.id}
                  style={[styles.chip, isSelected && styles.chipSelected]}
                  onPress={() => setWalletId(w.id)}
                >
                  <Ionicons
                    name={w.icon}
                    size={15}
                    color={isSelected ? COLORS.white : w.color}
                  />
                  <Text
                    style={[
                      styles.chipText,
                      isSelected && styles.chipTextSelected,
                    ]}
                  >
                    {w.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Chọn Danh mục */}
          <Text style={styles.label}>Danh mục</Text>
          <View style={styles.chipsWrap}>
            {availableCategories.map((cat) => {
              const isSelected = category === cat.name;
              return (
                <TouchableOpacity
                  key={cat.name}
                  style={[styles.chip, isSelected && styles.chipSelected]}
                  onPress={() => setCategory(cat.name)}
                >
                  <Ionicons
                    name={cat.icon}
                    size={15}
                    color={isSelected ? COLORS.white : cat.color}
                  />
                  <Text
                    style={[
                      styles.chipText,
                      isSelected && styles.chipTextSelected,
                    ]}
                  >
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Nhập Ngày giao dịch chia 3 ô Ngày / Tháng / Năm theo chuẩn Việt Nam */}
          <View style={styles.dateLabelRow}>
            <Text style={styles.label}>Ngày giao dịch (Ngày / Tháng / Năm) *</Text>
            <TouchableOpacity onPress={handleFillToday}>
              <Text style={styles.todayLink}>Hôm nay</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.datePartsRow}>
            <View style={styles.datePartBox}>
              <Text style={styles.datePartCaption}>Ngày</Text>
              <TextInput
                style={[styles.input, styles.datePartInput]}
                placeholder="DD"
                placeholderTextColor={COLORS.textMuted}
                value={dayText}
                onChangeText={handleChangeDay}
                keyboardType="numeric"
                maxLength={2}
                returnKeyType="next"
              />
            </View>
            <Text style={styles.dateSlash}>/</Text>
            <View style={styles.datePartBox}>
              <Text style={styles.datePartCaption}>Tháng</Text>
              <TextInput
                ref={monthInputRef}
                style={[styles.input, styles.datePartInput]}
                placeholder="MM"
                placeholderTextColor={COLORS.textMuted}
                value={monthText}
                onChangeText={handleChangeMonth}
                keyboardType="numeric"
                maxLength={2}
                returnKeyType="next"
              />
            </View>
            <Text style={styles.dateSlash}>/</Text>
            <View style={[styles.datePartBox, styles.dateYearBox]}>
              <Text style={styles.datePartCaption}>Năm</Text>
              <TextInput
                ref={yearInputRef}
                style={[styles.input, styles.datePartInput]}
                placeholder="YYYY"
                placeholderTextColor={COLORS.textMuted}
                value={yearText}
                onChangeText={handleChangeYear}
                keyboardType="numeric"
                maxLength={4}
              />
            </View>
          </View>
          <Text style={styles.dateHint}>
            Không nhập sau ngày hiện tại ({formatDateDisplay(getTodayDateString())})
          </Text>

          {/* Nhập Ghi chú */}
          <Text style={styles.label}>Ghi chú</Text>
          <TextInput
            style={[styles.input, styles.noteInput]}
            placeholder="Nhập ghi chú thêm (không bắt buộc)..."
            placeholderTextColor={COLORS.textMuted}
            value={note}
            onChangeText={setNote}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />

          {/* Tích hợp Expo SDK: Chụp hoặc chọn ảnh hóa đơn */}
          <Text style={styles.label}>Ảnh hóa đơn đính kèm</Text>
          <View style={styles.imageActionsRow}>
            <TouchableOpacity
              style={styles.imageActionButton}
              activeOpacity={0.8}
              onPress={handleTakePhoto}
            >
              <Ionicons
                name="camera-outline"
                size={18}
                color={COLORS.primary}
              />
              <Text style={styles.imageActionText}>Chụp ảnh hóa đơn</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.imageActionButton}
              activeOpacity={0.8}
              onPress={handlePickImage}
            >
              <Ionicons
                name="images-outline"
                size={18}
                color={COLORS.primary}
              />
              <Text style={styles.imageActionText}>Chọn từ thư viện</Text>
            </TouchableOpacity>
          </View>

          {receiptUri ? (
            <View style={styles.previewBox}>
              <Image
                source={{ uri: receiptUri }}
                style={styles.previewImage}
                resizeMode="cover"
              />
              <TouchableOpacity
                style={styles.removeImageButton}
                onPress={() => setReceiptUri(null)}
              >
                <Ionicons
                  name="trash-outline"
                  size={16}
                  color={COLORS.expense}
                />
                <Text style={styles.removeImageText}>Xóa ảnh</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {/* Nút Lưu giao dịch */}
          <TouchableOpacity
            style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
            activeOpacity={0.85}
            disabled={isSaving}
            onPress={handleSave}
          >
            <Ionicons
              name="checkmark-circle-outline"
              size={20}
              color={COLORS.white}
            />
            <Text style={styles.saveButtonText}>
              {isEdit ? 'Cập nhật giao dịch' : 'Lưu giao dịch'}
            </Text>
          </TouchableOpacity>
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
    paddingBottom: 40,
  },
  label: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: SPACING.md,
    marginBottom: 6,
  },
  dateLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
    marginBottom: 6,
  },
  todayLink: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '700',
    color: COLORS.primary,
  },
  datePartsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  datePartBox: {
    flex: 1,
  },
  dateYearBox: {
    flex: 1.4,
  },
  datePartCaption: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginBottom: 4,
    textAlign: 'center',
  },
  datePartInput: {
    textAlign: 'center',
    fontWeight: '700',
    paddingHorizontal: SPACING.sm,
  },
  dateSlash: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
    color: COLORS.textMuted,
    paddingBottom: 12,
  },
  dateHint: {
    marginTop: 5,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  typeToggleRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  typeToggleButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  typeExpenseActive: {
    backgroundColor: COLORS.expense,
    borderColor: COLORS.expense,
  },
  typeIncomeActive: {
    backgroundColor: COLORS.income,
    borderColor: COLORS.income,
  },
  typeToggleText: {
    marginLeft: 6,
    fontSize: FONT_SIZE.md,
    fontWeight: '700',
    color: COLORS.text,
  },
  typeToggleTextActive: {
    color: COLORS.white,
  },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    fontSize: FONT_SIZE.md,
    color: COLORS.text,
  },
  noteInput: {
    minHeight: 84,
  },
  amountPreview: {
    marginTop: 5,
    fontSize: FONT_SIZE.xs,
    color: COLORS.primary,
    fontWeight: '600',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.full,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    marginLeft: 6,
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
    color: COLORS.text,
  },
  chipTextSelected: {
    color: COLORS.white,
  },
  imageActionsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  imageActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primaryLight,
    paddingVertical: 12,
    paddingHorizontal: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  imageActionText: {
    marginLeft: 6,
    fontSize: FONT_SIZE.xs,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  previewBox: {
    marginTop: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  previewImage: {
    width: '100%',
    height: 200,
    borderRadius: RADIUS.sm,
  },
  removeImageButton: {
    marginTop: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.expenseLight,
  },
  removeImageText: {
    marginLeft: 6,
    fontSize: FONT_SIZE.xs,
    fontWeight: '700',
    color: COLORS.expense,
  },
  saveButton: {
    marginTop: SPACING.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    borderRadius: RADIUS.md,
  },
  saveButtonDisabled: {
    opacity: 0.65,
  },
  saveButtonText: {
    marginLeft: 6,
    color: COLORS.white,
    fontSize: FONT_SIZE.md,
    fontWeight: '700',
  },
});
