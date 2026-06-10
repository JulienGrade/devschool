CREATE TABLE enrollments (
 user_id VARCHAR(32) NOT NULL,
 course_id VARCHAR(32) NOT NULL,
 course_title VARCHAR(180) NOT NULL,
 order_id VARCHAR(32) NOT NULL,
 granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,course_id)
);
CREATE TABLE lessons (
 id VARCHAR(32) PRIMARY KEY,
 course_id VARCHAR(32) NOT NULL,
 position INTEGER NOT NULL CHECK (position>0),
 title VARCHAR(180) NOT NULL,
 content TEXT NOT NULL,
 UNIQUE(course_id,position)
);
CREATE TABLE completions (
 user_id VARCHAR(32) NOT NULL,
 lesson_id VARCHAR(32) NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
 completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,lesson_id)
);
CREATE TABLE processed_events (id VARCHAR(32) PRIMARY KEY, processed_at TIMESTAMPTZ NOT NULL DEFAULT now());
