# Setup Guide - Auto-Pay Financial Tracker

## Prerequisites

- Node.js 16+ and npm 8+
- React Native development environment set up
- Android Studio (for Android development)
- Xcode (for iOS development, macOS only)

## Installation Steps

### 1. Clone the Repository

```bash
git clone <repository-url>
cd autopay-financial-tracker
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Android Setup

#### Install Android Dependencies

```bash
cd android
./gradlew clean
cd ..
```

#### Configure Permissions

The app requires the following permissions (already configured in `AndroidManifest.xml`):

```xml
<uses-permission android:name="android.permission.READ_SMS" />
<uses-permission android:name="android.permission.RECEIVE_SMS" />
<uses-permission android:name="android.permission.READ_CONTACTS" />
<uses-permission android:name="android.permission.READ_CALENDAR" />
<uses-permission android:name="android.permission.WRITE_CALENDAR" />
<uses-permission android:name="android.permission.INTERNET" />
```

### 4. iOS Setup (Optional)

```bash
cd ios
pod install
cd ..
```

### 5. Firebase Configuration (Optional - for cloud sync)

1. Create a Firebase project at https://console.firebase.google.com
2. Download `google-services.json` (Android) and place in `android/app/`
3. Download `GoogleService-Info.plist` (iOS) and place in `ios/`
4. Update Firebase config in the app

## Running the App

### Android

```bash
npm run android
```

Or using React Native CLI:

```bash
npx react-native run-android
```

### iOS

```bash
npm run ios
```

Or using React Native CLI:

```bash
npx react-native run-ios
```

## Initial Configuration

### 1. First Launch Setup

When you first launch the app:

1. **Grant Permissions**: The app will request:
   - SMS read/receive permissions
   - Contacts access
   - Calendar access

2. **Set Up Employer** (Optional):
   - Navigate to Settings → Employer
   - Add your employer name
   - Set salary day (e.g., 1st, 5th, 30th of month)
   - This enables automatic salary tracking

3. **Configure UPI Apps**:
   - The app will auto-detect installed UPI apps
   - Set your preferred default app
   - Available: PhonePe, Google Pay, PayTM

### 2. Import Existing SMS History

To automatically import past transactions:

```typescript
// In the app
Settings → SMS Sync → Scan Historical SMS → Select days (30/60/90)
```

This will:
- Scan SMS inbox for bank messages
- Parse and create transactions
- Link salary credits to employer
- Populate transaction history

### 3. Add Contacts

Two ways to add payees:

**Option 1: Import from Device**
```typescript
Contacts → Import → Select from device contacts → Save
```

**Option 2: Manual Entry**
```typescript
Contacts → Add New → Enter name, phone, UPI ID → Save
```

### 4. Schedule Your First Auto-Payment

```typescript
1. Go to Scheduled Payments
2. Tap "Add New Payment"
3. Fill in details:
   - Payee: Select contact or enter UPI ID
   - Amount: ₹ amount
   - Frequency: Daily/Weekly/Monthly/Once
   - Start Date: Select date
   - Time: Select time
   - Preferred UPI App: PhonePe/GPay/PayTM
4. Save
```

The payment will:
- Create a calendar event
- Execute automatically at scheduled time
- Send you a notification
- Create transaction record

## Features Overview

### 1. Auto-Detection of Transactions (SMS-based)

**How it works**:
- App listens for SMS from banks
- Automatically parses transaction details
- Creates transaction records in real-time
- No manual entry needed for UPI/bank transactions

**Supported Banks**: All major Indian banks including:
- State Bank of India (SBI)
- HDFC Bank
- ICICI Bank
- Axis Bank
- Punjab National Bank
- And more...

**Example SMS**:
```
HDFCBK: Rs 5000 credited to A/c XX1234 on 01-Jan-24 by UPI.
UPI Ref: 123456789. Avl Bal: Rs 10000
```

Will automatically create:
```
Type: Credit
Amount: ₹5000
Date: 01-Jan-24
Method: UPI
Reference: 123456789
```

### 2. Manual Transaction Entry

For cash, ATM, or transactions outside UPI:

```typescript
1. Home → Add Transaction (+ button)
2. Select Type: Credit/Debit
3. Enter Amount
4. Select Category: Food/Transport/Bills/etc.
5. Add Note (optional)
6. Select Date & Time
7. Save
```

### 3. Salary Tracking

**Setup**:
```typescript
Settings → Employer → Add Employer
- Name: Company Name
- Salary Day: 1-31
- Joining Date (optional)
```

**Automatic Detection**:
- SMS containing "salary" keyword + credit
- Amount similar to previous salaries
- Automatically linked to employer

**View Statistics**:
```typescript
Dashboard → Salary Stats
- Total salary received
- Average monthly salary
- Last salary date & amount
- Expected next salary date
```

### 4. Scheduled Auto-Payments

**Use Cases**:
- Monthly rent payments
- Weekly grocery vendor
- Daily milk delivery
- Yearly subscriptions
- One-time future payments

**Features**:
- Calendar integration with reminders
- Multiple UPI app support
- Automatic retry on failure
- Payment history tracking
- Pause/Resume/Cancel anytime

### 5. Contact Management

**Features**:
- Import from device contacts
- Store UPI IDs
- Payment history per contact
- Frequent payees list
- Quick pay shortcuts

### 6. Analytics & Reports

**Available Reports**:
- Monthly summary (income vs expense)
- Category-wise spending
- Payment trends
- Balance tracking
- Custom date ranges

**Access**:
```typescript
Analytics → Select Report Type → View
```

## Common Use Cases

### Use Case 1: Monthly Rent Auto-Pay

```typescript
1. Add landlord to contacts with UPI ID
2. Create scheduled payment:
   - Payee: Landlord
   - Amount: ₹15000
   - Frequency: Monthly
   - Date: 1st of every month
   - Time: 10:00 AM
