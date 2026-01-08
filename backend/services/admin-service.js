const { query } = require('../database/connection');

/**
 * Admin Service - Configuration Management
 * Handles CRUD operations for RF configuration
 */

class AdminService {
  // ============= PROCESS MANAGEMENT =============

  async getAllProcesses() {
    const result = await query(
      'SELECT * FROM rf_process_master ORDER BY process_name'
    );
    return result.rows;
  }

  async createProcess(data) {
    const { processId, processArea, processName, movementType, backendType } = data;
    const result = await query(
      `INSERT INTO rf_process_master (process_id, process_area, process_name, movement_type, backend_type, active)
       VALUES ($1, $2, $3, $4, $5, true)
       RETURNING *`,
      [processId, processArea, processName, movementType, backendType]
    );
    return result.rows[0];
  }

  // ============= SCREEN MANAGEMENT =============

  async getScreensByProcess(processId) {
    const result = await query(
      'SELECT * FROM rf_screen_master WHERE process_id = $1 ORDER BY screen_sequence',
      [processId]
    );
    return result.rows;
  }

  async createScreen(data) {
    const { screenId, processId, screenSequence, title, screenType } = data;
    const result = await query(
      `INSERT INTO rf_screen_master (screen_id, process_id, screen_sequence, title, screen_type, active)
       VALUES ($1, $2, $3, $4, $5, true)
       RETURNING *`,
      [screenId, processId, screenSequence, title, screenType]
    );
    return result.rows[0];
  }

  // ============= FIELD MANAGEMENT =============

  async getAllFields() {
    const result = await query(
      'SELECT * FROM rf_field_master ORDER BY label'
    );
    return result.rows;
  }

  async createField(data) {
    const { fieldId, label, dataType, inputMode, length, validationRule, helpText } = data;
    const result = await query(
      `INSERT INTO rf_field_master (field_id, label, data_type, input_mode, length, validation_rule, help_text)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [fieldId, label, dataType, inputMode, length, validationRule, helpText]
    );
    return result.rows[0];
  }

  // ============= SCREEN-FIELD MAPPING =============

  async getScreenFieldMappings(screenId) {
    const result = await query(
      `SELECT sfm.*, fm.label, fm.data_type, fm.input_mode
       FROM rf_screen_field_map sfm
       JOIN rf_field_master fm ON sfm.field_id = fm.field_id
       WHERE sfm.screen_id = $1
       ORDER BY sfm.sequence`,
      [screenId]
    );
    return result.rows;
  }

  async addFieldToScreen(screenId, data) {
    const { fieldId, sequence, mandatory, defaultValue, visibleExpression } = data;
    const result = await query(
      `INSERT INTO rf_screen_field_map (screen_id, field_id, sequence, mandatory, default_value, visible_expression, active)
       VALUES ($1, $2, $3, $4, $5, $6, true)
       RETURNING *`,
      [screenId, fieldId, sequence, mandatory || false, defaultValue, visibleExpression]
    );
    return result.rows[0];
  }

  async removeFieldFromScreen(screenId, fieldId) {
    await query(
      'UPDATE rf_screen_field_map SET active = false WHERE screen_id = $1 AND field_id = $2',
      [screenId, fieldId]
    );
  }

  async updateScreenFieldMapping(id, data) {
    const { sequence, mandatory, defaultValue, visibleExpression, active } = data;
    const result = await query(
      `UPDATE rf_screen_field_map 
       SET sequence = COALESCE($1, sequence),
           mandatory = COALESCE($2, mandatory),
           default_value = COALESCE($3, default_value),
           visible_expression = COALESCE($4, visible_expression),
           active = COALESCE($5, active)
       WHERE id = $6
       RETURNING *`,
      [sequence, mandatory, defaultValue, visibleExpression, active, id]
    );
    return result.rows[0];
  }

  // ============= FLOW RULES =============

  async getFlowRules(processId) {
    const result = await query(
      'SELECT * FROM rf_flow_rules WHERE process_id = $1 ORDER BY current_screen, priority DESC',
      [processId]
    );
    return result.rows;
  }

  async createFlowRule(data) {
    const { processId, currentScreen, conditionExpression, nextScreen, priority } = data;
    const result = await query(
      `INSERT INTO rf_flow_rules (process_id, current_screen, condition_expression, next_screen, priority)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [processId, currentScreen, conditionExpression, nextScreen, priority || 0]
    );
    return result.rows[0];
  }
}

module.exports = new AdminService();
