const message = document.getElementById('message');
const tableBox = document.querySelector('.table-box');
const tableBody = document.querySelector('tbody');

// Sends a request with the login token and returns the answer.
async function send(path, method = 'GET') {
  const response = await fetch(path, {
    method,
    headers: { Authorization: 'Bearer ' + localStorage.getItem('token') },
  });
  const answer = await response.json();

  if (response.status === 401 || response.status === 403) {
    location.href = '/index.html'; // only an admin may use this page
  }
  if (!response.ok) {
    throw new Error(answer.error);
  }
  return answer;
}

// Makes one table row for a faculty member, with an Approve button at the end.
function makeRow(faculty) {
  const row = document.createElement('tr');
  const name = faculty.first_name + ' ' + faculty.last_name;
  const registered = faculty.created_at.slice(0, 16); // date, hour and minute

  [name, faculty.email, faculty.designation, faculty.dept_code, registered].forEach((text) => {
    row.insertCell().textContent = text;
  });

  const button = document.createElement('button');
  button.textContent = 'Approve';
  button.addEventListener('click', () => approve(faculty.user_id, name, button));
  row.insertCell().append(button);
  return row;
}

// Gets the waiting list and shows it. firstText is written before the count.
async function loadList(firstText = '') {
  try {
    const list = await send('/api/admin/pending-faculty');
    tableBody.replaceChildren(...list.map(makeRow));
    tableBox.hidden = list.length === 0;
    message.textContent = firstText + (list.length === 0 ? 'Nobody is waiting for approval.' : `Waiting for approval: ${list.length}`);
  } catch (error) {
    message.textContent = error.message;
  }
}

// Approves one faculty member, then loads the list again.
async function approve(userId, name, button) {
  button.disabled = true;
  try {
    await send(`/api/admin/users/${userId}/approve`, 'POST');
    await loadList(`${name} is approved and can log in now. `);
  } catch (error) {
    message.textContent = error.message;
    button.disabled = false;
  }
}

// Forgets the login and goes back to the login page.
function logout() {
  localStorage.removeItem('token');
  location.href = '/index.html';
}

document.getElementById('logout').addEventListener('click', logout);
loadList();
