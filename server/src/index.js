import { config } from './config.js';
import { seedDatabase } from './db/seed.js';
import { createApp } from './app.js';

async function bootstrap() {
  await seedDatabase({ force: false });
  const app = createApp();
  app.listen(config.port, () => {
    console.log(`CivicPulse API server listening on http://localhost:${config.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start CivicPulse server:', err);
  process.exit(1);
});
