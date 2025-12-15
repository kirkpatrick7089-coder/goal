/**
 * Settings Screen
 */

import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { List, Divider } from 'react-native-paper';

const SettingsScreen = () => {
  return (
    <ScrollView style={styles.container}>
      <List.Section>
        <List.Subheader>General</List.Subheader>
        <List.Item
          title="Employer Settings"
          description="Manage employer and salary tracking"
          left={props => <List.Icon {...props} icon="briefcase" />}
          onPress={() => {}}
        />
        <Divider />
        <List.Item
          title="UPI Apps"
          description="Configure default UPI app"
          left={props => <List.Icon {...props} icon="wallet" />}
          onPress={() => {}}
        />
        <Divider />
      </List.Section>

      <List.Section>
        <List.Subheader>Data</List.Subheader>
        <List.Item
          title="Backup & Restore"
          description="Manage your data backups"
          left={props => <List.Icon {...props} icon="backup-restore" />}
          onPress={() => {}}
        />
        <Divider />
        <List.Item
          title="SMS Sync"
          description="Scan historical SMS for transactions"
          left={props => <List.Icon {...props} icon="message-text" />}
          onPress={() => {}}
        />
        <Divider />
      </List.Section>

      <List.Section>
        <List.Subheader>About</List.Subheader>
        <List.Item
          title="Version"
          description="1.0.0"
          left={props => <List.Icon {...props} icon="information" />}
        />
      </List.Section>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
});

export default SettingsScreen;
