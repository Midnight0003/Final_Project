USE midnight_enterprises_crm;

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

DELETE p
FROM positions p
WHERE p.role = 'Viewer'
  AND NOT EXISTS (SELECT 1 FROM users u WHERE u.position_id = p.id);
