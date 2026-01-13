import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Button, Divider, Menu, Text, TextInput } from 'react-native-paper';
import CalendarService from '@services/calendar/CalendarService';
import { PaymentFrequency, ScheduledPayment } from '@models/types';
import { formatCurrency, formatDate } from '@utils/format';

const frequencyOptions: Array<{ label: string; value: PaymentFrequency }> = [
  { label: 'Once', value: 'once' },
  { label: 'Daily', value: 'daily' },
  { label: 'Weekly', value: 'weekly' },
  { label: 'Monthly', value: 'monthly' },
  { label: 'Yearly', value: 'yearly' },
];

const ScheduleScreen = () => {
  const [payments, setPayments] = useState<ScheduledPayment[]>([]);
  const [payeeName, setPayeeName] = useState('');
  const [amount, setAmount] = useState('');
  const [upiId, setUpiId] = useState('');
  const [frequency, setFrequency] = useState<PaymentFrequency>('monthly');
  const [menuVisible, setMenuVisible] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const loadPayments = useCallback(async () => {
    const service = CalendarService.getInstance();
    const list = await service.getScheduledPayments();
    setPayments(list);
  }, []);

  useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  const handleSave = useCallback(async () => {
    if (!payeeName || !amount) {
      return;
    }

    setIsSaving(true);
    const now = new Date();
    const service = CalendarService.getInstance();
    const payment: ScheduledPayment = {
      payee_name: payeeName,
      amount: Number(amount),
      frequency,
      start_date: now,
      next_payment_date: service.calculateNextPaymentDate(now, frequency),
      upi_id: upiId || undefined,
      status: 'active',
    };

    await service.createScheduledPayment(payment);
    setPayeeName('');
    setAmount('');
    setUpiId('');
    await loadPayments();
    setIsSaving(false);
  }, [amount, frequency, loadPayments, payeeName, upiId]);

  return (
    <FlatList
      contentContainerStyle={styles.container}
      data={payments}
      keyExtractor={(item) => `${item.id ?? item.payee_name}`}
      ListHeaderComponent={
        <View style={styles.formCard}>
          <Text variant="titleMedium">Create a scheduled payment</Text>
          <TextInput
            label="Payee name"
            value={payeeName}
            onChangeText={setPayeeName}
            style={styles.input}
            mode="outlined"
          />
          <TextInput
            label="UPI ID (optional)"
            value={upiId}
            onChangeText={setUpiId}
            style={styles.input}
            mode="outlined"
            autoCapitalize="none"
          />
          <TextInput
            label="Amount (INR)"
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
            style={styles.input}
            mode="outlined"
          />

          <Menu
            visible={menuVisible}
            onDismiss={() => setMenuVisible(false)}
            anchor={
              <Button mode="outlined" onPress={() => setMenuVisible(true)}>
                Frequency: {frequency}
              </Button>
            }
          >
            {frequencyOptions.map((option) => (
              <Menu.Item
                key={option.value}
                onPress={() => {
                  setFrequency(option.value);
                  setMenuVisible(false);
                }}
                title={option.label}
              />
            ))}
          </Menu>

          <Button
            mode="contained"
            onPress={handleSave}
            loading={isSaving}
            disabled={isSaving}
            style={styles.saveButton}
          >
            Save Schedule
          </Button>
        </View>
      }
      renderItem={({ item }) => (
        <View style={styles.paymentRow}>
          <Text variant="titleSmall">{item.payee_name}</Text>
          <Text>{formatCurrency(item.amount)}</Text>
          <Text style={styles.mutedText}>Next: {formatDate(item.next_payment_date)}</Text>
          <Divider style={styles.divider} />
        </View>
      )}
      ListEmptyComponent={<Text style={styles.empty}>No scheduled payments yet.</Text>}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  formCard: {
    gap: 12,
    padding: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(33, 150, 243, 0.06)',
    marginBottom: 24,
  },
  input: {
    backgroundColor: 'white',
  },
  saveButton: {
    marginTop: 4,
  },
  paymentRow: {
    paddingVertical: 12,
  },
  mutedText: {
    opacity: 0.6,
  },
  divider: {
    marginTop: 12,
  },
  empty: {
    textAlign: 'center',
    marginTop: 24,
    opacity: 0.6,
  },
});

export default ScheduleScreen;
