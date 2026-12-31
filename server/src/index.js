import { createApp } from './app.js';
import { initializeDatabase, pool, todos } from './db.js';

const port = Number(process.env.PORT || 3001);

try {
  await initializeDatabase();
  const server = createApp(todos).listen(port, '0.0.0.0', () => {
    console.log(`Todo app listening on port ${port}`);
  });

  async function shutdown() {
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  }
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
} catch (error) {
  console.error('Could not start the app:', error.message);
  await pool.end();
  process.exit(1);
}
