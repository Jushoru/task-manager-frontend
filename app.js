// Same-origin by default (Express serves this static folder itself). If the
// frontend is ever hosted separately, set window.API_BASE before this script
// runs, e.g. <script>window.API_BASE = "https://api.example.com";</script>.
const API_BASE = window.API_BASE || '';
const RUN_ID = 'ui';
const TOKEN_KEY = 'taskManagerToken';

const tokenInput = document.getElementById('token-input');
const tokenSaveBtn = document.getElementById('token-save');
const authorInfo = document.getElementById('author-info');
const addForm = document.getElementById('add-form');
const titleInput = document.getElementById('title-input');
const taskList = document.getElementById('task-list');
const status = document.getElementById('status');

function getToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

function setToken(value) {
  if (value) localStorage.setItem(TOKEN_KEY, value);
  else localStorage.removeItem(TOKEN_KEY);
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
    throw new Error('Неверный или отсутствующий токен');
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
  if (!getToken()) {
    authorInfo.textContent = 'Введите токен, чтобы начать.';
    return;
  }
  try {
    const author = await api('/api/author/');
    authorInfo.textContent = `${author.fullName} (${author.login})`;
  } catch (err) {
    authorInfo.textContent = `Не удалось получить данные автора: ${err.message}`;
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
  deleteBtn.className = 'secondary';
  deleteBtn.textContent = 'Удалить';
  deleteBtn.addEventListener('click', () => deleteTask(task.id));

  li.append(checkbox, titleField, deleteBtn);
  return li;
}

async function loadTasks() {
  if (!getToken()) {
    taskList.innerHTML = '';
    return;
  }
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

tokenInput.value = getToken();

tokenSaveBtn.addEventListener('click', async () => {
  setToken(tokenInput.value.trim());
  await loadAuthor();
  await loadTasks();
});

addForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const title = titleInput.value.trim();
  if (!title) return;
  titleInput.value = '';
  await addTask(title);
});

loadAuthor();
loadTasks();
