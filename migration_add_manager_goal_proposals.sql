USE midnight_enterprises_crm;

CREATE TABLE IF NOT EXISTS manager_goal_proposals (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  manager_id INT UNSIGNED NULL,
  manager_name VARCHAR(161) NOT NULL,
  title VARCHAR(160) NOT NULL,
  description TEXT NOT NULL,
  target_metric VARCHAR(100) NOT NULL,
  target_value DECIMAL(14, 2) NOT NULL,
  due_date DATE NOT NULL,
  status ENUM('Pending', 'Approved', 'Rejected') NOT NULL DEFAULT 'Pending',
  admin_response TEXT NULL,
  reviewed_by INT UNSIGNED NULL,
  reviewed_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_goal_proposals_manager (manager_id, created_at),
  KEY idx_goal_proposals_status (status, created_at),
  CONSTRAINT fk_goal_proposals_manager FOREIGN KEY (manager_id) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT fk_goal_proposals_reviewer FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB;
