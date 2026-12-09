-- Migration: Add achievement field to kpis table
-- Date: 2024-01-01

ALTER TABLE kpis 
ADD COLUMN achievement ENUM('achieved', 'not_achieved', 'nearly_achieved') NULL DEFAULT NULL;

-- Thêm index để tối ưu query filter
CREATE INDEX idx_kpis_achievement ON kpis(achievement);
CREATE INDEX idx_kpis_active_achievement ON kpis(active, achievement);
