import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const paths = {
  check: <path d="m5 12 4 4L19 6" />,
  plus: <><path d="M12 5v14" /><path d="M5 12h14" /></>,
  edit: <><path d="m14 5 5 5" /><path d="M4 20l5-1 11-11a2.8 2.8 0 0 0-4-4L5 15z" /></>,
  trash: <><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 10v7m4-7v7" /></>,
  list: <><path d="m3 6 2 2 3-4M11 6h10M3 13l2 2 3-4m3 2h10M3 20h5m3 0h10" /></>,
};

function Icon({ name, size = 20 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

async function request(path, options = {}) {
  const response = await fetch('/api' + path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  if (response.status === 204) return null;
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'Request failed.');
  return body;
}

function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState('');

  async function loadTasks() {
    setLoading(true);
    setError('');
    try {
      setTasks(await request('/todos'));
    } catch {
      setError('Could not load tasks. Check that the API is running and try again.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadTasks(); }, []);

  async function mutate(action) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.message || 'Could not save the task.');
    } finally {
      setBusy(false);
    }
  }

  function addTask(event) {
    event.preventDefault();
    if (!title.trim() || busy) return;
    mutate(async () => {
      const task = await request('/todos', { method: 'POST', body: JSON.stringify({ title }) });
      setTasks(current => [task, ...current]);
      setTitle('');
      setFilter('All');
    });
  }

  function updateTask(id, changes) {
    return mutate(async () => {
      const task = await request('/todos/' + id, { method: 'PATCH', body: JSON.stringify(changes) });
      setTasks(current => current.map(item => item.id === id ? task : item));
      setEditing(null);
    });
  }

  function deleteTask(id) {
    mutate(async () => {
      await request('/todos/' + id, { method: 'DELETE' });
      setTasks(current => current.filter(item => item.id !== id));
      if (editing === id) setEditing(null);
    });
  }

  const done = tasks.filter(task => task.completed).length;
  const percent = tasks.length ? Math.round(done / tasks.length * 100) : 0;
  const visible = tasks.filter(task => filter === 'All' || (filter === 'Done' ? task.completed : !task.completed));
  const date = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand"><span className="brand-mark"><Icon name="check" size={23} /></span>Taskboard</div>
          <span className="workspace"><span className="workspace-dot" /> Personal workspace</span>
        </div>
      </header>
      <main className="main">
        <section className="intro">
          <div>
            <div className="eyebrow">{date}</div>
            <h1>My tasks<span className="period">.</span></h1>
            <p className="subtitle">Keep track of what needs to get done.</p>
          </div>
          <div className="progress-card" aria-label={`${percent}% complete`}>
            <div className="progress-heading"><span>Progress</span><strong>{percent}%</strong></div>
            <div className="progress-track"><div style={{ width: percent + '%' }} /></div>
            <div className="progress-caption">{done} of {tasks.length} completed</div>
          </div>
        </section>

        <form className="add-form" onSubmit={addTask}>
          <label className="sr-only" htmlFor="new-task">New task title</label>
          <input id="new-task" value={title} onChange={e => setTitle(e.target.value)}
            placeholder="What would you like to do?" maxLength={200} disabled={busy || loading} />
          <button className="primary" disabled={busy || loading || !title.trim()}><Icon name="plus" size={18} /> Add task</button>
        </form>

        <section className="task-section" aria-label="Task list">
          <div className="section-top">
            <div className="section-title"><h2>Task list</h2><span className="count">{tasks.length}</span></div>
            <div className="filters" aria-label="Filter tasks">
              {['All', 'Active', 'Done'].map(name => <button key={name} type="button"
                className={filter === name ? 'selected' : ''} aria-pressed={filter === name}
                onClick={() => setFilter(name)}>{name}</button>)}
            </div>
          </div>

          {error && <div className="error" role="alert">{error} <button onClick={loadTasks} disabled={busy}>Reload</button></div>}
          {loading ? <div className="empty">Loading tasks…</div> : visible.length === 0 ? (
            <div className="empty">
              <span className="empty-icon"><Icon name="list" size={25} /></span>
              <strong>{tasks.length === 0 ? 'Your task list is empty' : 'No tasks in this view'}</strong>
              <span>{tasks.length === 0 ? 'Add a task above to get started.' : 'Choose another filter to see your tasks.'}</span>
            </div>
          ) : (
            <ul className="task-list">
              {visible.map(task => <li key={task.id} className={'task-row' + (task.completed ? ' completed' : '')}>
                <input className="task-check" type="checkbox" checked={task.completed} disabled={busy}
                  aria-label={`Mark ${task.title} ${task.completed ? 'active' : 'done'}`}
                  onChange={() => updateTask(task.id, { completed: !task.completed })} />
                {editing === task.id ? (
                  <form className="edit-form" onSubmit={e => {
                    e.preventDefault();
                    if (draft.trim() && !busy) updateTask(task.id, { title: draft });
                  }}>
                    <input aria-label="Edit task title" value={draft} onChange={e => setDraft(e.target.value)} maxLength={200} autoFocus />
                    <button disabled={busy || !draft.trim()}>Save</button>
                    <button type="button" onClick={() => setEditing(null)}>Cancel</button>
                  </form>
                ) : <>
                  <span className="task-name">{task.title}</span>
                  <div className="actions">
                    <button className="icon-button" title="Edit task" aria-label={`Edit ${task.title}`} disabled={busy}
                      onClick={() => { setEditing(task.id); setDraft(task.title); }}><Icon name="edit" size={18} /></button>
                    <button className="icon-button delete" title="Delete task" aria-label={`Delete ${task.title}`}
                      disabled={busy} onClick={() => deleteTask(task.id)}><Icon name="trash" size={18} /></button>
                  </div>
                </>}
              </li>)}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
