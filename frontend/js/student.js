// Goes back to the login page and forgets the token.
function logout() {
  localStorage.removeItem('token');
  location.href = '/index.html';
}

// Asks the server who is logged in and fills the page.
async function loadUser() {
  const response = await fetch('/api/auth/me', {
    headers: { Authorization: 'Bearer ' + localStorage.getItem('token') },
  });
  if (!response.ok) {
    logout();
    return;
  }

  const user = await response.json();
  if (user.user_type !== 'Student') {
    location.href = user.home;
    return;
  }

  document.getElementById('name').textContent = user.first_name + ' ' + user.last_name;
  // each cell has the same id as the field it shows
  document.querySelectorAll('td').forEach((cell) => {
    cell.textContent = user[cell.id];
  });
}

document.getElementById('logout').addEventListener('click', logout);
loadUser();
