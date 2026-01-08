# Deployment with Your Existing PostgreSQL Service

## Your PostgreSQL Service Details

**Service Information:**
- **Instance ID:** aee790df-b48b-48cc-96b3-db432a62390e
- **Service:** PostgreSQL, Hyperscaler Option
- **Service Technical Name:** postgresql-db
- **Plan:** free (Free Tier)
- **Status:** Created ✅
- **Runtime:** Cloud Foundry
- **Scope:** dev

---

## Step 1: Verify Service Availability

```bash
# Login to Cloud Foundry
cf login

# Target the dev space where your service exists
cf target -s dev

# Verify your PostgreSQL service is visible
cf services

# Should show:
# postgresql-db   postgresql-db   free   create succeeded
```

---

## Step 2: Push Code to GitHub

```bash
cd /app

# Initialize git (if not already done)
git init

# Add all files
git add .

# Commit
git commit -m "RF Platform - Ready for BTP deployment with existing PostgreSQL"

# Add your GitHub remote
git remote add origin https://github.com/YOUR-USERNAME/rf-platform.git

# Push
git push -u origin main
```

---

## Step 3: Clone on Deployment Machine

```bash
# Clone from GitHub
git clone https://github.com/YOUR-USERNAME/rf-platform.git
cd rf-platform

# Install dependencies
cd backend
npm install
cd ..
```

---

## Step 4: Build MTA Archive

```bash
# Install MBT if not already installed
npm install -g mbt

# Build MTA
mbt build

# This creates: mta_archives/rf-platform_1.0.0.mtar
```

---

## Step 5: Deploy to BTP

```bash
# Make sure you're in the correct space
cf target -s dev

# Deploy
cf deploy mta_archives/rf-platform_1.0.0.mtar

# Deployment will:
# ✅ Deploy backend app
# ✅ Deploy frontend app  
# ✅ Bind to your existing postgresql-db service
# ✅ Create destination service
# ✅ Create XSUAA service
# ✅ Set up routes
```

**Expected Output:**
```
Deploying multi-target app archive...
...
Application "rf-platform-backend" started and available at...
Application "rf-platform-frontend" started and available at...
Process finished.
```

---

## Step 6: Initialize Database Schema

Your PostgreSQL database is empty. We need to create tables and seed data:

```bash
# SSH into backend app
cf ssh rf-platform-backend

# Navigate to app directory
cd /home/vcap/app

# Check database connection (should see PostgreSQL credentials)
echo $VCAP_SERVICES | grep postgresql

# Initialize schema (creates 8 tables)
node database/init-schema.js

# Expected output:
# ✅ Connected to PostgreSQL
# Creating rf_process_master...
# Creating rf_screen_master...
# ... (8 tables total)
# ✅ Schema created successfully!

# Seed initial data (4 transactions, 2 users, etc.)
node database/seed-data.js

# Expected output:
# ✅ Seeding database...
# Inserting processes...
# Inserting fields...
# ... 
# ✅ Database seeded successfully!
# Default users created:
#   Admin: admin / admin123
#   User: rfuser / user123

# Exit SSH
exit
```

---

## Step 7: Verify Deployment

### Check Application Status

```bash
# List apps
cf apps

# Should show both apps running:
# rf-platform-backend    started   1/1
# rf-platform-frontend   started   1/1

# Check service bindings
cf services

# Should show postgresql-db bound to rf-platform-backend
```

### Test Health Endpoint

```bash
# Get backend URL
BACKEND_URL=$(cf app rf-platform-backend | grep routes: | awk '{print $2}')

# Test health
curl https://$BACKEND_URL/api/health

# Expected response:
# {
#   "status": "healthy",
#   "service": "RF Platform Backend",
#   "database": "PostgreSQL",
#   "timestamp": "2025-..."
# }
```

### Test Database Connection

```bash
# SSH into backend
cf ssh rf-platform-backend

# Quick database query
node -e "
const { query } = require('./database/connection');
query('SELECT COUNT(*) as count FROM rf_process_master')
  .then(result => console.log('Processes:', result.rows[0].count))
  .then(() => process.exit(0));
"

# Expected output:
# Processes: 4

# Exit
exit
```

---

## Step 8: Get Your Application URLs

```bash
# Frontend URL (main application)
cf app rf-platform-frontend

# Look for "routes:" or "urls:"
# Example: rf-platform-frontend.cfapps.eu10.hana.ondemand.com

# Backend URL (API)
cf app rf-platform-backend

# Example: rf-platform-backend.cfapps.eu10.hana.ondemand.com
```

---

## Step 9: Access Your Application

### Open Frontend

```
https://rf-platform-frontend.YOUR-DOMAIN.cfapps.REGION.hana.ondemand.com
```

### Login

**Default Credentials:**
- Username: `admin`
- Password: `admin123`

OR

- Username: `rfuser`
- Password: `user123`

### Test Transaction

1. After login, you'll see the RF Menu
2. Select "Goods Receipt against PO"
3. Enter test data:
   - PO Number: 4500000001
   - PO Item: 10
   - Material: TEST001
   - Quantity: 10
   - Storage Location: 0001
4. Navigate through screens with F4 or "Next"
5. Review and confirm
6. **Result:** Material Document number displayed ✅

---

## Step 10: Configure S/4HANA Destination (Optional)

If you want to connect to real SAP S/4HANA:

### In BTP Cockpit:

1. Navigate to **Connectivity → Destinations**
2. Click **New Destination**
3. Configure:

