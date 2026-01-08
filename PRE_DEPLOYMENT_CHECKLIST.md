# Pre-Deployment Checklist

## \u2705 Files Ready for GitHub

### Core Application Files
- \u2705 `backend/server.js` - PostgreSQL version
- \u2705 `backend/server-sqlite.js` - Local dev version
- \u2705 `backend/package.json` - All dependencies
- \u2705 `backend/.env.example` - Environment template
- \u2705 `backend/database/schema.sql` - PostgreSQL schema
- \u2705 `backend/database/init-schema.js` - Schema initialization
- \u2705 `backend/database/seed-data.js` - Sample data
- \u2705 `backend/database/connection.js` - PostgreSQL connection
- \u2705 `backend/routes/*.js` - All API routes
- \u2705 `backend/services/*.js` - Business logic
- \u2705 `backend/adapters/s4hana-adapter.js` - S/4HANA integration

### Frontend Files
- \u2705 `frontend/webapp/index.html` - Entry point
- \u2705 `frontend/webapp/Component.js` - App component
- \u2705 `frontend/webapp/manifest.json` - App descriptor
- \u2705 `frontend/webapp/view/*.xml` - All UI5 views
- \u2705 `frontend/webapp/controller/*.js` - All controllers
- \u2705 `frontend/webapp/i18n/i18n.properties` - Translations

### BTP Deployment Files
- \u2705 `mta.yaml` - Multi-Target Application descriptor
- \u2705 `xs-security.json` - Authentication configuration
- \u2705 `.cfignore` - Files to ignore during deployment
- \u2705 `.gitignore` - Files to ignore in Git

### Documentation
- \u2705 `README.md` - Main project documentation
- \u2705 `QUICK_START.md` - Local setup guide
- \u2705 `DEPLOYMENT_GUIDE.md` - Detailed BTP deployment
- \u2705 `GITHUB_BTP_DEPLOYMENT.md` - GitHub to BTP workflow
- \u2705 `DATABASE_READY.md` - Database setup guide
- \u2705 `BUILD_SUMMARY.md` - What was built
- \u2705 `PRODUCTION_CHECKLIST.md` - Go-live checklist

---

## \ud83d\udce6 What to Commit to GitHub

### Include:
```
\u2705 All source code files
\u2705 package.json files
\u2705 SQL schema files
\u2705 MTA configuration (mta.yaml, xs-security.json)
\u2705 Documentation (*.md files)
\u2705 .gitignore
\u2705 .cfignore
\u2705 Frontend assets (if any)
```

### Exclude (via .gitignore):
```
\u274c node_modules/
\u274c *.log
\u274c .env (actual environment files)
\u274c *.db (SQLite databases)
\u274c backend/data/
\u274c build/
\u274c mta_archives/
```

---

## \ud83d\ude80 GitHub Push Commands

```bash
# Navigate to project
cd /app

# Initialize git (if needed)
git init

# Add all files
git add .

# Check what will be committed
git status

# Commit
git commit -m \"feat: RF Platform - Config-driven SAP UI5 + Node.js + PostgreSQL

Features:
- 4 inventory transactions (GR-101, GR-501, GI-201, Transfer-311)
- Dynamic screen generation from database
- SAP UI5 Fiori frontend
- Node.js backend with PostgreSQL
- BTP deployment ready
- Zero-code field management
- S/4HANA adapter with BAPI integration
\"

# Add GitHub remote (replace with your repo URL)
git remote add origin https://github.com/YOUR-USERNAME/rf-platform.git

# Push to GitHub
git push -u origin main

# If you need to push to a different branch
git checkout -b develop
git push -u origin develop
```

---

## \ud83d\udcdd BTP Deployment Preparation

### 1. Install Required Tools

```bash
# Cloud Foundry CLI
# Download from: https://github.com/cloudfoundry/cli/releases

# MTA Build Tool
npm install -g mbt

# Verify installations
cf --version
mbt --version
```

### 2. BTP Account Requirements

- \u2705 SAP BTP account (trial or production)
- \u2705 Cloud Foundry environment enabled
- \u2705 Sufficient quota for:
  - 2 applications (backend + frontend)
  - PostgreSQL service
  - Destination service
  - XSUAA service

