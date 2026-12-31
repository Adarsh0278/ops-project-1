import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

function memoryTodos() {
  const tasks = new Map();
  let nextId = 1;
  return {
    async ping() {},
    async list() { return [...tasks.values()]; },
    async create(title) {
      const task = { id: nextId++, title, completed: false };
      tasks.set(task.id, task);
      return task;
    },
    async update(id, changes) {
      const task = tasks.get(Number(id));
      if (!task) return undefined;
      const updated = { ...task };
      if (changes.title !== undefined) updated.title = changes.title;
      if (changes.completed !== undefined) updated.completed = changes.completed;
      tasks.set(Number(id), updated);
      return updated;
    },
    async remove(id) { return tasks.delete(Number(id)); },
  };
}

test('todo API lifecycle and validation', async (t) => {
  const server = createApp(memoryTodos()).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}/api`;
  async function call(path, method = 'GET', body) {
    return fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  assert.equal((await call('/health')).status, 200);
  assert.deepEqual(await (await call('/todos')).json(), []);
  assert.equal((await call('/todos', 'POST', { title: '  ' })).status, 400);
  assert.equal((await call('/todos', 'POST', { title: 'x'.repeat(201) })).status, 400);
  const created = await call('/todos', 'POST', { title: '  Learn Compose  ' });
  assert.equal(created.status, 201);
  const task = await created.json();
  assert.equal(task.title, 'Learn Compose');
  assert.equal(task.completed, false);
  const updated = await call(`/todos/${task.id}`, 'PATCH', { title: 'Run Compose', completed: true });
  assert.equal(updated.status, 200);
  assert.deepEqual(await updated.json(), { id: task.id, title: 'Run Compose', completed: true });
  assert.equal((await call(`/todos/${task.id}`, 'PATCH', { completed: 'yes' })).status, 400);
  assert.equal((await call('/todos/abc', 'DELETE')).status, 400);
  assert.equal((await call('/todos/999', 'PATCH', { completed: true })).status, 404);
  assert.equal((await call(`/todos/${task.id}`, 'DELETE')).status, 204);
  assert.deepEqual(await (await call('/todos')).json(), []);
  assert.equal((await call(`/todos/${task.id}`, 'DELETE')).status, 404);
});

test('health reports database unavailability', async (t) => {
  const server = createApp({ async ping() { throw new Error('unavailable'); } }).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/health`);
  assert.equal(response.status, 503);
});
