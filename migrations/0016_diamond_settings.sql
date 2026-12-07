-- 0016: Diamond Hero Settings — CMS controls for the 3D hero diamond
PRAGMA foreign_keys = ON;

CREATE TABLE diamond_settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  -- Visibility
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
  -- Rotation
  auto_rotate INTEGER NOT NULL DEFAULT 1 CHECK (auto_rotate IN (0, 1)),
  rotation_speed REAL NOT NULL DEFAULT 0.6,      -- multiplier (0-3)
  rotation_direction TEXT NOT NULL DEFAULT 'normal' CHECK (rotation_direction IN ('normal', 'reverse')),
  -- Size & Position
  size_scale REAL NOT NULL DEFAULT 1.0,          -- 0.5 - 2.0
  position_x REAL NOT NULL DEFAULT 0.0,
  position_y REAL NOT NULL DEFAULT 0.0,
  position_z REAL NOT NULL DEFAULT 0.0,
  -- Lighting
  lighting_intensity REAL NOT NULL DEFAULT 1.0,   -- 0.5 - 2.0
  environment_preset TEXT NOT NULL DEFAULT 'jewelry_box' CHECK (environment_preset IN ('jewelry_box', 'candlelight', 'daylight', 'prism')),
  -- Material / Optical
  transmission REAL NOT NULL DEFAULT 1.0,        -- 0.55 - 1.0 (clarity)
  dispersion REAL NOT NULL DEFAULT 1.2,          -- 0 - 2.5 (fire)
  bloom_strength REAL NOT NULL DEFAULT 0.48,     -- 0 - 1.2 (sparkle)
  -- Animation
  hover_sensitivity REAL NOT NULL DEFAULT 1.0,   -- 0 - 2.0
  levitation_amplitude REAL NOT NULL DEFAULT 0.035,
  -- Metadata
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_by INTEGER
);

-- Insert default settings row
INSERT INTO diamond_settings (id, enabled, auto_rotate, rotation_speed, rotation_direction, size_scale, position_x, position_y, position_z, lighting_intensity, environment_preset, transmission, dispersion, bloom_strength, hover_sensitivity, levitation_amplitude)
VALUES (1, 1, 1, 0.6, 'normal', 1.0, 0.0, 0.0, 0.0, 1.0, 'jewelry_box', 1.0, 1.2, 0.48, 1.0, 0.035);