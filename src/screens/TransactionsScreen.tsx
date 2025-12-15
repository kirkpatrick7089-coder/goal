/**
 * Transactions List Screen
 */

import React from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { List, FAB, Divider, Text } from 'react-native-paper';
import { useSelector } from 'react-redux';
import { RootState } from '../store/store';

const TransactionsScreen = () => {
  const transactions = useSelector((state: RootState) => state.transactions.transactions);

  const renderTransaction = ({ item }: any) => (
    <>
      <List.Item
        title={`₹${item.amount.toFixed(2)}`}
        description={`${item.category} • ${new Date(item.date).toLocaleDateString()}`}
        left={props => (
          <List.Icon
            {...props}
            icon={item.type === 'credit' ? 'arrow-down' : 'arrow-up'}
            color={item.type === 'credit' ? '#4caf50' : '#f44336'}
          />
        )}
      />
      <Divider />
    </>
  );

  return (
    <View style={styles.container}>
      {transactions.length > 0 ? (
        <FlatList
          data={transactions}
          renderItem={renderTransaction}
          keyExtractor={item => item.id.toString()}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Text>No transactions yet</Text>
        </View>
      )}

      <FAB
        style={styles.fab}
        icon="plus"
        label="Add"
        onPress={() => {
          // TODO: Navigate to add transaction screen
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
  },
});

export default TransactionsScreen;
