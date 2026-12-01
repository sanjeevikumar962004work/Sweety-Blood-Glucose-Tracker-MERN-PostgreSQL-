import { createApp } from './app.js';
import { config, validateEnv } from './config/env.js';
import { initDb } from './db/index.js';

async function bootstrap() {
  try {
    validateEnv(config);
    // eslint-disable-next-line no-console
    console.log('Initializing Sweety database...');
    await initDb();
    // eslint-disable-next-line no-console
    console.log('Database initialized successfully.');

    const app = createApp();
    app.listen(config.port, () => {
      // eslint-disable-next-line no-console
      console.log(`Sweety API server listening on http://localhost:${config.port}`);
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Failed to start Sweety server:', err);
    process.exit(1);
  }
}

bootstrap();
