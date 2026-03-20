-- contacts table
CREATE TABLE IF NOT EXISTS contacts (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  company VARCHAR(255),
  lifecycle_stage VARCHAR(50),
  last_activity TIMESTAMP,
  deal_value INTEGER DEFAULT 0,
  source VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- activities table
CREATE TABLE IF NOT EXISTS activities (
  id VARCHAR(50) PRIMARY KEY,
  contact_id VARCHAR(50) REFERENCES contacts(id),
  type VARCHAR(50),
  timestamp TIMESTAMP,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

-- sync_runs table to track each sync
CREATE TABLE IF NOT EXISTS sync_runs (
  id SERIAL PRIMARY KEY,
  started_at TIMESTAMP DEFAULT NOW(),
  completed_at TIMESTAMP,
  status VARCHAR(20) DEFAULT 'running',
  contacts_synced INTEGER DEFAULT 0,
  contacts_updated INTEGER DEFAULT 0,
  error_message TEXT
);
