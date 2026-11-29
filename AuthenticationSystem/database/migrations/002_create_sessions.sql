-- expires_at is a unix timestamp in milliseconds
CREATE TABLE sessions (
  sid         TEXT    PRIMARY KEY,
  data        TEXT    NOT NULL,
  expires_at  INTEGER NOT NULL
);

CREATE INDEX idx_sessions_expires_at ON sessions (expires_at);
