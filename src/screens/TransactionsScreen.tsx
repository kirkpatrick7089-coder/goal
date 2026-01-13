import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet } from 'react-native';
import { Divider, Text } from 'react-native-paper';
import TransactionService from '@services/transaction/TransactionService';
import { Transaction } from '@models/types';
import TransactionListItem from '@components/TransactionListItem';

const TransactionsScreen = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadTransactions = useCallback(async () => {
    const service = TransactionService.getInstance();
    const items = await service.getTransactions({ limit: 100 });
    setTransactions(items);
  }, []);

  useEffect(() => {
    void loadTransactions();
  }, [loadTransactions]);

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await loadTransactions();
    setIsRefreshing(false);
  }, [loadTransactions]);

  return (
    <FlatList
      contentContainerStyle={styles.container}
      data={transactions}
      keyExtractor={(item) => `${item.id ?? item.transaction_id}`}
      renderItem={({ item }) => <TransactionListItem transaction={item} />}
      ItemSeparatorComponent={Divider}
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />}
      ListEmptyComponent={<Text style={styles.empty}>No transactions yet.</Text>}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  empty: {
    textAlign: 'center',
    marginTop: 48,
    opacity: 0.6,
  },
});

export default TransactionsScreen;
