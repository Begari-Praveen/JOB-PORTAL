USE job_portal;

CREATE TABLE IF NOT EXISTS courses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    course_title VARCHAR(255) NOT NULL,
    provider VARCHAR(255) NOT NULL,
    duration VARCHAR(50),
    price VARCHAR(50) DEFAULT 'Free',
    description TEXT,
    course_link VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
