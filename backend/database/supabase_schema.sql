-- Logify Database Schema for Supabase PostgreSQL
-- Created for Geraldo (Backend Engineer)

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- untuk full-text search

-- Enum types
CREATE TYPE inventory_status AS ENUM ('In Stock', 'Low Stock', 'Expiring Soon', 'Out of Stock');
CREATE TYPE user_role AS ENUM ('supply_chain_manager', 'warehouse_staff', 'business_analyst', 'admin');
CREATE TYPE action_decision AS ENUM ('approve', 'revise', 'reject');
CREATE TYPE region_type AS ENUM ('Central', 'East', 'South', 'West');
CREATE TYPE warehouse_location AS ENUM ('Bandung', 'Denpasar', 'Jakarta', 'Medan', 'Surabaya');

-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role user_role NOT NULL DEFAULT 'business_analyst',
  full_name VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  last_login TIMESTAMP WITH TIME ZONE
);

-- Inventory Data table
CREATE TABLE inventory_data (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sku_id VARCHAR(50) UNIQUE NOT NULL,
  sku_name VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL,
  warehouse_location warehouse_location NOT NULL,
  qty_on_hand INTEGER NOT NULL DEFAULT 0,
  status inventory_status NOT NULL DEFAULT 'In Stock',
  expiry_date DATE,
  reorder_point INTEGER NOT NULL,
  safety_stock INTEGER NOT NULL,
  lead_time_days INTEGER NOT NULL,
  avg_daily_sales DECIMAL(10, 2),
  forecast_next_30d INTEGER,
  demand_forecast_accuracy_pct DECIMAL(5, 2),
  total_inventory_value_usd DECIMAL(15, 2),
  abc_class VARCHAR(1), -- A, B, or C
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Sales History table
CREATE TABLE sales_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id VARCHAR(50) UNIQUE NOT NULL,
  order_date DATE NOT NULL,
  ship_date DATE NOT NULL,
  ship_mode VARCHAR(50),
  region region_type NOT NULL,
  category VARCHAR(100) NOT NULL,
  sub_category VARCHAR(100) NOT NULL,
  product_name VARCHAR(255) NOT NULL,
  quantity INTEGER NOT NULL,
  sales DECIMAL(15, 2) NOT NULL,
  discount DECIMAL(5, 3),
  profit DECIMAL(15, 2),
  segment VARCHAR(50), -- Consumer, Corporate, Home Office
  returned BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Demand Predictions table
CREATE TABLE demand_predictions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  region region_type NOT NULL,
  category VARCHAR(100) NOT NULL,
  predicted_qty INTEGER NOT NULL,
  confidence_interval_low INTEGER,
  confidence_interval_high INTEGER,
  forecast_date DATE NOT NULL,
  model_version VARCHAR(50),
  rmse DECIMAL(10, 4),
  mae DECIMAL(10, 4),
  r_squared DECIMAL(5, 4),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (CURRENT_TIMESTAMP + INTERVAL '30 days'),
  UNIQUE(region, category, forecast_date)
);

-- Cluster Labels table
CREATE TABLE cluster_labels (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  region region_type UNIQUE NOT NULL,
  cluster_id INTEGER NOT NULL,
  cluster_name VARCHAR(100) NOT NULL, -- High-Value, Price-Sensitive, High-Demand, Low-Engagement
  cluster_profile JSONB, -- {description, characteristics, recommendation}
  silhouette_score DECIMAL(5, 4),
  centroid_data JSONB,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Apriori Rules table
CREATE TABLE apriori_rules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  region region_type NOT NULL,
  antecedent VARCHAR(255) NOT NULL,
  consequent VARCHAR(255) NOT NULL,
  support DECIMAL(5, 4) NOT NULL,
  confidence DECIMAL(5, 4) NOT NULL,
  lift DECIMAL(10, 4) NOT NULL,
  rule_hash VARCHAR(64) UNIQUE NOT NULL, -- SHA256 hash untuk caching
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (CURRENT_TIMESTAMP + INTERVAL '7 days')
);

