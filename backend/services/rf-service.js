const { query } = require('../database/connection');
const s4hanaAdapter = require('../adapters/s4hana-adapter');

/**
 * RF Service - Core RF Engine Logic
 * Handles dynamic screen generation, validation, and navigation
 */

class RFService {
  /**
   * Start an RF process and return the first screen
   */
  async startProcess(sessionId, userId, processId) {
    try {
      // Validate process exists and is active
      const processResult = await query(
        'SELECT * FROM rf_process_master WHERE process_id = $1 AND active = true',
        [processId]
      );

      if (processResult.rows.length === 0) {
        throw new Error('Process not found or inactive');
      }

      const process = processResult.rows[0];

      // Get the first screen
      const screenResult = await query(
        'SELECT * FROM rf_screen_master WHERE process_id = $1 AND active = true ORDER BY screen_sequence LIMIT 1',
        [processId]
      );

      if (screenResult.rows.length === 0) {
        throw new Error('No screens configured for this process');
      }

      const firstScreen = screenResult.rows[0];

      // Create session context
      await query(
        `INSERT INTO rf_context (session_id, user_id, process_id, current_screen, payload_json, status)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [sessionId, userId, processId, firstScreen.screen_id, JSON.stringify({}), 'ACTIVE']
      );

      // Generate screen JSON
      const screenJson = await this.generateScreenJson(firstScreen.screen_id);

      return {
        currentScreen: firstScreen.screen_id,
        screenJson
      };

    } catch (error) {
      console.error('Error in startProcess:', error);
      throw error;
    }
  }

  /**
   * Submit screen input and get next screen
   */
  async submitScreen(sessionId, screenId, userInput) {
    try {
      // Get session context
      const contextResult = await query(
        'SELECT * FROM rf_context WHERE session_id = $1',
        [sessionId]
      );

      if (contextResult.rows.length === 0) {
        return { error: true, message: 'Session not found' };
      }

      const context = contextResult.rows[0];
      const payload = context.payload_json;

      // Validate inputs
      const validationResult = await this.validateScreenInput(screenId, userInput);
      if (validationResult.error) {
        return validationResult;
      }

      // Merge user input into payload
      Object.assign(payload, userInput);

      // Determine next screen
      const nextScreen = await this.getNextScreen(context.process_id, screenId, payload);

      if (!nextScreen) {
        // Process complete
        await query(
          'UPDATE rf_context SET status = $1, payload_json = $2, updated_at = CURRENT_TIMESTAMP WHERE session_id = $3',
          ['COMPLETED', JSON.stringify(payload), sessionId]
        );

        return {
          isComplete: true,
          message: 'Process completed. Ready to post.',
          payload
        };
      }

      // Update session context
      await query(
        'UPDATE rf_context SET current_screen = $1, payload_json = $2, updated_at = CURRENT_TIMESTAMP WHERE session_id = $3',
        [nextScreen.screen_id, JSON.stringify(payload), sessionId]
      );

      // Generate next screen JSON
      const screenJson = await this.generateScreenJson(nextScreen.screen_id, payload);

      return {
        currentScreen: nextScreen.screen_id,
        screenJson
      };

    } catch (error) {
      console.error('Error in submitScreen:', error);
      throw error;
    }
  }

  /**
   * Generate dynamic screen JSON from configuration
   */
  async generateScreenJson(screenId, payload = {}) {
    try {
      // Get screen details
      const screenResult = await query(
        'SELECT * FROM rf_screen_master WHERE screen_id = $1',
        [screenId]
      );

      if (screenResult.rows.length === 0) {
        throw new Error('Screen not found');
      }

      const screen = screenResult.rows[0];

      // Get fields for this screen
      const fieldsResult = await query(
        `SELECT sfm.*, fm.label, fm.data_type, fm.input_mode, fm.length, fm.help_text
         FROM rf_screen_field_map sfm
         JOIN rf_field_master fm ON sfm.field_id = fm.field_id
         WHERE sfm.screen_id = $1 AND sfm.active = true
         ORDER BY sfm.sequence`,
        [screenId]
      );

      const fields = fieldsResult.rows.map(field => ({
        fieldId: field.field_id,
        label: field.label,
        dataType: field.data_type,
        inputMode: field.input_mode,
        length: field.length,
        mandatory: field.mandatory,
        defaultValue: field.default_value || payload[field.field_id] || '',
        helpText: field.help_text,
        sequence: field.sequence
      }));

      return {
        screenId: screen.screen_id,
        title: screen.title,
        screenType: screen.screen_type,
        fields,
        functionKeys: {
          F2: 'Clear',
          F3: 'Back',
          F4: 'Next',
          F7: 'Scan',
          F8: 'Exit'
        }
      };

    } catch (error) {
      console.error('Error generating screen JSON:', error);
      throw error;
    }
  }

  /**
   * Validate screen input
   */
  async validateScreenInput(screenId, userInput) {
    try {
      // Get mandatory fields
      const fieldsResult = await query(
        `SELECT sfm.field_id, sfm.mandatory, fm.label, fm.data_type
         FROM rf_screen_field_map sfm
         JOIN rf_field_master fm ON sfm.field_id = fm.field_id
         WHERE sfm.screen_id = $1 AND sfm.active = true AND sfm.mandatory = true`,
        [screenId]
      );

      // Check mandatory fields
      for (const field of fieldsResult.rows) {
        if (!userInput[field.field_id] || userInput[field.field_id].trim() === '') {
          return {
            error: true,
            message: `${field.label} is required`,
            fieldId: field.field_id
          };
        }
      }

      return { error: false };

    } catch (error) {
      console.error('Error validating input:', error);
      throw error;
    }
  }

  /**
   * Determine next screen based on flow rules
   */
  async getNextScreen(processId, currentScreenId, payload) {
    try {
      // Get flow rules
      const rulesResult = await query(
        `SELECT * FROM rf_flow_rules 
         WHERE process_id = $1 AND current_screen = $2 
         ORDER BY priority DESC`,
        [processId, currentScreenId]
      );

      if (rulesResult.rows.length === 0) {
        return null; // No next screen, process complete
      }

      // For now, use simple sequential flow (first rule)
      // TODO: Implement condition_expression evaluation
      const rule = rulesResult.rows[0];

      // Get next screen details
      const screenResult = await query(
        'SELECT * FROM rf_screen_master WHERE screen_id = $1',
        [rule.next_screen]
      );

      return screenResult.rows.length > 0 ? screenResult.rows[0] : null;

    } catch (error) {
      console.error('Error getting next screen:', error);
      throw error;
    }
  }

  /**
   * Post transaction to S/4HANA
   */
  async postTransaction(sessionId) {
    try {
      // Get session context
      const contextResult = await query(
        'SELECT * FROM rf_context WHERE session_id = $1',
        [sessionId]
      );

      if (contextResult.rows.length === 0) {
        return { error: true, message: 'Session not found' };
      }

      const context = contextResult.rows[0];

      // Get process details
      const processResult = await query(
        'SELECT * FROM rf_process_master WHERE process_id = $1',
        [context.process_id]
      );

      const process = processResult.rows[0];

      // Get API configuration
      const apiResult = await query(
        'SELECT * FROM rf_api_config WHERE process_id = $1 AND active = true',
        [context.process_id]
      );

      if (apiResult.rows.length === 0) {
        return { error: true, message: 'No API configuration found' };
      }

      const apiConfig = apiResult.rows[0];

      // Call S/4HANA adapter
      const postingResult = await s4hanaAdapter.postGoodsMovement(
        process,
        context.payload_json,
        apiConfig
      );

      // Update session status
      await query(
        'UPDATE rf_context SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE session_id = $2',
        [postingResult.success ? 'COMPLETED' : 'ERROR', sessionId]
      );

      return postingResult;

    } catch (error) {
      console.error('Error posting transaction:', error);
      return { 
        error: true, 
        message: error.message || 'Failed to post transaction' 
      };
    }
  }

  /**
   * Get session context
   */
  async getSessionContext(sessionId) {
    try {
      const result = await query(
        'SELECT * FROM rf_context WHERE session_id = $1',
        [sessionId]
      );
      return result.rows.length > 0 ? result.rows[0] : null;
    } catch (error) {
      console.error('Error getting session context:', error);
      throw error;
    }
  }

  /**
   * Get all active processes
   */
  async getActiveProcesses() {
    try {
      const result = await query(
        'SELECT * FROM rf_process_master WHERE active = true ORDER BY process_name'
      );
      return result.rows;
    } catch (error) {
      console.error('Error getting active processes:', error);
      throw error;
    }
  }
}

module.exports = new RFService();
