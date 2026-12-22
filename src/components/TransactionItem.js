import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getCategoryInfo } from '../constants/categories';
import { getWalletInfo } from '../constants/wallets';
import { COLORS, FONT_SIZE, RADIUS, SHADOW, SPACING } from '../constants/theme';
import { formatDateDisplay, formatSignedCurrency } from '../utils/formatters';

// Component hiển thị từng dòng giao dịch trong FlatList, bọc React.memo để tối ưu render
function TransactionItem({ item, wallets, onPress }) {
  const categoryInfo = getCategoryInfo(item.category);
  const walletInfo = getWalletInfo(wallets, item.walletId);
  const isIncome = item.type === 'income';

  return (
    <TouchableOpacity
      style={styles.container}
      activeOpacity={0.75}
      onPress={() => onPress && onPress(item)}
    >
      <View
        style={[
          styles.iconBox,
          { backgroundColor: `${categoryInfo.color}18` },
        ]}
      >
        <Ionicons
          name={categoryInfo.icon}
          size={22}
          color={categoryInfo.color}
        />
      </View>

      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Text
            style={styles.title}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {item.title}
          </Text>
          {item.isRecurring ? (
            <Ionicons
              name="repeat-outline"
              size={14}
              color={COLORS.primary}
              style={styles.metaIcon}
            />
          ) : null}
          {item.receiptUri ? (
            <Ionicons
              name="image-outline"
              size={14}
              color={COLORS.textMuted}
              style={styles.metaIcon}
            />
          ) : null}
        </View>

        <Text
          style={styles.subtitle}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {item.category} • {walletInfo.name} • {formatDateDisplay(item.date)}
        </Text>
      </View>

      <View style={styles.amountContainer}>
        <Text
          style={[
            styles.amount,
            { color: isIncome ? COLORS.income : COLORS.expense },
          ]}
          numberOfLines={1}
        >
          {formatSignedCurrency(item.amount, item.type)}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.card,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  content: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    flex: 1,
    fontSize: FONT_SIZE.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  metaIcon: {
    marginLeft: 4,
  },
  subtitle: {
    marginTop: 3,
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
  },
  amountContainer: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  amount: {
    fontSize: FONT_SIZE.md,
    fontWeight: '700',
  },
});

export default React.memo(TransactionItem);
