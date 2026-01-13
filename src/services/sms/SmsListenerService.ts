import { NativeModules, NativeEventEmitter, PermissionsAndroid, Platform } from 'react-native';
import SmsParserService from './SmsParserService';
import TransactionService from '@services/transaction/TransactionService';
import { Transaction } from '@models/types';
import DatabaseService from '@services/database/DatabaseService';

const SmsListener = NativeModules.SmsListener;

class SmsListenerService {
  private static instance: SmsListenerService;
  private smsParser: SmsParserService;
  private transactionService: TransactionService;
  private isListening: boolean = false;
  private eventEmitter: NativeEventEmitter | null = null;
  private subscription: any = null;

  private constructor() {
    this.smsParser = SmsParserService.getInstance();
    this.transactionService = TransactionService.getInstance();

    if (Platform.OS === 'android') {
      this.eventEmitter = new NativeEventEmitter(SmsListener);
    }
  }

  public static getInstance(): SmsListenerService {
    if (!SmsListenerService.instance) {
      SmsListenerService.instance = new SmsListenerService();
    }
    return SmsListenerService.instance;
  }

  /**
   * Request SMS permissions
   */
  public async requestPermissions(): Promise<boolean> {
    if (Platform.OS !== 'android') {
      console.log('SMS listening is only available on Android');
      return false;
    }

    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.READ_SMS,
        {
          title: 'SMS Permission',
          message: 'This app needs access to your SMS messages to automatically track transactions.',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        }
      );

      const receiveGranted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.RECEIVE_SMS,
        {
          title: 'Receive SMS Permission',
          message: 'This app needs to receive SMS messages to detect new transactions in real-time.',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        }
      );

      return (
        granted === PermissionsAndroid.RESULTS.GRANTED &&
        receiveGranted === PermissionsAndroid.RESULTS.GRANTED
      );
    } catch (error) {
      console.error('Error requesting SMS permissions:', error);
      return false;
    }
  }

  /**
   * Start listening for incoming SMS
   */
  public async startListening(): Promise<boolean> {
    if (this.isListening) {
      console.log('Already listening for SMS');
      return true;
    }

    const hasPermission = await this.requestPermissions();
    if (!hasPermission) {
      console.error('SMS permissions not granted');
      return false;
    }

    if (!this.eventEmitter) {
      console.error('Event emitter not initialized');
      return false;
    }

    try {
      this.subscription = this.eventEmitter.addListener('SmsReceived', async (message) => {
        await this.handleIncomingSms(message);
      });

      this.isListening = true;
      console.log('SMS listener started successfully');
      return true;
    } catch (error) {
      console.error('Error starting SMS listener:', error);
      return false;
    }
  }

  /**
   * Stop listening for SMS
   */
  public stopListening(): void {
    if (this.subscription) {
      this.subscription.remove();
      this.subscription = null;
    }
    this.isListening = false;
    console.log('SMS listener stopped');
  }

  /**
   * Handle incoming SMS message
   */
  private async handleIncomingSms(message: any): Promise<void> {
    try {
      console.log('Received SMS from:', message.address);

      // Parse the SMS
      const parsedTransaction = await this.smsParser.parseSms(message);

      if (!parsedTransaction) {
        // Not a transaction SMS, ignore
        return;
      }

      console.log('Parsed transaction:', parsedTransaction);

      // Check if it's a salary credit
      const salaryCheck = await this.smsParser.checkIfSalary(
        parsedTransaction,
        message.body
      );

      // Create transaction object
      const transaction: Transaction = {
        transaction_id: parsedTransaction.transactionId || this.generateTransactionId(),
        type: parsedTransaction.type,
        amount: parsedTransaction.amount,
        date: parsedTransaction.date,
        source: parsedTransaction.type === 'credit' ? parsedTransaction.upiId : undefined,
        destination: parsedTransaction.type === 'debit' ? parsedTransaction.upiId : undefined,
        parsed_from: 'sms',
        payment_method: parsedTransaction.upiId ? 'upi' : 'bank_transfer',
        raw_message: message.body,
        is_salary: salaryCheck.isSalary,
        employer_id: salaryCheck.employerId,
      };

      // Save transaction to database
      await this.transactionService.createTransaction(transaction);

      // If it's a salary, update employer record
      if (salaryCheck.isSalary && salaryCheck.employerId) {
        await this.updateEmployerSalaryInfo(
          salaryCheck.employerId,
          parsedTransaction.amount,
          parsedTransaction.date
        );
      }

      console.log('Transaction saved successfully');
    } catch (error) {
      console.error('Error handling incoming SMS:', error);
    }
  }

  /**
   * Update employer salary information
   */
  private async updateEmployerSalaryInfo(
    employerId: number,
    amount: number,
    date: Date
  ): Promise<void> {
    const db = DatabaseService.getInstance().getDatabase();

    await db.executeSql(
      `UPDATE employers
       SET last_credit_date = ?,
           last_credit_amount = ?,
           average_salary = (COALESCE(average_salary, 0) + ?) / 2,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [date.toISOString(), amount, amount, employerId]
    );
  }

  /**
   * Read existing SMS messages (one-time scan)
   */
  public async scanExistingSms(daysBack: number = 90): Promise<number> {
    const hasPermission = await this.requestPermissions();
    if (!hasPermission) {
      throw new Error('SMS permissions not granted');
    }

    // This would use a native module to read SMS
    // For now, we'll return a placeholder
    console.log(`Scanning SMS from last ${daysBack} days...`);

    // Implementation would involve:
    // 1. Reading SMS from content://sms/inbox
    // 2. Filtering by date
    // 3. Parsing each SMS
    // 4. Saving transactions

    return 0; // Number of transactions found
  }

  /**
   * Generate unique transaction ID
   */
  private generateTransactionId(): string {
    return `TXN${Date.now()}${Math.random().toString(36).substr(2, 9)}`.toUpperCase();
  }

  public isCurrentlyListening(): boolean {
    return this.isListening;
  }
}

export default SmsListenerService;
