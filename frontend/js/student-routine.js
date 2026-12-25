const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'];

// Goes back to the login page and forgets the token.
function logout() {
  localStorage.removeItem('token');
  location.href = '/login.html';
}

// Only a logged-in student may stay on this page.
async function checkStudent() {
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
  }
}

// Adds one line of text to a cell.
function addLine(cell, text, className) {
  const line = document.createElement('span');
  line.textContent = text;
  line.className = className;
  cell.append(line);
}

// Makes the top row: P1 09:00-10:00, P2 10:00-11:00 ...
function showPeriods(periods) {
  const row = document.getElementById('periods').insertRow();
  row.append(document.createElement('th')); // empty corner over the days

  periods.forEach((period) => {
    const cell = document.createElement('th');
    addLine(cell, 'P' + period.period_no, 'period');
    addLine(cell, period.start_time + '–' + period.end_time, 'hours');
    row.append(cell);
  });
}

// Fills one class into its cell.
function showClass(cell, slot) {
  cell.className = slot.course_type.toLowerCase(); // "theory" or "lab"
  cell.colSpan = slot.period_count;
  addLine(cell, slot.course_code, 'code');
  addLine(cell, slot.faculty_name, 'teacher');
  addLine(cell, 'Room ' + slot.room_no + (slot.group_name ? ', Group ' + slot.group_name : ''), 'room');
}

// Makes the row of one day. It goes from period to period; a lab of
// 3 periods takes one wide cell, so the next 2 periods are jumped over.
function showDay(day, week) {
  const row = document.getElementById('days').insertRow();
  const name = document.createElement('th');
  name.textContent = day;
  row.append(name);

  let period = 1;
  while (period <= week.periods.length) {
    const cell = row.insertCell();
    const slot = week.slots.find((s) => s.day_of_week === day && s.start_period === period);
    if (slot) {
      showClass(cell, slot);
    }
    period += slot ? slot.period_count : 1;
  }
}

// Shows the whole week.
function showWeek(week) {
  document.getElementById('info').textContent = week.semester + ' · ' + week.section;
  showPeriods(week.periods);
  days.forEach((day) => showDay(day, week));
}

document.getElementById('logout').addEventListener('click', logout);
document.getElementById('print').addEventListener('click', () => window.print());
checkStudent();
showWeek(sampleWeek); // sample data for now, see sample-routine.js
