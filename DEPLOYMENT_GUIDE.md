# RF Platform - BTP Deployment Guide

## Prerequisites

1. **SAP BTP Account**
   - Cloud Foundry environment enabled
   - PostgreSQL service available
   - Destination service available
   - XSUAA service available

2. **Cloud Foundry CLI**
   ```bash
   # Install CF CLI
   # https://docs.cloudfoundry.org/cf-cli/install-go-cli.html
   
   # Verify installation
   cf --version
   ```

3. **MTA Build Tool**
   ```bash
   # Install MBT
   npm install -g mbt
   
   # Verify installation
   mbt --version
   ```

4. **Cloud Connector (for S/4HANA integration)**
   - Download and install SAP Cloud Connector
   - Configure connection to your S/4HANA system

## Deployment Steps

### Step 1: Prepare Your BTP Environment

```bash
# Login to Cloud Foundry
cf login -a <api-endpoint>

# Target your org and space
cf target -o <your-org> -s <your-space>

# Verify services are available
cf marketplace
```

### Step 2: Build MTA Archive

```bash
# From project root
cd /app

# Build MTA
mbt build

# This creates: mta_archives/rf-platform_1.0.0.mtar
```

### Step 3: Deploy to BTP

```bash
# Deploy the MTA archive
cf deploy mta_archives/rf-platform_1.0.0.mtar

# Monitor deployment
cf apps
cf services
```

### Step 4: Configure Services

#### 4.1 PostgreSQL Database Initialization

```bash
# Get PostgreSQL credentials
cf env rf-platform-backend

# Connect to PostgreSQL and run init scripts
# Option 1: Using cf ssh
cf ssh rf-platform-backend
node database/init-schema.js
node database/seed-data.js
exit

# Option 2: Add to package.json postinstall script
```

#### 4.2 Configure SAP Destination

1. Go to BTP Cockpit → Connectivity → Destinations
2. Create new destination with these properties:

```
Name: S4HANA_SYSTEM_DESTINATION
Type: HTTP
URL: <Your-S4HANA-System-URL>
Proxy Type: OnPremise (if using Cloud Connector)
Authentication: BasicAuthentication
User: <S4HANA-Username>
Password: <S4HANA-Password>

Additional Properties:
WebIDEEnabled: true
WebIDEUsage: odata_gen
```

#### 4.3 Assign User Roles

1. Go to BTP Cockpit → Security → Role Collections
2. Find the role collections:
   - `RF_Platform_Admin`
   - `RF_Platform_User`
3. Assign to appropriate users

### Step 5: Access the Application

```bash
# Get app URL
cf app rf-platform-frontend

# Open in browser
https://<app-url>
```

## Local Development Setup

### Backend Setup

```bash
cd backend

# Install dependencies
yarn install

# Setup PostgreSQL (if not already done)
createdb rf_platform

# Initialize database
node database/init-schema.js
node database/seed-data.js

# Start backend
yarn start
# Backend runs on http://localhost:8001
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
yarn install

# Start frontend (if needed)
# For UI5, the backend serves the static files
```

### Test the Application

```bash
# Open browser
http://localhost:8001/webapp/index.html

# Login with default credentials
Username: admin
Password: admin123
```

## Environment Variables

### Backend .env (Local Development)

```env
# PostgreSQL Configuration
PG_HOST=localhost
PG_PORT=5432
PG_DATABASE=rf_platform
PG_USER=postgres
PG_PASSWORD=postgres

# Server Configuration
PORT=8001
NODE_ENV=development

# CORS Configuration
CORS_ORIGINS=*

# Session Secret
SESSION_SECRET=your-secret-key-change-in-production

# SAP S/4HANA Destination
S4HANA_DESTINATION=S4HANA_SYSTEM_DESTINATION
```

### BTP Deployment (Automatic)

Environment variables are automatically set from bound services:
- PostgreSQL credentials from `VCAP_SERVICES`
- Destination from destination service binding
- Authentication from XSUAA service binding

## Testing

### 1. Basic Functionality Test

```bash
# Test backend health
curl http://localhost:8001/api/health

# Test authentication
curl -X POST http://localhost:8001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'

# Test RF processes list
curl http://localhost:8001/api/rf/processes \
  --cookie "connect.sid=<session-cookie>"
```

