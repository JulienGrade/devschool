CREATE TABLE users (
 id VARCHAR(32) PRIMARY KEY,
 email VARCHAR(254) UNIQUE NOT NULL,
 name VARCHAR(100) NOT NULL,
 password_hash VARCHAR(255) NOT NULL,
 role VARCHAR(16) NOT NULL DEFAULT 'student' CHECK (role IN ('student','admin')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
