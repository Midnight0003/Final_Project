USE midnight_enterprises_crm;

ALTER TABLE users
  ADD COLUMN age TINYINT UNSIGNED NULL AFTER position_id,
  ADD COLUMN work_history TEXT NULL AFTER address;
