import { Linking, Alert } from 'react-native';
import { UpiPaymentParams, UpiApp } from '@models/types';
import DatabaseService from '@services/database/DatabaseService';

class UpiService {
  private static instance: UpiService;
  private dbService: DatabaseService;

  // UPI app package names and deep link patterns
  private readonly upiApps = {
    phonepe: {
      packageName: 'com.phonepe.app',
      deepLinkPattern: 'phonepe://',
      upiPattern: 'upi://pay',
    },
    googlepay: {
      packageName: 'com.google.android.apps.nbu.paisa.user',
      deepLinkPattern: 'tez://',
      upiPattern: 'upi://pay',
    },
    paytm: {
      packageName: 'net.one97.paytm',
      deepLinkPattern: 'paytmmp://',
      upiPattern: 'upi://pay',
    },
  };

  private constructor() {
    this.dbService = DatabaseService.getInstance();
  }

  public static getInstance(): UpiService {
    if (!UpiService.instance) {
      UpiService.instance = new UpiService();
    }
    return UpiService.instance;
  }

  /**
   * Initiate UPI payment
   */
  public async initiatePayment(
    params: UpiPaymentParams,
    preferredApp?: UpiApp
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Validate UPI ID
      if (!this.isValidUpiId(params.upiId)) {
        return { success: false, error: 'Invalid UPI ID' };
      }

      // Validate amount
      if (params.amount <= 0) {
        return { success: false, error: 'Invalid amount' };
      }

      // Build UPI URL
      const upiUrl = this.buildUpiUrl(params);

      // Determine which app to use
      let appToUse = preferredApp;
      if (!appToUse || appToUse === 'any') {
        appToUse = await this.getDefaultUpiApp();
      }

      // Check if app is installed
      const isInstalled = await this.isAppInstalled(appToUse);
      if (!isInstalled) {
        return {
          success: false,
          error: `${this.getAppDisplayName(appToUse)} is not installed`,
        };
      }

      // Launch UPI payment
      const success = await this.launchUpiPayment(upiUrl, appToUse);

      if (success) {
        // Update usage statistics
        await this.updateAppUsage(appToUse);

        return { success: true };
      } else {
        return { success: false, error: 'Failed to launch payment app' };
      }
    } catch (error) {
      console.error('Error initiating UPI payment:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Build UPI deep link URL
   */
  private buildUpiUrl(params: UpiPaymentParams): string {
    const upiParams = new URLSearchParams({
      pa: params.upiId, // Payee address
      pn: params.payeeName, // Payee name
      am: params.amount.toString(), // Amount
      cu: 'INR', // Currency
      tn: params.note || 'Payment', // Transaction note
    });

    if (params.transactionId) {
      upiParams.append('tr', params.transactionId); // Transaction reference
    }

    return `upi://pay?${upiParams.toString()}`;
  }

  /**
   * Launch UPI payment in specific app
   */
  private async launchUpiPayment(upiUrl: string, app: UpiApp): Promise<boolean> {
    try {
      const canOpen = await Linking.canOpenURL(upiUrl);

      if (!canOpen) {
        console.error('Cannot open UPI URL');
        return false;
      }

      // For specific apps, use their deep links
      let finalUrl = upiUrl;

      if (app === 'phonepe') {
        // PhonePe specific handling
        finalUrl = upiUrl.replace('upi://', 'phonepe://');
      } else if (app === 'googlepay') {
        // Google Pay specific handling
        finalUrl = upiUrl.replace('upi://', 'tez://');
      } else if (app === 'paytm') {
        // Paytm specific handling
        finalUrl = upiUrl.replace('upi://', 'paytmmp://');
      }

      await Linking.openURL(finalUrl);
      return true;
    } catch (error) {
      console.error('Error launching UPI payment:', error);
      return false;
    }
  }

  /**
   * Validate UPI ID format
   */
  private isValidUpiId(upiId: string): boolean {
    // UPI ID format: username@bank
    const upiPattern = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/;
    return upiPattern.test(upiId);
  }

  /**
   * Check if UPI app is installed
   */
  private async isAppInstalled(app: UpiApp): Promise<boolean> {
    if (app === 'any') return true;

    const appConfig = this.upiApps[app];
    if (!appConfig) return false;

    try {
      // Try to open the app's deep link
      const canOpen = await Linking.canOpenURL(appConfig.deepLinkPattern);
      return canOpen;
    } catch {
      return false;
    }
  }

  /**
   * Get default UPI app from database
   */
  private async getDefaultUpiApp(): Promise<UpiApp> {
    try {
      const db = this.dbService.getDatabase();
      const result = await db.executeSql(
        'SELECT app_name FROM upi_apps WHERE is_default = 1 LIMIT 1'
      );

      if (result[0].rows.length > 0) {
        const appName = result[0].rows.item(0).app_name.toLowerCase();
        if (appName.includes('phonepe')) return 'phonepe';
        if (appName.includes('google') || appName.includes('gpay')) return 'googlepay';
        if (appName.includes('paytm')) return 'paytm';
      }

      // Fall back to most recently used
      const recentResult = await db.executeSql(
        'SELECT app_name FROM upi_apps WHERE is_installed = 1 ORDER BY last_used DESC LIMIT 1'
      );

      if (recentResult[0].rows.length > 0) {
        const appName = recentResult[0].rows.item(0).app_name.toLowerCase();
        if (appName.includes('phonepe')) return 'phonepe';
        if (appName.includes('google') || appName.includes('gpay')) return 'googlepay';
        if (appName.includes('paytm')) return 'paytm';
      }
    } catch (error) {
      console.error('Error getting default UPI app:', error);
    }

    return 'phonepe'; // Default fallback
  }

  /**
   * Set default UPI app
   */
  public async setDefaultApp(app: UpiApp): Promise<void> {
    const db = this.dbService.getDatabase();

    // Clear existing default
    await db.executeSql('UPDATE upi_apps SET is_default = 0');

    // Set new default
    const appName = this.getAppDisplayName(app);
    await db.executeSql('UPDATE upi_apps SET is_default = 1 WHERE app_name = ?', [appName]);
  }

  /**
   * Update app usage statistics
   */
  private async updateAppUsage(app: UpiApp): Promise<void> {
    const db = this.dbService.getDatabase();
    const appName = this.getAppDisplayName(app);

    await db.executeSql(
      `UPDATE upi_apps
       SET usage_count = usage_count + 1,
           last_used = CURRENT_TIMESTAMP
       WHERE app_name = ?`,
      [appName]
    );
  }

  /**
   * Get installed UPI apps
   */
  public async getInstalledApps(): Promise<Array<{ name: string; app: UpiApp }>> {
    const apps: Array<{ name: string; app: UpiApp }> = [];

    for (const [key, config] of Object.entries(this.upiApps)) {
      const isInstalled = await this.isAppInstalled(key as UpiApp);
      if (isInstalled) {
        apps.push({
          name: this.getAppDisplayName(key as UpiApp),
          app: key as UpiApp,
        });

        // Update database
        const db = this.dbService.getDatabase();
        await db.executeSql(
          'UPDATE upi_apps SET is_installed = 1 WHERE package_name = ?',
          [config.packageName]
        );
      }
    }

    return apps;
  }

  /**
   * Get display name for UPI app
   */
  private getAppDisplayName(app: UpiApp): string {
    const names: { [key in UpiApp]: string } = {
      phonepe: 'PhonePe',
      googlepay: 'Google Pay',
      paytm: 'Paytm',
      any: 'Any',
    };

    return names[app] || app;
  }

  /**
   * Show app selection dialog
   */
  public async showAppSelectionDialog(
    params: UpiPaymentParams
  ): Promise<{ success: boolean; error?: string }> {
    const installedApps = await this.getInstalledApps();

    if (installedApps.length === 0) {
      Alert.alert('No UPI Apps', 'Please install a UPI app (PhonePe, Google Pay, or Paytm)');
      return { success: false, error: 'No UPI apps installed' };
    }

    return new Promise((resolve) => {
      Alert.alert(
        'Select UPI App',
        'Choose which app to use for payment',
        [
          ...installedApps.map((appInfo) => ({
            text: appInfo.name,
            onPress: async () => {
              const result = await this.initiatePayment(params, appInfo.app);
              resolve(result);
            },
          })),
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: () => resolve({ success: false, error: 'Cancelled' }),
          },
        ]
      );
    });
  }
}

export default UpiService;