### 2. RF Transaction Flow Test

1. Login as admin/admin123
2. Select "Goods Receipt against PO (101)"
3. Enter test data:
   - PO Number: 4500000001
   - PO Item: 10
   - Material: TEST001
   - Quantity: 10
   - Storage Location: 0001
4. Review and confirm
5. Verify material document number is displayed

### 3. Configuration Test

1. Login as admin
2. Navigate to "Configuration Admin"
3. Go to "Field Mapping" tab
4. Select screen "GR101_SCREEN4"
5. Try removing a field
6. Go back to transaction and verify field is gone
7. Add field back and verify it appears

## Troubleshooting

### Database Connection Failed

```bash
# Check PostgreSQL service
cf service rf-postgres-db

# Check if database is accessible
cf ssh rf-platform-backend
psql $DATABASE_URL
```

### Backend App Crashed

```bash
# Check logs
cf logs rf-platform-backend --recent

# Common issues:
# - Database not initialized
# - Environment variables missing
# - Port conflict
```

### UI5 App Not Loading

```bash
# Check if static files are served
curl https://<app-url>/webapp/index.html

# Check OpenUI5 CDN accessibility
curl https://sdk.openui5.org/resources/sap-ui-core.js
```

### S/4HANA Connection Failed

```bash
# Check destination configuration
cf env rf-platform-backend | grep VCAP_SERVICES

# Verify Cloud Connector is running
# Check destination in BTP Cockpit
# Test connectivity to S/4HANA system
```

## Monitoring

### Application Logs

```bash
# Stream logs
cf logs rf-platform-backend

# Recent logs
cf logs rf-platform-backend --recent

# Filter by source
cf logs rf-platform-backend | grep "APP"
```

### Application Metrics

```bash
# App status
cf app rf-platform-backend

# Memory usage
cf app rf-platform-backend | grep memory

# Instances
cf scale rf-platform-backend
```

## Scaling

### Horizontal Scaling

```bash
# Scale to 2 instances
cf scale rf-platform-backend -i 2

# Scale to 3 instances
cf scale rf-platform-backend -i 3
```

### Vertical Scaling

```bash
# Increase memory
cf scale rf-platform-backend -m 1G

# Increase disk
cf scale rf-platform-backend -k 1G
```

## Backup and Recovery

### Database Backup

```bash
# Get database credentials
cf env rf-platform-backend

# Backup database
pg_dump -h <host> -U <user> -d <database> > backup.sql

# Restore database
psql -h <host> -U <user> -d <database> < backup.sql
```

### Configuration Export

```bash
# Export configuration tables
psql -h <host> -U <user> -d <database> \
  -c "COPY (SELECT * FROM rf_process_master) TO STDOUT WITH CSV HEADER" > processes.csv
  
psql -h <host> -U <user> -d <database> \
  -c "COPY (SELECT * FROM rf_field_master) TO STDOUT WITH CSV HEADER" > fields.csv
```

## Security Best Practices

1. **Change Default Passwords**
   ```sql
   UPDATE rf_users SET password_hash = '<new-hash>' WHERE username = 'admin';
   ```

2. **Use HTTPS in Production**
   - Enforced automatically in BTP

3. **Rotate Session Secrets**
   ```bash
   cf set-env rf-platform-backend SESSION_SECRET "<new-secret>"
   cf restart rf-platform-backend
   ```

4. **Regular Updates**
   ```bash
   # Update dependencies
   yarn upgrade
   
   # Rebuild and redeploy
   mbt build
   cf deploy mta_archives/rf-platform_1.0.0.mtar
   ```

## Support

For deployment issues:
- SAP BTP Support: https://support.sap.com
- Cloud Foundry Docs: https://docs.cloudfoundry.org
- RF Platform Issues: support@rfplatform.com

## Next Steps

After successful deployment:
1. ✅ Configure S/4HANA destination
2. ✅ Assign user roles
3. ✅ Test all 4 transactions
4. ✅ Configure RF devices (Zebra/Honeywell)
5. ✅ Train users
6. ✅ Go live!

---

**Deployed on SAP BTP | Powered by Node.js, PostgreSQL, and SAP UI5**
