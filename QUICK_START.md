# RF Platform - Quick Start Guide

## Overview

This guide helps you get the RF Platform running quickly for demo and testing purposes.

## Architecture

```
┌─────────────────────────────────────────────────┐
│           RF Inventory Management               │
│                                                 │
│  ┌───────────┐         ┌──────────────────┐    │
│  │   UI5     │────────▶│   Node.js        │    │
│  │  Frontend │         │   Backend        │    │
│  │  (SAP)    │◀────────│   (RF Engine)    │    │
│  └───────────┘         └──────────────────┘    │
│       │                        │                │
│       │                        ▼                │
│       │                 ┌──────────────┐        │
│       │                 │  PostgreSQL  │        │
│       │                 │  (Config DB) │        │
│       │                 └──────────────┘        │
│       │                        │                │
│       └────────────────────────┤                │
│                                │                │
│                                ▼                │
│                        ┌──────────────┐         │
│                        │  S/4HANA     │         │
│                        │  Adapter     │         │
│                        └──────────────┘         │
└─────────────────────────────────────────────────┘
```

## What You'll Build

A config-driven RF platform with:
- ✅ 4 inventory transactions (GR, GI, Transfer)
- ✅ Dynamic screen generation from database
- ✅ Fiori-style UI with function keys
- ✅ Scanner-ready input fields
- ✅ Admin configuration interface
- ✅ Mock S/4HANA integration

## Prerequisites

