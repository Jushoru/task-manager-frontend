const API_BASE = window.API_BASE || '';
const TOKEN_KEY = 'taskManagerToken';

const tokenInput = document.getElementById('token-input');
const saveBtn = document.getElementById('token-save');
const statusEl = document.getElementById('status');

function setStatus(message, isError = false) {
  statusEl.textContent = message || '';
  statusEl.style.color = isError ? '#dc2626' : '';
}

async function verifyToken(token) {
  const res = await fetch(`${API_BASE}/api/author/`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) throw new Error('Неверный токен');
  if (!res.ok) throw new Error(`Не удалось проверить токен (HTTP ${res.status})`);
}

async function submit() {
  const token = tokenInput.value.trim();
  if (!token) {
    setStatus('Введите токен', true);
    return;
  }
  setStatus('Проверка…');
  try {
    await verifyToken(token);
    localStorage.setItem(TOKEN_KEY, token);
    location.replace('/tasks');
  } catch (err) {
    setStatus(err.message, true);
  }
}

saveBtn.addEventListener('click', submit);
tokenInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') submit();
});
