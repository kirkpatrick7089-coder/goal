import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import TransactionService from '@services/transaction/TransactionService';
import SectionCard from '@components/SectionCard';
import { formatCurrency } from '@utils/format';

const DashboardScreen = () => {
  const [totalBalance, setTotalBalance] = useState(0);
  const [monthlyCredits, setMonthlyCredits] = useState(0);
  const [monthlyDebits, setMonthlyDebits] = useState(0);
  const [transactionCount, setTransactionCount] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadSummary = useCallback(async () => {
    const service = TransactionService.getInstance();
    const balance = await service.getTotalBalance();
    const today = new Date();
    const summary = await service.getMonthlySummary(today.getFullYear(), today.getMonth() + 1);

    setTotalBalance(balance);
    setMonthlyCredits(summary.totalCredits);
    setMonthlyDebits(summary.totalDebits);
    setTransactionCount(summary.transactionCount);
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await loadSummary();
    setIsRefreshing(false);
  }, [loadSummary]);

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />}
    >
      <SectionCard title="Current Balance">
        <Text variant="headlineMedium" style={styles.balanceText}>
          {formatCurrency(totalBalance)}
        </Text>
        <Text variant="bodySmall" style={styles.mutedText}>
          Credits minus debits across all transactions.
        </Text>
      </SectionCard>

      <View style={styles.row}>
        <SectionCard title="This Month - Credits">
          <Text variant="titleLarge" style={styles.creditText}>
            {formatCurrency(monthlyCredits)}
          </Text>
        </SectionCard>
        <SectionCard title="This Month - Debits">
          <Text variant="titleLarge" style={styles.debitText}>
            {formatCurrency(monthlyDebits)}
          </Text>
        </SectionCard>
      </View>

      <SectionCard title="Transactions this Month">
        <Text variant="titleLarge">{transactionCount}</Text>
        <Text variant="bodySmall" style={styles.mutedText}>
          Includes SMS, manual, and auto-pay transactions.
        </Text>
      </SectionCard>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  row: {
    gap: 16,
  },
  balanceText: {
    fontWeight: '700',
  },
  mutedText: {
    opacity: 0.6,
  },
  creditText: {
    color: '#2e7d32',
  },
  debitText: {
    color: '#c62828',
  },
});

export default DashboardScreen;
