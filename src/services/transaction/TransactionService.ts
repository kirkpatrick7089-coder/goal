import { Transaction, TransactionType } from '@models/types';
import DatabaseService from '@services/database/DatabaseService';
import SQLite from 'react-native-sqlite-storage';

class TransactionService {
  private static instance: TransactionService;
  private dbService: DatabaseService;

  private constructor() {
    this.dbService = DatabaseService.getInstance();
  }

  public static getInstance(): TransactionService {
    if (!TransactionService.instance) {
      TransactionService.instance = new TransactionService();
    }
    return TransactionService.instance;
  }

  /**
   * Create a new transaction
   */
  public async createTransaction(transaction: Transaction): Promise<number> {
    const db = this.dbService.getDatabase();

    const result = await db.executeSql(
      `INSERT INTO transactions (
        transaction_id, type, amount, date, category, source, destination,
        note, parsed_from, employer_id, upi_transaction_id, payment_method,
        raw_message, is_salary, is_recurring, scheduled_payment_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        transaction.transaction_id,
        transaction.type,
        transaction.amount,
        transaction.date.toISOString(),
        transaction.category || null,
        transaction.source || null,
        transaction.destination || null,
        transaction.note || null,
        transaction.parsed_from || null,
        transaction.employer_id || null,
        transaction.upi_transaction_id || null,
        transaction.payment_method || null,
        transaction.raw_message || null,
        transaction.is_salary ? 1 : 0,
        transaction.is_recurring ? 1 : 0,
        transaction.scheduled_payment_id || null,
      ]
    );

    return result[0].insertId;
  }

  /**
   * Get transaction by ID
   */
  public async getTransaction(id: number): Promise<Transaction | null> {
    const db = this.dbService.getDatabase();

    const result = await db.executeSql('SELECT * FROM transactions WHERE id = ?', [id]);

    if (result[0].rows.length === 0) {
      return null;
    }

    return this.mapRowToTransaction(result[0].rows.item(0));
  }

  /**
   * Get all transactions with filters
   */
  public async getTransactions(filters?: {
    type?: TransactionType;
    startDate?: Date;
    endDate?: Date;
    category?: string;
    employerId?: number;
    limit?: number;
    offset?: number;
  }): Promise<Transaction[]> {
    const db = this.dbService.getDatabase();

    let query = 'SELECT * FROM transactions WHERE 1=1';
    const params: any[] = [];

    if (filters?.type) {
      query += ' AND type = ?';
      params.push(filters.type);
    }

    if (filters?.startDate) {
      query += ' AND date >= ?';
      params.push(filters.startDate.toISOString());
    }

    if (filters?.endDate) {
      query += ' AND date <= ?';
      params.push(filters.endDate.toISOString());
    }

    if (filters?.category) {
      query += ' AND category = ?';
      params.push(filters.category);
    }

    if (filters?.employerId) {
      query += ' AND employer_id = ?';
      params.push(filters.employerId);
    }

    query += ' ORDER BY date DESC';

    if (filters?.limit) {
      query += ' LIMIT ?';
      params.push(filters.limit);

      if (filters?.offset) {
        query += ' OFFSET ?';
        params.push(filters.offset);
      }
    }

    const result = await db.executeSql(query, params);

    const transactions: Transaction[] = [];
    for (let i = 0; i < result[0].rows.length; i++) {
      transactions.push(this.mapRowToTransaction(result[0].rows.item(i)));
    }

    return transactions;
  }

  /**
   * Get total balance (credits - debits)
   */
  public async getTotalBalance(): Promise<number> {
    const db = this.dbService.getDatabase();

    const result = await db.executeSql(
      `SELECT
        (SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE type = 'credit') -
        (SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE type = 'debit')
        as balance`
    );

    return result[0].rows.item(0).balance;
  }

  /**
   * Get monthly summary
   */
  public async getMonthlySummary(year: number, month: number): Promise<{
    totalCredits: number;
    totalDebits: number;
    balance: number;
    transactionCount: number;
  }> {
    const db = this.dbService.getDatabase();

    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    const result = await db.executeSql(
      `SELECT
        (SELECT COALESCE(SUM(amount), 0) FROM transactions
         WHERE type = 'credit' AND date >= ? AND date <= ?) as total_credits,
        (SELECT COALESCE(SUM(amount), 0) FROM transactions
         WHERE type = 'debit' AND date >= ? AND date <= ?) as total_debits,
        COUNT(*) as transaction_count
       FROM transactions
       WHERE date >= ? AND date <= ?`,
      [
        startDate.toISOString(),
        endDate.toISOString(),
        startDate.toISOString(),
        endDate.toISOString(),
        startDate.toISOString(),
        endDate.toISOString(),
      ]
    );

    const row = result[0].rows.item(0);

    return {
      totalCredits: row.total_credits,
      totalDebits: row.total_debits,
      balance: row.total_credits - row.total_debits,
      transactionCount: row.transaction_count,
    };
  }

  /**
   * Get category-wise spending
   */
  public async getCategoryWiseSpending(
    startDate?: Date,
    endDate?: Date
  ): Promise<Array<{ category: string; amount: number; count: number }>> {
    const db = this.dbService.getDatabase();

    let query = `
      SELECT
        COALESCE(category, 'Uncategorized') as category,
        SUM(amount) as amount,
        COUNT(*) as count
      FROM transactions
      WHERE type = 'debit'
    `;

    const params: any[] = [];

    if (startDate) {
      query += ' AND date >= ?';
      params.push(startDate.toISOString());
    }

    if (endDate) {
      query += ' AND date <= ?';
      params.push(endDate.toISOString());
    }

    query += ' GROUP BY category ORDER BY amount DESC';

    const result = await db.executeSql(query, params);

    const categories = [];
    for (let i = 0; i < result[0].rows.length; i++) {
      categories.push(result[0].rows.item(i));
    }

    return categories;
  }

  /**
   * Update transaction category
   */
  public async updateCategory(id: number, category: string): Promise<void> {
    const db = this.dbService.getDatabase();

    await db.executeSql(
      'UPDATE transactions SET category = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [category, id]
    );
  }

  /**
   * Delete transaction
   */
  public async deleteTransaction(id: number): Promise<void> {
    const db = this.dbService.getDatabase();
    await db.executeSql('DELETE FROM transactions WHERE id = ?', [id]);
  }

  /**
   * Search transactions
   */
  public async searchTransactions(searchTerm: string): Promise<Transaction[]> {
    const db = this.dbService.getDatabase();

    const result = await db.executeSql(
      `SELECT * FROM transactions
       WHERE source LIKE ? OR destination LIKE ? OR note LIKE ? OR category LIKE ?
       ORDER BY date DESC
       LIMIT 50`,
      [`%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`]
    );

    const transactions: Transaction[] = [];
    for (let i = 0; i < result[0].rows.length; i++) {
      transactions.push(this.mapRowToTransaction(result[0].rows.item(i)));
    }

    return transactions;
  }

  /**
   * Map database row to Transaction object
   */
  private mapRowToTransaction(row: any): Transaction {
    return {
      id: row.id,
      transaction_id: row.transaction_id,
      type: row.type,
      amount: row.amount,
      date: new Date(row.date),
      category: row.category,
      source: row.source,
      destination: row.destination,
      note: row.note,
      parsed_from: row.parsed_from,
      employer_id: row.employer_id,
      upi_transaction_id: row.upi_transaction_id,
      payment_method: row.payment_method,
      raw_message: row.raw_message,
      is_salary: Boolean(row.is_salary),
      is_recurring: Boolean(row.is_recurring),
      scheduled_payment_id: row.scheduled_payment_id,
      created_at: new Date(row.created_at),
      updated_at: new Date(row.updated_at),
    };
  }
}

export default TransactionService;
