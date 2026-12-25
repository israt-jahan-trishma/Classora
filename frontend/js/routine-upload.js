const form = document.querySelector('form');
const checkButton = document.getElementById('check');
const saveButton = document.getElementById('save');
const message = document.getElementById('message');
const result = document.getElementById('result');

// Admin and faculty both use this page, but each has an own menu.
const menus = {
  Admin: [
    ['/admin.html', 'Dashboard'],
    ['/faculty-approval.html', 'Faculty approval'],
    ['/faculty-list.html', 'All faculty'],
    ['/student-list.html', 'All students'],
    ['/routine-upload.html', 'Upload routine'],
  ],
  Faculty: [
    ['/faculty.html', 'My profile'],
    ['/routine-upload.html', 'Upload routine'],
  ],
};

// Goes back to the login page and forgets the token.
function logout() {
  localStorage.removeItem('token');
  location.href = '/login.html';
}

// Sends a request with the login token and returns the answer.
async function ask(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { Authorization: 'Bearer ' + localStorage.getItem('token') },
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

// Makes the menu of this role. A student is sent to the own page.
function showMenu(user) {
  if (!menus[user.user_type]) {
    location.href = user.home;
    return;
  }
  document.getElementById('portal').textContent = user.user_type + ' portal';
  menus[user.user_type].forEach(([path, text]) => {
    const link = document.createElement('a');
    link.href = path;
    link.textContent = text;
    if (path === location.pathname) {
      link.setAttribute('aria-current', 'page');
    }
    document.getElementById('menu').append(link);
  });
}

// Shows a message. The type is the CSS class: "good", "bad" or "" while waiting.
function showMessage(text, type) {
  message.textContent = text;
  message.className = type;
  message.hidden = false;
}

// Fills the table with the classes that were not saved or have a warning.
function showProblems(problems) {
  const body = document.getElementById('problems');
  body.replaceChildren();
  // the classes that are not saved come first
  const sorted = [...problems].sort((a, b) => a.saved - b.saved);

  sorted.forEach((problem) => {
    const row = body.insertRow();
    [problem.cell, problem.day, problem.section, problem.course].forEach((text) => {
      row.insertCell().textContent = text;
    });
    const badge = document.createElement('span');
    badge.className = problem.saved ? 'badge warning' : 'badge refused';
    badge.textContent = problem.saved ? 'Warning' : 'Not saved';
    row.insertCell().append(badge);
    row.insertCell().textContent = problem.message;
  });
  result.hidden = problems.length === 0;
}

// Sends the file. With onlyCheck the server tries everything but saves nothing.
async function sendFile(onlyCheck) {
  const data = new FormData(form);
  data.append('only_check', onlyCheck ? '1' : '0');
  checkButton.disabled = true;
  saveButton.disabled = true;
  result.hidden = true;
  showMessage(onlyCheck ? 'Checking the file...' : 'Saving the routine...', '');

  try {
    const answer = await ask('/api/routine/upload', { method: 'POST', body: data });
    const numbers = `${answer.saved} of ${answer.total} classes, ${answer.sections} sections. `
      + `${answer.noTeacher} classes have no teacher yet.`;
    showMessage((onlyCheck ? 'Ready to save: ' : 'Saved: ') + numbers, 'good');
    showProblems(answer.problems);
    saveButton.disabled = !onlyCheck; // save is possible only after a check
  } catch (error) {
    showMessage(error.message, 'bad');
  }
  checkButton.disabled = false;
}

// Fills the form with the last semester, if there is one.
async function start() {
  try {
    showMenu(await ask('/api/auth/me'));
    const semester = await ask('/api/routine/semester');
    for (const name in semester) {
      form[name].value = semester[name];
    }
  } catch (error) {
    showMessage(error.message, 'bad');
  }
}

document.getElementById('logout').addEventListener('click', logout);
form.addEventListener('submit', (event) => {
  event.preventDefault();
  sendFile(true);
});
saveButton.addEventListener('click', () => sendFile(false));
// a changed form has to be checked again
form.addEventListener('input', () => {
  saveButton.disabled = true;
});
start();
