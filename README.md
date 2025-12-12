# Auto-Pay & Financial Tracker App

A comprehensive financial management application for tracking transactions, scheduling auto-payments, and managing UPI payments with calendar integration.

## Features

### 1. Auto-Pay Scheduling
- Schedule UPI payments to contacts or UPI IDs
- Calendar-based payment scheduling
- Integration with PhonePe, GooglePay, PayTM

### 2. Transaction Tracking
- Automatic detection via SMS/Email parsing
- Manual transaction recording (ATM deposits, cash payments)
- Complete credit/debit history
- Employer salary tracking

### 3. Smart Transaction Detection
- Read SMS/Email for bank notifications
- Parse transaction details automatically
- Link employer name to salary credits
- Track self-deposits and external payments

### 4. Contact & Calendar Integration
- Select payees from contacts
- Set recurring payment schedules
- Calendar reminders for payments
- UPI ID management

## Tech Stack

### Mobile App
- **Framework**: React Native (Cross-platform Android/iOS)
- **Language**: TypeScript
- **State Management**: Redux Toolkit
- **Database**: SQLite (local) + Firebase (cloud sync)
- **UI**: React Native Paper (Material Design)

### Key Integrations
- **UPI**: PhonePe, GooglePay, PayTM deep links
- **SMS**: React Native SMS Reader
- **Email**: Gmail API / IMAP
- **Calendar**: React Native Calendar Events
- **Contacts**: React Native Contacts

### Backend Services
- **Cloud Functions**: Firebase Functions
- **Authentication**: Firebase Auth
- **Storage**: Firebase Firestore
- **Notifications**: Firebase Cloud Messaging

## Architecture

```
app/
├── src/
│   ├── components/          # Reusable UI components
│   ├── screens/             # App screens
│   ├── services/            # Business logic
│   │   ├── sms/            # SMS parsing service
│   │   ├── email/          # Email parsing service
│   │   ├── upi/            # UPI integration
│   │   ├── calendar/       # Calendar management
│   │   └── transaction/    # Transaction management
│   ├── models/              # Data models
│   ├── utils/               # Utilities
│   └── navigation/          # App navigation
├── android/                 # Android native code
├── ios/                     # iOS native code
└── firebase/                # Firebase functions
```

## Database Schema

### Transactions Table
- id, type, amount, date, category, source, destination, note, parsedFrom, employerName

### ScheduledPayments Table
- id, contactId, upiId, amount, frequency, nextDate, calendarEventId, status, preferredUpiApp

### Contacts Table
- id, name, phone, upiId, category, lastPaidDate

### Employers Table
- id, name, salaryDay, averageSalary, lastCreditDate

## Getting Started

1. Clone the repository
2. Install dependencies: `npm install`
3. Configure Firebase
4. Run on Android: `npm run android`
5. Run on iOS: `npm run ios`

## Permissions Required

- READ_SMS
- READ_CONTACTS
- READ_CALENDAR / WRITE_CALENDAR
- INTERNET
- GET_ACCOUNTS (for Gmail API)
