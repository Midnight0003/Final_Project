USE midnight_enterprises_crm;

SET @has_user_manager_id = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'users'
    AND COLUMN_NAME = 'manager_id'
);
SET @user_manager_migration = IF(
  @has_user_manager_id = 0,
  'ALTER TABLE users ADD COLUMN manager_id INT UNSIGNED NULL AFTER position_id, ADD KEY idx_users_manager (manager_id), ADD CONSTRAINT fk_users_manager FOREIGN KEY (manager_id) REFERENCES users (id) ON DELETE SET NULL',
  'DO 0'
);
PREPARE user_manager_statement FROM @user_manager_migration;
EXECUTE user_manager_statement;
DEALLOCATE PREPARE user_manager_statement;

UPDATE users AS rep
JOIN positions AS rep_position ON rep_position.id = rep.position_id AND rep_position.role = 'SalesRep'
JOIN (
  SELECT MIN(manager.id) AS manager_id
  FROM users AS manager
  JOIN positions AS manager_position ON manager_position.id = manager.position_id
  WHERE manager_position.role = 'Manager'
  HAVING COUNT(*) = 1
) AS sole_manager
SET rep.manager_id = sole_manager.manager_id
WHERE rep.manager_id IS NULL;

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

SET @lead_customer_nullable = (
  SELECT IS_NULLABLE
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'leads'
    AND COLUMN_NAME = 'customer_id'
);
SET @lead_customer_delete_rule = (
  SELECT DELETE_RULE
  FROM information_schema.REFERENTIAL_CONSTRAINTS
  WHERE CONSTRAINT_SCHEMA = DATABASE()
    AND TABLE_NAME = 'leads'
    AND CONSTRAINT_NAME = 'fk_leads_customer'
);
SET @lead_customer_needs_migration = (
  @lead_customer_nullable <> 'YES' OR COALESCE(@lead_customer_delete_rule, '') <> 'SET NULL'
);
SET @lead_customer_drop_fk = IF(
  @lead_customer_needs_migration AND @lead_customer_delete_rule IS NOT NULL,
  'ALTER TABLE leads DROP FOREIGN KEY fk_leads_customer',
  'DO 0'
);
PREPARE lead_customer_drop_statement FROM @lead_customer_drop_fk;
EXECUTE lead_customer_drop_statement;
DEALLOCATE PREPARE lead_customer_drop_statement;
SET @lead_customer_add_fk = IF(
  @lead_customer_needs_migration,
  'ALTER TABLE leads MODIFY customer_id INT UNSIGNED NULL, ADD CONSTRAINT fk_leads_customer FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE SET NULL',
  'DO 0'
);
PREPARE lead_customer_add_statement FROM @lead_customer_add_fk;
EXECUTE lead_customer_add_statement;
DEALLOCATE PREPARE lead_customer_add_statement;

SET @lead_assignee_delete_rule = (
  SELECT DELETE_RULE
  FROM information_schema.REFERENTIAL_CONSTRAINTS
  WHERE CONSTRAINT_SCHEMA = DATABASE()
    AND TABLE_NAME = 'leads'
    AND CONSTRAINT_NAME = 'fk_leads_assignee'
);
SET @lead_assignee_needs_migration = (
  COALESCE(@lead_assignee_delete_rule, '') <> 'RESTRICT'
);
SET @lead_assignee_drop_fk = IF(
  @lead_assignee_needs_migration AND @lead_assignee_delete_rule IS NOT NULL,
  'ALTER TABLE leads DROP FOREIGN KEY fk_leads_assignee',
  'DO 0'
);
PREPARE lead_assignee_drop_statement FROM @lead_assignee_drop_fk;
EXECUTE lead_assignee_drop_statement;
DEALLOCATE PREPARE lead_assignee_drop_statement;
SET @lead_assignee_add_fk = IF(
  @lead_assignee_needs_migration,
  'ALTER TABLE leads ADD CONSTRAINT fk_leads_assignee FOREIGN KEY (assigned_user_id) REFERENCES users (id) ON DELETE RESTRICT',
  'DO 0'
);
PREPARE lead_assignee_add_statement FROM @lead_assignee_add_fk;
EXECUTE lead_assignee_add_statement;
DEALLOCATE PREPARE lead_assignee_add_statement;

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

SET @deal_assignee_delete_rule = (
  SELECT DELETE_RULE
  FROM information_schema.REFERENTIAL_CONSTRAINTS
  WHERE CONSTRAINT_SCHEMA = DATABASE()
    AND TABLE_NAME = 'deals'
    AND CONSTRAINT_NAME = 'fk_deals_assignee'
);
SET @deal_assignee_needs_migration = (
  COALESCE(@deal_assignee_delete_rule, '') <> 'RESTRICT'
);
SET @deal_assignee_drop_fk = IF(
  @deal_assignee_needs_migration AND @deal_assignee_delete_rule IS NOT NULL,
  'ALTER TABLE deals DROP FOREIGN KEY fk_deals_assignee',
  'DO 0'
);
PREPARE deal_assignee_drop_statement FROM @deal_assignee_drop_fk;
EXECUTE deal_assignee_drop_statement;
DEALLOCATE PREPARE deal_assignee_drop_statement;
SET @deal_assignee_add_fk = IF(
  @deal_assignee_needs_migration,
  'ALTER TABLE deals ADD CONSTRAINT fk_deals_assignee FOREIGN KEY (assigned_user_id) REFERENCES users (id) ON DELETE RESTRICT',
  'DO 0'
);
PREPARE deal_assignee_add_statement FROM @deal_assignee_add_fk;
EXECUTE deal_assignee_add_statement;
DEALLOCATE PREPARE deal_assignee_add_statement;

CREATE TABLE IF NOT EXISTS activities (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  deal_id INT UNSIGNED NOT NULL,
  user_id INT UNSIGNED NULL,
  activity_type ENUM('Call', 'Email', 'Meeting', 'Note') NOT NULL DEFAULT 'Note',
  description TEXT NOT NULL,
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
