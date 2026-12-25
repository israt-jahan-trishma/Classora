const form = document.querySelector('form');
const button = form.querySelector('button');
const sectionList = document.getElementById('section-list');
const groupList = document.getElementById('group-list');
const message = document.getElementById('message');
let groups = [];

// Goes back to the login page and forgets the token.
function logout() {
  localStorage.removeItem('token');
  location.href = '/login.html';
}

// Sends a request to the server, with the login token.
async function send(path, method = 'GET', data) {
  const response = await fetch(path, {
    method,
    headers: {
      Authorization: 'Bearer ' + localStorage.getItem('token'),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });
  const answer = await response.json();

  if (response.status === 401) {
    logout();
  }
  if (!response.ok) {
    throw new Error(answer.error);
  }
  return answer;
}

// Shows a green or red message under the form.
function showMessage(text, className) {
  message.textContent = text;
  message.className = className;
  message.hidden = false;
}

// Fills the name and the table.
function showUser(user) {
  document.getElementById('name').textContent = user.first_name + ' ' + user.last_name;
  // each cell has the same id as the field it shows
  document.querySelectorAll('td').forEach((cell) => {
    cell.textContent = user[cell.id];
  });
}

// Fills the group list with the groups of the chosen section.
function showGroups() {
  const ofSection = groups.filter((group) => group.section_name === sectionList.value);
  groupList.replaceChildren(...ofSection.map((group) => new Option(group.group_name, group.group_id)));
}

// Fills both lists and selects the section and group the student has now.
function showLists(user) {
  const sections = [...new Set(groups.map((group) => group.section_name))];
  sectionList.replaceChildren(...sections.map((name) => new Option(name)));
  sectionList.value = user.section;
  showGroups();

  const mine = groups.find((group) => group.section_name === user.section && group.group_name === user.group_name);
  groupList.value = mine.group_id;
}

// Saves the chosen group, then shows the new details in the table.
async function saveGroup(event) {
  event.preventDefault();
  message.hidden = true;
  button.disabled = true;

  try {
    const answer = await send('/api/student/group', 'PUT', { group_id: groupList.value });
    showUser(await send('/api/auth/me'));
    showMessage(answer.message, 'good');
  } catch (error) {
    showMessage(error.message, 'bad');
  }
  button.disabled = false;
}

// Asks the server who is logged in and fills the page.
async function loadPage() {
  try {
    const user = await send('/api/auth/me');
    if (user.user_type !== 'Student') {
      location.href = user.home;
      return;
    }
    showUser(user);
    groups = (await send('/api/student/groups')).groups;
    showLists(user);
  } catch (error) {
    showMessage(error.message, 'bad');
  }
}

document.getElementById('logout').addEventListener('click', logout);
sectionList.addEventListener('change', showGroups);
form.addEventListener('submit', saveGroup);
loadPage();
