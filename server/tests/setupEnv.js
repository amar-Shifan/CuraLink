// Runs before each test file. Forces the in-memory database so tests can never touch
// (and wipe) a real database configured in .env: dotenv won't override variables that
// already exist in process.env.
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = '';
process.env.PAYMENT_MODE = 'mock';
process.env.STORAGE = 'local';
process.env.SMTP_HOST = '';
