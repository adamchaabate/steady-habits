-- Habits Tracker schema (MySQL 8+, ready for XAMPP / WAMP import).
-- The runnable Replit service uses the equivalent PostgreSQL schema in lib/db.

CREATE DATABASE IF NOT EXISTS habits_tracker CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE habits_tracker;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(80) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS habits (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  frequency ENUM('daily', 'weekly') NOT NULL DEFAULT 'daily',
  color VARCHAR(20) NOT NULL DEFAULT '#a78bfa',
  icon VARCHAR(40) NOT NULL DEFAULT 'circle',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT habits_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS habit_logs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  habit_id INT UNSIGNED NOT NULL,
  log_date DATE NOT NULL,
  completed TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY habit_date_unique (habit_id, log_date),
  CONSTRAINT habit_logs_habit_fk FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
);