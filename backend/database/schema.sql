-- RF Platform Database Schema
-- PostgreSQL Database Initialization Script

-- Drop existing tables if they exist
DROP TABLE IF EXISTS rf_flow_rules CASCADE;
DROP TABLE IF EXISTS rf_screen_field_map CASCADE;
DROP TABLE IF EXISTS rf_field_master CASCADE;
DROP TABLE IF EXISTS rf_screen_master CASCADE;
DROP TABLE IF EXISTS rf_context CASCADE;
DROP TABLE IF EXISTS rf_api_config CASCADE;
DROP TABLE IF EXISTS rf_process_master CASCADE;
DROP TABLE IF EXISTS rf_users CASCADE;

-- 1. RF_PROCESS_MASTER
CREATE TABLE rf_process_master (
  process_id VARCHAR(50) PRIMARY KEY,
  process_area VARCHAR(50) NOT NULL,
  process_name VARCHAR(100) NOT NULL,
  movement_type VARCHAR(10) NOT NULL,
  backend_type VARCHAR(20) NOT NULL CHECK (backend_type IN ('PRIVATE', 'PUBLIC')),
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. RF_SCREEN_MASTER
CREATE TABLE rf_screen_master (
  screen_id VARCHAR(50) PRIMARY KEY,
  process_id VARCHAR(50) NOT NULL,
  screen_sequence INTEGER NOT NULL,
  title VARCHAR(100) NOT NULL,
  screen_type VARCHAR(20) NOT NULL CHECK (screen_type IN ('INPUT', 'REVIEW', 'RESULT')),
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (process_id) REFERENCES rf_process_master(process_id) ON DELETE CASCADE
);

-- 3. RF_FIELD_MASTER
CREATE TABLE rf_field_master (
  field_id VARCHAR(50) PRIMARY KEY,
  label VARCHAR(100) NOT NULL,
  data_type VARCHAR(20) NOT NULL CHECK (data_type IN ('CHAR', 'NUM', 'DATE', 'DECIMAL')),
  input_mode VARCHAR(20) NOT NULL CHECK (input_mode IN ('SCAN', 'MANUAL', 'DISPLAY')),
  length INTEGER NOT NULL,
  validation_rule VARCHAR(500),
  help_text VARCHAR(200),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. RF_SCREEN_FIELD_MAP (CORE CONFIGURATION TABLE)
CREATE TABLE rf_screen_field_map (
  id SERIAL PRIMARY KEY,
  screen_id VARCHAR(50) NOT NULL,
  field_id VARCHAR(50) NOT NULL,
  sequence INTEGER NOT NULL,
  mandatory BOOLEAN NOT NULL DEFAULT false,
  default_value VARCHAR(100),
  visible_expression VARCHAR(500),
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (screen_id) REFERENCES rf_screen_master(screen_id) ON DELETE CASCADE,
  FOREIGN KEY (field_id) REFERENCES rf_field_master(field_id) ON DELETE CASCADE,
  UNIQUE (screen_id, field_id)
);

-- 5. RF_FLOW_RULES
CREATE TABLE rf_flow_rules (
  id SERIAL PRIMARY KEY,
  process_id VARCHAR(50) NOT NULL,
  current_screen VARCHAR(50) NOT NULL,
  condition_expression VARCHAR(500),
  next_screen VARCHAR(50) NOT NULL,
  priority INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (process_id) REFERENCES rf_process_master(process_id) ON DELETE CASCADE,
  FOREIGN KEY (current_screen) REFERENCES rf_screen_master(screen_id) ON DELETE CASCADE
);

-- 6. RF_CONTEXT (Runtime Session Table)
CREATE TABLE rf_context (
  session_id VARCHAR(100) PRIMARY KEY,
  user_id VARCHAR(50) NOT NULL,
  process_id VARCHAR(50) NOT NULL,
  current_screen VARCHAR(50),
  payload_json JSONB NOT NULL DEFAULT '{}',
  status VARCHAR(20) NOT NULL CHECK (status IN ('ACTIVE', 'COMPLETED', 'ERROR', 'CANCELLED')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (process_id) REFERENCES rf_process_master(process_id)
);

-- 7. RF_API_CONFIG (For S/4HANA API/OData Configuration)
CREATE TABLE rf_api_config (
  id SERIAL PRIMARY KEY,
  process_id VARCHAR(50) NOT NULL,
  api_type VARCHAR(50) NOT NULL CHECK (api_type IN ('BAPI', 'ODATA', 'REST')),
  api_name VARCHAR(100) NOT NULL,
  api_endpoint VARCHAR(500) NOT NULL,
  http_method VARCHAR(10) DEFAULT 'POST',
  request_mapping JSONB,
  response_mapping JSONB,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (process_id) REFERENCES rf_process_master(process_id) ON DELETE CASCADE
);

-- 8. RF_USERS (Basic Authentication)
CREATE TABLE rf_users (
  user_id VARCHAR(50) PRIMARY KEY,
  username VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(150),
  email VARCHAR(150),
  role VARCHAR(50) DEFAULT 'USER',
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for performance
CREATE INDEX idx_screen_process ON rf_screen_master(process_id, screen_sequence);
CREATE INDEX idx_field_map_screen ON rf_screen_field_map(screen_id, sequence);
CREATE INDEX idx_flow_rules_process ON rf_flow_rules(process_id, current_screen);
CREATE INDEX idx_context_user ON rf_context(user_id, status);
CREATE INDEX idx_api_config_process ON rf_api_config(process_id, active);

-- Create triggers for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_rf_process_master_updated_at BEFORE UPDATE ON rf_process_master FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_rf_screen_master_updated_at BEFORE UPDATE ON rf_screen_master FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_rf_field_master_updated_at BEFORE UPDATE ON rf_field_master FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_rf_screen_field_map_updated_at BEFORE UPDATE ON rf_screen_field_map FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_rf_flow_rules_updated_at BEFORE UPDATE ON rf_flow_rules FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_rf_context_updated_at BEFORE UPDATE ON rf_context FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_rf_api_config_updated_at BEFORE UPDATE ON rf_api_config FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_rf_users_updated_at BEFORE UPDATE ON rf_users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

COMMIT;