-- Gemini Insights table (Cache)
CREATE TABLE gemini_insights (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  input_hash VARCHAR(64) UNIQUE NOT NULL,
  executive_summary TEXT NOT NULL,
  distribution_recommendations JSONB,
  urgent_alerts JSONB,
  model_input JSONB, -- untuk debugging
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (CURRENT_TIMESTAMP + INTERVAL '6 hours')
);

-- Action Log table (Audit trail)
CREATE TABLE action_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  recommendation_id VARCHAR(100) NOT NULL,
  decision action_decision NOT NULL,
  user_id UUID REFERENCES users(id),
  user_note TEXT,
  adjustments JSONB,
  instruction_document_url VARCHAR(500),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Distribution Instructions table
CREATE TABLE distribution_instructions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  action_log_id UUID REFERENCES action_log(id) ON DELETE CASCADE,
  instruction_number VARCHAR(50) UNIQUE NOT NULL,
  origin_warehouse warehouse_location NOT NULL,
  destination_region region_type NOT NULL,
  items JSONB NOT NULL, -- [{sku_id, quantity, description}]
  total_units INTEGER NOT NULL,
  estimated_departure_date DATE NOT NULL,
  estimated_arrival_date DATE,
  status VARCHAR(50) DEFAULT 'pending', -- pending, in_transit, delivered, cancelled
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Data Upload History (untuk tracking ETL process)
CREATE TABLE data_uploads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  file_name VARCHAR(255) NOT NULL,
  file_type VARCHAR(50), -- csv, xlsx, parquet
  file_size INTEGER, -- bytes
  uploaded_by UUID REFERENCES users(id),
  rows_processed INTEGER,
  status VARCHAR(50), -- pending, processing, completed, failed
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Model Metadata (untuk versioning model ML)
CREATE TABLE model_metadata (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  model_name VARCHAR(100) NOT NULL, -- demand_prediction, clustering, etc
  model_version VARCHAR(50) NOT NULL,
  model_file_path VARCHAR(500),
  training_date DATE,
  training_dataset_rows INTEGER,
  performance_metrics JSONB, -- {rmse, mae, r2, silhouette_score}
  parameters JSONB, -- hyperparameters used
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(model_name, model_version)
);

-- Indexes untuk performa query
CREATE INDEX idx_inventory_status ON inventory_data(status);
CREATE INDEX idx_inventory_warehouse ON inventory_data(warehouse_location);
CREATE INDEX idx_inventory_category ON inventory_data(category);
CREATE INDEX idx_sales_region ON sales_history(region);
CREATE INDEX idx_sales_date ON sales_history(order_date);
CREATE INDEX idx_sales_category ON sales_history(category);
CREATE INDEX idx_predictions_region_date ON demand_predictions(region, forecast_date);
CREATE INDEX idx_predictions_expires ON demand_predictions(expires_at);
CREATE INDEX idx_apriori_region ON apriori_rules(region);
CREATE INDEX idx_apriori_expires ON apriori_rules(expires_at);
CREATE INDEX idx_gemini_expires ON gemini_insights(expires_at);
CREATE INDEX idx_action_log_user ON action_log(user_id);
CREATE INDEX idx_action_log_created ON action_log(created_at);

-- Row Level Security (RLS) untuk data isolation per user
ALTER TABLE inventory_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE demand_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE action_log ENABLE ROW LEVEL SECURITY;

-- Policy: supply_chain_manager dapat melihat semua data
CREATE POLICY "supply_chain_manager_read_all" ON inventory_data
  FOR SELECT
  USING (auth.jwt_matches_role('{supply_chain_manager,admin}'));

-- Policy: warehouse_staff hanya melihat lokasi mereka
CREATE POLICY "warehouse_staff_read_own_location" ON inventory_data
  FOR SELECT
  USING (auth.jwt_matches_claim('warehouse_location', warehouse_location::text));

-- Function untuk auto-update timestamp
CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger untuk auto-timestamp
CREATE TRIGGER update_inventory_timestamp BEFORE UPDATE ON inventory_data
  FOR EACH ROW EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER update_distribution_instructions_timestamp BEFORE UPDATE ON distribution_instructions
  FOR EACH ROW EXECUTE FUNCTION update_timestamp();
