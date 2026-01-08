const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const session = require('express-session');
const bodyParser = require('body-parser');
const path = require('path');
require('dotenv').config();

// Use SQLite for local development
const { db } = require('./database/connection-sqlite');
const SqliteStore = require('express-session-better-sqlite3')(session);

const app = express();
const PORT = process.env.PORT || 8001;

// Middleware
app.use(helmet({
  contentSecurityPolicy: false // Allow loading UI5 from CDN
}));
app.use(morgan('combined'));
app.use(cors({
  origin: process.env.CORS_ORIGINS || '*',
  credentials: true
}));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Session Management with SQLite store
app.use(session({
  store: new SqliteStore({
    client: db,
    expired: {
      clear: true,
      intervalMs: 900000 // 15 minutes
    }
  }),
  secret: process.env.SESSION_SECRET || 'rf-platform-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { 
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Serve static UI5 frontend
app.use('/webapp', express.static(path.join(__dirname, '..', 'frontend', 'webapp')));

// Import routes
const rfRoutes = require('./routes/rf-routes-sqlite');
const adminRoutes = require('./routes/admin-routes-sqlite');
const authRoutes = require('./routes/auth-routes-sqlite');

// API Routes
app.use('/api/rf', rfRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/auth', authRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'RF Platform Backend (SQLite)',
    database: 'SQLite',
    timestamp: new Date().toISOString()
  });
});

// Root endpoint
app.get('/api', (req, res) => {
  res.json({ 
    message: 'RF Platform API',
    version: '1.0.0',
    database: 'SQLite (Local Development)',
    endpoints: {
      rf: '/api/rf',
      admin: '/api/admin',
      auth: '/api/auth',
      health: '/api/health'
    }
  });
});

// Redirect root to webapp
app.get('/', (req, res) => {
  res.redirect('/webapp/index.html');
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: true,
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀 RF Platform Backend Server running on port ${PORT}`);
  console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🗄️  Database: SQLite (Local Development)`);
  console.log(`🌐 Frontend: http://localhost:${PORT}/webapp/index.html`);
  console.log(`\n✨ Ready to accept requests...\n`);
});

module.exports = app;
