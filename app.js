// Same-origin by default (Express serves this static folder itself). If the
// frontend is ever hosted separately, set window.API_BASE before this script
// runs, e.g. <script>window.API_BASE = "https://api.example.com";</script>.
const API_BASE = window.API_BASE || '';
const RUN_ID = 'ui';
const TOKEN_KEY = 'taskManagerToken';

const TRASH_ICON = `
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
       stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="3 6 5 6 21 6"></polyline>
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
    <path d="M10 11v6"></path>
    <path d="M14 11v6"></path>
    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>
  </svg>`;

const authorInfo = document.getElementById('author-info');
const logoutBtn = document.getElementById('logout-btn');
const addForm = document.getElementById('add-form');
const titleInput = document.getElementById('title-input');
const taskList = document.getElementById('task-list');
const status = document.getElementById('status');

function getToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

function logout() {
  localStorage.removeItem(TOKEN_KEY);
  location.replace('/auth');
}

async function api(path, options = {}) {
  const res = await fetch(API_BASE + path, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      Authorization: `Bearer ${getToken()}`,
      ...options.headers,
    },
  });
  if (res.status === 401) {
    logout();
    throw new Error('Сессия истекла, нужно войти заново');
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error((data && data.error) || `HTTP ${res.status}`);
  }
  return data;
}

function setStatus(message, isError = false) {
  status.textContent = message || '';
  status.style.color = isError ? '#dc2626' : '';
}

async function loadAuthor() {
  try {
    const author = await api('/api/author/');
    authorInfo.textContent = `${author.fullName} (${author.login})`;
  } catch (err) {
    authorInfo.textContent = '';
  }
}

function renderTask(task) {
  const li = document.createElement('li');
  li.className = 'task' + (task.done ? ' done' : '');
  li.dataset.id = task.id;

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = task.done;
  checkbox.addEventListener('change', () => toggleDone(task.id, checkbox.checked));

  const titleField = document.createElement('input');
  titleField.type = 'text';
  titleField.value = task.title;
  titleField.addEventListener('change', () => renameTask(task.id, titleField.value));

  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'icon-btn danger';
  deleteBtn.title = 'Удалить';
  deleteBtn.setAttribute('aria-label', 'Удалить');
  deleteBtn.innerHTML = TRASH_ICON;
  deleteBtn.addEventListener('click', () => deleteTask(task.id));

  li.append(checkbox, titleField, deleteBtn);
  return li;
}

async function loadTasks() {
  try {
    const tasks = await api(`/api/tasks/?runId=${RUN_ID}`);
    taskList.innerHTML = '';
    tasks.forEach((task) => taskList.appendChild(renderTask(task)));
    setStatus(`Дел: ${tasks.length}`);
  } catch (err) {
    setStatus(`Ошибка загрузки: ${err.message}`, true);
  }
}

async function addTask(title) {
  try {
    await api('/api/tasks/', {
      method: 'POST',
      body: JSON.stringify({ title, runId: RUN_ID }),
    });
    await loadTasks();
  } catch (err) {
    setStatus(`Не удалось добавить: ${err.message}`, true);
  }
}

async function toggleDone(id, done) {
  try {
    await api(`/api/tasks/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify({ done }),
    });
    await loadTasks();
  } catch (err) {
    setStatus(`Не удалось обновить: ${err.message}`, true);
  }
}

async function renameTask(id, title) {
  try {
    await api(`/api/tasks/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify({ title }),
    });
    await loadTasks();
  } catch (err) {
    setStatus(`Не удалось переименовать: ${err.message}`, true);
  }
}

async function deleteTask(id) {
  try {
    await api(`/api/tasks/${id}/`, { method: 'DELETE' });
    await loadTasks();
  } catch (err) {
    setStatus(`Не удалось удалить: ${err.message}`, true);
  }
}

logoutBtn.addEventListener('click', logout);

addForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const title = titleInput.value.trim();
  if (!title) return;
  titleInput.value = '';
  await addTask(title);
});

loadAuthor();
loadTasks();
