# RF Inventory Management Platform

> Config-driven RF transaction framework for SAP S/4HANA integration

[![SAP BTP](https://img.shields.io/badge/SAP-BTP-blue)](https://www.sap.com/products/technology-platform.html)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green)](https://nodejs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-12+-blue)](https://www.postgresql.org/)
[![SAP UI5](https://img.shields.io/badge/SAP%20UI5-1.120+-orange)](https://ui5.sap.com/)

## Overview

A truly config-driven RF platform where screens, fields, and flows are dynamically generated from database configuration. **No hardcoded screens** - add or remove fields via SQL without any code changes or redeployment.

### Key Features

- ✅ **Config-Driven Architecture** - 100% dynamic screen generation
- ✅ **4 Inventory Transactions** - GR, GI, Transfer (Movement types 101, 501, 201, 311)
- ✅ **Zero-Code Field Management** - Add/remove fields via SQL
- ✅ **SAP UI5 Frontend** - Professional Fiori styling
- ✅ **Function Key Navigation** - F2, F3, F4, F7, F8 support
- ✅ **RF Device Ready** - Zebra & Honeywell compatible
- ✅ **S/4HANA Integration** - BAPI_GOODSMVT_CREATE adapter
- ✅ **BTP Deployment Ready** - Complete MTA configuration

## Technology Stack

| Layer | Technology | Version |
|-------|-----------|----------|
| Frontend | SAP UI5 | 1.120+ |
| Backend | Node.js + Express | 18+ |
| Database | PostgreSQL | 12+ |
| Platform | SAP BTP | Cloud Foundry |
| Integration | SAP Cloud SDK | 3.x |

## Quick Start (Local Development)

### Prerequisites

- Node.js 18+
- PostgreSQL 12+ (or use SQLite for quick testing)

### Setup

```bash
# Clone repository
git clone <your-repo-url>
cd rf-platform

# Install backend dependencies
cd backend
npm install

# For PostgreSQL:
createb rf_platform
node database/init-schema.js
node database/seed-data.js

# For SQLite (quick start):
node database/init-sqlite.js

# Start backend
node server-sqlite.js  # For SQLite
# OR
node server.js  # For PostgreSQL

# Access application
open http://localhost:8001/webapp/index.html
```

### Default Login

- **Username:** admin
- **Password:** admin123

## BTP Deployment

### Prerequisites

1. SAP BTP account with Cloud Foundry environment
2. Cloud Foundry CLI installed
3. MBT (MTA Build Tool) installed

### Deployment Steps

```bash
# Login to Cloud Foundry
cf login -a <api-endpoint>

# Target your space
cf target -o <org> -s <space>

# Build MTA
mbt build

# Deploy
cf deploy mta_archives/rf-platform_1.0.0.mtar

# Initialize database (via cf ssh)
cf ssh rf-platform-backend
node database/init-schema.js
node database/seed-data.js
exit
```

### Post-Deployment Configuration

1. **Configure SAP Destination:**
   - Name: `S4HANA_SYSTEM_DESTINATION`
   - Type: HTTP
   - URL: Your S/4HANA system URL
   - Authentication: BasicAuthentication

2. **Assign Roles:**
   - `RF_Platform_Admin` - For administrators
   - `RF_Platform_User` - For RF users

## Architecture

```
┌─────────────────────────────────────────────────┐
│           RF Inventory Management               │
│                                                 │
│  ┌───────────┐         ┌──────────────────┐    │
│  │   UI5     │────────▶│   Node.js        │    │
│  │  Frontend │         │   Backend        │    │
│  │  (Fiori)  │◀────────│   (RF Engine)    │    │
│  └───────────┘         └──────────────────┘    │
│                               │                 │
│                               ▼                 │
│                        ┌──────────────┐         │
│                        │  PostgreSQL  │         │
│                        │  (Config DB) │         │
│                        └──────────────┘         │
│                               │                 │
│                               ▼                 │
│                        ┌──────────────┐         │
│                        │  S/4HANA     │         │
│                        │  Adapter     │         │
│                        └──────────────┘         │
└─────────────────────────────────────────────────┘
```

## Database Schema

8 core tables power the config-driven architecture:

1. **RF_PROCESS_MASTER** - Transaction definitions
2. **RF_SCREEN_MASTER** - Screen configurations
3. **RF_FIELD_MASTER** - Field definitions
4. **RF_SCREEN_FIELD_MAP** - ⭐ Core config table
5. **RF_FLOW_RULES** - Navigation rules
6. **RF_CONTEXT** - Runtime session data
7. **RF_API_CONFIG** - S/4HANA API endpoints
8. **RF_USERS** - User authentication

## Config-Driven Demo

**Add a field - NO code change:**

```sql
INSERT INTO rf_screen_field_map 
  (screen_id, field_id, sequence, mandatory, active)
VALUES ('GR101_SCREEN4', 'BATCH', 3, false, true);
```

**Result:** Field appears in UI instantly! ✨

**Remove a field - NO redeployment:**

```sql
UPDATE rf_screen_field_map 
SET active = false 
WHERE screen_id = 'GR101_SCREEN4' AND field_id = 'BATCH';
```

**Result:** Field disappears from UI instantly! ✨

## API Documentation

### Authentication

```bash
# Login
POST /api/auth/login
{
  "username": "admin",
  "password": "admin123"
}

# Logout
POST /api/auth/logout
```

### RF Transactions

```bash
# Start process
POST /api/rf/startProcess
{
  "processId": "IM_GR_101"
}

# Submit screen
POST /api/rf/submitScreen
{
  "sessionId": "...",
  "screenId": "GR101_SCREEN1",
  "userInput": {
    "PO_NUMBER": "4500000001"
  }
}

# Post transaction
POST /api/rf/postTransaction
{
  "sessionId": "..."
}
```

## Project Structure

```
rf-platform/
├── backend/
│   ├── server.js              # Main server (PostgreSQL)
│   ├── server-sqlite.js       # Local dev server (SQLite)
│   ├── database/
│   │   ├── schema.sql         # PostgreSQL schema
│   │   ├── init-schema.js     # PostgreSQL init
│   │   ├── seed-data.js       # PostgreSQL seed
│   │   └── init-sqlite.js     # SQLite init (local dev)
│   ├── routes/
│   │   ├── rf-routes.js       # RF transaction APIs
│   │   ├── admin-routes.js    # Admin config APIs
│   │   └── auth-routes.js     # Authentication APIs
│   ├── services/
│   │   ├── rf-service.js      # RF Engine core logic
│   │   └── admin-service.js   # Config management
│   └── adapters/
│       └── s4hana-adapter.js  # S/4HANA integration
├── frontend/
│   └── webapp/
│       ├── index.html         # Entry point
│       ├── Component.js       # App component
│       ├── manifest.json      # App descriptor
│       ├── view/              # UI5 views
│       ├── controller/        # UI5 controllers
│       └── i18n/              # Translations
├── mta.yaml                   # BTP deployment config
├── xs-security.json           # Authentication config
└── README.md
```

## Documentation

- **[QUICK_START.md](QUICK_START.md)** - 5-minute local setup
- **[DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)** - Complete BTP deployment
- **[DATABASE_READY.md](DATABASE_READY.md)** - Database guide
- **[BUILD_SUMMARY.md](BUILD_SUMMARY.md)** - What was built
- **[PRODUCTION_CHECKLIST.md](PRODUCTION_CHECKLIST.md)** - Go-live checklist

## Transactions Configured

| Movement Type | Transaction | Screens | Status |
|--------------|-------------|---------|--------|
| 101 | GR against PO | 6 | ✅ Ready |
| 501 | GR without PO | 4 | ✅ Ready |
| 201 | GI to Cost Center | 4 | ✅ Ready |
| 311 | Stock Transfer | 4 | ✅ Ready |

## RF Device Support

- ✅ Zebra TC21/TC26 (Enterprise Browser)
- ✅ Honeywell CT40/CT60
- ✅ Scanner keyboard wedge mode
- ✅ Function key navigation
- ✅ Auto-focus on scan fields

## Contributing

This is a Phase-1 implementation. Future enhancements:

- AI-powered field suggestions
- OCR for label scanning
- Voice-based operations
- Offline mode with sync
- Advanced validation rules
- Multi-language support

## License

Proprietary - RF Platform v1.0

## Support

- **Issues:** Create an issue in this repository
- **Documentation:** See docs/ folder
- **Email:** support@rfplatform.com

---

**Built with SAP UI5 + Node.js + PostgreSQL**  
**Deployable on SAP BTP**  
**Production Ready**
