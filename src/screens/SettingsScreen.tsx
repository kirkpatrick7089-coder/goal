import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, List, Switch, Text } from 'react-native-paper';
import SmsListenerService from '@services/sms/SmsListenerService';
import AutoPayScheduler from '@services/scheduler/AutoPayScheduler';
import CalendarService from '@services/calendar/CalendarService';
import { Platform } from 'react-native';

const SettingsScreen = () => {
  const [smsEnabled, setSmsEnabled] = useState(false);
  const [autoPayEnabled, setAutoPayEnabled] = useState(true);
  const [isScanning, setIsScanning] = useState(false);

  const toggleSms = useCallback(async () => {
    const service = SmsListenerService.getInstance();
    if (smsEnabled) {
      service.stopListening();
      setSmsEnabled(false);
      return;
    }

    const started = await service.startListening();
    setSmsEnabled(started);
  }, [smsEnabled]);

  const toggleAutoPay = useCallback(() => {
    const scheduler = AutoPayScheduler.getInstance();
    if (autoPayEnabled) {
      scheduler.stop();
      setAutoPayEnabled(false);
    } else {
      scheduler.start();
      setAutoPayEnabled(true);
    }
  }, [autoPayEnabled]);

  const scanSms = useCallback(async () => {
    setIsScanning(true);
    const service = SmsListenerService.getInstance();
    await service.scanExistingSms(90);
    setIsScanning(false);
  }, []);

  const requestCalendar = useCallback(async () => {
    const service = CalendarService.getInstance();
    await service.requestPermissions();
  }, []);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <List.Section>
        <List.Subheader>Permissions</List.Subheader>
        <List.Item
          title="SMS Monitoring"
          description={
            Platform.OS === 'android'
              ? 'Enable automatic transaction capture from bank SMS.'
              : 'SMS monitoring is Android-only.'
          }
          right={() => <Switch value={smsEnabled} onValueChange={toggleSms} />}
        />
        <List.Item
          title="Calendar Access"
          description="Allow the app to create payment reminders."
          right={() => <Button onPress={requestCalendar}>Grant</Button>}
        />
      </List.Section>

      <List.Section>
        <List.Subheader>Automation</List.Subheader>
        <List.Item
          title="Auto-pay Scheduler"
          description="Background checks for due payments every minute."
          right={() => <Switch value={autoPayEnabled} onValueChange={toggleAutoPay} />}
        />
      </List.Section>

      <View style={styles.actions}>
        <Text variant="titleSmall">Import historical SMS</Text>
        <Button mode="contained" loading={isScanning} onPress={scanSms}>
          Scan last 90 days
        </Button>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  actions: {
    gap: 8,
    marginTop: 12,
  },
});

export default SettingsScreen;
