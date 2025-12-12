-- Database Schema for Auto-Pay Financial Tracker

-- Transactions Table
CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    transaction_id TEXT UNIQUE,
    type TEXT NOT NULL CHECK(type IN ('credit', 'debit')),
    amount REAL NOT NULL,
    date DATETIME NOT NULL,
    category TEXT,
    source TEXT,
    destination TEXT,
    note TEXT,
    parsed_from TEXT CHECK(parsed_from IN ('sms', 'email', 'manual', 'upi_app')),
    employer_id INTEGER,
    upi_transaction_id TEXT,
    payment_method TEXT CHECK(payment_method IN ('upi', 'atm', 'cash', 'bank_transfer', 'other')),
    raw_message TEXT,
    is_salary BOOLEAN DEFAULT 0,
    is_recurring BOOLEAN DEFAULT 0,
    scheduled_payment_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (employer_id) REFERENCES employers(id),
    FOREIGN KEY (scheduled_payment_id) REFERENCES scheduled_payments(id)
);

-- Scheduled Payments Table
CREATE TABLE IF NOT EXISTS scheduled_payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    contact_id INTEGER,
    upi_id TEXT,
    payee_name TEXT NOT NULL,
    amount REAL NOT NULL,
    frequency TEXT NOT NULL CHECK(frequency IN ('once', 'daily', 'weekly', 'monthly', 'yearly')),
    start_date DATE NOT NULL,
    next_payment_date DATETIME NOT NULL,
    end_date DATE,
    calendar_event_id TEXT,
    status TEXT DEFAULT 'active' CHECK(status IN ('active', 'paused', 'completed', 'cancelled')),
    preferred_upi_app TEXT CHECK(preferred_upi_app IN ('phonepe', 'googlepay', 'paytm', 'any')),
    note TEXT,
    last_executed DATETIME,
    execution_count INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (contact_id) REFERENCES contacts(id)
);

-- Contacts Table
CREATE TABLE IF NOT EXISTS contacts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT,
    upi_id TEXT,
    category TEXT,
    last_paid_date DATE,
    total_paid REAL DEFAULT 0,
    payment_count INTEGER DEFAULT 0,
    is_favorite BOOLEAN DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Employers Table
CREATE TABLE IF NOT EXISTS employers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    salary_day INTEGER CHECK(salary_day >= 1 AND salary_day <= 31),
    average_salary REAL,
    last_credit_date DATE,
    last_credit_amount REAL,
    is_current BOOLEAN DEFAULT 1,
    joining_date DATE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- SMS Parsing Rules Table (for learning transaction patterns)
CREATE TABLE IF NOT EXISTS sms_parsing_rules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_id TEXT NOT NULL,
    pattern TEXT NOT NULL,
    transaction_type TEXT CHECK(transaction_type IN ('credit', 'debit')),
    bank_name TEXT,
    confidence_score REAL DEFAULT 0.5,
    success_count INTEGER DEFAULT 0,
    failure_count INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- UPI Apps Configuration
CREATE TABLE IF NOT EXISTS upi_apps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    app_name TEXT NOT NULL UNIQUE,
    package_name TEXT NOT NULL,
    is_installed BOOLEAN DEFAULT 0,
    is_default BOOLEAN DEFAULT 0,
    last_used DATETIME,
    usage_count INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Payment History (for tracking scheduled payment executions)
CREATE TABLE IF NOT EXISTS payment_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    scheduled_payment_id INTEGER NOT NULL,
    transaction_id INTEGER,
    scheduled_date DATETIME NOT NULL,
    executed_date DATETIME,
    status TEXT CHECK(status IN ('pending', 'success', 'failed', 'skipped')),
    failure_reason TEXT,
    upi_app_used TEXT,
    amount REAL NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (scheduled_payment_id) REFERENCES scheduled_payments(id),
    FOREIGN KEY (transaction_id) REFERENCES transactions(id)
);

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_transactions_employer ON transactions(employer_id);
CREATE INDEX IF NOT EXISTS idx_scheduled_payments_next_date ON scheduled_payments(next_payment_date);
CREATE INDEX IF NOT EXISTS idx_scheduled_payments_status ON scheduled_payments(status);
CREATE INDEX IF NOT EXISTS idx_contacts_name ON contacts(name);
CREATE INDEX IF NOT EXISTS idx_sms_parsing_sender ON sms_parsing_rules(sender_id);
