const { db, query } = require('./connection-sqlite');
const bcrypt = require('bcryptjs');

async function initializeDatabase() {
  console.log('\n🚀 Initializing RF Platform SQLite Database...\n');

  try {
    // Drop existing tables
    console.log('Dropping existing tables...');
    db.exec(`
      DROP TABLE IF EXISTS rf_flow_rules;
      DROP TABLE IF EXISTS rf_screen_field_map;
      DROP TABLE IF EXISTS rf_field_master;
      DROP TABLE IF EXISTS rf_screen_master;
      DROP TABLE IF EXISTS rf_context;
      DROP TABLE IF EXISTS rf_api_config;
      DROP TABLE IF EXISTS rf_process_master;
      DROP TABLE IF EXISTS rf_users;
    `);

    // Create tables
    console.log('Creating tables...\n');

    // 1. RF_PROCESS_MASTER
    console.log('1️⃣  Creating rf_process_master...');
    db.exec(`
      CREATE TABLE rf_process_master (
        process_id TEXT PRIMARY KEY,
        process_area TEXT NOT NULL,
        process_name TEXT NOT NULL,
        movement_type TEXT NOT NULL,
        backend_type TEXT NOT NULL CHECK (backend_type IN ('PRIVATE', 'PUBLIC')),
        active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 2. RF_SCREEN_MASTER
    console.log('2️⃣  Creating rf_screen_master...');
    db.exec(`
      CREATE TABLE rf_screen_master (
        screen_id TEXT PRIMARY KEY,
        process_id TEXT NOT NULL,
        screen_sequence INTEGER NOT NULL,
        title TEXT NOT NULL,
        screen_type TEXT NOT NULL CHECK (screen_type IN ('INPUT', 'REVIEW', 'RESULT')),
        active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (process_id) REFERENCES rf_process_master(process_id) ON DELETE CASCADE
      );
    `);

    // 3. RF_FIELD_MASTER
    console.log('3️⃣  Creating rf_field_master...');
    db.exec(`
      CREATE TABLE rf_field_master (
        field_id TEXT PRIMARY KEY,
        label TEXT NOT NULL,
        data_type TEXT NOT NULL CHECK (data_type IN ('CHAR', 'NUM', 'DATE', 'DECIMAL')),
        input_mode TEXT NOT NULL CHECK (input_mode IN ('SCAN', 'MANUAL', 'DISPLAY')),
        length INTEGER NOT NULL,
        validation_rule TEXT,
        help_text TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 4. RF_SCREEN_FIELD_MAP
    console.log('4️⃣  Creating rf_screen_field_map...');
    db.exec(`
      CREATE TABLE rf_screen_field_map (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        screen_id TEXT NOT NULL,
        field_id TEXT NOT NULL,
        sequence INTEGER NOT NULL,
        mandatory INTEGER NOT NULL DEFAULT 0,
        default_value TEXT,
        visible_expression TEXT,
        active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (screen_id) REFERENCES rf_screen_master(screen_id) ON DELETE CASCADE,
        FOREIGN KEY (field_id) REFERENCES rf_field_master(field_id) ON DELETE CASCADE,
        UNIQUE (screen_id, field_id)
      );
    `);

    // 5. RF_FLOW_RULES
    console.log('5️⃣  Creating rf_flow_rules...');
    db.exec(`
      CREATE TABLE rf_flow_rules (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        process_id TEXT NOT NULL,
        current_screen TEXT NOT NULL,
        condition_expression TEXT,
        next_screen TEXT NOT NULL,
        priority INTEGER DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (process_id) REFERENCES rf_process_master(process_id) ON DELETE CASCADE,
        FOREIGN KEY (current_screen) REFERENCES rf_screen_master(screen_id) ON DELETE CASCADE
      );
    `);

    // 6. RF_CONTEXT
    console.log('6️⃣  Creating rf_context...');
    db.exec(`
      CREATE TABLE rf_context (
        session_id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        process_id TEXT NOT NULL,
        current_screen TEXT,
        payload_json TEXT NOT NULL DEFAULT '{}',
        status TEXT NOT NULL CHECK (status IN ('ACTIVE', 'COMPLETED', 'ERROR', 'CANCELLED')),
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (process_id) REFERENCES rf_process_master(process_id)
      );
    `);

    // 7. RF_API_CONFIG
    console.log('7️⃣  Creating rf_api_config...');
    db.exec(`
      CREATE TABLE rf_api_config (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        process_id TEXT NOT NULL,
        api_type TEXT NOT NULL CHECK (api_type IN ('BAPI', 'ODATA', 'REST')),
        api_name TEXT NOT NULL,
        api_endpoint TEXT NOT NULL,
        http_method TEXT DEFAULT 'POST',
        request_mapping TEXT,
        response_mapping TEXT,
        active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (process_id) REFERENCES rf_process_master(process_id) ON DELETE CASCADE
      );
    `);

    // 8. RF_USERS
    console.log('8️⃣  Creating rf_users...');
    db.exec(`
      CREATE TABLE rf_users (
        user_id TEXT PRIMARY KEY,
        username TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        full_name TEXT,
        email TEXT,
        role TEXT DEFAULT 'USER',
        active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create indexes
    console.log('\n📊 Creating indexes...');
    db.exec(`
      CREATE INDEX idx_screen_process ON rf_screen_master(process_id, screen_sequence);
      CREATE INDEX idx_field_map_screen ON rf_screen_field_map(screen_id, sequence);
      CREATE INDEX idx_flow_rules_process ON rf_flow_rules(process_id, current_screen);
      CREATE INDEX idx_context_user ON rf_context(user_id, status);
      CREATE INDEX idx_api_config_process ON rf_api_config(process_id, active);
    `);

    console.log('\n✅ Database schema created successfully!\n');

    // Seed data
    console.log('🌱 Seeding database with initial data...\n');
    await seedData();

    console.log('\n✨ Database initialization complete!\n');
    console.log('📊 Summary:');
    console.log('  - 8 tables created');
    console.log('  - 4 transactions configured');
    console.log('  - 15 fields defined');
    console.log('  - 2 users created');
    console.log('\n👤 Default Credentials:');
    console.log('  Admin: username=admin, password=admin123');
    console.log('  User: username=rfuser, password=user123\n');

  } catch (error) {
    console.error('\n❌ Error initializing database:', error.message);
    throw error;
  }
}

async function seedData() {
  const insertProcess = db.prepare(`
    INSERT INTO rf_process_master (process_id, process_area, process_name, movement_type, backend_type, active)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const insertScreen = db.prepare(`
    INSERT INTO rf_screen_master (screen_id, process_id, screen_sequence, title, screen_type, active)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const insertField = db.prepare(`
    INSERT INTO rf_field_master (field_id, label, data_type, input_mode, length)
    VALUES (?, ?, ?, ?, ?)
  `);

  const insertMapping = db.prepare(`
    INSERT INTO rf_screen_field_map (screen_id, field_id, sequence, mandatory, active)
    VALUES (?, ?, ?, ?, ?)
  `);

  const insertFlow = db.prepare(`
    INSERT INTO rf_flow_rules (process_id, current_screen, next_screen, priority)
    VALUES (?, ?, ?, ?)
  `);

  const insertAPI = db.prepare(`
    INSERT INTO rf_api_config (process_id, api_type, api_name, api_endpoint, http_method, active)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const insertUser = db.prepare(`
    INSERT INTO rf_users (user_id, username, password_hash, full_name, email, role, active)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const seedTransaction = db.transaction(() => {
    // 1. Insert Process Masters
    console.log('1️⃣  Inserting Process Masters...');
    insertProcess.run('IM_GR_101', 'IM', 'Goods Receipt against PO', '101', 'PRIVATE', 1);
    insertProcess.run('IM_GR_501', 'IM', 'Goods Receipt without PO', '501', 'PRIVATE', 1);
    insertProcess.run('IM_GI_201', 'IM', 'Goods Issue to Cost Center', '201', 'PRIVATE', 1);
    insertProcess.run('IM_TRANSFER_311', 'IM', 'Stock Transfer', '311', 'PRIVATE', 1);

    // 2. Insert Field Masters
    console.log('2️⃣  Inserting Field Masters...');
    insertField.run('PO_NUMBER', 'Purchase Order', 'CHAR', 'SCAN', 10);
    insertField.run('PO_ITEM', 'PO Item', 'NUM', 'MANUAL', 5);
    insertField.run('MATERIAL', 'Material Number', 'CHAR', 'SCAN', 18);
    insertField.run('QUANTITY', 'Quantity', 'DECIMAL', 'MANUAL', 13);
    insertField.run('UNIT', 'Unit of Measure', 'CHAR', 'DISPLAY', 3);
    insertField.run('STORAGE_LOCATION', 'Storage Location', 'CHAR', 'MANUAL', 4);
    insertField.run('BATCH', 'Batch Number', 'CHAR', 'SCAN', 10);
    insertField.run('PLANT', 'Plant', 'CHAR', 'MANUAL', 4);
    insertField.run('COST_CENTER', 'Cost Center', 'CHAR', 'MANUAL', 10);
    insertField.run('MOVEMENT_TYPE', 'Movement Type', 'CHAR', 'DISPLAY', 3);
    insertField.run('FROM_SLOC', 'From Storage Location', 'CHAR', 'MANUAL', 4);
    insertField.run('TO_SLOC', 'To Storage Location', 'CHAR', 'MANUAL', 4);
    insertField.run('CONFIRMATION', 'Confirm Posting', 'CHAR', 'DISPLAY', 50);

    // 3. GR against PO (101) - Screens
    console.log('3️⃣  Configuring GR against PO (101)...');
    insertScreen.run('GR101_SCREEN1', 'IM_GR_101', 1, 'Scan PO Number', 'INPUT', 1);
    insertScreen.run('GR101_SCREEN2', 'IM_GR_101', 2, 'Enter PO Item', 'INPUT', 1);
    insertScreen.run('GR101_SCREEN3', 'IM_GR_101', 3, 'Scan Material', 'INPUT', 1);
    insertScreen.run('GR101_SCREEN4', 'IM_GR_101', 4, 'Enter Quantity', 'INPUT', 1);
    insertScreen.run('GR101_SCREEN5', 'IM_GR_101', 5, 'Review & Confirm', 'REVIEW', 1);
    insertScreen.run('GR101_SCREEN6', 'IM_GR_101', 6, 'Posting Result', 'RESULT', 1);

    // GR101 Field Mappings
    insertMapping.run('GR101_SCREEN1', 'PO_NUMBER', 1, 1, 1);
    insertMapping.run('GR101_SCREEN2', 'PO_ITEM', 1, 1, 1);
    insertMapping.run('GR101_SCREEN3', 'MATERIAL', 1, 1, 1);
    insertMapping.run('GR101_SCREEN4', 'QUANTITY', 1, 1, 1);
    insertMapping.run('GR101_SCREEN4', 'STORAGE_LOCATION', 2, 1, 1);
    insertMapping.run('GR101_SCREEN5', 'PO_NUMBER', 1, 0, 1);
    insertMapping.run('GR101_SCREEN5', 'MATERIAL', 2, 0, 1);
    insertMapping.run('GR101_SCREEN5', 'QUANTITY', 3, 0, 1);
    insertMapping.run('GR101_SCREEN5', 'STORAGE_LOCATION', 4, 0, 1);
    insertMapping.run('GR101_SCREEN5', 'CONFIRMATION', 5, 0, 1);
    insertMapping.run('GR101_SCREEN6', 'CONFIRMATION', 1, 0, 1);

    // GR101 Flow Rules
    insertFlow.run('IM_GR_101', 'GR101_SCREEN1', 'GR101_SCREEN2', 1);
    insertFlow.run('IM_GR_101', 'GR101_SCREEN2', 'GR101_SCREEN3', 1);
    insertFlow.run('IM_GR_101', 'GR101_SCREEN3', 'GR101_SCREEN4', 1);
    insertFlow.run('IM_GR_101', 'GR101_SCREEN4', 'GR101_SCREEN5', 1);
    insertFlow.run('IM_GR_101', 'GR101_SCREEN5', 'GR101_SCREEN6', 1);

    // 4. GR without PO (501)
    console.log('4️⃣  Configuring GR without PO (501)...');
    insertScreen.run('GR501_SCREEN1', 'IM_GR_501', 1, 'Scan Material', 'INPUT', 1);
    insertScreen.run('GR501_SCREEN2', 'IM_GR_501', 2, 'Enter Details', 'INPUT', 1);
    insertScreen.run('GR501_SCREEN3', 'IM_GR_501', 3, 'Review & Confirm', 'REVIEW', 1);
    insertScreen.run('GR501_SCREEN4', 'IM_GR_501', 4, 'Posting Result', 'RESULT', 1);

    insertMapping.run('GR501_SCREEN1', 'MATERIAL', 1, 1, 1);
    insertMapping.run('GR501_SCREEN2', 'QUANTITY', 1, 1, 1);
    insertMapping.run('GR501_SCREEN2', 'PLANT', 2, 1, 1);
    insertMapping.run('GR501_SCREEN2', 'STORAGE_LOCATION', 3, 1, 1);
    insertMapping.run('GR501_SCREEN3', 'MATERIAL', 1, 0, 1);
    insertMapping.run('GR501_SCREEN3', 'QUANTITY', 2, 0, 1);
    insertMapping.run('GR501_SCREEN3', 'CONFIRMATION', 3, 0, 1);
    insertMapping.run('GR501_SCREEN4', 'CONFIRMATION', 1, 0, 1);

    insertFlow.run('IM_GR_501', 'GR501_SCREEN1', 'GR501_SCREEN2', 1);
    insertFlow.run('IM_GR_501', 'GR501_SCREEN2', 'GR501_SCREEN3', 1);
    insertFlow.run('IM_GR_501', 'GR501_SCREEN3', 'GR501_SCREEN4', 1);

    // 5. GI to Cost Center (201)
    console.log('5️⃣  Configuring GI to Cost Center (201)...');
    insertScreen.run('GI201_SCREEN1', 'IM_GI_201', 1, 'Scan Material', 'INPUT', 1);
    insertScreen.run('GI201_SCREEN2', 'IM_GI_201', 2, 'Enter Details', 'INPUT', 1);
    insertScreen.run('GI201_SCREEN3', 'IM_GI_201', 3, 'Review & Confirm', 'REVIEW', 1);
    insertScreen.run('GI201_SCREEN4', 'IM_GI_201', 4, 'Posting Result', 'RESULT', 1);

    insertMapping.run('GI201_SCREEN1', 'MATERIAL', 1, 1, 1);
    insertMapping.run('GI201_SCREEN2', 'QUANTITY', 1, 1, 1);
    insertMapping.run('GI201_SCREEN2', 'PLANT', 2, 1, 1);
    insertMapping.run('GI201_SCREEN2', 'STORAGE_LOCATION', 3, 1, 1);
    insertMapping.run('GI201_SCREEN2', 'COST_CENTER', 4, 1, 1);
    insertMapping.run('GI201_SCREEN3', 'MATERIAL', 1, 0, 1);
    insertMapping.run('GI201_SCREEN3', 'QUANTITY', 2, 0, 1);
    insertMapping.run('GI201_SCREEN3', 'COST_CENTER', 3, 0, 1);
    insertMapping.run('GI201_SCREEN3', 'CONFIRMATION', 4, 0, 1);
    insertMapping.run('GI201_SCREEN4', 'CONFIRMATION', 1, 0, 1);

    insertFlow.run('IM_GI_201', 'GI201_SCREEN1', 'GI201_SCREEN2', 1);
    insertFlow.run('IM_GI_201', 'GI201_SCREEN2', 'GI201_SCREEN3', 1);
    insertFlow.run('IM_GI_201', 'GI201_SCREEN3', 'GI201_SCREEN4', 1);

    // 6. Stock Transfer (311)
    console.log('6️⃣  Configuring Stock Transfer (311)...');
    insertScreen.run('TR311_SCREEN1', 'IM_TRANSFER_311', 1, 'Scan Material', 'INPUT', 1);
    insertScreen.run('TR311_SCREEN2', 'IM_TRANSFER_311', 2, 'Enter Transfer Details', 'INPUT', 1);
    insertScreen.run('TR311_SCREEN3', 'IM_TRANSFER_311', 3, 'Review & Confirm', 'REVIEW', 1);
    insertScreen.run('TR311_SCREEN4', 'IM_TRANSFER_311', 4, 'Posting Result', 'RESULT', 1);

    insertMapping.run('TR311_SCREEN1', 'MATERIAL', 1, 1, 1);
    insertMapping.run('TR311_SCREEN2', 'QUANTITY', 1, 1, 1);
    insertMapping.run('TR311_SCREEN2', 'PLANT', 2, 1, 1);
    insertMapping.run('TR311_SCREEN2', 'FROM_SLOC', 3, 1, 1);
    insertMapping.run('TR311_SCREEN2', 'TO_SLOC', 4, 1, 1);
    insertMapping.run('TR311_SCREEN3', 'MATERIAL', 1, 0, 1);
    insertMapping.run('TR311_SCREEN3', 'QUANTITY', 2, 0, 1);
    insertMapping.run('TR311_SCREEN3', 'FROM_SLOC', 3, 0, 1);
    insertMapping.run('TR311_SCREEN3', 'TO_SLOC', 4, 0, 1);
    insertMapping.run('TR311_SCREEN3', 'CONFIRMATION', 5, 0, 1);
    insertMapping.run('TR311_SCREEN4', 'CONFIRMATION', 1, 0, 1);

    insertFlow.run('IM_TRANSFER_311', 'TR311_SCREEN1', 'TR311_SCREEN2', 1);
    insertFlow.run('IM_TRANSFER_311', 'TR311_SCREEN2', 'TR311_SCREEN3', 1);
    insertFlow.run('IM_TRANSFER_311', 'TR311_SCREEN3', 'TR311_SCREEN4', 1);

    // 7. API Configuration
    console.log('7️⃣  Inserting API Configuration...');
    insertAPI.run('IM_GR_101', 'BAPI', 'BAPI_GOODSMVT_CREATE', '/sap/bc/soap/rfc', 'POST', 1);
    insertAPI.run('IM_GR_501', 'BAPI', 'BAPI_GOODSMVT_CREATE', '/sap/bc/soap/rfc', 'POST', 1);
    insertAPI.run('IM_GI_201', 'BAPI', 'BAPI_GOODSMVT_CREATE', '/sap/bc/soap/rfc', 'POST', 1);
    insertAPI.run('IM_TRANSFER_311', 'BAPI', 'BAPI_GOODSMVT_CREATE', '/sap/bc/soap/rfc', 'POST', 1);

    // 8. Create Users
    console.log('8️⃣  Creating default users...');
    const adminHash = bcrypt.hashSync('admin123', 10);
    const userHash = bcrypt.hashSync('user123', 10);
    insertUser.run('ADMIN001', 'admin', adminHash, 'System Administrator', 'admin@rfplatform.com', 'ADMIN', 1);
    insertUser.run('USER001', 'rfuser', userHash, 'RF User', 'user@rfplatform.com', 'USER', 1);
  });

  seedTransaction();
}

// Run if called directly
if (require.main === module) {
  initializeDatabase()
    .then(() => {
      console.log('Database ready!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Failed:', error);
      process.exit(1);
    });
}

module.exports = { initializeDatabase };