```
Name: S4HANA_SYSTEM_DESTINATION
Type: HTTP
URL: <Your-S4HANA-System-URL>
Proxy Type: OnPremise (if using Cloud Connector)
Authentication: BasicAuthentication
User: <SAP-Username>
Password: <SAP-Password>

Additional Properties:
WebIDEEnabled: true
WebIDEUsage: odata_gen
```

4. Save and test connection
5. Restart backend: `cf restart rf-platform-backend`

---

## Verify Database Schema

```bash
# SSH into backend
cf ssh rf-platform-backend

# List all tables
node -e "
const { query } = require('./database/connection');
query(\"SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'\")
  .then(result => {
    console.log('Tables:');
    result.rows.forEach(row => console.log('  -', row.table_name));
  })
  .then(() => process.exit(0));
"

# Expected output:
# Tables:
#   - rf_process_master
#   - rf_screen_master
#   - rf_field_master
#   - rf_screen_field_map
#   - rf_flow_rules
#   - rf_context
#   - rf_api_config
#   - rf_users

# Check data counts
node -e "
const { query } = require('./database/connection');
Promise.all([
  query('SELECT COUNT(*) FROM rf_process_master'),
  query('SELECT COUNT(*) FROM rf_screen_master'),
  query('SELECT COUNT(*) FROM rf_field_master'),
  query('SELECT COUNT(*) FROM rf_users')
]).then(([p, s, f, u]) => {
  console.log('Database Summary:');
  console.log('  Processes:', p.rows[0].count);
  console.log('  Screens:', s.rows[0].count);
  console.log('  Fields:', f.rows[0].count);
  console.log('  Users:', u.rows[0].count);
}).then(() => process.exit(0));
"

# Exit
exit
```

---

## Troubleshooting

### Issue: Database Connection Failed

```bash
# Check if service is bound
cf env rf-platform-backend | grep postgresql

# Should show VCAP_SERVICES with postgresql credentials

# If not bound, bind manually:
cf bind-service rf-platform-backend postgresql-db
cf restart rf-platform-backend
```

### Issue: Schema Not Created

```bash
# SSH and manually run init
cf ssh rf-platform-backend
cd /home/vcap/app
node database/init-schema.js
node database/seed-data.js
exit
```

### Issue: App Crashed

```bash
# Check logs
cf logs rf-platform-backend --recent

# Common issues:
# - Database not initialized
# - Missing environment variables
# - Node version mismatch

# Restart app
cf restart rf-platform-backend
```

### Issue: Can't Access Frontend

```bash
# Check routes
cf routes | grep rf-platform

# Check app status
cf app rf-platform-frontend

# Restart if needed
cf restart rf-platform-frontend
```

---

## Database Management

### Backup Database

```bash
# Get PostgreSQL credentials
cf env rf-platform-backend | grep postgresql

# Use pg_dump (requires PostgreSQL client)
pg_dump -h <host> -U <user> -d <database> > backup.sql
```

### View Database Config

```bash
# SSH into backend
cf ssh rf-platform-backend

# View processes
node -e "
const { query } = require('./database/connection');
query('SELECT * FROM rf_process_master')
  .then(result => console.table(result.rows))
  .then(() => process.exit(0));
"

# View screens for a process
node -e "
const { query } = require('./database/connection');
query('SELECT * FROM rf_screen_master WHERE process_id = \$1', ['IM_GR_101'])
  .then(result => console.table(result.rows))
  .then(() => process.exit(0));
"
```

---

## Post-Deployment Checklist

- [ ] ✅ Apps deployed and running (`cf apps`)
- [ ] ✅ Service bound (`cf services`)
- [ ] ✅ Database schema created
- [ ] ✅ Database seeded with data
- [ ] ✅ Health endpoint returns 200
- [ ] ✅ Frontend loads in browser
- [ ] ✅ Login works
- [ ] ✅ 4 transactions visible
- [ ] ✅ Can complete a transaction flow
- [ ] ✅ Admin UI accessible
- [ ] ✅ S/4HANA destination configured (if needed)

---

## Monitoring & Logs

```bash
# Stream backend logs
cf logs rf-platform-backend

# Recent logs
cf logs rf-platform-backend --recent

# Filter for errors
cf logs rf-platform-backend --recent | grep ERROR

# Check app metrics
cf app rf-platform-backend
```

---

## Scaling (If Needed)

```bash
# Scale instances
cf scale rf-platform-backend -i 2

# Scale memory (if free tier allows)
cf scale rf-platform-backend -m 512M

# Check current resources
cf app rf-platform-backend
```

---

## Config-Driven Demo on BTP

Once deployed, test the config-driven feature:

```bash
# SSH into backend
cf ssh rf-platform-backend

# Add a field to a screen (NO CODE CHANGE!)
node -e "
const { query } = require('./database/connection');
query(\`
  INSERT INTO rf_screen_field_map (screen_id, field_id, sequence, mandatory, active)
  VALUES ('GR101_SCREEN4', 'BATCH', 3, false, true)
\`).then(() => {
  console.log('✅ BATCH field added to GR screen!');
  console.log('Refresh your browser - field will appear instantly!');
}).then(() => process.exit(0));
"

exit
```

**Result:** Go to your browser, start GR transaction, and the BATCH field now appears! ✨

---

## Summary

Your RF Platform is now:
- ✅ Deployed on SAP BTP
- ✅ Connected to your existing PostgreSQL (Instance ID: aee790df-b48b-48cc-96b3-db432a62390e)
- ✅ Database initialized with 4 transactions
- ✅ Accessible via public URL
- ✅ Ready for testing and production use

**Frontend URL:** Check with `cf app rf-platform-frontend`  
**Login:** admin / admin123  
**Database:** Your existing postgresql-db service

---

**🎉 Deployment Complete! Your config-driven RF Platform is live on BTP!**
