// Shared code for every Classora page: talking to the server, login session,
// changing views, messages, dialogs, forms and dates.

// Routes that still get sample answers from mock.js.
// When a route is ready on the real server, we take it out of this list.
const MOCK_ROUTES = ['/auth', '/common', '/student', '/faculty', '/admin'];

const TOKEN_KEY = 'classora_token';
const USER_KEY = 'classora_user';
const TOAST_TIME = 4000;

/* ---------- 1. Talking to the server ---------- */

// Makes an error that also remembers the status code (401, 404, 409 ...).
function apiError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

// Tells if this path is still answered by mock.js.
function isMock(path) {
  const cleanPath = path.split('?')[0];
  return MOCK_ROUTES.some((route) => cleanPath === route || cleanPath.startsWith(route + '/'));
}

// Every page asks for data through this function.
// Example: const data = await api('/auth/login', 'POST', { email, password });
async function api(path, method = 'GET', body = null) {
  if (isMock(path)) {
    return mockApi(path, method, body);
  }
  return serverApi(path, method, body);
}

// Sends the request to the real server and returns its JSON answer.
async function serverApi(path, method, body) {
  const token = localStorage.getItem(TOKEN_KEY);
  const request = { method, headers: {} };

  if (token) {
    request.headers.Authorization = 'Bearer ' + token;
  }
  if (body) {
    request.headers['Content-Type'] = 'application/json';
    request.body = JSON.stringify(body);
  }

  const response = await fetch('/api' + path, request);
  // the answer may not be JSON if the server is broken
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    // we had a token but the server refused it, so the login is too old
    if (response.status === 401 && token) {
      logout();
    }
    throw apiError(response.status, data.error || 'Something went wrong');
  }
  return data;
}

/* ---------- 2. Login session ---------- */

// Keeps the login in the browser, so it is still there after a refresh.
function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

// Returns the logged-in user, or null if nobody is logged in.
function currentUser() {
  const saved = localStorage.getItem(USER_KEY);
  return saved ? JSON.parse(saved) : null;
}

// Forgets the login and goes back to the login page.
function logout() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  location.href = '/index.html';
}

// Lets only one role use a page. Returns the user, or null if they were sent away.
// This is only for a nicer page flow, the real check will be on the server.
function guard(role) {
  const user = currentUser();
  if (!user) {
    location.href = '/index.html';
    return null;
  }
  if (user.user_type !== role) {
    location.href = user.home;
    return null;
  }
  return user;
}

// Writes the user's name and role in the top bar and makes the Log out button work.
function showUser(user) {
  document.getElementById('user-name').textContent = user.first_name + ' ' + user.last_name;
  document.getElementById('user-role').textContent = user.user_type;
  document.getElementById('logout-button').addEventListener('click', logout);
}

/* ---------- 3. Changing views with #hash ---------- */

// Shows one view at a time without reloading the page.
// views is like { today: loadToday, week: loadWeek }.
// The view "today" must be inside <section class="view" id="view-today">.
function router(views, firstView) {
  function showView() {
    let name = location.hash.slice(1);
    if (!Object.keys(views).includes(name)) {
      name = firstView;
    }

    document.querySelectorAll('.view').forEach((view) => {
      view.hidden = view.id !== 'view-' + name;
    });
    document.querySelectorAll('.sidebar a').forEach((link) => {
      link.classList.toggle('active', link.getAttribute('href') === '#' + name);
    });

    // on a phone the menu should close after choosing something
    const sidebar = document.querySelector('.sidebar');
    if (sidebar) {
      sidebar.classList.remove('open');
    }

    views[name]();
  }

  window.addEventListener('hashchange', showView);
  showView();
}

/* ---------- 4. Messages and dialogs ---------- */

// Shows a small message at the bottom right for a few seconds.
// type is 'info' or 'error'.
function toast(message, type = 'info') {
  let box = document.querySelector('.toasts');
  if (!box) {
    box = document.createElement('div');
    box.className = 'toasts';
    box.setAttribute('aria-live', 'polite');
    document.body.append(box);
  }

  const item = document.createElement('div');
  item.className = type === 'error' ? 'toast toast-error' : 'toast';
  item.textContent = message;
  box.append(item);
  setTimeout(() => item.remove(), TOAST_TIME);
}

