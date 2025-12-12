import { ParsedTransaction, TransactionType } from '@models/types';
import DatabaseService from '@services/database/DatabaseService';

interface SmsMessage {
  address: string;
  body: string;
  date: number;
}

class SmsParserService {
  private static instance: SmsParserService;
  private dbService: DatabaseService;

  // Common Indian bank SMS patterns
  private readonly bankPatterns = {
    // Amount patterns
    amount: /(?:rs\.?|inr|₹)\s*(\d+(?:,\d+)*(?:\.\d{2})?)/i,

    // Transaction type patterns
    credited: /credited|deposit|received|cr\b/i,
    debited: /debited|debit|withdrawn|spent|dr\b|paid/i,

    // Account patterns
    account: /a\/c\s*(?:no\.?|number)?\s*[x*]*(\d{4,})/i,

    // UPI patterns
    upiId: /([a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+)/,
    upiRef: /(?:upi ref|ref no|utr|txn id)[:\s]*([a-zA-Z0-9]+)/i,

    // Date/Time patterns
    date: /(\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4})/,

    // Balance patterns
    balance: /(?:balance|bal|avl bal)[:\s]*(?:rs\.?|inr|₹)?\s*(\d+(?:,\d+)*(?:\.\d{2})?)/i,

    // Common Indian banks sender IDs
    bankSenders: /^(SBIINB|HDFCBK|ICICIB|AXISBK|PNBSMS|BOISMS|KOTAKB|YESBNK|INDBK|UNIONI|CBSSBI|SBIUPI)/,
  };

  private constructor() {
    this.dbService = DatabaseService.getInstance();
  }

  public static getInstance(): SmsParserService {
    if (!SmsParserService.instance) {
      SmsParserService.instance = new SmsParserService();
    }
    return SmsParserService.instance;
  }

  /**
   * Parse SMS message to extract transaction details
   */
  public async parseSms(message: SmsMessage): Promise<ParsedTransaction | null> {
    try {
      // Check if it's a bank SMS
      if (!this.isBankSms(message.address)) {
        return null;
      }

      const body = message.body;

      // Extract amount
      const amount = this.extractAmount(body);
      if (!amount) {
        return null;
      }

      // Determine transaction type
      const type = this.extractTransactionType(body);
      if (!type) {
        return null;
      }

      // Extract additional details
      const parsedTransaction: ParsedTransaction = {
        amount,
        type,
        date: new Date(message.date),
        sender: message.address,
        bank: this.extractBankName(message.address),
        accountNumber: this.extractAccountNumber(body),
        upiId: this.extractUpiId(body),
        transactionId: this.extractTransactionId(body),
        balance: this.extractBalance(body),
        confidence: this.calculateConfidence(body, type, amount),
      };

      return parsedTransaction;
    } catch (error) {
      console.error('Error parsing SMS:', error);
      return null;
    }
  }

  /**
   * Check if the SMS is from a bank
   */
  private isBankSms(sender: string): boolean {
    return this.bankPatterns.bankSenders.test(sender) ||
           sender.length === 6 || // Most bank sender IDs are 6 characters
           /bank|upi|paytm|phonepe|gpay/i.test(sender);
  }

  /**
   * Extract amount from SMS
   */
  private extractAmount(body: string): number | null {
    const match = body.match(this.bankPatterns.amount);
    if (match) {
      const amountStr = match[1].replace(/,/g, '');
      return parseFloat(amountStr);
    }
    return null;
  }

  /**
   * Determine if transaction is credit or debit
   */
  private extractTransactionType(body: string): TransactionType | null {
    if (this.bankPatterns.credited.test(body)) {
      return 'credit';
    } else if (this.bankPatterns.debited.test(body)) {
      return 'debit';
    }
    return null;
  }

