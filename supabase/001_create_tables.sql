-- ============================================
-- SABECO Material Usage & Pricing - Database Schema
-- Run this in Supabase SQL Editor
-- ============================================

-- ============ CORE TABLES ============

-- 1. Breweries
CREATE TABLE IF NOT EXISTS breweries (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    ownership_ratio NUMERIC DEFAULT 100,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Upload history
CREATE TABLE IF NOT EXISTS dm_uploads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    filename TEXT NOT NULL,
    file_type TEXT NOT NULL DEFAULT 'nvl', -- 'nvl' or 'energy'
    month INT NOT NULL,
    year INT NOT NULL,
    row_count INT DEFAULT 0,
    uploaded_at TIMESTAMPTZ DEFAULT NOW(),
    file_url TEXT
);

-- 3. NVL raw data (from DM_nguyenvatlieu)
CREATE TABLE IF NOT EXISTS dm_data (
    id BIGSERIAL PRIMARY KEY,
    upload_id UUID REFERENCES dm_uploads(id) ON DELETE CASCADE,
    month INT NOT NULL,
    year INT NOT NULL,
    brewery_id TEXT REFERENCES breweries(id),
    beer_code TEXT,
    beer_name TEXT,
    nvl_group_name TEXT,
    nvl_group_code TEXT,
    dinh_muc NUMERIC,
    san_luong NUMERIC,
    gia_thanh NUMERIC,
    don_gia_tb NUMERIC
);

-- 4. Energy raw data (from DM_nangluong_quydoi_lager)
CREATE TABLE IF NOT EXISTS energy_data (
    id BIGSERIAL PRIMARY KEY,
    upload_id UUID REFERENCES dm_uploads(id) ON DELETE CASCADE,
    month INT NOT NULL,
    brewery_id TEXT REFERENCES breweries(id),
    energy_code TEXT NOT NULL,    -- DIEN, NUOC, HOI, solar, DAU, THAN
    energy_name TEXT NOT NULL,    -- Điện, Nước, Hơi, solar, Dầu, Than
    dinh_muc NUMERIC NOT NULL    -- Usage/1000L lager (đã quy đổi)
);

-- ============ USAGE TABLE (Tầng 1) ============

-- 5. Aggregated usage for ALL NVL + Energy
CREATE TABLE IF NOT EXISTS nvl_usage (
    id BIGSERIAL PRIMARY KEY,
    upload_id UUID REFERENCES dm_uploads(id) ON DELETE CASCADE,
    brewery_id TEXT REFERENCES breweries(id),
    month INT NOT NULL,
    year INT NOT NULL,
    nvl_code TEXT NOT NULL,
    nvl_name TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT 'nvl', -- 'nvl' or 'energy'
    usage_per_1000l NUMERIC,
    total_mass NUMERIC,
    total_volume NUMERIC,
    cost_per_1000l NUMERIC,
    avg_price NUMERIC
);

-- ============ RANKING TABLES (Tầng 2) ============

-- 6. Ranking configurations
CREATE TABLE IF NOT EXISTS ranking_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    created_by TEXT DEFAULT 'system',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    is_default BOOLEAN DEFAULT FALSE
);

-- 7. Criteria within a ranking config
CREATE TABLE IF NOT EXISTS ranking_criteria (
    id SERIAL PRIMARY KEY,
    config_id UUID REFERENCES ranking_configs(id) ON DELETE CASCADE,
    nvl_code TEXT NOT NULL,
    nvl_name TEXT NOT NULL,
    weight NUMERIC NOT NULL DEFAULT 0,
    min_value NUMERIC NOT NULL DEFAULT 0,
    max_value NUMERIC NOT NULL DEFAULT 100
);

-- ============ SCORE TABLES ============

-- 8. Individual KPI scores
CREATE TABLE IF NOT EXISTS kpi_scores (
    id BIGSERIAL PRIMARY KEY,
    upload_id UUID REFERENCES dm_uploads(id) ON DELETE CASCADE,
    config_id UUID REFERENCES ranking_configs(id) ON DELETE CASCADE,
    brewery_id TEXT REFERENCES breweries(id),
    month INT NOT NULL,
    year INT NOT NULL,
    nvl_code TEXT NOT NULL,
    actual_value NUMERIC,
    score NUMERIC,
    weighted_score NUMERIC
);

-- 9. Summary per brewery
CREATE TABLE IF NOT EXISTS brewery_kpi_summary (
    id BIGSERIAL PRIMARY KEY,
    upload_id UUID REFERENCES dm_uploads(id) ON DELETE CASCADE,
    config_id UUID REFERENCES ranking_configs(id) ON DELETE CASCADE,
    brewery_id TEXT REFERENCES breweries(id),
    month INT NOT NULL,
    year INT NOT NULL,
    total_score NUMERIC,
    rank INT
);

-- ============ INDEXES ============

CREATE INDEX IF NOT EXISTS idx_dm_data_brewery ON dm_data(brewery_id);
CREATE INDEX IF NOT EXISTS idx_dm_data_upload ON dm_data(upload_id);
CREATE INDEX IF NOT EXISTS idx_dm_data_nvl ON dm_data(nvl_group_code);
CREATE INDEX IF NOT EXISTS idx_energy_data_brewery ON energy_data(brewery_id);
CREATE INDEX IF NOT EXISTS idx_energy_data_upload ON energy_data(upload_id);
CREATE INDEX IF NOT EXISTS idx_nvl_usage_brewery ON nvl_usage(brewery_id);
CREATE INDEX IF NOT EXISTS idx_nvl_usage_upload ON nvl_usage(upload_id);
CREATE INDEX IF NOT EXISTS idx_kpi_scores_brewery ON kpi_scores(brewery_id);
CREATE INDEX IF NOT EXISTS idx_kpi_scores_config ON kpi_scores(config_id);
