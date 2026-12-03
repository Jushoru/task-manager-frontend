// Loaded synchronously in <head> on login.html and tasks.html so the
// redirect happens before the wrong page paints.
(function () {
  const TOKEN_KEY = 'taskManagerToken';
  const token = localStorage.getItem(TOKEN_KEY) || '';
  // <html data-page="login|tasks"> is set directly on the root element, so
  // it is available immediately even though <body> hasn't parsed yet.
  const page = document.documentElement.dataset.page;

  if (page === 'login' && token) {
    location.replace('/tasks');
  }
  if (page === 'tasks' && !token) {
    location.replace('/auth');
  }
})();
