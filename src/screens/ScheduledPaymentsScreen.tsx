/**
 * Scheduled Payments Screen
 */

import React from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { List, FAB, Divider, Text, Chip } from 'react-native-paper';
import { useSelector } from 'react-redux';
import { RootState } from '../store/store';

const ScheduledPaymentsScreen = () => {
  const payments = useSelector((state: RootState) => state.payments.payments);

  const renderPayment = ({ item }: any) => (
    <>
      <List.Item
        title={`₹${item.amount.toFixed(2)}`}
        description={`Next: ${new Date(item.nextDate).toLocaleDateString()} • ${item.frequency}`}
        right={() => (
          <Chip mode="outlined" style={{ marginRight: 8 }}>
            {item.status}
          </Chip>
        )}
      />
      <Divider />
    </>
  );

  return (
    <View style={styles.container}>
      {payments.length > 0 ? (
        <FlatList
          data={payments}
          renderItem={renderPayment}
          keyExtractor={item => item.id.toString()}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Text>No scheduled payments</Text>
        </View>
      )}

      <FAB
        style={styles.fab}
        icon="plus"
        label="Schedule"
        onPress={() => {
          // TODO: Navigate to add payment screen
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

export default ScheduledPaymentsScreen;
