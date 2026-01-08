const express = require('express');
const router = express.Router();
const rfService = require('../services/rf-service-sqlite');
const { v4: uuidv4 } = require('uuid');

// Middleware to check authentication
const authMiddleware = (req, res, next) => {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ error: true, message: 'Authentication required' });
  }
  next();
};

/**
 * POST /api/rf/startProcess
 * Starts an RF process and returns the first screen
 */
router.post('/startProcess', authMiddleware, async (req, res) => {
  try {
    const { processId } = req.body;
    
    if (!processId) {
      return res.status(400).json({ error: true, message: 'processId is required' });
    }

    // Create new session
    const sessionId = uuidv4();
    const userId = req.session.userId;

    // Start the process and get first screen
    const result = await rfService.startProcess(sessionId, userId, processId);

    // Store screen data in session for easy access
    req.session.screenData = result.screenJson;

    res.json({
      success: true,
      sessionId,
      processId,
      screenJson: result.screenJson,
      currentScreen: result.currentScreen
    });

  } catch (error) {
    console.error('Error in startProcess:', error);
    res.status(500).json({ 
      error: true, 
      message: error.message || 'Failed to start process'
    });
  }
});

/**
 * POST /api/rf/submitScreen
 * Processes user input and returns the next screen
 */
router.post('/submitScreen', authMiddleware, async (req, res) => {
  try {
    const { sessionId, screenId, userInput } = req.body;

    if (!sessionId || !screenId || !userInput) {
      return res.status(400).json({ 
        error: true, 
        message: 'sessionId, screenId, and userInput are required' 
      });
    }

    // Process the screen submission
    const result = await rfService.submitScreen(sessionId, screenId, userInput);

    if (result.error) {
      return res.status(400).json(result);
    }

    // Store screen data in session
    if (result.screenJson) {
      req.session.screenData = result.screenJson;
    }

    res.json({
      success: true,
      sessionId,
      screenJson: result.screenJson,
      currentScreen: result.currentScreen,
      isComplete: result.isComplete || false
    });

  } catch (error) {
    console.error('Error in submitScreen:', error);
    res.status(500).json({ 
      error: true, 
      message: error.message || 'Failed to process screen' 
    });
  }
});

/**
 * POST /api/rf/postTransaction
 * Posts the completed transaction to S/4HANA
 */
router.post('/postTransaction', authMiddleware, async (req, res) => {
  try {
    const { sessionId } = req.body;

    if (!sessionId) {
      return res.status(400).json({ error: true, message: 'sessionId is required' });
    }

    // Post the transaction
    const result = await rfService.postTransaction(sessionId);

    res.json({
      success: !result.error,
      sessionId,
      postingResult: result
    });

  } catch (error) {
    console.error('Error in postTransaction:', error);
    res.status(500).json({ 
      error: true, 
      message: error.message || 'Failed to post transaction' 
    });
  }
});

/**
 * GET /api/rf/session/:sessionId
 * Retrieves current session context
 */
router.get('/session/:sessionId', authMiddleware, async (req, res) => {
  try {
    const { sessionId } = req.params;
    const context = await rfService.getSessionContext(sessionId);

    if (!context) {
      return res.status(404).json({ error: true, message: 'Session not found' });
    }

    res.json({
      success: true,
      context
    });

  } catch (error) {
    console.error('Error getting session:', error);
    res.status(500).json({ 
      error: true, 
      message: error.message || 'Failed to retrieve session' 
    });
  }
});

/**
 * GET /api/rf/processes
 * Lists all active RF processes
 */
router.get('/processes', authMiddleware, async (req, res) => {
  try {
    const processes = await rfService.getActiveProcesses();
    res.json({
      success: true,
      processes
    });
  } catch (error) {
    console.error('Error getting processes:', error);
    res.status(500).json({ 
      error: true, 
      message: error.message || 'Failed to retrieve processes' 
    });
  }
});

module.exports = router;
