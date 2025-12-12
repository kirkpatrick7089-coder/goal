# Auto-Pay Financial Tracker - Architecture Documentation

## Overview

This app provides comprehensive financial management for Indian UPI users, with features including:
- Automatic transaction detection from SMS/Email
- Scheduled auto-payments with calendar integration
- Manual transaction recording for cash/ATM transactions
- Employer salary tracking
- Contact-based payment management

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                         Mobile App (React Native)            │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Screens    │  │  Components  │  │  Navigation  │     │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘     │
│         │                 │                 │               │
│         └─────────────────┴─────────────────┘               │
│                         │                                    │
├─────────────────────────┼────────────────────────────────────┤
│                    Services Layer                            │
│                         │                                    │
│  ┌──────────────┬───────┴────────┬──────────────┐          │
│  │              │                │              │          │
│  ▼              ▼                ▼              ▼          │
│ ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│ │   SMS    │  │   UPI    │  │ Calendar │  │ Contact  │   │
│ │ Service  │  │ Service  │  │ Service  │  │ Service  │   │
│ └─────┬────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘   │
│       │            │             │             │           │
│       │            │             │             │           │
│  ┌────┴────────────┴─────────────┴─────────────┴────┐     │
│  │                                                     │     │
│  │         Transaction Service                        │     │
│  │                                                     │     │
│  └──────────────────────┬──────────────────────────────┘     │
│                         │                                    │
│  ┌──────────────────────┴──────────────────────────────┐    │
│  │                                                       │    │
│  │         Auto-Pay Scheduler (Background)              │    │
│  │                                                       │    │
│  └──────────────────────┬──────────────────────────────┘    │
│                         │                                    │
├─────────────────────────┼────────────────────────────────────┤
│                    Data Layer                                │
│                         │                                    │
│  ┌──────────────────────┴──────────────────────────────┐    │
│  │                                                       │    │
│  │         Database Service (SQLite)                    │    │
│  │                                                       │    │
│  └───────────────────────────────────────────────────────┘    │
│                                                               │
├─────────────────────────────────────────────────────────────┤
│                  External Integrations                        │
│                                                               │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │ PhonePe  │  │GooglePay │  │  PayTM   │  │ Firebase │   │
│  │   UPI    │  │   UPI    │  │   UPI    │  │  Cloud   │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘   │
└─────────────────────────────────────────────────────────────┘
```

## Core Components

### 1. Database Service (`DatabaseService.ts`)

**Responsibility**: Manages SQLite database initialization, schema creation, and default data.

**Key Features**:
- Singleton pattern for single database instance
- Automatic schema creation and migration
- Pre-populated with common Indian bank SMS patterns
- Default UPI app configurations

**Tables**:
- `transactions` - All financial transactions
- `scheduled_payments` - Auto-pay configurations
- `contacts` - Payee information
- `employers` - Employer details for salary tracking
- `sms_parsing_rules` - SMS parsing patterns
- `upi_apps` - Installed UPI app configurations
- `payment_history` - Execution history of scheduled payments

### 2. SMS Services

#### SmsParserService (`SmsParserService.ts`)

**Responsibility**: Parse SMS messages to extract transaction details.

**Key Features**:
- Pattern matching for Indian bank SMS formats
- Supports all major banks (SBI, HDFC, ICICI, Axis, etc.)
- Extracts: amount, transaction type, account number, UPI ID, balance
- Confidence scoring for parsed data
- Salary detection based on keywords and patterns

**Parsing Logic**:
```typescript
// Example SMS: "Rs 5000 credited to A/c XX1234 on 01-Jan-24. UPI Ref: 123456789"
parsedTransaction = {
  amount: 5000,
  type: 'credit',
  accountNumber: '1234',
  upiRef: '123456789',
  confidence: 0.9
}
```

#### SmsListenerService (`SmsListenerService.ts`)

**Responsibility**: Listen for incoming SMS and automatically create transactions.

**Key Features**:
- Real-time SMS monitoring
- Background listening capability
- Automatic transaction creation
- Employer salary detection and linking
- One-time historical SMS scan

**Flow**:
```
SMS Received → Parse SMS → Check if Bank SMS → Extract Details →
Create Transaction → Update Employer (if salary) → Store in DB
```

### 3. UPI Service (`UpiService.ts`)

**Responsibility**: Handle UPI payment integration with PhonePe, Google Pay, and PayTM.

**Key Features**:
- Deep link integration with UPI apps
- UPI ID validation
- App availability checking
- Default app preferences
- Usage statistics tracking

**Payment Flow**:
```
Create Payment Request → Validate UPI ID → Check App Installed →
Build UPI URL → Launch App → Update Stats → Return Result
```

**UPI URL Format**:
```
upi://pay?pa=receiver@bank&pn=Receiver Name&am=1000&cu=INR&tn=Payment Note
```

### 4. Calendar Service (`CalendarService.ts`)

**Responsibility**: Manage scheduled payments and calendar integration.

**Key Features**:
- Create calendar events for payments
- Recurring payment support (daily, weekly, monthly, yearly)
- Payment execution tracking
- Automatic next payment date calculation
- Payment history maintenance

**Scheduling Logic**:
```typescript
// For monthly payment
nextDate = addMonths(currentDate, 1);

