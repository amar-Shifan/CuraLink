import { config } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { createApp } from './app.js';
import { startJobs, stopJobs } from './services/jobs.js';
import { seedDatabase } from '../seed/seed.js';

async function main() {
  const { inMemory } = await connectDB();

  // The in-memory DB starts empty every time, so fill it with demo data
  if (inMemory && config.AUTO_SEED) {
    await seedDatabase({ log: false });
    console.log('🌱 In-memory database seeded with demo data (admin@curalink.dev / Password@123)');
  }

  startJobs();
  const app = createApp();
  const server = app.listen(config.PORT, () => {
    console.log(`🚀 API listening on http://localhost:${config.PORT}`);
    console.log(`   payments: ${config.PAYMENT_MODE} · storage: ${config.STORAGE} · email: ${config.SMTP_HOST ? 'smtp' : 'console'}`);
  });

  const shutdown = async () => {
    stopJobs();
    server.close();
    await disconnectDB();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
