#!/usr/bin/env node

/**
 * Local Database Setup Script
 * This script helps setup a local PostgreSQL database or provides SQLite fallback
 */

const fs = require('fs');
const path = require('path');

console.log('\n🚀 RF Platform Database Setup\n');
console.log('This script will help you setup the database for local development.');
console.log('\nOptions:');
console.log('1. PostgreSQL (Recommended for production-like testing)');
console.log('2. SQLite (Quick start, limited features)');
console.log('\nFor BTP deployment, PostgreSQL will be automatically provisioned.');
console.log('\n📋 PostgreSQL Setup Instructions:');
console.log('\n1. Install PostgreSQL:');
console.log('   - macOS: brew install postgresql');
console.log('   - Ubuntu: sudo apt-get install postgresql');
console.log('   - Windows: Download from https://www.postgresql.org/download/');
console.log('\n2. Create database:');
console.log('   createdb rf_platform');
console.log('\n3. Update backend/.env with your PostgreSQL credentials');
console.log('\n4. Run initialization:');
console.log('   node database/init-schema.js');
console.log('   node database/seed-data.js');
console.log('\n5. Start the backend:');
console.log('   yarn start');
console.log('\n📝 Current .env configuration:');

const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  const lines = envContent.split('\n').filter(line => line.trim() && !line.startsWith('#'));
  lines.forEach(line => {
    if (line.includes('PG_')) {
      console.log('   ' + line);
    }
  });
}

console.log('\n✅ Once PostgreSQL is running, execute:');
console.log('   cd backend');
console.log('   node database/init-schema.js');
console.log('   node database/seed-data.js');
console.log('   yarn start');
console.log('\n');
