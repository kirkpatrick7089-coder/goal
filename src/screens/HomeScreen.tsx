/**
 * Home/Dashboard Screen
 */

import React, { useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Card, Title, Paragraph, FAB } from 'react-native-paper';
import { TransactionService } from '../services/transaction/TransactionService';

const HomeScreen = ({ navigation }: any) => {
  const [balance, setBalance] = useState(0);
  const [monthlyIncome, setMonthlyIncome] = useState(0);
  const [monthlyExpense, setMonthlyExpense] = useState(0);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    const transactionService = TransactionService.getInstance();
    const currentBalance = await transactionService.getBalance();
    const monthlySummary = await transactionService.getMonthlySummary();

    setBalance(currentBalance);
    setMonthlyIncome(monthlySummary.income);
    setMonthlyExpense(monthlySummary.expenses);
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <Card style={styles.card}>
          <Card.Content>
            <Title>Current Balance</Title>
            <Paragraph style={styles.balanceText}>₹{balance.toFixed(2)}</Paragraph>
          </Card.Content>
        </Card>

        <Card style={styles.card}>
          <Card.Content>
            <Title>This Month</Title>
            <View style={styles.row}>
              <View style={styles.column}>
                <Paragraph>Income</Paragraph>
                <Paragraph style={styles.incomeText}>₹{monthlyIncome.toFixed(2)}</Paragraph>
              </View>
              <View style={styles.column}>
                <Paragraph>Expenses</Paragraph>
                <Paragraph style={styles.expenseText}>₹{monthlyExpense.toFixed(2)}</Paragraph>
              </View>
            </View>
          </Card.Content>
        </Card>

        <Card style={styles.card}>
          <Card.Content>
            <Title>Quick Actions</Title>
            <Paragraph>Add transaction, schedule payment, view reports</Paragraph>
          </Card.Content>
        </Card>
      </ScrollView>

      <FAB
        style={styles.fab}
        icon="plus"
        label="Add Transaction"
        onPress={() => navigation.navigate('Transactions')}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  card: {
    marginBottom: 16,
  },
  balanceText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#6200ee',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 8,
  },
  column: {
    alignItems: 'center',
  },
  incomeText: {
    fontSize: 20,
    color: '#4caf50',
    fontWeight: 'bold',
  },
  expenseText: {
    fontSize: 20,
    color: '#f44336',
    fontWeight: 'bold',
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
  },
});

export default HomeScreen;
