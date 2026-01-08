const express = require('express');
const router = express.Router();
const adminService = require('../services/admin-service');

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
    const processes = await adminService.getAllProcesses();
    res.json({ success: true, processes });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// Create new process
router.post('/processes', adminMiddleware, async (req, res) => {
  try {
    const process = await adminService.createProcess(req.body);
    res.json({ success: true, process });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// ============= SCREEN MANAGEMENT =============

// Get screens for a process
router.get('/processes/:processId/screens', adminMiddleware, async (req, res) => {
  try {
    const screens = await adminService.getScreensByProcess(req.params.processId);
    res.json({ success: true, screens });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// Create new screen
router.post('/screens', adminMiddleware, async (req, res) => {
  try {
    const screen = await adminService.createScreen(req.body);
    res.json({ success: true, screen });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// ============= FIELD MANAGEMENT =============

// Get all fields
router.get('/fields', adminMiddleware, async (req, res) => {
  try {
    const fields = await adminService.getAllFields();
    res.json({ success: true, fields });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// Create new field
router.post('/fields', adminMiddleware, async (req, res) => {
  try {
    const field = await adminService.createField(req.body);
    res.json({ success: true, field });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// ============= SCREEN-FIELD MAPPING =============

// Get field mappings for a screen
router.get('/screens/:screenId/fields', adminMiddleware, async (req, res) => {
  try {
    const mappings = await adminService.getScreenFieldMappings(req.params.screenId);
    res.json({ success: true, mappings });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// Add field to screen
router.post('/screens/:screenId/fields', adminMiddleware, async (req, res) => {
  try {
    const mapping = await adminService.addFieldToScreen(req.params.screenId, req.body);
    res.json({ success: true, mapping });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// Remove field from screen (deactivate)
router.delete('/screens/:screenId/fields/:fieldId', adminMiddleware, async (req, res) => {
  try {
    await adminService.removeFieldFromScreen(req.params.screenId, req.params.fieldId);
    res.json({ success: true, message: 'Field removed from screen' });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// Update field mapping
router.put('/screen-field-map/:id', adminMiddleware, async (req, res) => {
  try {
    const mapping = await adminService.updateScreenFieldMapping(req.params.id, req.body);
    res.json({ success: true, mapping });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// ============= FLOW RULES =============

// Get flow rules for a process
router.get('/processes/:processId/flow-rules', adminMiddleware, async (req, res) => {
  try {
    const rules = await adminService.getFlowRules(req.params.processId);
    res.json({ success: true, rules });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// Create flow rule
router.post('/flow-rules', adminMiddleware, async (req, res) => {
  try {
    const rule = await adminService.createFlowRule(req.body);
    res.json({ success: true, rule });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

module.exports = router;
