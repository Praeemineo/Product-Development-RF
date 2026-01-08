# Push to GitHub Instructions

## Repository Details

**GitHub Repository:** https://github.com/Praeemineo/rf-platform  
**Status:** Ready to push ✅

---

## Option 1: Push from Emergent (Recommended)

The repository is already configured. You just need to push:

### Step 1: Verify Remote

```bash
cd /app
git remote -v

# Should show:
# origin  https://github.com/Praeemineo/rf-platform.git (fetch)
# origin  https://github.com/Praeemineo/rf-platform.git (push)
```

### Step 2: Push to GitHub

```bash
cd /app

# Push to main branch
git push -u origin main

# You may be prompted for GitHub credentials
# Use your GitHub username and Personal Access Token
```

### If GitHub asks for authentication:

**Username:** Praeemineo  
**Password:** Your GitHub Personal Access Token (NOT your GitHub password)

**Don't have a token?** Create one:
1. Go to: https://github.com/settings/tokens
2. Click "Generate new token (classic)"
3. Select scopes: `repo` (full control of private repositories)
4. Copy the token and use it as password

---

## Option 2: Push with SSH (If you have SSH keys set up)

```bash
cd /app

# Change remote to SSH
git remote set-url origin git@github.com:Praeemineo/rf-platform.git

# Push
git push -u origin main
```

---

## Option 3: Download and Push from Local Machine

If you prefer to push from your local machine:

### Step 1: Download Project

Download the entire `/app` directory from Emergent

### Step 2: Push from Local

```bash
cd /path/to/downloaded/app

# Initialize git (if not already)
git init

# Add remote
git remote add origin https://github.com/Praeemineo/rf-platform.git

# Add all files
git add .

# Commit
git commit -m "RF Platform - Initial commit"

# Push
git push -u origin main
```

---

## After Pushing to GitHub

### Step 1: Verify on GitHub

Visit: https://github.com/Praeemineo/rf-platform

You should see:
- ✅ All source code files
- ✅ Documentation (README.md, deployment guides)
- ✅ BTP configuration (mta.yaml, xs-security.json)
- ✅ Database schemas
- ✅ Frontend and backend code

### Step 2: Clone and Deploy

From any machine with BTP access:

```bash
# Clone
git clone https://github.com/Praeemineo/rf-platform.git
cd rf-platform

# Install dependencies
cd backend
npm install
cd ..

# Build MTA
npm install -g mbt
mbt build

# Deploy to BTP
cf login
cf target -s dev
cf deploy mta_archives/rf-platform_1.0.0.mtar

# Initialize database
cf ssh rf-platform-backend
node database/init-schema.js
node database/seed-data.js
exit

# Get URL
cf app rf-platform-frontend
```

---

## Repository Structure

Your GitHub repository will contain:

```
rf-platform/
├── README.md                          # Main documentation
├── .gitignore                         # Git exclusions
├── mta.yaml                          # BTP deployment config
├── xs-security.json                  # Authentication config
├── backend/
│   ├── server.js                     # PostgreSQL server
│   ├── server-sqlite.js              # SQLite server (local)
│   ├── package.json                  # Dependencies
│   ├── .env.example                  # Environment template
│   ├── database/
│   │   ├── schema.sql               # PostgreSQL schema
│   │   ├── init-schema.js           # Schema initializer
│   │   ├── seed-data.js             # Data seeder
│   │   └── connection.js            # DB connection
│   ├── routes/                       # API routes
│   ├── services/                     # Business logic
│   └── adapters/                     # S/4HANA adapter
├── frontend/
│   └── webapp/
│       ├── index.html               # Entry point
│       ├── Component.js             # App component
│       ├── manifest.json            # App descriptor
│       ├── view/                    # UI5 views
│       ├── controller/              # UI5 controllers
│       └── i18n/                    # Translations
└── docs/
    ├── DEPLOYMENT_EXISTING_POSTGRESQL.md
    ├── QUICK_DEPLOY_REFERENCE.md
    ├── GITHUB_BTP_DEPLOYMENT.md
    ├── BUILD_SUMMARY.md
    └── ... (more documentation)
```

---

## Troubleshooting

### Issue: Authentication Failed

**Solution:** Use Personal Access Token instead of password

1. Generate token: https://github.com/settings/tokens
2. Use token as password when prompted

### Issue: Repository doesn't exist

**Solution:** Create repository on GitHub first

1. Go to: https://github.com/new
2. Repository name: `rf-platform`
3. Keep it public or private (your choice)
4. DON'T initialize with README (we already have files)
5. Click "Create repository"
6. Then push from Emergent

### Issue: Permission denied

**Solution:** Check repository ownership

- Ensure you're logged in as **Praeemineo**
- Or create repository under your account
- Update remote URL accordingly

---

## What Gets Pushed

### Included (✅):
- All source code
- Documentation
- Configuration files
- Database schemas
- Package files

### Excluded (❌ via .gitignore):
- node_modules/
- *.log files
- .env (actual environment variables)
- *.db (SQLite databases)
- backend/data/ (local database files)
- Build outputs
- Temporary files

---

## Next Steps After GitHub Push

1. ✅ **Verify on GitHub** - Check all files are there
2. ✅ **Clone on deployment machine** - Get fresh copy
3. ✅ **Build MTA** - Create deployment archive
4. ✅ **Deploy to BTP** - Use your existing postgresql-db service
5. ✅ **Initialize database** - Run schema and seed scripts
6. ✅ **Test application** - Login and try transactions

---

## Quick Push Command

```bash
cd /app
git push -u origin main
```

**That's it!** Your RF Platform will be on GitHub at:  
**https://github.com/Praeemineo/rf-platform**

---

## Need Help?

If push fails or you need assistance:
1. Check GitHub is accessible
2. Verify you have repository access
3. Try SSH method if HTTPS fails
4. Create Personal Access Token if needed

---

**Ready to push? Run:** `cd /app && git push -u origin main`
