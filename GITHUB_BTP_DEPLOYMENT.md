# GitHub to BTP Deployment Guide

## Step 1: Push to GitHub

### Initialize Git Repository

```bash
cd /app

# Initialize git (if not already)
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit: RF Platform - Config-driven SAP UI5 + Node.js + PostgreSQL"

# Add remote (replace with your repository URL)
git remote add origin https://github.com/your-username/rf-platform.git

# Push to GitHub
git push -u origin main
```

### Verify .gitignore

Ensure these are ignored:
- ✅ `node_modules/`
- ✅ `.env` files
- ✅ `*.db` (SQLite files)
- ✅ `backend/data/`
- ✅ `*.log`

---

## Step 2: Clone on BTP or Local for Deployment

```bash
# Clone from GitHub
git clone https://github.com/your-username/rf-platform.git
cd rf-platform

# Install dependencies
cd backend
npm install
cd ..
```

---

## Step 3: Build MTA for BTP Deployment

### Install MTA Build Tool

```bash
npm install -g mbt
```

### Build MTA Archive

```bash
# From project root
mbt build

# This creates: mta_archives/rf-platform_1.0.0.mtar
```

---

## Step 4: Deploy to BTP

### Login to Cloud Foundry

```bash
# Login
cf login -a https://api.cf.sap.hana.ondemand.com

# Enter your credentials when prompted
# Select your organization and space

# Or target directly
cf target -o <your-org> -s <your-space>
```

### Deploy MTA

```bash
# Deploy the archive
cf deploy mta_archives/rf-platform_1.0.0.mtar

# This will:
# - Create PostgreSQL service instance
# - Deploy backend app
# - Deploy frontend app
# - Bind services
# - Create routes
```

**Deployment takes 5-10 minutes.**

---

## Step 5: Initialize PostgreSQL Database

### Option A: Via CF SSH

```bash
# SSH into backend
cf ssh rf-platform-backend

# Navigate to app directory
cd /home/vcap/app

# Initialize database
node database/init-schema.js
node database/seed-data.js

# Exit
exit
```

### Option B: Via cf run-task

```bash
# Run init as one-time task
cf run-task rf-platform-backend "node database/init-schema.js && node database/seed-data.js" --name db-init

# Check task status
cf tasks rf-platform-backend
```

---

## Step 6: Verify Deployment

### Check Application Status

```bash
# Check apps
cf apps

# Should show:
# rf-platform-backend   started
# rf-platform-frontend  started

# Check services
cf services

# Should show:
# rf-postgres-db       postgresql-db
# rf-destination       destination
# rf-xsuaa             xsuaa
```

### Get Application URL

```bash
cf app rf-platform-frontend

# Look for "routes" or "urls"
# Example: rf-platform-frontend.cfapps.sap.hana.ondemand.com
```

### Test Health Endpoint

```bash
# Get backend URL
cf app rf-platform-backend

# Test
curl https://<backend-url>/api/health
```

---

## Step 7: Configure S/4HANA Destination

### In BTP Cockpit:

1. Navigate to **Connectivity → Destinations**
2. Click **New Destination**
3. Configure:

```
Name: S4HANA_SYSTEM_DESTINATION
Type: HTTP
URL: <Your-S4HANA-URL>
Proxy Type: OnPremise
Authentication: BasicAuthentication
User: <SAP-Username>
Password: <SAP-Password>

Additional Properties:
- WebIDEEnabled: true
- WebIDEUsage: odata_gen
```

4. Click **Save**

### Test Connection

```bash
cf restage rf-platform-backend
```

---

## Step 8: Assign User Roles

### In BTP Cockpit:

1. Navigate to **Security → Role Collections**
2. Find:
   - `RF_Platform_Admin`
   - `RF_Platform_User`
3. Click each and assign users
4. Users need to logout/login to get new roles

---

## Step 9: Access Your Application

### Frontend URL:

```
https://rf-platform-frontend.<your-domain>.cfapps.sap.hana.ondemand.com
```

### Login:

- **Username:** admin
- **Password:** admin123

*(Change default passwords in production!)*

---

## Step 10: Post-Deployment Tasks

### Update Default Passwords

```bash
# SSH into backend
cf ssh rf-platform-backend

# Update admin password
node -e "
const bcrypt = require('bcryptjs');
const hash = bcrypt.hashSync('your-new-password', 10);
console.log('New hash:', hash);
"

# Then update in database via psql or admin UI
```

### Monitor Logs

```bash
# Stream logs
cf logs rf-platform-backend

# Recent logs
cf logs rf-platform-backend --recent
```

### Scale if Needed

```bash
# Scale instances
cf scale rf-platform-backend -i 2

# Scale memory
cf scale rf-platform-backend -m 1G
```

---

## Troubleshooting

### Database Connection Failed

```bash
# Check service binding
cf env rf-platform-backend | grep VCAP_SERVICES

# Verify PostgreSQL service
cf service rf-postgres-db

# Restart app
cf restart rf-platform-backend
```

### App Crashed

```bash
# Check logs
cf logs rf-platform-backend --recent

# Check events
cf events rf-platform-backend

# Restage (rebuild)
cf restage rf-platform-backend
```

### UI Not Loading

```bash
# Check frontend logs
cf logs rf-platform-frontend --recent

# Verify route
cf routes | grep rf-platform

# Restart frontend
cf restart rf-platform-frontend
```

---

## Important Notes

### Environment Variables

✅ **Automatically set by BTP:**
- `VCAP_SERVICES` - Contains PostgreSQL credentials
- `VCAP_APPLICATION` - App metadata
- Port bindings

❌ **Do NOT hardcode:**
- Database URLs
- Passwords
- API endpoints

### PostgreSQL vs SQLite

- **Local Development:** Use `server-sqlite.js`
- **BTP Production:** Use `server.js` (PostgreSQL)
- MTA deployment automatically uses `server.js`

### Security

1. Change default passwords immediately
2. Use environment-specific credentials
3. Enable HTTPS (automatic on BTP)
4. Rotate session secrets
5. Review role assignments

---

## Quick Command Reference

```bash
# Deploy
mbt build && cf deploy mta_archives/rf-platform_1.0.0.mtar

# Status
cf apps && cf services

# Logs
cf logs rf-platform-backend

# Restart
cf restart rf-platform-backend

# Scale
cf scale rf-platform-backend -i 2 -m 1G

# SSH
cf ssh rf-platform-backend

# Delete (careful!)
cf delete rf-platform-backend
cf delete-service rf-postgres-db
```

---

## Success Criteria

- ✅ Apps showing "started" status
- ✅ PostgreSQL service bound
- ✅ Health endpoint returns 200
- ✅ Frontend loads in browser
- ✅ Login works with default credentials
- ✅ All 4 transactions accessible
- ✅ S/4HANA destination configured

---

## Next Steps After Deployment

1. **Test All Transactions** - Verify GR, GI, Transfer
2. **Configure Real S/4HANA** - Update adapter for production
3. **Train Users** - Provide access and training
4. **Monitor Performance** - Check logs and metrics
5. **Backup Database** - Setup regular backups

---

**Your RF Platform is now live on SAP BTP!** 🚀

**Frontend:** https://rf-platform-frontend.YOUR-DOMAIN.cfapps.sap.hana.ondemand.com  
**Backend:** Running on PostgreSQL  
**Status:** Production Ready
