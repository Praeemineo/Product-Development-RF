const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const session = require('express-session');
const bodyParser = require('body-parser');
const xsenv = require('@sap/xsenv');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 8001;

// Middleware
app.use(helmet());
app.use(morgan('combined'));
app.use(cors({
  origin: process.env.CORS_ORIGINS || '*',
  credentials: true
}));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Session Management
app.use(session({
  secret: process.env.SESSION_SECRET || 'rf-platform-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { 
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Check for BTP PostgreSQL binding
let pool;
try {
  if (process.env.VCAP_SERVICES) {
    const services = JSON.parse(process.env.VCAP_SERVICES);
    const pgService = services['postgresql-db'] || services['postgres'];
    if (pgService && pgService[0]) {
      const credentials = pgService[0].credentials;
      process.env.PG_HOST = credentials.hostname;
      process.env.PG_PORT = credentials.port;
      process.env.PG_DATABASE = credentials.dbname;
      process.env.PG_USER = credentials.username;
      process.env.PG_PASSWORD = credentials.password;
      console.log('✅ PostgreSQL credentials loaded from VCAP_SERVICES');
    }
  }
} catch (error) {
  console.log('ℹ️  Running in local mode - using .env configuration');
}

// Initialize database connection
const db = require('./database/connection');

// Import routes
const rfRoutes = require('./routes/rf-routes');
const adminRoutes = require('./routes/admin-routes');
const authRoutes = require('./routes/auth-routes');

// API Routes
app.use('/api/rf', rfRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/auth', authRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'RF Platform Backend',
    timestamp: new Date().toISOString()
  });
});

// Root endpoint
app.get('/api', (req, res) => {
  res.json({ 
    message: 'RF Platform API',
    version: '1.0.0',
    endpoints: {
      rf: '/api/rf',
      admin: '/api/admin',
      auth: '/api/auth',
      health: '/api/health'
    }
  });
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
  console.log(`🗄️  Database: ${process.env.PG_DATABASE}@${process.env.PG_HOST}:${process.env.PG_PORT}`);
  console.log(`\n✨ Ready to accept requests...\n`);
});

module.exports = app;
