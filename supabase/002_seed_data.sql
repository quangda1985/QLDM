-- ============================================
-- Seed Data: Breweries + Default Ranking Config
-- Run after 001_create_tables.sql
-- ============================================

-- ============ BREWERIES ============

INSERT INTO breweries (id, name, ownership_ratio) VALUES
    ('CCH', 'Bia Sài Gòn - Củ Chi', 100),
    ('KHH', 'Bia Sài Gòn - Khánh Hòa', 100),
    ('BTR', 'Bia Sài Gòn - Bến Tre', 100),
    ('PTH', 'Bia Sài Gòn - Phú Thọ', 100),
    ('PLY', 'Bia Sài Gòn - Phú Yên', 100),
    ('SLM', 'Bia Sài Gòn - Sông Lam', 100),
    ('BLI', 'Bia Sài Gòn - Bạc Liêu', 100),
    ('HTI', 'Bia Sài Gòn - Hà Tĩnh', 100),
    ('HNI', 'Bia Sài Gòn - Hà Nội', 100),
    ('MLI', 'Bia Sài Gòn - Mê Linh', 100),
    ('NTI', 'Bia Sài Gòn - Nghệ Tĩnh', 100),
    ('TDO', 'Bia Sài Gòn - Tây Đô', 100),
    ('QNH', 'Bia Sài Gòn - Quy Nhơn', 100),
    ('CTH', 'Bia Sài Gòn - Cần Thơ', 100),
    ('DLK', 'Bia Sài Gòn - Đắk Lắk', 100),
    ('LDO', 'Bia Sài Gòn - Lâm Đồng', 100),
    ('STR', 'Bia Sài Gòn - Sóc Trăng', 100),
    ('VLO', 'Bia Sài Gòn - Vĩnh Long', 100),
    ('QNG', 'Bia Sài Gòn - Quảng Ngãi', 100),
    ('HQU', 'Bia Sài Gòn - Hoàng Quỳnh', 100),
    ('NCT', 'Bia Sài Gòn - Nguyễn Chí Thanh', 100),
    ('BDU', 'Bia Sài Gòn - Bình Dương', 100),
    ('PYN', 'Bia Sài Gòn - Phú Yên', 100),
    ('HSN', 'Bia Sài Gòn - Hương Sen', 100),
    ('KGG', 'Bia Sài Gòn - Kiên Giang', 100),
    ('CTH', 'Bia Sài Gòn - Cần Thơ', 100),
    ('DTP', 'Bia Sài Gòn - Đồng Tháp', 100)
   
ON CONFLICT (id) DO NOTHING;

-- ============ DEFAULT RANKING CONFIG ============

INSERT INTO ranking_configs (id, name, created_by, is_default) VALUES
    ('00000000-0000-0000-0000-000000000001', 'KPI 2026 Default', 'system', TRUE)
ON CONFLICT (id) DO NOTHING;

-- ============ DEFAULT RANKING CRITERIA (12 criteria from KPI_2026) ============

INSERT INTO ranking_criteria (config_id, nvl_code, nvl_name, weight, min_value, max_value) VALUES
    ('00000000-0000-0000-0000-000000000001', 'DIEN', 'Electricity (Điện)', 0.15, 50, 150),
    ('00000000-0000-0000-0000-000000000001', 'NUOC', 'Water (Nước)', 0.15, 2, 6),
    ('00000000-0000-0000-0000-000000000001', 'HOI', 'Steam (Hơi)', 0.15, 0.18, 0.4),
    ('00000000-0000-0000-0000-000000000001', 'SBC_001', 'Malt', 0.15, 103, 110),
    ('00000000-0000-0000-0000-000000000001', 'HOP', 'Extract Hop', 0.10, 0.02, 0.038),
    ('00000000-0000-0000-0000-000000000001', 'SBC_009', 'Rice (Gạo)', 0.10, 34, 39),
    ('00000000-0000-0000-0000-000000000001', 'SBC_006', 'Filter Aid (Chất hỗ trợ lọc)', 0.05, 0.5, 1.5),
    ('00000000-0000-0000-0000-000000000001', 'CANS', 'Empty Cans (Lon rỗng)', 0.05, 3031, 3037),
    ('00000000-0000-0000-0000-000000000001', 'CAPS', 'Crown Caps (Nắp chai)', 0.05, 0.0005, 0.005),
    ('00000000-0000-0000-0000-000000000001', 'SBC_018', 'PVPP', 0.05, 0.0005, 0.003)
ON CONFLICT DO NOTHING;