// Builds the HTML of a dialog. body is ready HTML, so user text in it must go through esc().
function modalHtml(title, body, saveText) {
  return `
    <form class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="modal-head"><h2>${esc(title)}</h2></div>
      <div class="modal-body">
        <div class="form-error" role="alert" hidden></div>
        ${body}
      </div>
      <div class="modal-foot">
        <button type="button" class="btn btn-outline" data-cancel>Cancel</button>
        <button type="submit" class="btn" data-save>${esc(saveText)}</button>
      </div>
    </form>`;
}

// Opens a dialog with a form in it.
// onSave gets the form values. If it throws an error, the message is shown
// inside the dialog and the dialog stays open. onClose runs when it closes.
function modal({ title, body, saveText = 'Save', onSave, onClose }) {
  const back = document.createElement('div');
  back.className = 'modal-back';
  back.innerHTML = modalHtml(title, body, saveText);
  document.body.append(back);

  const form = back.querySelector('form');
  const errorBox = back.querySelector('.form-error');
  const saveButton = back.querySelector('[data-save]');

  function close() {
    document.removeEventListener('keydown', closeOnEscape);
    back.remove();
    if (onClose) {
      onClose();
    }
  }

  function closeOnEscape(event) {
    if (event.key === 'Escape') {
      close();
    }
  }

  async function save(event) {
    event.preventDefault();
    errorBox.hidden = true;
    saveButton.disabled = true; // stops a double click from saving twice
    try {
      await onSave(formData(form));
      close();
    } catch (error) {
      errorBox.textContent = error.message;
      errorBox.hidden = false;
      saveButton.disabled = false;
    }
  }

  form.addEventListener('submit', save);
  back.querySelector('[data-cancel]').addEventListener('click', close);
  document.addEventListener('keydown', closeOnEscape);

  const firstField = form.querySelector('input, select, textarea') || saveButton;
  firstField.focus();
}

// Asks a yes/no question. Example: if (await confirmBox('Delete this?')) { ... }
function confirmBox(question, yesText = 'Yes') {
  return new Promise((resolve) => {
    let answer = false;
    modal({
      title: 'Please confirm',
      body: `<p>${esc(question)}</p>`,
      saveText: yesText,
      onSave: () => { answer = true; },
      onClose: () => resolve(answer),
    });
  });
}

/* ---------- 5. Forms and HTML ---------- */

// Makes user text safe to put inside HTML, so <script> is shown as text and never runs.
function esc(text) {
  return String(text ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Reads a form into an object. Checkboxes named like "interest_ids[]" become one list.
function formData(form) {
  const data = {};
  for (const field of form.elements) {
    // skip buttons and the hidden part of a form (inside a disabled fieldset)
    if (!field.name || field.matches(':disabled')) {
      continue;
    }
    if (field.name.endsWith('[]')) {
      const listName = field.name.slice(0, -2);
      data[listName] = data[listName] || [];
      if (field.checked) {
        data[listName].push(field.value);
      }
    } else if (field.type === 'checkbox') {
      data[field.name] = field.checked;
    } else if (field.type === 'radio') {
      if (field.checked) {
        data[field.name] = field.value;
      }
    } else if (field.type === 'password') {
      data[field.name] = field.value; // a password may have spaces on purpose
    } else {
      data[field.name] = field.value.trim();
    }
  }
  return data;
}

// Makes the <option> tags of a select box.
// getText is a function, example: options(departments, 'dept_id', (d) => d.dept_name)
function options(list, idKey, getText, selectedId = '') {
  return list.map((item) => {
    const id = item[idKey];
    const selected = String(id) === String(selectedId) ? ' selected' : '';
    return `<option value="${esc(id)}"${selected}>${esc(getText(item))}</option>`;
  }).join('');
}

/* ---------- 6. Dates and times ---------- */
// The server sends dates as text: '2026-12-25' and '2026-12-25 14:30:00', in Bangladesh time.

// Today's date in Bangladesh as '2026-12-25', even if the computer uses another time zone.
function todayDate() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
}

// '2026-12-25' -> 'Fri', the same day names as in our database.
function dayName(date) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return days[new Date(date + 'T00:00:00Z').getUTCDay()];
}

// '2026-12-25' -> 'Fri, 25 Dec 2026'
function formatDate(date) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const [year, month, day] = date.split('-').map(Number);
  return `${dayName(date)}, ${day} ${months[month - 1]} ${year}`;
}

// '08:00:00' -> '08:00'
function formatTime(time) {
  return time.slice(0, 5);
}

// '2026-12-25 14:30:00' -> 'Fri, 25 Dec 2026, 14:30'
function formatDateTime(dateTime) {
  const [date, time] = dateTime.split(' ');
  return `${formatDate(date)}, ${formatTime(time)}`;
}
