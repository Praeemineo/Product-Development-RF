# Quick Deployment Reference - Your PostgreSQL Service

## Your Service Details
```
Instance ID: aee790df-b48b-48cc-96b3-db432a62390e
Service: postgresql-db
Plan: free
Space: dev
Status: ✅ Created
```

---

## Quick Deploy Commands

```bash
# 1. Push to GitHub
cd /app
git add . && git commit -m "RF Platform ready" && git push

# 2. Clone and build
git clone https://github.com/YOUR-USERNAME/rf-platform.git
cd rf-platform
cd backend && npm install && cd ..
mbt build

# 3. Deploy to BTP
cf login
cf target -s dev
cf deploy mta_archives/rf-platform_1.0.0.mtar

# 4. Initialize database
cf ssh rf-platform-backend
cd /home/vcap/app
node database/init-schema.js
node database/seed-data.js
exit

# 5. Get URL and test
cf app rf-platform-frontend
# Open URL in browser
# Login: admin / admin123
```

---

## Verify Deployment

```bash
# Check apps
cf apps

# Check binding
cf env rf-platform-backend | grep postgresql

# Test health
curl https://$(cf app rf-platform-backend | grep routes: | awk '{print $2}')/api/health

# Test database
cf ssh rf-platform-backend
node -e "const {query}=require('./database/connection'); query('SELECT COUNT(*) FROM rf_process_master').then(r=>console.log('Processes:',r.rows[0].count)).then(()=>process.exit(0));"
exit
```

---

## Common Commands

```bash
# View logs
cf logs rf-platform-backend --recent

# Restart app
cf restart rf-platform-backend

# Rebind service (if needed)
cf bind-service rf-platform-backend postgresql-db
cf restart rf-platform-backend

# Check service
cf service postgresql-db

# SSH to backend
cf ssh rf-platform-backend
```

---

## Quick Database Check

```bash
cf ssh rf-platform-backend
node -e "
const {query}=require('./database/connection');
Promise.all([
  query('SELECT COUNT(*) FROM rf_process_master'),
  query('SELECT COUNT(*) FROM rf_screen_master'),
  query('SELECT COUNT(*) FROM rf_users')
]).then(([p,s,u])=>{
  console.log('Processes:',p.rows[0].count);
  console.log('Screens:',s.rows[0].count);
  console.log('Users:',u.rows[0].count);
}).then(()=>process.exit(0));
"
exit
```

---

## Expected Results

**After Deployment:**
- ✅ 2 apps running (backend + frontend)
- ✅ postgresql-db service bound
- ✅ 8 database tables created
- ✅ 4 transactions configured
- ✅ 18 screens ready
- ✅ 13 fields defined
- ✅ 2 users created

**Test Login:**
- URL: https://rf-platform-frontend.YOUR-DOMAIN...
- User: admin / admin123
- Should see: RF Menu with 4 transactions

---

## Troubleshooting Quick Fixes

**Can't connect to DB:**
```bash
cf bind-service rf-platform-backend postgresql-db
cf restart rf-platform-backend
```

**Schema not created:**
```bash
cf ssh rf-platform-backend
node database/init-schema.js
node database/seed-data.js
exit
```

**App crashed:**
```bash
cf logs rf-platform-backend --recent
cf restart rf-platform-backend
```

---

## Your URLs (After Deployment)

```bash
# Frontend (Main App)
cf app rf-platform-frontend

# Backend (API)
cf app rf-platform-backend

# Example:
# https://rf-platform-frontend.cfapps.eu10.hana.ondemand.com
```

---

**📖 Full Guide:** See DEPLOYMENT_EXISTING_POSTGRESQL.md

**🚀 Ready to deploy!**
