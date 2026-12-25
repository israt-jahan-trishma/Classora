const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'];
const notice = document.querySelector('.notice');

// Goes back to the login page and forgets the token.
function logout() {
  localStorage.removeItem('token');
  location.href = '/login.html';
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
    // an admin or faculty member goes to their own page
    const user = await get('/api/auth/me');
    location.href = user.home;
  }
  if (!response.ok) {
    throw new Error(answer.error);
  }
  return answer;
}

// Adds one line of text to a cell.
function addLine(cell, text, className) {
  const line = document.createElement('span');
  line.textContent = text;
  line.className = className;
  cell.append(line);
}

// Makes the top row: P1 09:00-09:55, P2 10:00-10:55 ...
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
  addLine(cell, slot.faculty_name || 'Teacher: TBA', 'teacher');
  // "306" is a room number, but "ED Lab" is a name already
  const room = /^\d/.test(slot.room_no) ? 'Room ' + slot.room_no : slot.room_no;
  addLine(cell, room + (slot.group_name ? ', Group ' + slot.group_name : ''), 'room');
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

// Shows a message over the routine.
function showNotice(text) {
  notice.textContent = text;
  notice.hidden = false;
}

// Gets the week from the server and shows it.
async function loadWeek() {
  try {
    const week = await get('/api/student/week');
    document.getElementById('info').textContent = [week.semester, week.section].filter(Boolean).join(' · ');
    if (week.slots.length === 0) {
      showNotice('The routine of your section is not uploaded yet.');
      return;
    }
    showPeriods(week.periods);
    days.forEach((day) => showDay(day, week));
    document.querySelector('.table-box').hidden = false;
  } catch (error) {
    document.getElementById('info').textContent = '';
    showNotice(error.message);
  }
}

document.getElementById('logout').addEventListener('click', logout);
document.getElementById('print').addEventListener('click', () => window.print());
loadWeek();
