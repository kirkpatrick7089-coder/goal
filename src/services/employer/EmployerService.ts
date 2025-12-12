import { Employer } from '@models/types';
import DatabaseService from '@services/database/DatabaseService';

class EmployerService {
  private static instance: EmployerService;
  private dbService: DatabaseService;

  private constructor() {
    this.dbService = DatabaseService.getInstance();
  }

  public static getInstance(): EmployerService {
    if (!EmployerService.instance) {
      EmployerService.instance = new EmployerService();
    }
    return EmployerService.instance;
  }

  /**
   * Create employer record
   */
  public async createEmployer(employer: Employer): Promise<number> {
    const db = this.dbService.getDatabase();

    // Mark all other employers as not current
    if (employer.is_current) {
      await db.executeSql('UPDATE employers SET is_current = 0');
    }

    const result = await db.executeSql(
      `INSERT INTO employers (
        name, salary_day, average_salary, is_current, joining_date
      ) VALUES (?, ?, ?, ?, ?)`,
      [
        employer.name,
        employer.salary_day || null,
        employer.average_salary || null,
        employer.is_current ? 1 : 0,
        employer.joining_date?.toISOString() || null,
      ]
    );

    return result[0].insertId;
  }

  /**
   * Get current employer
   */
  public async getCurrentEmployer(): Promise<Employer | null> {
    const db = this.dbService.getDatabase();

    const result = await db.executeSql(
      'SELECT * FROM employers WHERE is_current = 1 LIMIT 1'
    );

    if (result[0].rows.length === 0) {
      return null;
    }

    return this.mapRowToEmployer(result[0].rows.item(0));
  }

  /**
   * Get all employers
   */
  public async getAllEmployers(): Promise<Employer[]> {
    const db = this.dbService.getDatabase();

    const result = await db.executeSql(
      'SELECT * FROM employers ORDER BY is_current DESC, created_at DESC'
    );

    const employers: Employer[] = [];
    for (let i = 0; i < result[0].rows.length; i++) {
      employers.push(this.mapRowToEmployer(result[0].rows.item(i)));
    }

    return employers;
  }

  /**
   * Update employer
   */
  public async updateEmployer(id: number, updates: Partial<Employer>): Promise<void> {
    const db = this.dbService.getDatabase();

    const setClause: string[] = [];
    const params: any[] = [];

    if (updates.name) {
      setClause.push('name = ?');
      params.push(updates.name);
    }

    if (updates.salary_day !== undefined) {
      setClause.push('salary_day = ?');
      params.push(updates.salary_day);
    }

    if (updates.average_salary !== undefined) {
      setClause.push('average_salary = ?');
      params.push(updates.average_salary);
    }

    if (updates.is_current !== undefined) {
      if (updates.is_current) {
        // Mark all others as not current
        await db.executeSql('UPDATE employers SET is_current = 0');
      }
      setClause.push('is_current = ?');
      params.push(updates.is_current ? 1 : 0);
    }

    setClause.push('updated_at = CURRENT_TIMESTAMP');
    params.push(id);

    await db.executeSql(
      `UPDATE employers SET ${setClause.join(', ')} WHERE id = ?`,
      params
    );
  }

  /**
   * Update salary information after receiving payment
   */
  public async updateSalaryInfo(
    employerId: number,
    amount: number,
    date: Date
  ): Promise<void> {
    const db = this.dbService.getDatabase();

    // Get current average salary
    const employer = await this.getEmployer(employerId);

    if (!employer) {
      throw new Error('Employer not found');
    }

    // Calculate new average (weighted average of last 3 salaries)
    const newAverage = employer.average_salary
      ? (employer.average_salary * 2 + amount) / 3
      : amount;

    await db.executeSql(
      `UPDATE employers
       SET last_credit_date = ?,
           last_credit_amount = ?,
           average_salary = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [date.toISOString(), amount, newAverage, employerId]
    );
  }

  /**
   * Get employer by ID
   */
  public async getEmployer(id: number): Promise<Employer | null> {
    const db = this.dbService.getDatabase();

    const result = await db.executeSql('SELECT * FROM employers WHERE id = ?', [id]);

    if (result[0].rows.length === 0) {
      return null;
    }

    return this.mapRowToEmployer(result[0].rows.item(0));
  }

  /**
   * Get salary statistics
   */
  public async getSalaryStatistics(employerId?: number): Promise<{
    totalReceived: number;
    averageSalary: number;
    lastSalary?: number;
    lastSalaryDate?: Date;
    monthlyCount: number;
  }> {
    const db = this.dbService.getDatabase();

    let query = `
      SELECT
        COUNT(*) as monthly_count,
        SUM(amount) as total_received,
        AVG(amount) as average_salary,
        MAX(date) as last_salary_date
      FROM transactions
      WHERE is_salary = 1
    `;

    const params: any[] = [];

    if (employerId) {
      query += ' AND employer_id = ?';
      params.push(employerId);
    }

    const result = await db.executeSql(query, params);

    const row = result[0].rows.item(0);

    // Get last salary amount
    let lastSalary: number | undefined;
    if (row.last_salary_date) {
      const lastSalaryResult = await db.executeSql(
        `SELECT amount FROM transactions
         WHERE is_salary = 1 AND date = ?
         ${employerId ? 'AND employer_id = ?' : ''}
         LIMIT 1`,
        employerId
          ? [row.last_salary_date, employerId]
          : [row.last_salary_date]
      );

      if (lastSalaryResult[0].rows.length > 0) {
        lastSalary = lastSalaryResult[0].rows.item(0).amount;
      }
    }

    return {
      totalReceived: row.total_received || 0,
      averageSalary: row.average_salary || 0,
      lastSalary,
      lastSalaryDate: row.last_salary_date ? new Date(row.last_salary_date) : undefined,
      monthlyCount: row.monthly_count,
    };
  }

  /**
   * Delete employer
   */
  public async deleteEmployer(id: number): Promise<void> {
    const db = this.dbService.getDatabase();
    await db.executeSql('DELETE FROM employers WHERE id = ?', [id]);
  }

  /**
   * Check if salary is expected soon
   */
  public async checkSalaryExpected(): Promise<{
    isExpected: boolean;
    employer?: Employer;
    expectedDate?: Date;
  }> {
    const employer = await this.getCurrentEmployer();

    if (!employer || !employer.salary_day) {
      return { isExpected: false };
    }

    const today = new Date();
    const currentDay = today.getDate();

    // Check if we're within 3 days of salary day
    const daysDiff = Math.abs(currentDay - employer.salary_day);

    if (daysDiff <= 3) {
      const expectedDate = new Date(
        today.getFullYear(),
        today.getMonth(),
        employer.salary_day
      );

      return {
        isExpected: true,
        employer,
        expectedDate,
      };
    }

    return { isExpected: false };
  }

  /**
   * Map database row to Employer object
   */
  private mapRowToEmployer(row: any): Employer {
    return {
      id: row.id,
      name: row.name,
      salary_day: row.salary_day,
      average_salary: row.average_salary,
      last_credit_date: row.last_credit_date ? new Date(row.last_credit_date) : undefined,
      last_credit_amount: row.last_credit_amount,
      is_current: Boolean(row.is_current),
      joining_date: row.joining_date ? new Date(row.joining_date) : undefined,
      created_at: new Date(row.created_at),
      updated_at: new Date(row.updated_at),
    };
  }
}

export default EmployerService;
