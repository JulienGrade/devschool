CREATE TABLE courses (
 id VARCHAR(32) PRIMARY KEY,
 slug VARCHAR(120) UNIQUE NOT NULL,
 title VARCHAR(180) NOT NULL,
 summary TEXT NOT NULL,
 category VARCHAR(60) NOT NULL,
 level VARCHAR(30) NOT NULL CHECK (level IN ('Débutant','Intermédiaire','Avancé')),
 price_cents INTEGER NOT NULL CHECK (price_cents BETWEEN 0 AND 1000000),
 duration_hours INTEGER NOT NULL CHECK (duration_hours BETWEEN 1 AND 500),
 published BOOLEAN NOT NULL DEFAULT false,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
