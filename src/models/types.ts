// Type definitions for the Auto-Pay Financial Tracker

export type TransactionType = 'credit' | 'debit';
export type ParsedFrom = 'sms' | 'email' | 'manual' | 'upi_app';
export type PaymentMethod = 'upi' | 'atm' | 'cash' | 'bank_transfer' | 'other';
export type PaymentFrequency = 'once' | 'daily' | 'weekly' | 'monthly' | 'yearly';
export type PaymentStatus = 'active' | 'paused' | 'completed' | 'cancelled';
export type UpiApp = 'phonepe' | 'googlepay' | 'paytm' | 'any';
export type ExecutionStatus = 'pending' | 'success' | 'failed' | 'skipped';

export interface Transaction {
  id?: number;
  transaction_id: string;
  type: TransactionType;
  amount: number;
  date: Date;
  category?: string;
  source?: string;
  destination?: string;
  note?: string;
  parsed_from?: ParsedFrom;
  employer_id?: number;
  upi_transaction_id?: string;
  payment_method?: PaymentMethod;
  raw_message?: string;
  is_salary?: boolean;
  is_recurring?: boolean;
  scheduled_payment_id?: number;
  created_at?: Date;
  updated_at?: Date;
}

export interface ScheduledPayment {
  id?: number;
  contact_id?: number;
  upi_id?: string;
  payee_name: string;
  amount: number;
  frequency: PaymentFrequency;
  start_date: Date;
  next_payment_date: Date;
  end_date?: Date;
  calendar_event_id?: string;
  status?: PaymentStatus;
  preferred_upi_app?: UpiApp;
  note?: string;
  last_executed?: Date;
  execution_count?: number;
  created_at?: Date;
  updated_at?: Date;
}

export interface Contact {
  id?: number;
  name: string;
  phone?: string;
  upi_id?: string;
  category?: string;
  last_paid_date?: Date;
  total_paid?: number;
  payment_count?: number;
  is_favorite?: boolean;
  created_at?: Date;
  updated_at?: Date;
}

export interface Employer {
  id?: number;
  name: string;
  salary_day?: number;
  average_salary?: number;
  last_credit_date?: Date;
  last_credit_amount?: number;
  is_current?: boolean;
  joining_date?: Date;
  created_at?: Date;
  updated_at?: Date;
}

export interface SmsParsingRule {
  id?: number;
  sender_id: string;
  pattern: string;
  transaction_type?: TransactionType;
  bank_name?: string;
  confidence_score?: number;
  success_count?: number;
  failure_count?: number;
  is_active?: boolean;
  created_at?: Date;
  updated_at?: Date;
}

export interface UpiAppConfig {
  id?: number;
  app_name: string;
  package_name: string;
  is_installed?: boolean;
  is_default?: boolean;
  last_used?: Date;
  usage_count?: number;
  created_at?: Date;
  updated_at?: Date;
}

export interface PaymentHistory {
  id?: number;
  scheduled_payment_id: number;
  transaction_id?: number;
  scheduled_date: Date;
  executed_date?: Date;
  status: ExecutionStatus;
  failure_reason?: string;
  upi_app_used?: string;
  amount: number;
  created_at?: Date;
}

export interface ParsedTransaction {
  amount: number;
  type: TransactionType;
  date: Date;
  sender?: string;
  receiver?: string;
  bank?: string;
  accountNumber?: string;
  upiId?: string;
  transactionId?: string;
  balance?: number;
  confidence: number;
}

export interface UpiPaymentParams {
  upiId: string;
  payeeName: string;
  amount: number;
  note?: string;
  transactionId?: string;
}