  /**
   * Extract bank name from sender ID
   */
  private extractBankName(sender: string): string | undefined {
    const bankMap: { [key: string]: string } = {
      SBIINB: 'State Bank of India',
      HDFCBK: 'HDFC Bank',
      ICICIB: 'ICICI Bank',
      AXISBK: 'Axis Bank',
      PNBSMS: 'Punjab National Bank',
      BOISMS: 'Bank of India',
      KOTAKB: 'Kotak Mahindra Bank',
      YESBNK: 'Yes Bank',
      INDBK: 'IndusInd Bank',
      UNIONI: 'Union Bank of India',
    };

    for (const [key, value] of Object.entries(bankMap)) {
      if (sender.includes(key)) {
        return value;
      }
    }

    return sender;
  }

  /**
   * Extract account number from SMS
   */
  private extractAccountNumber(body: string): string | undefined {
    const match = body.match(this.bankPatterns.account);
    return match ? match[1] : undefined;
  }

  /**
   * Extract UPI ID from SMS
   */
  private extractUpiId(body: string): string | undefined {
    const match = body.match(this.bankPatterns.upiId);
    return match ? match[1] : undefined;
  }

  /**
   * Extract transaction ID from SMS
   */
  private extractTransactionId(body: string): string | undefined {
    const match = body.match(this.bankPatterns.upiRef);
    return match ? match[1] : undefined;
  }

  /**
   * Extract balance from SMS
   */
  private extractBalance(body: string): number | undefined {
    const match = body.match(this.bankPatterns.balance);
    if (match) {
      const balanceStr = match[1].replace(/,/g, '');
      return parseFloat(balanceStr);
    }
    return undefined;
  }

  /**
   * Calculate confidence score for parsed transaction
   */
  private calculateConfidence(body: string, type: TransactionType, amount: number): number {
    let confidence = 0.5;

    // Increase confidence if we found transaction type
    if (type) confidence += 0.2;

    // Increase confidence if amount is reasonable
    if (amount > 0 && amount < 1000000) confidence += 0.1;

    // Increase confidence if we found transaction ID
    if (this.bankPatterns.upiRef.test(body)) confidence += 0.1;

    // Increase confidence if we found account number
    if (this.bankPatterns.account.test(body)) confidence += 0.1;

    return Math.min(confidence, 1.0);
  }

  /**
   * Check if SMS might be a salary credit based on patterns
   */
  public async checkIfSalary(
    parsedTransaction: ParsedTransaction,
    smsBody: string
  ): Promise<{ isSalary: boolean; employerId?: number }> {
    // Check for common salary keywords
    const salaryKeywords = /salary|sal cr|payroll|monthly pay|compensation/i;

    if (!salaryKeywords.test(smsBody) || parsedTransaction.type !== 'credit') {
      return { isSalary: false };
    }

    // Try to find employer in database
    const db = this.dbService.getDatabase();
    const result = await db.executeSql(
      'SELECT id, name, average_salary FROM employers WHERE is_current = 1'
    );

    if (result[0].rows.length > 0) {
      const employer = result[0].rows.item(0);

      // Check if amount matches average salary (within 20% variance)
      if (employer.average_salary) {
        const variance = Math.abs(parsedTransaction.amount - employer.average_salary) / employer.average_salary;
        if (variance < 0.2) {
          return { isSalary: true, employerId: employer.id };
        }
      }
    }

    return { isSalary: true }; // Keyword match but no employer found
  }

  /**
   * Enhanced parsing for UPI transactions
   */
  public parseUpiTransaction(body: string): {
    fromUpi?: string;
    toUpi?: string;
    merchantName?: string;
  } {
    const result: any = {};

    // Extract UPI IDs
    const upiMatches = body.match(new RegExp(this.bankPatterns.upiId, 'g'));
    if (upiMatches && upiMatches.length >= 2) {
      result.fromUpi = upiMatches[0];
      result.toUpi = upiMatches[1];
    } else if (upiMatches && upiMatches.length === 1) {
      result.toUpi = upiMatches[0];
    }

    // Extract merchant name
    const merchantPattern = /(?:to|from)\s+([A-Za-z\s&]+?)(?:\s+on|\s+via|\s+using|\.)/i;
    const merchantMatch = body.match(merchantPattern);
    if (merchantMatch) {
      result.merchantName = merchantMatch[1].trim();
    }

    return result;
  }
}

export default SmsParserService;
