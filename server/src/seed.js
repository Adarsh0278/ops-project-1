import { initializeDatabase, pool } from './db.js';

try {
  await initializeDatabase();
  const result = await pool.query(`
    INSERT INTO todos (title, completed)
    SELECT title, completed FROM (VALUES
      ('Explore the API endpoints', false),
      ('Run the app with Docker Compose', false),
      ('Create the database schema', true)
    ) AS examples(title, completed)
    WHERE NOT EXISTS (SELECT 1 FROM todos)
  `);
  console.log(result.rowCount ? `Added ${result.rowCount} sample tasks.` : 'Tasks already exist. No samples added.');
} finally {
  await pool.end();
}
