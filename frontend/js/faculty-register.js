const form = document.querySelector('form');
const button = document.querySelector('button');
const message = document.getElementById('message');

// Sends the form to the server and shows its answer.
async function register(event) {
  event.preventDefault();
  message.hidden = true;
  button.disabled = true;

  const data = Object.fromEntries(new FormData(form));
  data.user_type = 'Faculty';

  try {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const answer = await response.json();

    if (response.ok) {
      message.textContent = answer.message;
      form.replaceWith(message); // the form is done, only the message stays
    } else {
      message.textContent = answer.error;
    }
  } catch {
    message.textContent = 'Could not reach the server';
  }
  message.hidden = false;
  button.disabled = false;
}

form.addEventListener('submit', register);
