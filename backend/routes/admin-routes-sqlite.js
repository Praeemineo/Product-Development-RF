const express = require('express');
const router = express.Router();
const { query } = require('../database/connection-sqlite');

// Middleware to check admin role
const adminMiddleware = (req, res, next) => {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ error: true, message: 'Authentication required' });
  }
  if (req.session.role !== 'ADMIN') {
    return res.status(403).json({ error: true, message: 'Admin access required' });
  }
  next();
};

// ============= PROCESS MANAGEMENT =============

// Get all processes
router.get('/processes', adminMiddleware, async (req, res) => {
  try {
    const result = query('SELECT * FROM rf_process_master ORDER BY process_name');
    res.json({ success: true, processes: result.rows });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// ============= SCREEN MANAGEMENT =============

// Get screens for a process
router.get('/processes/:processId/screens', adminMiddleware, async (req, res) => {
  try {
    const result = query(
      'SELECT * FROM rf_screen_master WHERE process_id = ? ORDER BY screen_sequence',
      [req.params.processId]
    );
    res.json({ success: true, screens: result.rows });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// ============= FIELD MANAGEMENT =============

// Get all fields
router.get('/fields', adminMiddleware, async (req, res) => {
  try {
    const result = query('SELECT * FROM rf_field_master ORDER BY label');
    res.json({ success: true, fields: result.rows });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// ============= SCREEN-FIELD MAPPING =============

// Get field mappings for a screen
router.get('/screens/:screenId/fields', adminMiddleware, async (req, res) => {
  try {
    const result = query(
      `SELECT sfm.*, fm.label, fm.data_type, fm.input_mode
       FROM rf_screen_field_map sfm
       JOIN rf_field_master fm ON sfm.field_id = fm.field_id
       WHERE sfm.screen_id = ?
       ORDER BY sfm.sequence`,
      [req.params.screenId]
    );
    res.json({ success: true, mappings: result.rows });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// Add field to screen
router.post('/screens/:screenId/fields', adminMiddleware, async (req, res) => {
  try {
    const { fieldId, sequence, mandatory, defaultValue } = req.body;
    query(
      `INSERT INTO rf_screen_field_map (screen_id, field_id, sequence, mandatory, default_value, active)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [req.params.screenId, fieldId, sequence, mandatory ? 1 : 0, defaultValue]
    );
    res.json({ success: true, message: 'Field added successfully' });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// Remove field from screen (deactivate)
router.delete('/screens/:screenId/fields/:fieldId', adminMiddleware, async (req, res) => {
  try {
    query(
      'UPDATE rf_screen_field_map SET active = 0 WHERE screen_id = ? AND field_id = ?',
      [req.params.screenId, req.params.fieldId]
    );
    res.json({ success: true, message: 'Field removed from screen' });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// ============= FLOW RULES =============

// Get flow rules for a process
router.get('/processes/:processId/flow-rules', adminMiddleware, async (req, res) => {
  try {
    const result = query(
      'SELECT * FROM rf_flow_rules WHERE process_id = ? ORDER BY current_screen, priority DESC',
      [req.params.processId]
    );
    res.json({ success: true, rules: result.rows });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

module.exports = router;
