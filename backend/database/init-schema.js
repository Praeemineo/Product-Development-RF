const { pool } = require('./connection');
const fs = require('fs');
const path = require('path');

async function initializeSchema() {
  console.log('📄 Initializing RF Platform database schema...');
  
  try {
    // Read schema file
    const schemaSQL = fs.readFileSync(
      path.join(__dirname, 'schema.sql'),
      'utf8'
    );

    // Execute schema creation
    await pool.query(schemaSQL);
    
    console.log('✅ Database schema initialized successfully!');
    console.log('\n📋 Tables created:');
    console.log('  - rf_process_master');
    console.log('  - rf_screen_master');
    console.log('  - rf_field_master');
    console.log('  - rf_screen_field_map');
    console.log('  - rf_flow_rules');
    console.log('  - rf_context');
    console.log('  - rf_api_config');
    console.log('  - rf_users');
    console.log('\n✨ Database is ready for use!');
    
  } catch (error) {
    console.error('❌ Error initializing schema:', error.message);
    throw error;
  } finally {
    await pool.end();
  }
}

// Run if called directly
if (require.main === module) {
  initializeSchema()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { initializeSchema };
