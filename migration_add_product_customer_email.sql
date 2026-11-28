USE midnight_enterprises_crm;

SET @has_product_customer_email = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'product_transactions'
    AND COLUMN_NAME = 'customer_email'
);
SET @product_customer_email_migration = IF(
  @has_product_customer_email = 0,
  'ALTER TABLE product_transactions ADD COLUMN customer_email VARCHAR(254) NULL AFTER customer_name',
  'DO 0'
);
PREPARE product_customer_email_statement FROM @product_customer_email_migration;
EXECUTE product_customer_email_statement;
DEALLOCATE PREPARE product_customer_email_statement;
