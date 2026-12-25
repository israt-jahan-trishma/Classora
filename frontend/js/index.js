const form = document.querySelector('form');
const button = document.querySelector('button');
const message = document.getElementById('message');

// Sends email and password to the server, then opens the page of that role.
async function login(event) {
  event.preventDefault();
  message.hidden = true;
  button.disabled = true;

  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: form.email.value, password: form.password.value }),
    });
    const answer = await response.json();

    if (response.ok) {
      localStorage.setItem('token', answer.token);
      location.href = answer.user.home;
      return;
    }
    message.textContent = answer.error;
  } catch {
    message.textContent = 'Could not reach the server';
  }
  message.hidden = false;
  button.disabled = false;
}

form.addEventListener('submit', login);
