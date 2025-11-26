-- Ghost Agent Database Initialization Script
-- This script sets up initial database structure and sample data

-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create schema for audit logging
CREATE SCHEMA IF NOT EXISTS audit;

-- Grant default privileges
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO PUBLIC;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO PUBLIC;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON FUNCTIONS TO PUBLIC;

-- Verify tables exist (they'll be created by Drizzle migrations)
-- This script is primarily for initialization and extensions

-- Create audit log table if migrations haven't run yet
CREATE TABLE IF NOT EXISTS audit.log (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  entity_type VARCHAR NOT NULL,
  entity_id uuid NOT NULL,
  action VARCHAR NOT NULL,
  changes JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_by uuid
);

-- Create index for audit logs
CREATE INDEX IF NOT EXISTS idx_audit_log_entity ON audit.log(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON audit.log(created_at);

-- Log initial setup
INSERT INTO audit.log (entity_type, entity_id, action, changes)
VALUES ('system', uuid_nil(), 'database_initialized', '{"version": "1.0"}')
ON CONFLICT DO NOTHING;

COMMIT;
