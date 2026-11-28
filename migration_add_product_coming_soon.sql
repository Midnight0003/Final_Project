USE midnight_enterprises_crm;

SET @has_product_coming_soon = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'products'
    AND COLUMN_NAME = 'is_coming_soon'
);
SET @product_coming_soon_migration = IF(
  @has_product_coming_soon = 0,
  'ALTER TABLE products ADD COLUMN is_coming_soon TINYINT(1) NOT NULL DEFAULT 0 AFTER is_pre_release',
  'DO 0'
);
PREPARE product_coming_soon_statement FROM @product_coming_soon_migration;
EXECUTE product_coming_soon_statement;
DEALLOCATE PREPARE product_coming_soon_statement;
