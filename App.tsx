import React, { useEffect, useMemo, useState } from 'react';
import { SafeAreaView, StatusBar, StyleSheet } from 'react-native';
import { ActivityIndicator, MD3LightTheme, PaperProvider } from 'react-native-paper';
import AppNavigator from '@navigation/AppNavigator';
import DatabaseService from '@services/database/DatabaseService';
import AutoPayScheduler from '@services/scheduler/AutoPayScheduler';

const App = () => {
  const [isReady, setIsReady] = useState(false);
  const theme = useMemo(
    () => ({
      ...MD3LightTheme,
      colors: {
        ...MD3LightTheme.colors,
        primary: '#1976d2',
        secondary: '#00acc1',
      },
    }),
    []
  );

  useEffect(() => {
    const setup = async () => {
      const db = DatabaseService.getInstance();
      await db.initialize();
      AutoPayScheduler.getInstance().start();
      setIsReady(true);
    };

    void setup();
  }, []);

  if (!isReady) {
    return (
      <PaperProvider theme={theme}>
        <SafeAreaView style={styles.loadingContainer}>
          <ActivityIndicator animating size="large" />
        </SafeAreaView>
      </PaperProvider>
    );
  }

  return (
    <PaperProvider theme={theme}>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={styles.container}>
        <AppNavigator />
      </SafeAreaView>
    </PaperProvider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fb',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f7fb',
  },
});

export default App;
