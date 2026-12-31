import pg from 'pg';

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://todo:todo_dev@127.0.0.1:5433/todo',
});

export async function initializeDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS todos (
      id SERIAL PRIMARY KEY,
      title VARCHAR(200) NOT NULL,
      completed BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

export const todos = {
  async list() {
    const result = await pool.query('SELECT * FROM todos ORDER BY created_at DESC, id DESC');
    return result.rows;
  },
  async create(title) {
    const result = await pool.query('INSERT INTO todos (title) VALUES ($1) RETURNING *', [title]);
    return result.rows[0];
  },
  async update(id, changes) {
    const result = await pool.query(
      'UPDATE todos SET title = COALESCE($1, title), completed = COALESCE($2, completed) WHERE id = $3 RETURNING *',
      [changes.title ?? null, changes.completed ?? null, id],
    );
    return result.rows[0];
  },
  async remove(id) {
    const result = await pool.query('DELETE FROM todos WHERE id = $1 RETURNING id', [id]);
    return result.rowCount > 0;
  },
  async ping() {
    await pool.query('SELECT 1');
  },
};
