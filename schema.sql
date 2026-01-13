CREATE DATABASE IF NOT EXISTS job_portal;
USE job_portal;

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('student', 'admin') NOT NULL
);

CREATE TABLE IF NOT EXISTS students (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    full_name VARCHAR(255),
    dob DATE,
    college VARCHAR(255),
    cgpa DECIMAL(3, 2),
    area VARCHAR(255),
    state VARCHAR(255),
    skills TEXT,
    education TEXT,
    experience TEXT,
    interests TEXT,
    profile_photo VARCHAR(255),
    resume VARCHAR(255),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS jobs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    job_title VARCHAR(255) NOT NULL,
    company_name VARCHAR(255) NOT NULL,
    required_skills TEXT,
    eligibility TEXT,
    job_description TEXT,
    job_type VARCHAR(50),
    apply_link VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS applications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    job_id INT NOT NULL,
    status VARCHAR(50) DEFAULT 'Applied',
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
);

-- Default Admin User (password: admin123)
-- You should hash this in a real app, but for simplicity here we might store plain or simple hash
INSERT IGNORE INTO users (email, password, role) VALUES ('admin@jobportal.com', 'admin123', 'admin');
