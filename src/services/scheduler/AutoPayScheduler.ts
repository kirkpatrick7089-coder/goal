import BackgroundTimer from 'react-native-background-timer';
import { AppState } from 'react-native';
import CalendarService from '@services/calendar/CalendarService';
import UpiService from '@services/upi/UpiService';
import TransactionService from '@services/transaction/TransactionService';
import ContactService from '@services/contact/ContactService';
import { ScheduledPayment, Transaction } from '@models/types';

class AutoPayScheduler {
  private static instance: AutoPayScheduler;
  private calendarService: CalendarService;
  private upiService: UpiService;
  private transactionService: TransactionService;
  private contactService: ContactService;
  private isRunning: boolean = false;
  private checkInterval: number = 60000; // Check every minute
  private intervalId: number | null = null;

  private constructor() {
    this.calendarService = CalendarService.getInstance();
    this.upiService = UpiService.getInstance();
    this.transactionService = TransactionService.getInstance();
    this.contactService = ContactService.getInstance();

    // Listen for app state changes
    AppState.addEventListener('change', this.handleAppStateChange.bind(this));
  }

  public static getInstance(): AutoPayScheduler {
    if (!AutoPayScheduler.instance) {
      AutoPayScheduler.instance = new AutoPayScheduler();
    }
    return AutoPayScheduler.instance;
  }

  /**
   * Start the scheduler
   */
  public start(): void {
    if (this.isRunning) {
      console.log('Scheduler already running');
      return;
    }

    console.log('Starting auto-pay scheduler...');

    this.intervalId = BackgroundTimer.setInterval(() => {
      this.checkAndExecutePayments();
    }, this.checkInterval);

    this.isRunning = true;

    // Run immediately on start
    this.checkAndExecutePayments();
  }

  /**
   * Stop the scheduler
   */
  public stop(): void {
    if (!this.isRunning || !this.intervalId) {
      console.log('Scheduler not running');
      return;
    }

    console.log('Stopping auto-pay scheduler...');

    BackgroundTimer.clearInterval(this.intervalId);
    this.intervalId = null;
    this.isRunning = false;
  }

  /**
   * Check for due payments and execute them
   */
  private async checkAndExecutePayments(): Promise<void> {
    try {
      console.log('Checking for due payments...');

      // Get payments due today
      const duePayments = await this.calendarService.getPaymentsDueToday();

      if (duePayments.length === 0) {
        console.log('No payments due today');
        return;
      }

      console.log(`Found ${duePayments.length} payment(s) due today`);

      // Execute each payment
      for (const payment of duePayments) {
        await this.executePayment(payment);
      }
    } catch (error) {
      console.error('Error checking payments:', error);
    }
  }

  /**
   * Execute a scheduled payment
   */
  private async executePayment(payment: ScheduledPayment): Promise<void> {
    try {
      console.log(`Executing payment to ${payment.payee_name} for ₹${payment.amount}`);

      // Get UPI ID (from payment or contact)
      let upiId = payment.upi_id;

      if (!upiId && payment.contact_id) {
        const contact = await this.contactService.getContact(payment.contact_id);
        upiId = contact?.upi_id;
      }

      if (!upiId) {
        console.error('No UPI ID found for payment');
        await this.markPaymentFailed(payment.id!, 'No UPI ID available');
        return;
      }

      // Initiate UPI payment
      const result = await this.upiService.initiatePayment(
        {
          upiId,
          payeeName: payment.payee_name,
          amount: payment.amount,
          note: payment.note || `Scheduled payment - ${new Date().toLocaleDateString()}`,
          transactionId: this.generateTransactionId(),
        },
        payment.preferred_upi_app
      );

      if (result.success) {
        // Create transaction record
        const transaction: Transaction = {
          transaction_id: this.generateTransactionId(),
          type: 'debit',
          amount: payment.amount,
          date: new Date(),
          destination: upiId,
          note: payment.note,
          parsed_from: 'upi_app',
          payment_method: 'upi',
          is_recurring: payment.frequency !== 'once',
          scheduled_payment_id: payment.id,
        };

        const transactionId = await this.transactionService.createTransaction(transaction);

        // Update contact payment stats
        if (payment.contact_id) {
          await this.contactService.updatePaymentStats(
            payment.contact_id,
            payment.amount,
            new Date()
          );
        }

        // Mark payment as executed
        await this.calendarService.markPaymentExecuted(payment.id!, transactionId, true);

        console.log('Payment executed successfully');
      } else {
        console.error('Payment failed:', result.error);
        await this.markPaymentFailed(payment.id!, result.error || 'Unknown error');
      }
    } catch (error) {
      console.error('Error executing payment:', error);
      await this.markPaymentFailed(
        payment.id!,
        error instanceof Error ? error.message : 'Unknown error'
      );
    }
  }

  /**
   * Mark payment as failed
   */
  private async markPaymentFailed(paymentId: number, reason: string): Promise<void> {
    try {
      await this.calendarService.markPaymentExecuted(paymentId, undefined, false);

      // TODO: Send notification to user about failed payment

      console.log(`Payment ${paymentId} marked as failed: ${reason}`);
    } catch (error) {
      console.error('Error marking payment as failed:', error);
    }
  }

  /**
   * Handle app state changes
   */
  private handleAppStateChange(nextAppState: string): void {
    if (nextAppState === 'active' && !this.isRunning) {
      // App came to foreground, restart scheduler
      this.start();
    } else if (nextAppState === 'background' && this.isRunning) {
      // App went to background, keep scheduler running
      console.log('App in background, scheduler continues...');
    }
  }

  /**
   * Generate unique transaction ID
   */
  private generateTransactionId(): string {
    return `AUTO${Date.now()}${Math.random().toString(36).substr(2, 9)}`.toUpperCase();
  }

  /**
   * Get scheduler status
   */
  public getStatus(): {
    isRunning: boolean;
    checkInterval: number;
  } {
    return {
      isRunning: this.isRunning,
      checkInterval: this.checkInterval,
    };
  }

  /**
   * Set check interval (in milliseconds)
   */
  public setCheckInterval(interval: number): void {
    this.checkInterval = interval;

    // Restart if already running
    if (this.isRunning) {
      this.stop();
      this.start();
    }
  }

  /**
   * Manually trigger payment check
   */
  public async checkNow(): Promise<void> {
    await this.checkAndExecutePayments();
  }
}

export default AutoPayScheduler;