// For weekly payment
nextDate = addWeeks(currentDate, 1);
```

### 5. Auto-Pay Scheduler (`AutoPayScheduler.ts`)

**Responsibility**: Background service to execute scheduled payments automatically.

**Key Features**:
- Runs in background using `BackgroundTimer`
- Checks for due payments every minute
- Automatic UPI payment initiation
- Transaction recording
- Failure handling and retry logic
- Survives app backgrounding

**Execution Flow**:
```
Timer Trigger → Check Due Payments → For Each Payment →
Get Contact/UPI Details → Initiate UPI Payment →
Create Transaction → Update Calendar → Mark as Executed
```

### 6. Transaction Service (`TransactionService.ts`)

**Responsibility**: Manage all financial transactions.

**Key Features**:
- CRUD operations for transactions
- Filtering and searching
- Balance calculation
- Monthly summaries
- Category-wise spending analysis
- Salary transaction tracking

**Analytics**:
- Total balance (credits - debits)
- Monthly summary (income vs expenses)
- Category-wise spending breakdown
- Transaction history with filters

### 7. Contact Service (`ContactService.ts`)

**Responsibility**: Manage payee contacts.

**Key Features**:
- Device contacts integration
- App-specific contact management
- Payment statistics per contact
- Frequent payees tracking
- Contact search and filtering
- UPI ID management

### 8. Employer Service (`EmployerService.ts`)

**Responsibility**: Track employer information and salary payments.

**Key Features**:
- Current employer tracking
- Salary day configuration
- Average salary calculation
- Salary credit history
- Expected salary notifications
- Multi-employer support (for job changes)

**Salary Tracking**:
```typescript
// SMS contains "salary" keyword + credit transaction
→ Link to current employer
→ Update average salary (weighted average)
→ Record salary credit date
→ Calculate next expected salary date
```

## Data Flow Diagrams

### 1. SMS Transaction Detection Flow

```
┌─────────────┐
│  SMS Inbox  │
└──────┬──────┘
       │ New SMS
       ▼
┌─────────────────┐
│ SmsListener     │
│ Service         │
└──────┬──────────┘
       │ SMS Message
       ▼
┌─────────────────┐
│ SmsParser       │ ── Parse patterns
│ Service         │ ── Extract data
└──────┬──────────┘
       │ ParsedTransaction
       ▼
┌─────────────────┐
│ Check if Salary │
└──────┬──────────┘
       │
       ├── Yes ──┐
       │         │
       │         ▼
       │    ┌─────────────┐
       │    │   Update    │
       │    │  Employer   │
       │    └─────────────┘
       │
       ▼
┌─────────────────┐
│ Transaction     │
│ Service         │ ── Create transaction
└──────┬──────────┘
       │
       ▼
┌─────────────────┐
│  SQLite DB      │
└─────────────────┘
```

### 2. Scheduled Payment Execution Flow

```
┌─────────────────┐
│ Background      │
│ Timer (1 min)   │
└──────┬──────────┘
       │ Tick
       ▼
┌─────────────────┐
│ AutoPayScheduler│
└──────┬──────────┘
       │
       ▼
┌─────────────────┐
│ Query due       │
│ payments today  │
└──────┬──────────┘
       │
       ▼
┌─────────────────┐
│ For each        │
│ payment         │
└──────┬──────────┘
       │
       ├─────────────────┐
       │                 │
       ▼                 ▼
┌─────────────┐   ┌─────────────┐
│Get Contact  │   │Get UPI ID   │
│ Details     │   │from payment │
└──────┬──────┘   └──────┬──────┘
       │                 │
       └────────┬────────┘
                ▼
       ┌─────────────────┐
       │ UPI Service     │
       │ Initiate Pay    │
       └──────┬──────────┘
                │
                ├── Success ─┐
                │            │
                │            ▼
                │    ┌──────────────┐
                │    │Create Trans- │
                │    │action Record │
                │    └──────┬───────┘
                │           │
                │           ▼
                │    ┌──────────────┐
                │    │Update Contact│
                │    │Payment Stats │
                │    └──────┬───────┘
                │           │
                │           ▼
                │    ┌──────────────┐
                │    │Calculate Next│
                │    │Payment Date  │
                │    └──────┬───────┘
                │           │
                ├── Failure ▼
                │    ┌──────────────┐
                └────┤Record Failure│
                     │in History    │
                     └──────────────┘