- Node.js 18+ installed
- PostgreSQL 12+ (or we'll guide you through setup)
- Modern web browser
- (Optional) RF device for testing

## Quick Start (5 minutes)

### Step 1: Verify Node.js

```bash
node --version
# Should show v18 or higher
```

### Step 2: Install Backend Dependencies

```bash
cd /app/backend
yarn install
```

### Step 3: Setup Database

#### Option A: PostgreSQL (Recommended)

```bash
# Install PostgreSQL (if not installed)
# macOS:
brew install postgresql
brew services start postgresql

# Ubuntu:
sudo apt-get install postgresql
sudo service postgresql start

# Create database
createdb rf_platform

# Initialize schema and seed data
node database/init-schema.js
node database/seed-data.js
```

#### Option B: Skip Database (Demo Mode)

If PostgreSQL is not available, the app will show connection errors but you can still explore the UI structure.

### Step 4: Start Backend

```bash
cd /app/backend
yarn start
```

Expected output:
```
🚀 RF Platform Backend Server running on port 8001
📍 Environment: development
🗄️  Database: rf_platform@localhost:5432
✨ Ready to accept requests...
```

### Step 5: Access Application

Open browser and navigate to:
```
http://localhost:8001/webapp/index.html
```

### Step 6: Login

Use default credentials:
- **Username:** `admin`
- **Password:** `admin123`

OR

- **Username:** `rfuser`
- **Password:** `user123`

## Testing Transactions

### 1. Goods Receipt against PO (Movement 101)

1. From RF Menu, select **"Goods Receipt against PO"**
2. Enter test data:
   - **PO Number:** 4500000001 (scan or type)
   - **PO Item:** 10
   - **Material:** TEST001
   - **Quantity:** 10
   - **Storage Location:** 0001
3. Press **F4** or click **"Next"** to proceed
4. Review screen shows all entered data
5. Click **"Confirm & Post"**
6. Result: Material Document number displayed

### 2. Goods Receipt without PO (Movement 501)

1. Select **"Goods Receipt without PO"**
2. Enter:
   - **Material:** TEST002
   - **Quantity:** 5
   - **Plant:** 1000
   - **Storage Location:** 0001
3. Review and post

### 3. Goods Issue to Cost Center (Movement 201)

1. Select **"Goods Issue to Cost Center"**
2. Enter:
   - **Material:** TEST003
   - **Quantity:** 3
   - **Plant:** 1000
   - **Storage Location:** 0001
   - **Cost Center:** CC1001
3. Review and post

### 4. Stock Transfer (Movement 311)

1. Select **"Stock Transfer"**
2. Enter:
   - **Material:** TEST004
   - **Quantity:** 8
   - **Plant:** 1000
   - **From Storage Location:** 0001
   - **To Storage Location:** 0002
3. Review and post

## Testing Configuration Changes

This demonstrates the **zero-code** field configuration:

### Add a New Field to a Screen

```bash
# Connect to PostgreSQL
psql rf_platform

# Add BATCH field to GR screen
INSERT INTO rf_screen_field_map (screen_id, field_id, sequence, mandatory, active)
VALUES ('GR101_SCREEN4', 'BATCH', 3, false, true);

# Refresh the transaction in browser
# The BATCH field now appears!
```

### Remove a Field from a Screen

```bash
# Deactivate field
UPDATE rf_screen_field_map 
SET active = false 
WHERE screen_id = 'GR101_SCREEN4' AND field_id = 'STORAGE_LOCATION';

# Refresh the transaction
# Storage Location field is gone!
```

### Using Admin UI

1. Login as **admin**
2. Click **"Configuration Admin"** button
3. Navigate tabs:
   - **Processes** - View all transactions
   - **Fields** - View all available fields
   - **Screen Config** - View screens per process
   - **Field Mapping** - Add/remove fields

4. To remove a field:
   - Select a process
   - Select a screen
   - Go to "Field Mapping" tab
   - Click "Remove" on any field
   - Go back to transaction - field is gone!

## Function Keys

The platform supports RF device function keys:

- **F2** - Clear all input fields
- **F3** - Back to previous screen or menu
- **F4** - Next screen / Submit
- **F7** - Focus on scan field
- **F8** - Exit to menu / Logout

## Testing with Scanner

### Keyboard Wedge Mode

1. Configure your RF scanner for keyboard wedge mode
2. Navigate to a scan field (yellow background)
3. Scan a barcode
4. The value populates automatically
5. Press Enter or F4 to proceed

### Supported Devices

- Zebra TC21/TC26 (Enterprise Browser)
- Honeywell CT40/CT60
- Any device with keyboard wedge scanner

## Database Schema Overview

```
RF_PROCESS_MASTER
├── Defines transactions (GR, GI, Transfer)
│
RF_SCREEN_MASTER
├── Defines screens for each process
│
RF_FIELD_MASTER
├── Defines all available fields
│
RF_SCREEN_FIELD_MAP ⭐ (Core Configuration)
├── Maps fields to screens
├── Controls field sequence, mandatory, visibility
│
RF_FLOW_RULES
├── Defines screen navigation flow
│
RF_CONTEXT
├── Stores active session data
│
RF_API_CONFIG
└── S/4HANA API endpoint configuration
```

## API Testing

### Test with curl

```bash
# Login
curl -X POST http://localhost:8001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}' \
  -c cookies.txt

# Get processes
curl http://localhost:8001/api/rf/processes \
  -b cookies.txt

# Start a process
curl -X POST http://localhost:8001/api/rf/startProcess \
  -H "Content-Type: application/json" \
  -d '{"processId":"IM_GR_101"}' \
  -b cookies.txt
```

## Common Issues

### 1. Database Connection Error

**Error:** `Unexpected error on idle PostgreSQL client`

**Solution:**
```bash
# Check if PostgreSQL is running
pg_isready

# Start PostgreSQL
# macOS: brew services start postgresql
# Ubuntu: sudo service postgresql start

# Verify connection
psql rf_platform -c "SELECT 1;"
```

### 2. Port Already in Use

**Error:** `Port 8001 is already in use`

**Solution:**
```bash
# Find process using port
lsof -i :8001

# Kill the process
kill -9 <PID>

# Or change port in .env
PORT=8002
```

### 3. Schema Not Initialized

**Error:** `relation "rf_process_master" does not exist`

**Solution:**
```bash
cd /app/backend
node database/init-schema.js
node database/seed-data.js
```

### 4. UI5 Resources Not Loading

**Error:** Blank screen or "sap is not defined"

**Solution:**
- Check internet connection (UI5 loads from CDN)
- Verify URL: http://localhost:8001/webapp/index.html
- Check browser console for errors

## What's Next?

### Customize for Your Needs

1. **Add New Transaction:**
   ```sql
   INSERT INTO rf_process_master 
   VALUES ('IM_GR_102', 'IM', 'Your Transaction', '102', 'PRIVATE', true);
   ```

2. **Add New Field:**
   ```sql
   INSERT INTO rf_field_master 
   VALUES ('YOUR_FIELD', 'Your Label', 'CHAR', 'SCAN', 20);
   ```

3. **Create Screens:**
   ```sql
   INSERT INTO rf_screen_master 
   VALUES ('YOUR_SCREEN1', 'IM_GR_102', 1, 'Your Screen Title', 'INPUT', true);
   ```

4. **Map Fields:**
   ```sql
   INSERT INTO rf_screen_field_map 
   VALUES (DEFAULT, 'YOUR_SCREEN1', 'YOUR_FIELD', 1, true, true);
   ```

### Deploy to BTP

See [DEPLOYMENT_GUIDE.md](/app/DEPLOYMENT_GUIDE.md) for SAP BTP deployment instructions.

### Integrate with S/4HANA

1. Setup SAP Cloud Connector
2. Configure destination in BTP
3. Update S/4HANA adapter with real BAPI calls
4. Test with actual SAP system

## Demo Video

Watch a quick demo: [Coming Soon]

## Support

- **Documentation:** /app/README_RF_PLATFORM.md
- **Deployment:** /app/DEPLOYMENT_GUIDE.md
- **Issues:** Create an issue in your repository

## Congratulations! 🎉

You now have a working RF Platform that:
- ✅ Generates screens dynamically from database
- ✅ Supports 4 inventory transactions
- ✅ Allows field configuration without code changes
- ✅ Works with RF scanners
- ✅ Provides admin configuration UI
- ✅ Ready for BTP deployment
- ✅ Integrates with S/4HANA (mock for now)

**This is the power of config-driven development!**

---

**Built with SAP UI5 + Node.js + PostgreSQL**
