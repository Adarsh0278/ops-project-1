import express from 'express';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const clientDist = fileURLToPath(new URL('../../client/dist/', import.meta.url));

function validTitle(value) {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 200;
}

function validId(value) {
  return /^[1-9]\d*$/.test(value) && Number(value) <= 2147483647;
}

export function createApp(todos) {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', async (_req, res) => {
    try {
      await todos.ping();
      res.json({ status: 'ok', database: 'connected' });
    } catch {
      res.status(503).json({ status: 'unavailable', database: 'disconnected' });
    }
  });

  app.get('/api/todos', async (_req, res) => {
    res.json(await todos.list());
  });

  app.post('/api/todos', async (req, res) => {
    if (!validTitle(req.body?.title)) {
      return res.status(400).json({ error: 'Title must contain 1–200 characters.' });
    }
    res.status(201).json(await todos.create(req.body.title.trim()));
  });

  app.patch('/api/todos/:id', async (req, res) => {
    if (!validId(req.params.id)) return res.status(400).json({ error: 'Invalid task ID.' });
    const { title, completed } = req.body ?? {};
    if ((title === undefined && completed === undefined)
      || (title !== undefined && !validTitle(title))
      || (completed !== undefined && typeof completed !== 'boolean')) {
      return res.status(400).json({ error: 'Provide a valid title or completion status.' });
    }
    const task = await todos.update(req.params.id, {
      title: title === undefined ? undefined : title.trim(),
      completed,
    });
    if (!task) return res.status(404).json({ error: 'Task not found.' });
    res.json(task);
  });

  app.delete('/api/todos/:id', async (req, res) => {
    if (!validId(req.params.id)) return res.status(400).json({ error: 'Invalid task ID.' });
    if (!await todos.remove(req.params.id)) return res.status(404).json({ error: 'Task not found.' });
    res.status(204).end();
  });

  app.use('/api', (_req, res) => res.status(404).json({ error: 'Endpoint not found.' }));

  if (existsSync(join(clientDist, 'index.html'))) {
    app.use(express.static(clientDist));
    app.get('/', (_req, res) => res.sendFile(join(clientDist, 'index.html')));
  }

  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid JSON.' });
    }
    if (err.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Request is too large.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  });
  return app;
}
