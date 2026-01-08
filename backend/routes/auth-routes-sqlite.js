const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { query } = require('../database/connection-sqlite');

/**
 * POST /api/auth/login
 * User login endpoint
 */
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ 
        error: true, 
        message: 'Username and password are required' 
      });
    }

    // Get user from database
    const result = query(
      'SELECT user_id, username, password_hash, full_name, role, active FROM rf_users WHERE username = ?',
      [username]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ 
        error: true, 
        message: 'Invalid username or password' 
      });
    }

    const user = result.rows[0];

    // Check if user is active
    if (!user.active) {
      return res.status(403).json({ 
        error: true, 
        message: 'User account is disabled' 
      });
    }

    // Verify password
    const passwordMatch = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatch) {
      return res.status(401).json({ 
        error: true, 
        message: 'Invalid username or password' 
      });
    }

    // Create session
    req.session.userId = user.user_id;
    req.session.username = user.username;
    req.session.role = user.role;

    res.json({
      success: true,
      user: {
        userId: user.user_id,
        username: user.username,
        fullName: user.full_name,
        role: user.role
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      error: true, 
      message: 'Login failed' 
    });
  }
});

/**
 * POST /api/auth/logout
 * User logout endpoint
 */
router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ 
        error: true, 
        message: 'Logout failed' 
      });
    }
    res.json({ success: true, message: 'Logged out successfully' });
  });
});

/**
 * GET /api/auth/me
 * Get current user info
 */
router.get('/me', (req, res) => {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ 
      error: true, 
      message: 'Not authenticated' 
    });
  }

  res.json({
    success: true,
    user: {
      userId: req.session.userId,
      username: req.session.username,
      role: req.session.role
    }
  });
});

module.exports = router;
