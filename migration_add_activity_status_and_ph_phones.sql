USE midnight_enterprises_crm;

SET @has_activity_is_done = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'activities'
    AND COLUMN_NAME = 'is_done'
);
SET @activity_is_done_migration = IF(
  @has_activity_is_done = 0,
  'ALTER TABLE activities ADD COLUMN is_done TINYINT(1) NOT NULL DEFAULT 0 AFTER description',
  'DO 0'
);
PREPARE activity_is_done_statement FROM @activity_is_done_migration;
EXECUTE activity_is_done_statement;
DEALLOCATE PREPARE activity_is_done_statement;

UPDATE customers
SET phone = CONCAT('+63', SUBSTRING(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(phone, '+', ''), '-', ''), ' ', ''), '(', ''), ')', ''), 2))
WHERE REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(phone, '+', ''), '-', ''), ' ', ''), '(', ''), ')', '') REGEXP '^09[0-9]{9}$';

UPDATE customers
SET phone = CONCAT('+', REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(phone, '+', ''), '-', ''), ' ', ''), '(', ''), ')', ''))
WHERE REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(phone, '+', ''), '-', ''), ' ', ''), '(', ''), ')', '') REGEXP '^639[0-9]{9}$';

UPDATE customers
SET phone = CONCAT('+63', REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(phone, '+', ''), '-', ''), ' ', ''), '(', ''), ')', ''))
WHERE REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(phone, '+', ''), '-', ''), ' ', ''), '(', ''), ')', '') REGEXP '^9[0-9]{9}$';
