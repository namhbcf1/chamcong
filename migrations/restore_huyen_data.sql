-- Migration script to restore/migrate data to account Huyen (id=4)
-- This script will help restore data if needed
-- 
-- Option 1: If you want to migrate data from another account to Huyen
-- Example: UPDATE students SET account_id = 4 WHERE account_id = 1;
-- Example: UPDATE sessions SET account_id = 4 WHERE account_id = 1;
--
-- Option 2: If you want to check what data exists for other accounts
-- Run: SELECT * FROM students WHERE account_id IN (1,2,3,6,7);
-- Run: SELECT * FROM sessions WHERE account_id IN (1,2,3,6,7);

-- IMPORTANT: Review and modify this script before running!
-- Uncomment the lines you want to execute:

-- To see what data exists for account 7 (Ngan90) - has most data:
-- SELECT id, name, rate FROM students WHERE account_id = 7;
-- SELECT COUNT(*) FROM sessions WHERE account_id = 7;

-- To migrate all data from account 7 to account 4 (Huyen):
-- UPDATE students SET account_id = 4 WHERE account_id = 7;
-- UPDATE sessions SET account_id = 4 WHERE account_id = 7;

-- To migrate all data from account 6 (Ngan) to account 4 (Huyen):
-- UPDATE students SET account_id = 4 WHERE account_id = 6;
-- UPDATE sessions SET account_id = 4 WHERE account_id = 6;

