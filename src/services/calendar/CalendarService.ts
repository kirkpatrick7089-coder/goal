import RNCalendarEvents from 'react-native-calendar-events';
import { PermissionsAndroid, Platform } from 'react-native';
import { ScheduledPayment, PaymentFrequency } from '@models/types';
import DatabaseService from '@services/database/DatabaseService';
import { addDays, addWeeks, addMonths, addYears } from 'date-fns';

class CalendarService {
  private static instance: CalendarService;
  private dbService: DatabaseService;

  private constructor() {
    this.dbService = DatabaseService.getInstance();
  }

  public static getInstance(): CalendarService {
    if (!CalendarService.instance) {
      CalendarService.instance = new CalendarService();
    }
    return CalendarService.instance;
  }

  /**
   * Request calendar permissions
   */
  public async requestPermissions(): Promise<boolean> {
    try {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.READ_CALENDAR,
          {
            title: 'Calendar Permission',
            message: 'This app needs access to your calendar to schedule payments.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );

        const writeGranted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.WRITE_CALENDAR,
          {
            title: 'Calendar Write Permission',
            message: 'This app needs permission to create calendar events for scheduled payments.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );

        return (
          granted === PermissionsAndroid.RESULTS.GRANTED &&
          writeGranted === PermissionsAndroid.RESULTS.GRANTED
        );
      } else {
        const status = await RNCalendarEvents.requestPermissions();
        return status === 'authorized';
      }
    } catch (error) {
      console.error('Error requesting calendar permissions:', error);
      return false;
    }
  }

  /**
   * Create scheduled payment with calendar event
   */
  public async createScheduledPayment(payment: ScheduledPayment): Promise<number> {
    const db = this.dbService.getDatabase();

    // Create calendar event
    let calendarEventId: string | undefined;

    const hasPermission = await this.requestPermissions();
    if (hasPermission) {
      calendarEventId = await this.createCalendarEvent(payment);
    }

    // Insert into database
    const result = await db.executeSql(
      `INSERT INTO scheduled_payments (
        contact_id, upi_id, payee_name, amount, frequency,
        start_date, next_payment_date, end_date, calendar_event_id,
        status, preferred_upi_app, note
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        payment.contact_id || null,
        payment.upi_id || null,
        payment.payee_name,
        payment.amount,
        payment.frequency,
        payment.start_date.toISOString(),
        payment.next_payment_date.toISOString(),
        payment.end_date?.toISOString() || null,
        calendarEventId || null,
        payment.status || 'active',
        payment.preferred_upi_app || null,
        payment.note || null,
      ]
    );

    return result[0].insertId;
  }

  /**
   * Create calendar event for scheduled payment
   */
  private async createCalendarEvent(payment: ScheduledPayment): Promise<string | undefined> {
    try {
      const eventTitle = `Payment: ${payment.payee_name} - ₹${payment.amount}`;
      const eventNotes = payment.note || `Scheduled ${payment.frequency} payment`;

      const eventDetails = {
        title: eventTitle,
        startDate: payment.next_payment_date.toISOString(),
        endDate: new Date(payment.next_payment_date.getTime() + 30 * 60000).toISOString(), // 30 min duration
        notes: eventNotes,
        alarms: [
          {
            date: -30, // 30 minutes before
          },
        ],
      };

      // Add recurrence rule if recurring
      if (payment.frequency !== 'once') {
        const recurrenceRule = this.getRecurrenceRule(payment.frequency);
        if (recurrenceRule) {
          Object.assign(eventDetails, { recurrenceRule });
        }
      }

      const eventId = await RNCalendarEvents.saveEvent(eventTitle, eventDetails);
      return eventId;
    } catch (error) {
      console.error('Error creating calendar event:', error);
      return undefined;
    }
  }

  /**
   * Get recurrence rule for calendar event
   */
  private getRecurrenceRule(frequency: PaymentFrequency): any {
    switch (frequency) {
      case 'daily':
        return { frequency: 'daily' };
      case 'weekly':
        return { frequency: 'weekly' };
      case 'monthly':
        return { frequency: 'monthly' };
      case 'yearly':
        return { frequency: 'yearly' };
      default:
        return null;
    }
  }

  /**
   * Get all scheduled payments
   */
  public async getScheduledPayments(status?: string): Promise<ScheduledPayment[]> {
    const db = this.dbService.getDatabase();

    let query = 'SELECT * FROM scheduled_payments WHERE 1=1';
    const params: any[] = [];

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }

    query += ' ORDER BY next_payment_date ASC';

    const result = await db.executeSql(query, params);

    const payments: ScheduledPayment[] = [];
    for (let i = 0; i < result[0].rows.length; i++) {
      payments.push(this.mapRowToScheduledPayment(result[0].rows.item(i)));
    }

    return payments;
  }

  /**
   * Get payments due today
   */
  public async getPaymentsDueToday(): Promise<ScheduledPayment[]> {
    const db = this.dbService.getDatabase();

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const result = await db.executeSql(
      `SELECT * FROM scheduled_payments
       WHERE status = 'active'
       AND next_payment_date >= ?
       AND next_payment_date < ?
       ORDER BY next_payment_date ASC`,
      [today.toISOString(), tomorrow.toISOString()]
    );

    const payments: ScheduledPayment[] = [];
    for (let i = 0; i < result[0].rows.length; i++) {
      payments.push(this.mapRowToScheduledPayment(result[0].rows.item(i)));
    }

    return payments;
  }

  /**
   * Update scheduled payment
   */
  public async updateScheduledPayment(
    id: number,
    updates: Partial<ScheduledPayment>
  ): Promise<void> {
    const db = this.dbService.getDatabase();

    const setClause: string[] = [];
    const params: any[] = [];

    if (updates.amount !== undefined) {
      setClause.push('amount = ?');
      params.push(updates.amount);
    }

    if (updates.next_payment_date) {
      setClause.push('next_payment_date = ?');
      params.push(updates.next_payment_date.toISOString());
    }

    if (updates.status) {
      setClause.push('status = ?');
      params.push(updates.status);
    }

    if (updates.preferred_upi_app) {
      setClause.push('preferred_upi_app = ?');
      params.push(updates.preferred_upi_app);
    }

    setClause.push('updated_at = CURRENT_TIMESTAMP');
    params.push(id);

    await db.executeSql(
      `UPDATE scheduled_payments SET ${setClause.join(', ')} WHERE id = ?`,
      params
    );
  }

  /**
   * Calculate next payment date
   */
  public calculateNextPaymentDate(
    currentDate: Date,
    frequency: PaymentFrequency
  ): Date {
    switch (frequency) {
      case 'daily':
        return addDays(currentDate, 1);
      case 'weekly':
        return addWeeks(currentDate, 1);
      case 'monthly':
        return addMonths(currentDate, 1);
      case 'yearly':
        return addYears(currentDate, 1);
      case 'once':
        return currentDate;
      default:
        return currentDate;
    }
  }

  /**
   * Mark payment as executed
   */
  public async markPaymentExecuted(
    scheduledPaymentId: number,
    transactionId?: number,
    success: boolean = true
  ): Promise<void> {
    const db = this.dbService.getDatabase();

    // Get current payment details
    const paymentResult = await db.executeSql(
      'SELECT * FROM scheduled_payments WHERE id = ?',
      [scheduledPaymentId]
    );

    if (paymentResult[0].rows.length === 0) {
      throw new Error('Scheduled payment not found');
    }

    const payment = this.mapRowToScheduledPayment(paymentResult[0].rows.item(0));

    // Record in payment history
    await db.executeSql(
      `INSERT INTO payment_history (
        scheduled_payment_id, transaction_id, scheduled_date,
        executed_date, status, amount
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        scheduledPaymentId,
        transactionId || null,
        payment.next_payment_date.toISOString(),
        new Date().toISOString(),
        success ? 'success' : 'failed',
        payment.amount,
      ]
    );

    // Update scheduled payment
    if (success && payment.frequency !== 'once') {
      const nextDate = this.calculateNextPaymentDate(
        payment.next_payment_date,
        payment.frequency
      );

      await db.executeSql(
        `UPDATE scheduled_payments
         SET next_payment_date = ?,
             last_executed = ?,
             execution_count = execution_count + 1,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [nextDate.toISOString(), new Date().toISOString(), scheduledPaymentId]
      );
    } else if (success && payment.frequency === 'once') {
      // Mark as completed
      await db.executeSql(
        `UPDATE scheduled_payments
         SET status = 'completed',
             last_executed = ?,
             execution_count = execution_count + 1,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [new Date().toISOString(), scheduledPaymentId]
      );
    }
  }

  /**
   * Delete scheduled payment
   */
  public async deleteScheduledPayment(id: number): Promise<void> {
    const db = this.dbService.getDatabase();

    // Get calendar event ID
    const result = await db.executeSql(
      'SELECT calendar_event_id FROM scheduled_payments WHERE id = ?',
      [id]
    );

    if (result[0].rows.length > 0) {
      const calendarEventId = result[0].rows.item(0).calendar_event_id;

      // Delete calendar event
      if (calendarEventId) {
        try {
          await RNCalendarEvents.removeEvent(calendarEventId);
        } catch (error) {
          console.error('Error removing calendar event:', error);
        }
      }
    }

    // Delete from database
    await db.executeSql('DELETE FROM scheduled_payments WHERE id = ?', [id]);
  }

  /**
   * Map database row to ScheduledPayment object
   */
  private mapRowToScheduledPayment(row: any): ScheduledPayment {
    return {
      id: row.id,
      contact_id: row.contact_id,
      upi_id: row.upi_id,
      payee_name: row.payee_name,
      amount: row.amount,
      frequency: row.frequency,
      start_date: new Date(row.start_date),
      next_payment_date: new Date(row.next_payment_date),
      end_date: row.end_date ? new Date(row.end_date) : undefined,
      calendar_event_id: row.calendar_event_id,
      status: row.status,
      preferred_upi_app: row.preferred_upi_app,
      note: row.note,
      last_executed: row.last_executed ? new Date(row.last_executed) : undefined,
      execution_count: row.execution_count,
      created_at: new Date(row.created_at),
      updated_at: new Date(row.updated_at),
    };
  }
}

export default CalendarService;
