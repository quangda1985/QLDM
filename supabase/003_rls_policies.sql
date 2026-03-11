-- ============================================
-- Row Level Security Policies
-- Run after seed data
-- ============================================

-- Enable RLS on all tables
ALTER TABLE breweries ENABLE ROW LEVEL SECURITY;
ALTER TABLE dm_uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE dm_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE energy_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE nvl_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE ranking_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE ranking_criteria ENABLE ROW LEVEL SECURITY;
ALTER TABLE kpi_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE brewery_kpi_summary ENABLE ROW LEVEL SECURITY;

-- Allow public read/write for now (internal tool, no auth required)
-- Tighten these policies when adding authentication

CREATE POLICY "Allow public read" ON breweries FOR SELECT USING (true);
CREATE POLICY "Allow public read" ON dm_uploads FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON dm_uploads FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public read" ON dm_data FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON dm_data FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public read" ON energy_data FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON energy_data FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public read" ON nvl_usage FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON nvl_usage FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public delete" ON nvl_usage FOR DELETE USING (true);
CREATE POLICY "Allow public read" ON ranking_configs FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON ranking_configs FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON ranking_configs FOR UPDATE USING (true);
CREATE POLICY "Allow public read" ON ranking_criteria FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON ranking_criteria FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON ranking_criteria FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON ranking_criteria FOR DELETE USING (true);
CREATE POLICY "Allow public read" ON kpi_scores FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON kpi_scores FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public delete" ON kpi_scores FOR DELETE USING (true);
CREATE POLICY "Allow public read" ON brewery_kpi_summary FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON brewery_kpi_summary FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public delete" ON brewery_kpi_summary FOR DELETE USING (true);
