import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT_SIZE, RADIUS, SHADOW, SPACING } from '../constants/theme';
import { formatCurrency } from '../utils/formatters';

// Thẻ hiển thị tổng quan Số dư hiện tại, Tổng Thu và Tổng Chi
export default function SummaryCard({
  balance,
  totalIncome,
  totalExpense,
  periodLabel,
}) {
  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Text style={styles.balanceLabel}>Số dư ({periodLabel})</Text>
        <Ionicons name="wallet-outline" size={20} color="#BFDBFE" />
      </View>

      <Text style={styles.balanceValue} numberOfLines={1} adjustsFontSizeToFit>
        {formatCurrency(balance)}
      </Text>

      <View style={styles.divider} />

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <View style={styles.statHeader}>
            <View style={[styles.dot, { backgroundColor: '#86EFAC' }]} />
            <Text style={styles.statLabel}>Tổng thu</Text>
          </View>
          <Text
            style={[styles.statAmount, { color: '#BBF7D0' }]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            +{formatCurrency(totalIncome)}
          </Text>
        </View>

        <View style={styles.verticalDivider} />

        <View style={styles.statBox}>
          <View style={styles.statHeader}>
            <View style={[styles.dot, { backgroundColor: '#FCA5A5' }]} />
            <Text style={styles.statLabel}>Tổng chi</Text>
          </View>
          <Text
            style={[styles.statAmount, { color: '#FECACA' }]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            -{formatCurrency(totalExpense)}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOW.card,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  balanceLabel: {
    fontSize: FONT_SIZE.sm,
    color: '#DBEAFE',
    fontWeight: '500',
  },
  balanceValue: {
    fontSize: FONT_SIZE.xxl,
    fontWeight: '800',
    color: COLORS.white,
    marginTop: 6,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    marginVertical: SPACING.md,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statBox: {
    flex: 1,
  },
  verticalDivider: {
    width: 1,
    height: 36,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    marginHorizontal: SPACING.md,
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: RADIUS.full,
    marginRight: 6,
  },
  statLabel: {
    fontSize: FONT_SIZE.xs,
    color: '#DBEAFE',
  },
  statAmount: {
    fontSize: FONT_SIZE.md,
    fontWeight: '700',
  },
});
