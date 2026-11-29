-- -----------------------------------------------------------------------------
-- @file   database/schema.sql
-- @layer  db
-- @owner  Backend (Praneet)
-- @desc   Defines the MySQL database schema for projects, analysis runs, findings, and generations.
-- -----------------------------------------------------------------------------

CREATE DATABASE IF NOT EXISTS jaide_demo;
USE jaide_demo;

CREATE TABLE projects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  root_path VARCHAR(500) NOT NULL UNIQUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE analysis_runs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  model VARCHAR(100) NOT NULL,
  duration_ms INT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE findings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  run_id INT NOT NULL,
  line INT NOT NULL,
  category ENUM('bug','security','style') NOT NULL,
  severity ENUM('high','medium','low') NOT NULL,
  message TEXT NOT NULL,
  fix TEXT,
  accepted BOOLEAN NULL,
  FOREIGN KEY (run_id) REFERENCES analysis_runs(id) ON DELETE CASCADE
);

CREATE TABLE generated_files (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  instruction TEXT NOT NULL,
  target_path VARCHAR(500) NOT NULL,
  model VARCHAR(100) NOT NULL,
  syntax_ok BOOLEAN NOT NULL,
  accepted BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);