3. App will automatically pay on 1st of each month
4. You'll receive notification before payment
5. Transaction recorded automatically
```

### Use Case 2: Track ATM Cash Withdrawals

```typescript
1. Withdraw ₹5000 from ATM
2. SMS received: "Rs 5000 withdrawn from ATM"
3. App auto-creates debit transaction
4. Categorized as "Cash Withdrawal"
5. Reflected in balance immediately
```

### Use Case 3: Salary Credit Tracking

```typescript
1. Set employer: "XYZ Company", Salary Day: 5
2. On 5th, salary credited via NEFT
3. SMS: "Rs 50000 credited to A/c by NEFT from XYZ Company"
4. App detects "salary" keyword
5. Links to employer automatically
6. Updates salary statistics
7. Shown separately in salary dashboard
```

### Use Case 4: Splitting Bills with Friends

```typescript
1. Pay ₹3000 for group dinner via UPI
2. App records debit transaction
3. Manually add 3 credit transactions:
   - Friend A: ₹1000 (expected)
   - Friend B: ₹1000 (expected)
   - Friend C: ₹1000 (expected)
4. When friends pay, SMS auto-detection marks as received
5. Balance settles automatically
```

## Troubleshooting

### Problem: SMS Not Being Detected

**Solution**:
1. Check SMS permissions: Settings → Permissions → SMS → Allow
2. Verify bank sender ID is recognized
3. Go to Settings → SMS Parsing Rules → Check patterns
4. Enable debug mode to see raw SMS
5. If needed, add custom parsing rule

### Problem: Scheduled Payment Didn't Execute

**Checklist**:
- ✓ Is the scheduled date/time correct?
- ✓ Is the payment status "Active"?
- ✓ Is UPI app installed?
- ✓ Does contact have valid UPI ID?
- ✓ Is background service running?
- ✓ Check payment history for failure reason

**Fix**:
```typescript
Settings → Background Service → Restart
Or
Scheduled Payments → Select payment → Execute Now
```

### Problem: UPI Payment Fails

**Common Reasons**:
1. Invalid UPI ID format
2. UPI app not installed/updated
3. Network connection issue
4. Daily limit exceeded (bank side)

**Solution**:
1. Verify UPI ID: should be `username@bank`
2. Update UPI app to latest version
3. Try different UPI app
4. Check with contact if UPI ID is active

### Problem: Duplicate Transactions

**Reason**: SMS might create transaction, then manual entry duplicates it

**Solution**:
```typescript
1. Go to Transactions → Search for duplicate
2. Swipe to delete duplicate entry
3. Or: Settings → SMS Detection → Disable (if you prefer manual entry)
```

### Problem: Battery Drain

**Reason**: Background service running continuously

**Solution**:
```typescript
1. Settings → Auto-Pay → Adjust check interval
2. Default: 1 minute, Try: 5 or 10 minutes
3. Or: Disable auto-pay if not needed
4. Keep SMS detection (uses minimal battery)
```

## Advanced Configuration

### Custom SMS Parsing Rules

For banks not auto-detected:

```typescript
1. Settings → SMS Parsing Rules → Add Rule
2. Sender ID: Bank's sender (e.g., "MYBANKID")
3. Pattern: regex pattern (e.g., "credited|debited")
4. Bank Name: Your bank name
5. Save and test with recent SMS
```

### Export/Import Data

**Export to CSV**:
```typescript
Settings → Data → Export Transactions → Select date range → Export
```

**Import from CSV**:
```typescript
Settings → Data → Import → Select CSV file → Map columns → Import
```

### Backup & Restore

**Local Backup**:
```typescript
Settings → Backup → Create Backup → Save to device
```

**Cloud Backup** (if Firebase configured):
```typescript
Settings → Cloud Sync → Enable → Auto-backup daily
```

**Restore**:
```typescript
Settings → Restore → Select backup file → Restore
```

## Security Best Practices

1. **Enable App Lock**: Settings → Security → Enable PIN/Fingerprint
2. **Regular Backups**: Weekly local backups recommended
3. **Review Permissions**: Only grant necessary permissions
4. **Check Scheduled Payments**: Review weekly to prevent unauthorized payments
5. **Monitor Transactions**: Daily check for unusual activities

## Performance Tips

1. **Archive Old Transactions**: After 1 year, archive to reduce DB size
2. **Clear SMS Cache**: Settings → Clear old parsed SMS data
3. **Limit Active Schedules**: Keep only active scheduled payments
4. **Disable Unused Features**: If not using auto-pay, disable background service

## Getting Help

- **Documentation**: Check `ARCHITECTURE.md` for technical details
- **FAQs**: See app Settings → Help → FAQs
- **Support**: Email support or create GitHub issue
- **Community**: Join user forum for tips and tricks

## Development Mode

For developers:

```bash
# Enable debug mode
npm run android -- --variant=debug

# View logs
npx react-native log-android

# Clear app data
adb shell pm clear <package-name>

# Test background service
adb shell am broadcast -a com.yourapp.TEST_SCHEDULER
```

## Next Steps

1. ✅ Complete initial setup
2. ✅ Import historical SMS (optional)
3. ✅ Add employer for salary tracking
4. ✅ Set up first scheduled payment
5. ✅ Explore analytics dashboard
6. ✅ Customize categories
7. ✅ Enable cloud backup (optional)

Enjoy automatic financial tracking! 🎉
