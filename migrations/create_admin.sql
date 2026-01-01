-- Create default admin account: admin/admin123
-- Password hash for "admin123" using SHA-256

INSERT OR IGNORE INTO accounts (username, password_hash, email, full_name, role) 
VALUES (
    'admin',
    '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', -- SHA-256 hash of "admin123"
    'admin@example.com',
    'Administrator',
    'admin'
);