```

### 3. Manual Payment Flow

```
┌─────────────┐
│    User     │
│  Initiates  │
│  Payment    │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│Select/Enter │
│  Contact    │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│Enter Amount │
│and Details  │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│Select UPI   │
│    App      │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│UPI Service  │
│Build URL    │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│Launch UPI   │
│    App      │
│(PhonePe/    │
│GPay/PayTM)  │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│User Confirms│
│in UPI App   │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│Return to App│
└──────┬──────┘
       │
       ▼
┌─────────────┐
│Wait for SMS │
│Confirmation │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│SMS Parser   │
│Creates Trans│
│Automatically│
└─────────────┘
```

## Key Design Decisions

### 1. SQLite vs Cloud Storage

**Decision**: SQLite as primary storage with optional Firebase sync.

**Rationale**:
- Financial data is sensitive - local storage is more secure
- Works offline (no internet dependency)
- Faster queries for local operations
- Firebase as optional cloud backup

### 2. SMS vs Email Parsing Priority

**Decision**: SMS parsing first, email as secondary.

**Rationale**:
- SMS is instant and reliable in India
- All banks send SMS for transactions
- Email parsing requires more complex authentication
- SMS has standardized formats

### 3. Background Service vs Foreground Notifications

**Decision**: Background service for auto-pay execution.

**Rationale**:
- Automatic execution without user intervention
- Works even when app is closed
- More reliable than notification-based triggers
- Better user experience

### 4. Deep Links vs API Integration

**Decision**: Deep links for UPI payment initiation.

**Rationale**:
- No API keys or partnership required
- Works with all UPI apps universally
- Standard UPI protocol supported by all apps
- Simpler implementation

## Security Considerations

1. **Local Data Encryption**: All sensitive data stored in encrypted SQLite database
2. **No Password Storage**: App never stores UPI PINs or passwords
3. **Permission Management**: Explicit permission requests for SMS, Contacts, Calendar
4. **SMS Data Privacy**: Raw SMS stored locally only, never sent to cloud
5. **Transaction Validation**: All UPI transactions go through official UPI apps
6. **Secure Deep Links**: UPI URLs use standard secure format

## Performance Optimizations

1. **Database Indexing**: Indexes on frequently queried columns (date, type, employer_id)
2. **Lazy Loading**: Transactions loaded in batches (pagination)
3. **Background Processing**: SMS parsing in background thread
4. **Singleton Services**: Single instance of all services
5. **Efficient Queries**: Optimized SQL with proper WHERE clauses

## Future Enhancements

1. **AI-Powered Categorization**: ML model to auto-categorize transactions
2. **Budget Management**: Set budgets per category with alerts
3. **Bill Splitting**: Split payments among contacts
4. **Investment Tracking**: Track mutual funds, stocks
5. **Tax Calculation**: Automatic tax computation for salaried individuals
6. **Receipt OCR**: Scan receipts and create transactions
7. **Multi-Currency**: Support for international transactions
8. **Bank Account Sync**: Direct integration with bank APIs (when available)

## Dependencies

### Core
- React Native 0.72+
- TypeScript 5.1+
- SQLite Storage

### Services
- react-native-contacts
- react-native-calendar-events
- react-native-android-sms-listener
- react-native-background-timer
- date-fns

### Optional
- Firebase (cloud sync, auth)
- Redux Toolkit (state management)

## Development Guidelines

1. **Service Pattern**: All business logic in services (singleton pattern)
2. **Type Safety**: Full TypeScript coverage
3. **Error Handling**: Try-catch blocks with proper logging
4. **Async Operations**: All DB operations are async
5. **Transaction Atomicity**: Use DB transactions for multi-step operations
6. **Testing**: Unit tests for all services
7. **Documentation**: JSDoc comments for all public methods

## Troubleshooting

### SMS Not Being Detected
- Check SMS permissions granted
- Verify bank sender ID in parsing rules
- Check SMS format matches patterns
- Enable debug logging in SmsParserService

### Scheduled Payments Not Executing
- Verify background timer is running
- Check calendar permissions
- Ensure UPI app is installed
- Check payment date/time configuration

### UPI Payment Fails
- Verify UPI ID format (user@bank)
- Check if UPI app is installed and updated
- Ensure sufficient balance (app can't check this)
- Try different UPI app

## Contributing

See individual service files for detailed method documentation.
For architecture questions, refer to this document.