### 3. Pre-Deployment Configuration

**Update mta.yaml if needed:**
- Memory allocations
- Disk quotas
- PostgreSQL service plan
- Application names

**Prepare S/4HANA Details:**
- S/4HANA system URL
- Username/Password
- Cloud Connector configuration (if on-premise)

---

## \ud83d\udee0\ufe0f Deployment Steps Summary

### Step 1: Clone from GitHub (on deployment machine)
```bash
git clone https://github.com/YOUR-USERNAME/rf-platform.git
cd rf-platform
```

### Step 2: Install Dependencies
```bash
cd backend
npm install
cd ..
```

### Step 3: Build MTA
```bash
mbt build
# Creates: mta_archives/rf-platform_1.0.0.mtar
```

### Step 4: Login to BTP
```bash
cf login -a https://api.cf.sap.hana.ondemand.com
# Enter credentials
# Select org and space
```

### Step 5: Deploy
```bash
cf deploy mta_archives/rf-platform_1.0.0.mtar
# Wait 5-10 minutes
```

### Step 6: Initialize Database
```bash
cf ssh rf-platform-backend
cd /home/vcap/app
node database/init-schema.js
node database/seed-data.js
exit
```

### Step 7: Configure & Test
```bash
# Get app URL
cf app rf-platform-frontend

# Open in browser
# Login: admin / admin123
```

---

## \u26a0\ufe0f Important Notes

### Database Configuration

**Local Development (SQLite):**
```bash
# Use this for local testing
node backend/server-sqlite.js
```

**BTP Production (PostgreSQL):**
```bash
# MTA automatically uses server.js with PostgreSQL
# No manual changes needed
```

### Environment Variables

**Local (.env file):**
```env
PG_HOST=localhost
PG_PORT=5432
PG_DATABASE=rf_platform
PG_USER=postgres
PG_PASSWORD=postgres
```

**BTP (automatic from VCAP_SERVICES):**
- PostgreSQL credentials injected automatically
- No .env file needed in BTP
- Configured in mta.yaml

### Security Best Practices

1. **Change Default Passwords**
   ```sql
   UPDATE rf_users 
   SET password_hash = '<new-bcrypt-hash>' 
   WHERE username = 'admin';
   ```

2. **Session Secret**
   - Set `SESSION_SECRET` as environment variable in BTP
   - Use strong random value

3. **CORS Origins**
   - Update to specific domains in production
   - Don't use `*` in production

---

## \ud83d\udcca Post-Deployment Verification

### Checklist:

- [ ] Apps status: `cf apps` shows both running
- [ ] Services bound: `cf services` shows all connected
- [ ] Health check: `curl <backend-url>/api/health` returns 200
- [ ] Frontend loads: Browser shows login page
- [ ] Login works: Can login with admin/admin123
- [ ] Database populated: Can see 4 transactions
- [ ] Transactions work: Can complete a GR flow
- [ ] Admin UI accessible: Configuration interface works
- [ ] S/4HANA destination: Configured in BTP cockpit
- [ ] Roles assigned: Users have appropriate roles

---

## \ud83d\udcde Support & Resources

### Documentation:
- GitHub README.md
- DEPLOYMENT_GUIDE.md
- SAP BTP Docs: https://help.sap.com/btp

### Monitoring:
```bash
# View logs
cf logs rf-platform-backend

# Check metrics
cf app rf-platform-backend
```

### Common Issues:
- **Database not initialized**: Run init scripts via cf ssh
- **App crashed**: Check logs with `cf logs --recent`
- **Can't access**: Verify routes with `cf routes`
- **S/4HANA connection fails**: Check destination configuration

---

## \u2705 Ready for Deployment!

Your project is fully prepared for:
1. \u2705 GitHub commit and push
2. \u2705 BTP deployment via MTA
3. \u2705 PostgreSQL database setup
4. \u2705 Production use

**Next Command:**
```bash
git add . && git commit -m "RF Platform - Ready for BTP deployment"
git push -u origin main
```

**Then follow:** GITHUB_BTP_DEPLOYMENT.md

---

**Good luck with your deployment! \ud83d\ude80**
