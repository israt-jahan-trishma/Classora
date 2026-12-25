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

// Makes a coloured label for a status like "Active".
function makeBadge(status) {
  const badge = document.createElement('span');
  badge.className = 'badge ' + status.toLowerCase();
  badge.textContent = status;
  return badge;
}

// Makes one table row with all details and a Delete button at the end.
function makeRow(student) {
  const row = document.createElement('tr');
  const name = student.first_name + ' ' + student.last_name;
  const details = [
    student.student_no,
    name,
    student.email,
    student.phone || '-',
    `${student.dept_code}-${student.batch_no} (L${student.level}T${student.term})`,
    student.section_name,
    student.group_name,
    makeBadge(student.account_status),
    student.created_at.slice(0, 16),
  ];
  details.forEach((detail) => {
    row.insertCell().append(detail);
  });

  const button = document.createElement('button');
  button.textContent = 'Delete';
  button.addEventListener('click', () => remove(student.user_id, name));
  row.insertCell().append(button);
  return row;
}

// Gets everyone from the server and fills the table. firstText is written before the count.
async function loadList(firstText = '') {
  try {
    const list = await send('/api/admin/students');
    tableBody.replaceChildren(...list.map(makeRow));
    tableBox.hidden = list.length === 0;
    message.textContent = `${firstText}Total: ${list.length}`;
  } catch (error) {
    message.textContent = error.message;
  }
}

// Asks first, then deletes the person and loads the list again.
async function remove(userId, name) {
  if (!confirm(`Delete ${name} and all of their information? This cannot be undone.`)) {
    return;
  }
  try {
    await send('/api/admin/users/' + userId, 'DELETE');
    await loadList(`${name} is deleted. `);
  } catch (error) {
    message.textContent = error.message;
  }
}

// Forgets the login and goes back to the login page.
function logout() {
  localStorage.removeItem('token');
  location.href = '/index.html';
}

document.getElementById('logout').addEventListener('click', logout);
loadList();
