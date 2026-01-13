import React from 'react';
import { StyleSheet, View } from 'react-native';
import { List, Text } from 'react-native-paper';
import { Transaction } from '@models/types';
import { formatCurrency, formatDate } from '@utils/format';

type TransactionListItemProps = {
  transaction: Transaction;
};

const TransactionListItem = ({ transaction }: TransactionListItemProps) => {
  const amountLabel = formatCurrency(transaction.amount);
  const subtitle = transaction.note || transaction.payment_method || 'Transaction';
  const iconName = transaction.type === 'credit' ? 'arrow-down' : 'arrow-up';
  const iconColor = transaction.type === 'credit' ? '#2e7d32' : '#c62828';

  return (
    <List.Item
      title={subtitle}
      description={formatDate(transaction.date)}
      left={() => <List.Icon color={iconColor} icon={iconName} />}
      right={() => (
        <View style={styles.amountContainer}>
          <Text style={[styles.amount, { color: iconColor }]}>{amountLabel}</Text>
        </View>
      )}
    />
  );
};

const styles = StyleSheet.create({
  amountContainer: {
    justifyContent: 'center',
    paddingRight: 8,
  },
  amount: {
    fontWeight: '600',
  },
});

export default TransactionListItem;
