const { pool } = require('./connection');
const bcrypt = require('bcryptjs');

async function seedDatabase() {
  console.log('🌱 Seeding RF Platform database...');
  
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    // 1. Insert Process Masters (4 Transactions)
    console.log('\n1️⃣ Inserting Process Masters...');
    await client.query(`
      INSERT INTO rf_process_master (process_id, process_area, process_name, movement_type, backend_type, active)
      VALUES 
        ('IM_GR_101', 'IM', 'Goods Receipt against PO', '101', 'PRIVATE', true),
        ('IM_GR_501', 'IM', 'Goods Receipt without PO', '501', 'PRIVATE', true),
        ('IM_GI_201', 'IM', 'Goods Issue to Cost Center', '201', 'PRIVATE', true),
        ('IM_TRANSFER_311', 'IM', 'Stock Transfer', '311', 'PRIVATE', true)
      ON CONFLICT (process_id) DO NOTHING;
    `);

    // 2. Insert Field Masters
    console.log('2️⃣ Inserting Field Masters...');
    await client.query(`
      INSERT INTO rf_field_master (field_id, label, data_type, input_mode, length)
      VALUES 
        ('PO_NUMBER', 'Purchase Order', 'CHAR', 'SCAN', 10),
        ('PO_ITEM', 'PO Item', 'NUM', 'MANUAL', 5),
        ('MATERIAL', 'Material Number', 'CHAR', 'SCAN', 18),
        ('QUANTITY', 'Quantity', 'DECIMAL', 'MANUAL', 13),
        ('UNIT', 'Unit of Measure', 'CHAR', 'DISPLAY', 3),
        ('STORAGE_LOCATION', 'Storage Location', 'CHAR', 'MANUAL', 4),
        ('BATCH', 'Batch Number', 'CHAR', 'SCAN', 10),
        ('PLANT', 'Plant', 'CHAR', 'MANUAL', 4),
        ('COST_CENTER', 'Cost Center', 'CHAR', 'MANUAL', 10),
        ('MOVEMENT_TYPE', 'Movement Type', 'CHAR', 'DISPLAY', 3),
        ('POSTING_DATE', 'Posting Date', 'DATE', 'DISPLAY', 10),
        ('DOCUMENT_DATE', 'Document Date', 'DATE', 'DISPLAY', 10),
        ('FROM_SLOC', 'From Storage Location', 'CHAR', 'MANUAL', 4),
        ('TO_SLOC', 'To Storage Location', 'CHAR', 'MANUAL', 4),
        ('CONFIRMATION', 'Confirm Posting', 'CHAR', 'DISPLAY', 50)
      ON CONFLICT (field_id) DO NOTHING;
    `);

    // 3. Insert Screen Masters for GR against PO (101)
    console.log('3️⃣ Inserting Screen Masters for GR against PO...');
    await client.query(`
      INSERT INTO rf_screen_master (screen_id, process_id, screen_sequence, title, screen_type, active)
      VALUES 
        ('GR101_SCREEN1', 'IM_GR_101', 1, 'Scan PO Number', 'INPUT', true),
        ('GR101_SCREEN2', 'IM_GR_101', 2, 'Enter PO Item', 'INPUT', true),
        ('GR101_SCREEN3', 'IM_GR_101', 3, 'Scan Material', 'INPUT', true),
        ('GR101_SCREEN4', 'IM_GR_101', 4, 'Enter Quantity', 'INPUT', true),
        ('GR101_SCREEN5', 'IM_GR_101', 5, 'Review & Confirm', 'REVIEW', true),
        ('GR101_SCREEN6', 'IM_GR_101', 6, 'Posting Result', 'RESULT', true)
      ON CONFLICT (screen_id) DO NOTHING;
    `);

    // 4. Insert Screen-Field Mapping for GR against PO
    console.log('4️⃣ Inserting Screen-Field Mappings for GR against PO...');
    await client.query(`
      INSERT INTO rf_screen_field_map (screen_id, field_id, sequence, mandatory, active)
      VALUES 
        ('GR101_SCREEN1', 'PO_NUMBER', 1, true, true),
        ('GR101_SCREEN2', 'PO_ITEM', 1, true, true),
        ('GR101_SCREEN3', 'MATERIAL', 1, true, true),
        ('GR101_SCREEN4', 'QUANTITY', 1, true, true),
        ('GR101_SCREEN4', 'STORAGE_LOCATION', 2, true, true),
        ('GR101_SCREEN5', 'PO_NUMBER', 1, false, true),
        ('GR101_SCREEN5', 'MATERIAL', 2, false, true),
        ('GR101_SCREEN5', 'QUANTITY', 3, false, true),
        ('GR101_SCREEN5', 'STORAGE_LOCATION', 4, false, true),
        ('GR101_SCREEN5', 'CONFIRMATION', 5, false, true),
        ('GR101_SCREEN6', 'CONFIRMATION', 1, false, true)
      ON CONFLICT (screen_id, field_id) DO NOTHING;
    `);

    // 5. Insert Flow Rules for GR against PO
    console.log('5️⃣ Inserting Flow Rules for GR against PO...');
    await client.query(`
      INSERT INTO rf_flow_rules (process_id, current_screen, next_screen, priority)
      VALUES 
        ('IM_GR_101', 'GR101_SCREEN1', 'GR101_SCREEN2', 1),
        ('IM_GR_101', 'GR101_SCREEN2', 'GR101_SCREEN3', 1),
        ('IM_GR_101', 'GR101_SCREEN3', 'GR101_SCREEN4', 1),
        ('IM_GR_101', 'GR101_SCREEN4', 'GR101_SCREEN5', 1),
        ('IM_GR_101', 'GR101_SCREEN5', 'GR101_SCREEN6', 1)
    `);

    // 6. Insert Screens for GR without PO (501)
    console.log('6️⃣ Inserting Screens for GR without PO...');
    await client.query(`
      INSERT INTO rf_screen_master (screen_id, process_id, screen_sequence, title, screen_type, active)
      VALUES 
        ('GR501_SCREEN1', 'IM_GR_501', 1, 'Scan Material', 'INPUT', true),
        ('GR501_SCREEN2', 'IM_GR_501', 2, 'Enter Details', 'INPUT', true),
        ('GR501_SCREEN3', 'IM_GR_501', 3, 'Review & Confirm', 'REVIEW', true),
        ('GR501_SCREEN4', 'IM_GR_501', 4, 'Posting Result', 'RESULT', true)
      ON CONFLICT (screen_id) DO NOTHING;
    `);

    await client.query(`
      INSERT INTO rf_screen_field_map (screen_id, field_id, sequence, mandatory, active)
      VALUES 
        ('GR501_SCREEN1', 'MATERIAL', 1, true, true),
        ('GR501_SCREEN2', 'QUANTITY', 1, true, true),
        ('GR501_SCREEN2', 'PLANT', 2, true, true),
        ('GR501_SCREEN2', 'STORAGE_LOCATION', 3, true, true),
        ('GR501_SCREEN3', 'MATERIAL', 1, false, true),
        ('GR501_SCREEN3', 'QUANTITY', 2, false, true),
        ('GR501_SCREEN3', 'CONFIRMATION', 3, false, true),
        ('GR501_SCREEN4', 'CONFIRMATION', 1, false, true)
      ON CONFLICT (screen_id, field_id) DO NOTHING;
    `);

    await client.query(`
      INSERT INTO rf_flow_rules (process_id, current_screen, next_screen, priority)
      VALUES 
        ('IM_GR_501', 'GR501_SCREEN1', 'GR501_SCREEN2', 1),
        ('IM_GR_501', 'GR501_SCREEN2', 'GR501_SCREEN3', 1),
        ('IM_GR_501', 'GR501_SCREEN3', 'GR501_SCREEN4', 1)
    `);

    // 7. Insert Screens for GI to Cost Center (201)
    console.log('7️⃣ Inserting Screens for GI to Cost Center...');
    await client.query(`
      INSERT INTO rf_screen_master (screen_id, process_id, screen_sequence, title, screen_type, active)
      VALUES 
        ('GI201_SCREEN1', 'IM_GI_201', 1, 'Scan Material', 'INPUT', true),
        ('GI201_SCREEN2', 'IM_GI_201', 2, 'Enter Details', 'INPUT', true),
        ('GI201_SCREEN3', 'IM_GI_201', 3, 'Review & Confirm', 'REVIEW', true),
        ('GI201_SCREEN4', 'IM_GI_201', 4, 'Posting Result', 'RESULT', true)
      ON CONFLICT (screen_id) DO NOTHING;
    `);

    await client.query(`
      INSERT INTO rf_screen_field_map (screen_id, field_id, sequence, mandatory, active)
      VALUES 
        ('GI201_SCREEN1', 'MATERIAL', 1, true, true),
        ('GI201_SCREEN2', 'QUANTITY', 1, true, true),
        ('GI201_SCREEN2', 'PLANT', 2, true, true),
        ('GI201_SCREEN2', 'STORAGE_LOCATION', 3, true, true),
        ('GI201_SCREEN2', 'COST_CENTER', 4, true, true),
        ('GI201_SCREEN3', 'MATERIAL', 1, false, true),
        ('GI201_SCREEN3', 'QUANTITY', 2, false, true),
        ('GI201_SCREEN3', 'COST_CENTER', 3, false, true),
        ('GI201_SCREEN3', 'CONFIRMATION', 4, false, true),
        ('GI201_SCREEN4', 'CONFIRMATION', 1, false, true)
      ON CONFLICT (screen_id, field_id) DO NOTHING;
    `);

    await client.query(`
      INSERT INTO rf_flow_rules (process_id, current_screen, next_screen, priority)
      VALUES 
        ('IM_GI_201', 'GI201_SCREEN1', 'GI201_SCREEN2', 1),
        ('IM_GI_201', 'GI201_SCREEN2', 'GI201_SCREEN3', 1),
        ('IM_GI_201', 'GI201_SCREEN3', 'GI201_SCREEN4', 1)
    `);

    // 8. Insert Screens for Stock Transfer (311)
    console.log('8️⃣ Inserting Screens for Stock Transfer...');
    await client.query(`
      INSERT INTO rf_screen_master (screen_id, process_id, screen_sequence, title, screen_type, active)
      VALUES 
        ('TR311_SCREEN1', 'IM_TRANSFER_311', 1, 'Scan Material', 'INPUT', true),
        ('TR311_SCREEN2', 'IM_TRANSFER_311', 2, 'Enter Transfer Details', 'INPUT', true),
        ('TR311_SCREEN3', 'IM_TRANSFER_311', 3, 'Review & Confirm', 'REVIEW', true),
        ('TR311_SCREEN4', 'IM_TRANSFER_311', 4, 'Posting Result', 'RESULT', true)
      ON CONFLICT (screen_id) DO NOTHING;
    `);

    await client.query(`
      INSERT INTO rf_screen_field_map (screen_id, field_id, sequence, mandatory, active)
      VALUES 
        ('TR311_SCREEN1', 'MATERIAL', 1, true, true),
        ('TR311_SCREEN2', 'QUANTITY', 1, true, true),
        ('TR311_SCREEN2', 'PLANT', 2, true, true),
        ('TR311_SCREEN2', 'FROM_SLOC', 3, true, true),
        ('TR311_SCREEN2', 'TO_SLOC', 4, true, true),
        ('TR311_SCREEN3', 'MATERIAL', 1, false, true),
        ('TR311_SCREEN3', 'QUANTITY', 2, false, true),
        ('TR311_SCREEN3', 'FROM_SLOC', 3, false, true),
        ('TR311_SCREEN3', 'TO_SLOC', 4, false, true),
        ('TR311_SCREEN3', 'CONFIRMATION', 5, false, true),
        ('TR311_SCREEN4', 'CONFIRMATION', 1, false, true)
      ON CONFLICT (screen_id, field_id) DO NOTHING;
    `);

    await client.query(`
      INSERT INTO rf_flow_rules (process_id, current_screen, next_screen, priority)
      VALUES 
        ('IM_TRANSFER_311', 'TR311_SCREEN1', 'TR311_SCREEN2', 1),
        ('IM_TRANSFER_311', 'TR311_SCREEN2', 'TR311_SCREEN3', 1),
        ('IM_TRANSFER_311', 'TR311_SCREEN3', 'TR311_SCREEN4', 1)
    `);

    // 9. Insert API Configuration
    console.log('9️⃣ Inserting API Configuration...');
    await client.query(`
      INSERT INTO rf_api_config (process_id, api_type, api_name, api_endpoint, http_method, active)
      VALUES 
        ('IM_GR_101', 'BAPI', 'BAPI_GOODSMVT_CREATE', '/sap/bc/soap/rfc', 'POST', true),
        ('IM_GR_501', 'BAPI', 'BAPI_GOODSMVT_CREATE', '/sap/bc/soap/rfc', 'POST', true),
        ('IM_GI_201', 'BAPI', 'BAPI_GOODSMVT_CREATE', '/sap/bc/soap/rfc', 'POST', true),
        ('IM_TRANSFER_311', 'BAPI', 'BAPI_GOODSMVT_CREATE', '/sap/bc/soap/rfc', 'POST', true)
    `);

    // 10. Create default admin user
    console.log('👤 Creating default admin user...');
    const passwordHash = await bcrypt.hash('admin123', 10);
    await client.query(`
      INSERT INTO rf_users (user_id, username, password_hash, full_name, email, role, active)
      VALUES 
        ('ADMIN001', 'admin', $1, 'System Administrator', 'admin@rfplatform.com', 'ADMIN', true),
        ('USER001', 'rfuser', $2, 'RF User', 'user@rfplatform.com', 'USER', true)
      ON CONFLICT (user_id) DO NOTHING;
    `, [passwordHash, await bcrypt.hash('user123', 10)]);

    await client.query('COMMIT');
    
    console.log('\n✅ Database seeding completed successfully!');
    console.log('\n🔑 Default Users Created:');
    console.log('  Admin: username=admin, password=admin123');
    console.log('  User: username=rfuser, password=user123');
    console.log('\n📦 Processes Configured:');
    console.log('  - GR against PO (101)');
    console.log('  - GR without PO (501)');
    console.log('  - GI to Cost Center (201)');
    console.log('  - Stock Transfer (311)');
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error seeding database:', error.message);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

// Run if called directly
if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { seedDatabase };
