CREATE DATABASE IF NOT EXISTS midnight_enterprises_crm
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE midnight_enterprises_crm;

CREATE TABLE IF NOT EXISTS positions (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(120) NOT NULL,
  role VARCHAR(30) NOT NULL,
  department VARCHAR(100) NOT NULL DEFAULT 'General',
  PRIMARY KEY (id),
  UNIQUE KEY uq_positions_title (title)
) ENGINE=InnoDB;

INSERT INTO positions (id, title, role, department) VALUES
  (1, 'Systems Administrator', 'Admin', 'Operations'),
  (2, 'Enterprise Account Executive', 'SalesRep', 'Sales'),
  (3, 'Regional Sales Manager', 'Manager', 'Revenue')
ON DUPLICATE KEY UPDATE
  title = VALUES(title),
  role = VALUES(role),
  department = VALUES(department);

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  first_name VARCHAR(80) NOT NULL,
  last_name VARCHAR(80) NOT NULL,
  email VARCHAR(254) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  position_id INT UNSIGNED NOT NULL DEFAULT 2,
  manager_id INT UNSIGNED NULL,
  age TINYINT UNSIGNED NULL,
  phone VARCHAR(32) NOT NULL DEFAULT '',
  address VARCHAR(255) NOT NULL DEFAULT '',
  work_history TEXT NULL,
  bio TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_manager (manager_id),
  CONSTRAINT fk_users_position FOREIGN KEY (position_id) REFERENCES positions (id),
  CONSTRAINT fk_users_manager FOREIGN KEY (manager_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB;

ALTER TABLE users AUTO_INCREMENT = 1001;

CREATE TABLE IF NOT EXISTS customers (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  first_name VARCHAR(80) NOT NULL,
  last_name VARCHAR(80) NOT NULL,
  email VARCHAR(254) NOT NULL,
  phone VARCHAR(32) NOT NULL,
  birthday DATE NULL,
  gender VARCHAR(30) NOT NULL DEFAULT '',
  address VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_customers_email (email),
  KEY idx_customers_name (last_name, first_name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS leads (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  customer_id INT UNSIGNED NULL,
  assigned_user_id INT UNSIGNED NOT NULL,
  status ENUM('New', 'Contacted', 'Qualified', 'Unqualified') NOT NULL DEFAULT 'New',
  lead_source VARCHAR(150) NOT NULL DEFAULT 'Website',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_leads_assigned_status (assigned_user_id, status),
  KEY idx_leads_customer (customer_id),
  CONSTRAINT fk_leads_customer FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE SET NULL,
  CONSTRAINT fk_leads_assignee FOREIGN KEY (assigned_user_id) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS deals (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  lead_id INT UNSIGNED NOT NULL,
  assigned_user_id INT UNSIGNED NOT NULL,
  deal_name VARCHAR(160) NOT NULL,
  amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
  stage ENUM('Proposal', 'Negotiation', 'Closed-Won', 'Closed-Lost') NOT NULL DEFAULT 'Proposal',
  closing_date DATE NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_deals_assigned_stage (assigned_user_id, stage),
  KEY idx_deals_lead (lead_id),
  CONSTRAINT fk_deals_lead FOREIGN KEY (lead_id) REFERENCES leads (id) ON DELETE CASCADE,
  CONSTRAINT fk_deals_assignee FOREIGN KEY (assigned_user_id) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS activities (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  deal_id INT UNSIGNED NOT NULL,
  user_id INT UNSIGNED NULL,
  activity_type ENUM('Call', 'Email', 'Meeting', 'Note') NOT NULL DEFAULT 'Note',
  description TEXT NOT NULL,
  is_done TINYINT(1) NOT NULL DEFAULT 0,
  logged_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_activities_deal_logged (deal_id, logged_at),
  KEY idx_activities_user (user_id),
  CONSTRAINT fk_activities_deal FOREIGN KEY (deal_id) REFERENCES deals (id) ON DELETE CASCADE,
  CONSTRAINT fk_activities_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS crm_legacy_record_map (
  client_id CHAR(36) NOT NULL,
  record_type ENUM('lead', 'deal', 'activity') NOT NULL,
  local_id BIGINT UNSIGNED NOT NULL,
  server_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (client_id, record_type, local_id),
  KEY idx_crm_legacy_server (record_type, server_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS products (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  item_name VARCHAR(150) NOT NULL,
  quantity INT UNSIGNED NOT NULL DEFAULT 0,
  price DECIMAL(12, 2) NOT NULL,
  is_pre_release TINYINT(1) NOT NULL DEFAULT 0,
  is_coming_soon TINYINT(1) NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_by INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_products_active (is_active, item_name),
  CONSTRAINT fk_products_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS product_transactions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  product_id INT UNSIGNED NOT NULL,
  user_id INT UNSIGNED NULL,
  action ENUM('reservation', 'sale') NOT NULL,
  sales_rep_name VARCHAR(161) NOT NULL,
  customer_name VARCHAR(160) NOT NULL,
  customer_email VARCHAR(254) NULL,
  quantity INT UNSIGNED NOT NULL,
  unit_price DECIMAL(12, 2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_product_transactions_created (created_at),
  KEY idx_product_transactions_user (user_id, created_at),
  CONSTRAINT fk_product_transactions_product FOREIGN KEY (product_id) REFERENCES products (id),
  CONSTRAINT fk_product_transactions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS manager_goals (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  admin_id INT UNSIGNED NULL,
  admin_name VARCHAR(161) NOT NULL,
  title VARCHAR(160) NOT NULL,
  description TEXT NOT NULL,
  target_metric VARCHAR(100) NOT NULL,
  target_value DECIMAL(14, 2) NOT NULL,
  due_date DATE NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_manager_goals_due_date (due_date, id),
  CONSTRAINT fk_manager_goals_admin FOREIGN KEY (admin_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB;
