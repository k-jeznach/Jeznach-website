CREATE TABLE IF NOT EXISTS weather_readings (
  observed_at TEXT PRIMARY KEY,
  temperature REAL NOT NULL,
  humidity REAL NOT NULL,
  pressure REAL NOT NULL,
  battery REAL NOT NULL,
  received_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_weather_readings_observed_at
  ON weather_readings (observed_at);
