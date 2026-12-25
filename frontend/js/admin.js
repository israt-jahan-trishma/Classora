const adminInfo = document.getElementById('admin-info');

// Forgets the login and goes back to the login page.
function logout() {
  localStorage.removeItem('token');
  location.href = '/index.html';
}

// Asks the server for data, with the login token.
async function get(path) {
  const response = await fetch(path, {
    headers: { Authorization: 'Bearer ' + localStorage.getItem('token') },
  });
  const answer = await response.json();

  if (response.status === 401) {
    logout();
  } else if (response.status === 403) {
    // a student or faculty member goes to their own page
    const user = await get('/api/auth/me');
    location.href = user.home;
  }
  if (!response.ok) {
    throw new Error(answer.error);
  }
  return answer;
}

// Makes a coloured label for a status like "Active".
function makeBadge(status) {
  const badge = document.createElement('span');
  badge.className = 'badge ' + status.toLowerCase();
  badge.textContent = status;
  return badge;
}

// Fills one table. getCells returns the cells of one row: texts or labels.
function fillTable(id, list, getCells, emptyText) {
  const body = document.getElementById(id);
  body.replaceChildren();

  list.forEach((item) => {
    const row = body.insertRow();
    getCells(item).forEach((cell) => row.insertCell().append(cell));
  });

  if (list.length === 0) {
    const cell = body.insertRow().insertCell();
    cell.colSpan = 4;
    cell.className = 'empty';
    cell.textContent = emptyText;
  }
}

const fullName = (person) => person.first_name + ' ' + person.last_name;
const shortTime = (time) => time.slice(0, 16); // date, hour and minute

// Gets everything from the server and fills the dashboard.
async function loadDashboard() {
  try {
    const { admin, counts, registrations, logins } = await get('/api/admin/dashboard');
    const pending = await get('/api/admin/pending-faculty');

    adminInfo.textContent = `${admin.name} (${admin.email})`;
    // each number box has the same id as its count
    for (const name in counts) {
      document.getElementById(name).textContent = counts[name];
    }

    fillTable('pending-list', pending.slice(0, 5), (f) => [
      fullName(f), f.designation, f.dept_code, shortTime(f.created_at),
    ], 'Nobody is waiting for approval.');

    fillTable('registration-list', registrations, (u) => [
      fullName(u), u.user_type, makeBadge(u.account_status), shortTime(u.created_at),
    ], 'Nobody has registered yet.');

    fillTable('login-list', logins, (h) => [
      fullName(h), h.user_type, makeBadge(h.success ? 'Successful' : 'Failed'), shortTime(h.login_at),
    ], 'Nobody has logged in yet.');
  } catch (error) {
    adminInfo.textContent = error.message;
  }
}

document.getElementById('logout').addEventListener('click', logout);
loadDashboard();
